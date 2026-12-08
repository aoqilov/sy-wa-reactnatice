package expo.modules.veepoowatch

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.drawable.Icon
import android.net.Uri
import android.os.Build
import android.os.IBinder

/**
 * Soat bilan ulanishni fonda ushlab turadi ("AirPods kabi", docs/watch-integration-plan.md 7.6).
 *
 * Soatning BLE aloqasini ilova jarayoni (Veepoo SDK) ushlab turadi: jarayon o'lsa (ilova keshdan o'chirilsa) aloqa
 * uziladi. Foreground servis (`connectedDevice` turi) jarayonni tirik saqlaydi, shuning uchun ilova yopilsa ham soat
 * ulangan qoladi. Ulanishning o'zi va qayta ulanish [WatchController] da; servis faqat jarayonni ushlab turadi va
 * doimiy bildirishnomani ko'rsatadi (holat + "Uzish" tugmasi).
 *
 * Boshlanadi: soat ulangach ([WatchController.markReady]) yoki jarayon qayta yaratilganda saqlangan soat bo'lsa.
 * To'xtaydi: foydalanuvchi uzganda ([WatchController.disconnect]) — ilovadan yoki bildirishnomadagi "Uzish" bilan.
 */
class WatchForegroundService : Service() {
  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val controller = WatchController.shared(this)

    // Bildirishnomadagi "Uzish": servis allaqachon foreground, oddiy startService bilan keladi.
    if (intent?.action == ACTION_DISCONNECT) {
      controller.disconnect() // soat unutiladi va stop() chaqiriladi
      stopForegroundCompat()
      stopSelf()
      return START_NOT_STICKY
    }

    // startForegroundService dan keyin startForeground majburiy (aks holda tizim ilovani yiqitadi): avval shu.
    try {
      val notification = buildNotification(this, controller)
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
        startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_CONNECTED_DEVICE)
      } else {
        startForeground(NOTIFICATION_ID, notification)
      }
      running = true
    } catch (t: Throwable) {
      // Android 12+: fondan boshlash taqiqlangan yoki Bluetooth ruxsati yo'q. Ulanish ilova ochiq paytdagidek ishlaydi.
      running = false
      stopSelf()
      return START_NOT_STICKY
    }

    // Shu orada foydalanuvchi uzgan bo'lsa, servis kerak emas.
    if (!controller.hasKeepAlive()) {
      stopForegroundCompat()
      stopSelf()
      return START_NOT_STICKY
    }

    // Tizim servisni qayta ishga tushirgan bo'lsa (START_STICKY): ulanmagan bo'lsak, ulanamiz.
    controller.ensureKeepAliveConnection()
    return START_STICKY
  }

  /** Ilova keshdan (recents) o'chirildi: servis va soat bilan aloqa qoladi — ataylab hech narsa qilinmaydi. */
  override fun onTaskRemoved(rootIntent: Intent?) = Unit

  override fun onDestroy() {
    running = false
    super.onDestroy()
  }

  private fun stopForegroundCompat() {
    running = false
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.N) {
      stopForeground(STOP_FOREGROUND_REMOVE)
    } else {
      @Suppress("DEPRECATION")
      stopForeground(true)
    }
  }

  companion object {
    private const val CHANNEL_ID = "watch_connection"
    private const val NOTIFICATION_ID = 0x5A01
    private const val ACTION_DISCONNECT = "expo.modules.veepoowatch.action.DISCONNECT"

    /** Servis foreground holatida ishlayaptimi (bildirishnoma ko'rinib turibdi). */
    @Volatile var running = false
      private set

    fun start(context: Context) {
      val intent = Intent(context, WatchForegroundService::class.java)
      try {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
          context.startForegroundService(intent)
        } else {
          context.startService(intent)
        }
      } catch (t: Throwable) {
        // Android 12+ da ilova fonda bo'lsa foreground servisni boshlash taqiqlangan: keyingi safar ilova ochilganda.
      }
    }

    fun stop(context: Context) {
      running = false
      try {
        context.stopService(Intent(context, WatchForegroundService::class.java))
      } catch (t: Throwable) {
        // Servis ishlamayapti.
      }
    }

    /** Holat o'zgardi (ulandi, qidirilmoqda, Bluetooth o'chiq) yoki til almashdi: bildirishnoma yangilanadi. */
    fun refresh(context: Context) {
      if (!running) return
      val manager = context.getSystemService(NotificationManager::class.java) ?: return
      try {
        manager.notify(NOTIFICATION_ID, buildNotification(context, WatchController.shared(context)))
      } catch (t: Throwable) {
        // Bildirishnoma ruxsati yo'q (Android 13+): servis baribir ishlayveradi.
      }
    }

    private fun buildNotification(context: Context, controller: WatchController): Notification {
      ensureChannel(context, controller.backgroundText("channel"))

      val content = RoutineNotice.build(context, controller)
      val launch = context.packageManager.getLaunchIntentForPackage(context.packageName)?.apply {
        flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP
        // Rutina bor bo'lsa bosilganda "Rejam" sahifasi ochiladi (havola JS'dan: expo-router deep link).
        content.openUrl?.let { url ->
          action = Intent.ACTION_VIEW
          data = Uri.parse(url)
        }
      }
      val pendingFlags = PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
      val open = launch?.let { PendingIntent.getActivity(context, 0, it, pendingFlags) }
      val disconnect = PendingIntent.getService(
        context,
        1,
        Intent(context, WatchForegroundService::class.java).setAction(ACTION_DISCONNECT),
        pendingFlags,
      )

      val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
        Notification.Builder(context, CHANNEL_ID)
      } else {
        @Suppress("DEPRECATION")
        Notification.Builder(context)
      }
      builder
        .setSmallIcon(android.R.drawable.stat_sys_data_bluetooth)
        .setContentTitle(context.applicationInfo.loadLabel(context.packageManager).toString())
        .setContentText(content.text)
        .setOngoing(true)
        .setOnlyAlertOnce(true)
        .setShowWhen(false)
        .setCategory(Notification.CATEGORY_SERVICE)
        .addAction(
          Notification.Action.Builder(
            Icon.createWithResource(context, android.R.drawable.ic_menu_close_clear_cancel),
            controller.backgroundText("disconnect"),
            disconnect,
          ).build(),
        )
      open?.let { builder.setContentIntent(it) }
      // Bir nechta qator (rutinalar ro'yxati, keyingi va oxirgi o'lchov): bildirishnoma ochilganda ko'rinadi.
      if (content.details.isNotEmpty()) {
        builder.setStyle(Notification.BigTextStyle().bigText((listOf(content.text) + content.details).joinToString("\n")))
      }
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.S) {
        // Bildirishnoma darhol ko'rinsin (Android 12+ uni 10 s gacha kechiktirishi mumkin).
        builder.setForegroundServiceBehavior(Notification.FOREGROUND_SERVICE_IMMEDIATE)
      }
      return builder.build()
    }

    /** Past muhimlikdagi kanal (ovozsiz). Nomi til bilan yangilanadi: bir xil id bilan qayta yaratish nomni almashtiradi. */
    private fun ensureChannel(context: Context, name: String) {
      if (Build.VERSION.SDK_INT < Build.VERSION_CODES.O) return
      val manager = context.getSystemService(NotificationManager::class.java) ?: return
      val channel = NotificationChannel(CHANNEL_ID, name, NotificationManager.IMPORTANCE_LOW).apply {
        setShowBadge(false)
      }
      manager.createNotificationChannel(channel)
    }
  }
}
