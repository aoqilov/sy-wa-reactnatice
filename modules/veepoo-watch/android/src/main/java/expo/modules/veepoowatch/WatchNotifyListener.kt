package expo.modules.veepoowatch

import android.app.Activity
import android.app.Notification
import android.app.NotificationManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import android.provider.Settings
import android.service.notification.NotificationListenerService
import android.service.notification.NotificationListenerService.Ranking
import android.service.notification.StatusBarNotification

/**
 * Telefonda chiqqan Telegram, WhatsApp va Instagram bildirishnomalarini soatga uzatadi (foydalanuvchi qarori, 2026-12-16:
 * faqat shu uchtasi). Qaysi biri ketishini foydalanuvchi "Soat" → "Bildirishnomalar" kartasida tanlaydi. Boshqa ilovalarning
 * bildirishnomalari o'qilmaydi ham. Ilovaning o'z eslatmalari bu yerdan o'tmaydi ([WatchController.sendNotification]).
 *
 * Android telefon bildirishnomalarni soatga o'zi uzatmaydi (iPhone'dagi ANCS yo'q) va Veepoo SDK'da ham buning uchun qism
 * yo'q: ilova bildirishnomani o'qib, SDK'ning sendSocialMsgContent'i bilan yuboradi ([WatchController.forwardNotification]).
 *
 * Tizim bu servisni faqat foydalanuvchi telefon sozlamalarida "Bildirishnomalarga kirish" ruxsatini berganda ulaydi.
 * Matn faqat soatga ketadi: JS'ga, jurnalga yoki serverga yozilmaydi.
 *
 * Uzatilmaydi (xabar emas yoki telefonning o'zi ham bezovta qilmaydi):
 *  - doimiylar: fon servislari (shu jumladan o'zimizniki), navigatsiya, pleyer, yuklab olish foizi;
 *  - guruh xulosasi ("3 ta yangi xabar"), agar guruhdagi xabarlarning o'zi kelgan bo'lsa;
 *  - "Bezovta qilmang" rejimi ushlab qolganlari va holat satrida ham ko'rinmaydiganlari (IMPORTANCE_MIN).
 * Telegram, WhatsApp qo'ng'irog'i uzatiladi; oddiy qo'ng'iroqni CallBridge ko'rsatadi ("Qo'ng'iroqlar" kaliti).
 *
 * Soat ulanmagan bo'lsa (controller yo'q yoki tayyor emas) bildirishnoma tashlab ketiladi: navbatga qo'yilmaydi.
 */
class WatchNotifyListener : NotificationListenerService() {

  private val handler = Handler(Looper.getMainLooper())

  override fun onNotificationPosted(sbn: StatusBarNotification?) {
    if (sbn == null) return
    val app = APPS[sbn.packageName] ?: return
    // Bitta buzuq bildirishnoma servisni yiqitmasin.
    runCatching {
      if (!isMessage(sbn)) return
      if ((sbn.notification.flags and Notification.FLAG_GROUP_SUMMARY) == 0) {
        forward(app, sbn)
      } else {
        // Xulosa xabarlardan oldin ham kelishi mumkin: biroz kutib, guruhda boshqa hech narsa bo'lmasagina uzatamiz.
        handler.postDelayed({ runCatching { if (!hasGroupChildren(sbn)) forward(app, sbn) } }, SUMMARY_WAIT_MS)
      }
    }
  }

  override fun onDestroy() {
    handler.removeCallbacksAndMessages(null)
    super.onDestroy()
  }

  private fun isMessage(sbn: StatusBarNotification): Boolean {
    val n = sbn.notification ?: return false
    val extras = n.extras ?: return false
    if (isSilenced(sbn)) return false
    // Kiruvchi qo'ng'iroq ham "doimiy" bo'ladi; suhbat paytidagisidan to'liq ekranli oynasi bilan farq qiladi.
    if (n.category == Notification.CATEGORY_CALL && n.fullScreenIntent != null) return true
    if (sbn.isOngoing || (n.flags and Notification.FLAG_FOREGROUND_SERVICE) != 0) return false
    if (n.category == Notification.CATEGORY_TRANSPORT || extras.containsKey(Notification.EXTRA_MEDIA_SESSION)) return false
    return extras.getInt(Notification.EXTRA_PROGRESS_MAX) == 0 && !extras.getBoolean(Notification.EXTRA_PROGRESS_INDETERMINATE)
  }

  private fun isSilenced(sbn: StatusBarNotification): Boolean {
    val ranking = Ranking()
    if (currentRanking?.getRanking(sbn.key, ranking) != true) return false
    return !ranking.matchesInterruptionFilter() || ranking.importance <= NotificationManager.IMPORTANCE_MIN
  }

  private fun hasGroupChildren(sbn: StatusBarNotification): Boolean =
    activeNotifications.orEmpty().any { it.groupKey == sbn.groupKey && it.key != sbn.key }

  private fun forward(app: String, sbn: StatusBarNotification) {
    val n = sbn.notification
    val extras = n.extras
    val title = text(extras, Notification.EXTRA_TITLE) ?: text(extras, Notification.EXTRA_CONVERSATION_TITLE).orEmpty()
    val body = text(extras, Notification.EXTRA_TEXT)
      ?: text(extras, Notification.EXTRA_BIG_TEXT)
      ?: n.tickerText?.toString()?.trim().orEmpty()
    if (title.isEmpty() && body.isEmpty()) return
    val controller = WatchController.current() ?: return
    if (isRepeat(sbn.packageName, title, body)) return
    controller.forwardNotification(app, title.take(MAX_TITLE), body.take(MAX_TEXT))
  }

  private fun text(extras: Bundle, key: String): String? =
    extras.getCharSequence(key)?.toString()?.trim()?.takeIf { it.isNotEmpty() }

  companion object {
    /** Uzatiladigan ilovalar: paket → kartadagi kalit (WatchController.FORWARD_KINDS). */
    private val APPS = mapOf(
      "org.telegram.messenger" to "telegram",
      "org.telegram.messenger.web" to "telegram", // telegram.org saytidan o'rnatilgan
      "org.thunderdog.challegram" to "telegram", // Telegram X
      "com.whatsapp" to "whatsapp",
      "com.whatsapp.w4b" to "whatsapp", // WhatsApp Business
      "com.instagram.android" to "instagram",
      "com.instagram.lite" to "instagram",
    )
    private const val MAX_TITLE = 64
    private const val MAX_TEXT = 300
    private const val SUMMARY_WAIT_MS = 1_000L
    /** Ilovalar bir bildirishnomani qayta-qayta yangilaydi (o'qildi, tahrir): bir xil matn shu vaqtda bir marta. */
    private const val REPEAT_MS = 10_000L
    private val recent = LinkedHashMap<String, Long>()

    @Synchronized
    private fun isRepeat(packageName: String, title: String, body: String): Boolean {
      val now = SystemClock.elapsedRealtime()
      recent.entries.removeAll { now - it.value > REPEAT_MS }
      val signature = "$packageName|$title|$body"
      if (recent.containsKey(signature)) return true
      recent[signature] = now
      return false
    }

    private fun component(context: Context) = ComponentName(context, WatchNotifyListener::class.java)

    /** Foydalanuvchi "Bildirishnomalarga kirish" ruxsatini berganmi. */
    fun hasAccess(context: Context): Boolean {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O_MR1) {
        val manager = context.getSystemService(NotificationManager::class.java)
        if (manager != null) return manager.isNotificationListenerAccessGranted(component(context))
      }
      val enabled = Settings.Secure.getString(context.contentResolver, "enabled_notification_listeners").orEmpty()
      return enabled.split(':').any { ComponentName.unflattenFromString(it)?.packageName == context.packageName }
    }

    /**
     * Ruxsat oynasi: Android 11+ da to'g'ridan-to'g'ri shu ilovaniki, bo'lmasa umumiy ro'yxat (u yerda ilovani foydalanuvchi
     * o'zi topadi). Ochilsa — true.
     */
    fun openAccessSettings(context: Context, activity: Activity?): Boolean {
      val intents = buildList {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
          add(
            Intent(Settings.ACTION_NOTIFICATION_LISTENER_DETAIL_SETTINGS)
              .putExtra(Settings.EXTRA_NOTIFICATION_LISTENER_COMPONENT_NAME, component(context).flattenToString()),
          )
        }
        add(Intent(Settings.ACTION_NOTIFICATION_LISTENER_SETTINGS))
      }
      for (intent in intents) {
        try {
          if (activity != null) {
            activity.startActivity(intent)
          } else {
            context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
          }
          return true
        } catch (ignored: Throwable) {
          // Bu telefonda yo'q: keyingisini sinaymiz.
        }
      }
      return false
    }
  }
}
