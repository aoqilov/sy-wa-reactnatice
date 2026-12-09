package expo.modules.veepoowatch

import android.app.Activity
import android.app.AlarmManager
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.PowerManager
import android.provider.Settings

/**
 * Rutinalar fonda o'z vaqtida ishlashi uchun Android sozlamalari (docs/watch-integration-plan.md 7.6).
 *
 *  - Aniq budilnik (`SCHEDULE_EXACT_ALARM`): Android 14+ da yangi o'rnatilgan ilovada odatda o'chiq. O'chiq bo'lsa
 *    budilnik taxminiy (bir necha daqiqa kechikadi), fon servisi o'ldirilgan bo'lsa esa taxminiy budilnikdan uni qayta
 *    boshlab bo'lmaydi va o'lchov o'tib ketadi.
 *  - Batareya cheklovi: Xiaomi, Samsung va boshqalar cheklangan ilovaning fon servisini o'ldiradi.
 *
 * Ikkalasini faqat foydalanuvchi o'zi tizim oynasida yoqadi: ilova oynani ochadi, JS ilova qaytganda holatni qayta o'qiydi.
 */
object BackgroundReliability {
  fun status(context: Context): Map<String, Boolean> {
    val alarms = context.getSystemService(AlarmManager::class.java)
    val exact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms?.canScheduleExactAlarms() == true
    val power = context.getSystemService(PowerManager::class.java)
    val battery = Build.VERSION.SDK_INT < Build.VERSION_CODES.M ||
      power?.isIgnoringBatteryOptimizations(context.packageName) == true
    return mapOf("exactAlarm" to exact, "batteryUnrestricted" to battery)
  }

  /** "Budilnik va eslatmalar" ruxsati oynasi (Android 12+). Ochilsa — true. */
  fun openExactAlarmSettings(context: Context, activity: Activity?): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.S) return false
    return open(
      context,
      activity,
      Intent(Settings.ACTION_REQUEST_SCHEDULE_EXACT_ALARM, Uri.parse("package:${context.packageName}")),
    )
  }

  /**
   * "Batareya cheklovini olib tashlash" so'rovi (tizim oynasi, bitta tugma). Ochilmasa — umumiy ro'yxat, u yerda
   * foydalanuvchi ilovani o'zi topadi.
   */
  fun requestIgnoreBatteryOptimizations(context: Context, activity: Activity?): Boolean {
    if (Build.VERSION.SDK_INT < Build.VERSION_CODES.M) return false
    val direct = Intent(Settings.ACTION_REQUEST_IGNORE_BATTERY_OPTIMIZATIONS, Uri.parse("package:${context.packageName}"))
    return open(context, activity, direct) || open(context, activity, Intent(Settings.ACTION_IGNORE_BATTERY_OPTIMIZATION_SETTINGS))
  }

  private fun open(context: Context, activity: Activity?, intent: Intent): Boolean =
    try {
      if (activity != null) {
        activity.startActivity(intent)
      } else {
        context.startActivity(intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK))
      }
      true
    } catch (t: Throwable) {
      false
    }
}

/**
 * Telefon qayta yoqilganda (budilniklar o'chadi), ilova yangilanganda va aniq budilnik ruxsati o'zgarganda: rutina
 * budilnigi qayta qo'yiladi, soat eslab qolingan bo'lsa (foydalanuvchi uzmagan) fon servisi va qayta ulanish
 * boshlanadi. Busiz telefon qayta yoqilgach ilova ochilmaguncha rutinalar ishlamasdi.
 */
class WatchBootReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    when (intent?.action) {
      Intent.ACTION_BOOT_COMPLETED,
      Intent.ACTION_MY_PACKAGE_REPLACED,
      AlarmManager.ACTION_SCHEDULE_EXACT_ALARM_PERMISSION_STATE_CHANGED -> Unit
      else -> return
    }
    val app = context.applicationContext
    try {
      RoutineScheduler.schedule(app)
      if (WatchController.shared(app).hasKeepAlive() && !WatchForegroundService.running) {
        WatchForegroundService.start(app)
      }
    } catch (t: Throwable) {
      // Ruxsat yo'q yoki tizim taqiqladi: ilova ochilganda hammasi odatdagidek tiklanadi.
    }
  }
}
