package expo.modules.veepoowatch

import android.app.AlarmManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.os.Build
import com.facebook.react.HeadlessJsTaskService
import org.json.JSONArray
import org.json.JSONObject
import java.util.Calendar

/**
 * Rutinalar fonda (docs/watch-integration-plan.md 7.6, 2-bosqich): ilova yopiq bo'lsa ham belgilangan vaqtda o'lchash.
 *
 * Fonda Android JS taymerlarini ishonchli ishlatmaydi, shuning uchun vaqtni [AlarmManager] ushlaydi: rutinalar
 * jadvali JS'dan keladi ([save]), keyingi to'r chegarasiga budilnik qo'yiladi. Budilnik chalinganda
 * [RoutineAlarmReceiver] Headless JS vazifasini ([WatchRoutineTaskService]) ishga tushiradi: o'lchovning o'zini
 * mavjud JS kodi bajaradi (src/features/myplan/lib/routine-runner.ts → runDueRoutines), natija Tarix'ga yoziladi.
 *
 * To'r JS bilan bir xil: kun boshidan, interval qadamida (15 daq → 00:00, 00:15, ...), kun oxirida qayta boshlanadi.
 * Aniq vaqt uchun `SCHEDULE_EXACT_ALARM` ruxsati bo'lsa — aniq budilnik, aks holda tizim uni bir necha daqiqa
 * kechiktirishi mumkin (Doze).
 */
object RoutineScheduler {
  private const val PREFS_NAME = "veepoo_watch"
  private const val KEY_ROUTINES = "routines"
  private const val KEY_LAST_KEY = "routine_last_key"
  private const val KEY_LAST_VALUE = "routine_last_value"
  private const val KEY_LAST_AT = "routine_last_at"
  private const val REQUEST_CODE = 0x5A02
  /** To'r chegarasidan keyin shuncha kutiladi: JS bo'lak hisobi chegaraga tushib qolmasin. */
  private const val FIRE_OFFSET_MS = 5_000L
  private const val DAY_MINUTES = 24 * 60

  /**
   * Tungi tanaffus (`quietOn`): kun boshidan `quietFrom` (kiradi) .. `quietTo` (kirmaydi) daqiqalarda o'lchanmaydi;
   * `quietFrom > quietTo` — yarim tundan o'tadi (23:00–07:00). JS'dagi `inQuiet` (lib/schedule.ts) bilan bir xil.
   */
  private data class Routine(
    val key: String,
    val intervalMin: Int,
    val enabled: Boolean,
    val quietOn: Boolean = false,
    val quietFrom: Int = 0,
    val quietTo: Int = 0,
  ) {
    fun quiet(minute: Int): Boolean {
      if (!quietOn || quietFrom == quietTo) return false
      return if (quietFrom < quietTo) minute in quietFrom until quietTo else minute >= quietFrom || minute < quietTo
    }
  }

  /** JS'dan: rutinalar ro'yxati ({key, intervalMin, enabled, quietOn?, quietFrom?, quietTo?}). Saqlanadi va budilnik qayta qo'yiladi. */
  fun save(context: Context, routines: List<Map<String, Any?>>) {
    val array = JSONArray()
    for (r in routines) {
      val key = r["key"] as? String ?: continue
      val interval = (r["intervalMin"] as? Number)?.toInt() ?: continue
      val enabled = r["enabled"] as? Boolean ?: continue
      if (interval <= 0) continue
      array.put(
        JSONObject()
          .put("key", key)
          .put("intervalMin", interval)
          .put("enabled", enabled)
          .put("quietOn", r["quietOn"] as? Boolean ?: false)
          .put("quietFrom", (r["quietFrom"] as? Number)?.toInt() ?: 0)
          .put("quietTo", (r["quietTo"] as? Number)?.toInt() ?: 0),
      )
    }
    prefs(context).edit().putString(KEY_ROUTINES, array.toString()).apply()
    schedule(context)
    // Servis bildirishnomasida rutinalar ro'yxati ("Soat har 5 daqiqada puls o'lchaydi").
    WatchForegroundService.refresh(context)
  }

  /** Yoqiq rutinalar (saqlangan tartibda): bildirishnoma matni uchun. */
  fun enabledRoutines(context: Context): List<Pair<String, Int>> =
    load(context).filter { it.enabled && it.intervalMin > 0 }.map { it.key to it.intervalMin }

  /** Keyingi o'lchov vaqti (ms, to'r chegarasi) va o'sha paytda vaqti keladigan rutinalar. Yoqiq rutina bo'lmasa — null. */
  fun nextSlot(context: Context, now: Long = System.currentTimeMillis()): Pair<Long, List<String>>? {
    val enabled = load(context).filter { it.enabled && it.intervalMin > 0 }
    val at = nextFireAt(enabled, now) ?: return null
    val cal = Calendar.getInstance().apply { timeInMillis = at - FIRE_OFFSET_MS }
    // 24:00 (keyingi kun boshi) hamma interval uchun chegara.
    val minute = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE)
    val keys = enabled.filter { minute % it.intervalMin == 0 && !it.quiet(minute) }.map { it.key }
    return (at - FIRE_OFFSET_MS) to keys
  }

  /** Oxirgi rutina o'lchovi (JS fondagi o'lchovdan keyin yuboradi): bildirishnomadagi "Oxirgi: ..." qatori. */
  fun saveLast(context: Context, key: String, value: String, at: Long) {
    prefs(context).edit()
      .putString(KEY_LAST_KEY, key)
      .putString(KEY_LAST_VALUE, value)
      .putLong(KEY_LAST_AT, at)
      .apply()
  }

  /** (key, qiymat, vaqt ms). Yo'q bo'lsa — null. */
  fun last(context: Context): Triple<String, String, Long>? {
    val p = prefs(context)
    val key = p.getString(KEY_LAST_KEY, null) ?: return null
    return Triple(key, p.getString(KEY_LAST_VALUE, null) ?: "", p.getLong(KEY_LAST_AT, 0L))
  }

  /** Keyingi budilnikni qo'yadi (yoqiq rutina bo'lmasa — bekor qiladi). */
  fun schedule(context: Context) {
    val alarms = context.getSystemService(AlarmManager::class.java) ?: return
    val intent = pendingIntent(context)
    val at = nextFireAt(load(context), System.currentTimeMillis())
    if (at == null) {
      alarms.cancel(intent)
      return
    }
    val exact = Build.VERSION.SDK_INT < Build.VERSION_CODES.S || alarms.canScheduleExactAlarms()
    try {
      if (exact) {
        alarms.setExactAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, intent)
      } else {
        alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, intent)
      }
    } catch (e: SecurityException) {
      // Aniq budilnik ruxsati shu orada olib qo'yilgan.
      alarms.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, at, intent)
    }
  }

  private fun load(context: Context): List<Routine> {
    val raw = prefs(context).getString(KEY_ROUTINES, null) ?: return emptyList()
    return try {
      val array = JSONArray(raw)
      (0 until array.length()).mapNotNull { i ->
        val o = array.optJSONObject(i) ?: return@mapNotNull null
        Routine(
          o.optString("key"),
          o.optInt("intervalMin"),
          o.optBoolean("enabled"),
          o.optBoolean("quietOn", false),
          o.optInt("quietFrom", 0),
          o.optInt("quietTo", 0),
        )
      }
    } catch (e: Exception) {
      emptyList()
    }
  }

  /**
   * Rutinaning keyingi o'lchov daqiqasi (bugun boshidan; ertangisi 1440 dan katta): to'r har kuni 00:00 dan qayta
   * boshlanadi, tanaffusdagi vaqtlar o'tkazib yuboriladi. Ikki kun ichida topilmasa (tanaffus butun kunni yopgan) —
   * ertangi kun boshi: o'shanda qayta hisoblanadi.
   */
  private fun nextMinuteOf(r: Routine, minutes: Int): Int {
    var m = (minutes / r.intervalMin + 1) * r.intervalMin
    while (m < DAY_MINUTES) {
      if (!r.quiet(m)) return m
      m += r.intervalMin
    }
    m = 0
    while (m < DAY_MINUTES) {
      if (!r.quiet(m)) return DAY_MINUTES + m
      m += r.intervalMin
    }
    return DAY_MINUTES
  }

  /** Eng yaqin o'lchov vaqti (ms): har bir yoqiq rutina uchun keyingi (tanaffusdan tashqari) to'r vaqti, eng kichigi. */
  private fun nextFireAt(routines: List<Routine>, now: Long): Long? {
    val enabled = routines.filter { it.enabled && it.intervalMin > 0 }
    if (enabled.isEmpty()) return null
    val cal = Calendar.getInstance().apply { timeInMillis = now }
    val minutes = cal.get(Calendar.HOUR_OF_DAY) * 60 + cal.get(Calendar.MINUTE)
    val nextMinute = enabled.minOf { r -> nextMinuteOf(r, minutes) }
    cal.set(Calendar.HOUR_OF_DAY, 0)
    cal.set(Calendar.MINUTE, 0)
    cal.set(Calendar.SECOND, 0)
    cal.set(Calendar.MILLISECOND, 0)
    cal.add(Calendar.MINUTE, nextMinute)
    return cal.timeInMillis + FIRE_OFFSET_MS
  }

  private fun pendingIntent(context: Context): PendingIntent =
    PendingIntent.getBroadcast(
      context,
      REQUEST_CODE,
      Intent(context, RoutineAlarmReceiver::class.java),
      PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )

  private fun prefs(context: Context) = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
}

/**
 * Rutina budilnigi chalindi: keyingisini qo'yamiz va soat eslab qolingan bo'lsa (foydalanuvchi uzmagan), Headless JS
 * vazifasini boshlaymiz. Soat ulanmagan bo'lsa, controller yaratilishi bilan qayta ulanish boshlanadi; JS vazifasi
 * ulanishni bir oz kutadi.
 */
class RoutineAlarmReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent?) {
    val app = context.applicationContext
    RoutineScheduler.schedule(app)
    // Bildirishnomadagi "Keyingisi: ..." vaqti keyingi chegaraga o'tadi.
    WatchForegroundService.refresh(app)

    val controller = WatchController.shared(app)
    if (!controller.hasKeepAlive()) return
    if (!WatchForegroundService.running) WatchForegroundService.start(app)

    try {
      // Foreground servis ishlab turgani uchun ilova "fonda" hisoblanmaydi: oddiy servisni boshlash mumkin.
      app.startService(Intent(app, WatchRoutineTaskService::class.java))
      // Budilnik wake lock'i onReceive bilan tugaydi: vazifa boshlanguncha telefon uxlab qolmasin (servis o'zi qo'yib yuboradi).
      HeadlessJsTaskService.acquireWakeLockNow(app)
    } catch (t: Throwable) {
      // Servisni fondan boshlash taqiqlangan (foreground servis o'ldirilgan): keyingi budilnikda yana urinamiz.
    }
  }
}
