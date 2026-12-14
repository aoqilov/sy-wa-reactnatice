package expo.modules.veepoowatch

import android.app.Activity
import android.app.Notification
import android.app.NotificationManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.os.Build
import android.os.SystemClock
import android.provider.Settings
import android.service.notification.NotificationListenerService
import android.service.notification.StatusBarNotification

/**
 * Telegram va Instagram bildirishnomalarini soatga uzatadi ("Soat" → "Bildirishnomalar" sahifasi).
 *
 * Android telefon bildirishnomalarni soatga o'zi uzatmaydi (iPhone'dagi ANCS yo'q) va Veepoo SDK'da ham buning uchun qism
 * yo'q: ilova bildirishnomani o'qib, SDK'ning sendSocialMsgContent'i bilan o'sha ilova turida yuboradi
 * ([WatchController.forwardAppNotification]). Soatda shu ilova kaliti yoqiq bo'lsagina yuboriladi.
 *
 * Tizim bu servisni faqat foydalanuvchi telefon sozlamalarida "Bildirishnomalarga kirish" ruxsatini berganda ulaydi.
 * Faqat ikki ilova ko'riladi; qolganlarining bildirishnomalari o'qilmaydi va hech qayerga yuborilmaydi (2026-12-14 qarori).
 * Matn faqat soatga ketadi: JS'ga, jurnalga yoki serverga yozilmaydi.
 *
 * Soat ulanmagan bo'lsa (controller yo'q yoki tayyor emas) bildirishnoma tashlab ketiladi: navbatga qo'yilmaydi.
 */
class WatchNotifyListener : NotificationListenerService() {

  override fun onNotificationPosted(sbn: StatusBarNotification?) {
    if (sbn == null) return
    try {
      forward(sbn)
    } catch (ignored: Throwable) {
      // Bitta buzuq bildirishnoma servisni yiqitmasin.
    }
  }

  private fun forward(sbn: StatusBarNotification) {
    val app = APPS[sbn.packageName] ?: return
    val n = sbn.notification ?: return
    // Doimiy (masalan "ulanmoqda") va guruh xulosasi ("3 ta yangi xabar") bildirishnomalari soatga kerak emas.
    if (sbn.isOngoing || (n.flags and Notification.FLAG_GROUP_SUMMARY) != 0) return
    val extras = n.extras ?: return
    val title = (extras.getCharSequence(Notification.EXTRA_TITLE)
      ?: extras.getCharSequence(Notification.EXTRA_CONVERSATION_TITLE))?.toString()?.trim().orEmpty()
    val text = (extras.getCharSequence(Notification.EXTRA_TEXT)
      ?: extras.getCharSequence(Notification.EXTRA_BIG_TEXT))?.toString()?.trim().orEmpty()
    if (title.isEmpty() && text.isEmpty()) return
    if (isRepeat("${sbn.packageName}|$title|$text")) return
    val controller = WatchController.current() ?: return
    controller.forwardAppNotification(app, title.take(MAX_TITLE), text.take(MAX_TEXT))
  }

  companion object {
    /** Paket → ilova kaliti (JS va WatchController bilan bir xil). */
    private val APPS = mapOf(
      "org.telegram.messenger" to "telegram",
      "org.telegram.messenger.web" to "telegram", // telegram.org saytidan o'rnatilgan
      "org.thunderdog.challegram" to "telegram", // Telegram X
      "com.instagram.android" to "instagram",
      "com.instagram.lite" to "instagram",
    )
    private const val MAX_TITLE = 64
    private const val MAX_TEXT = 300
    /** Ilovalar bir bildirishnomani qayta-qayta yangilaydi (o'qildi, tahrir): bir xil matn shu vaqtda bir marta. */
    private const val REPEAT_MS = 10_000L
    private val recent = LinkedHashMap<String, Long>()

    @Synchronized
    private fun isRepeat(signature: String): Boolean {
      val now = SystemClock.elapsedRealtime()
      recent.entries.removeAll { now - it.value > REPEAT_MS }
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
