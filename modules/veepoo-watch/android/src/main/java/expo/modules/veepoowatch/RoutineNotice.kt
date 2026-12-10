package expo.modules.veepoowatch

import android.content.Context
import java.util.Calendar
import java.util.Locale

/**
 * Servis bildirishnomasining matni (docs/watch-integration-plan.md 7.6, rutinalar):
 *  - rutina yo'q: avvalgidek ulanish holati ("Soat ulangan");
 *  - bitta rutina: "Soat har 5 daqiqada puls o'lchaydi";
 *  - bir nechta: "Soat 3 ta o'lchovni avtomatik o'lchaydi", ochilganda har biri alohida qatorda;
 *  - soat uzilgan yoki Bluetooth o'chiq: o'lchovlar to'xtab turgani (foydalanuvchi o'lchov ketyapti deb o'ylamasin);
 *  - qo'shimcha qatorlar: keyingi o'lchov vaqti va oxirgi natija.
 *
 * Shablonlar, o'lchov nomlari va birliklar joriy tilda JS'dan keladi (use-background-texts.ts → setBackgroundTexts) va
 * saqlanadi: ilova yopiq bo'lsa ham ishlatiladi. O'zgaruvchi qismlar (interval, vaqt, qiymat) shu yerda qo'yiladi.
 */
object RoutineNotice {
  data class Content(val text: String, val details: List<String>, val openUrl: String?)

  /** "Oxirgi: ..." qatori shuncha vaqt ko'rsatiladi. */
  private const val LAST_MAX_AGE_MS = 24 * 60 * 60 * 1000L

  fun build(context: Context, controller: WatchController): Content {
    val state = controller.backgroundState()
    val routines = RoutineScheduler.enabledRoutines(context)
    if (routines.isEmpty()) return Content(controller.backgroundText(state), emptyList(), null)

    val t = { key: String -> controller.backgroundText(key) }
    val name = { key: String -> t("name.$key") }
    val every = { min: Int ->
      if (min >= 60 && min % 60 == 0) fill(t("every.hour"), "n" to (min / 60).toString())
      else fill(t("every.min"), "n" to min.toString())
    }

    val text = when {
      state == "bluetoothOff" -> t("routinePausedBluetooth")
      state != "connected" -> t("routinePausedReconnecting")
      routines.size == 1 -> {
        val (key, min) = routines[0]
        fill(t("routineOne"), "every" to every(min), "metric" to t("metric.$key"))
      }
      else -> fill(t("routineMany"), "n" to routines.size.toString())
    }

    val details = mutableListOf<String>()
    // Bitta rutina va ulangan: asosiy matnning o'zi rutinani aytadi. Aks holda ro'yxat ochilganda ko'rinadi.
    if (routines.size > 1 || state != "connected") {
      routines.forEach { (key, min) -> details += fill(t("routineLine"), "name" to name(key), "every" to every(min)) }
    }
    if (state == "connected") {
      RoutineScheduler.nextSlot(context)?.let { (at, keys) ->
        if (keys.isNotEmpty()) {
          details += fill(t("routineNext"), "time" to hhmm(at), "names" to keys.joinToString(", ") { name(it) })
        }
      }
    }
    RoutineScheduler.last(context)?.let { (key, value, at) ->
      if (System.currentTimeMillis() - at in 0..LAST_MAX_AGE_MS) {
        val shown = listOf(value, t("unit.$key")).filter { it.isNotBlank() }.joinToString(" ")
        val line = fill(t("routineLast"), "name" to name(key), "value" to shown, "time" to hhmm(at))
        details += line.replace(Regex(" {2,}"), " ")
      }
    }

    // "Rejam" sahifasining havolasi (expo-router): JS yubormagan bo'lsa ilova oddiy ochiladi.
    val url = t("openUrl").takeIf { it.contains("://") }
    return Content(text, details, url)
  }

  private fun fill(template: String, vararg values: Pair<String, String>): String =
    values.fold(template) { acc, (key, value) -> acc.replace("{$key}", value) }

  private fun hhmm(ms: Long): String {
    val cal = Calendar.getInstance().apply { timeInMillis = ms }
    return String.format(Locale.US, "%02d:%02d", cal.get(Calendar.HOUR_OF_DAY), cal.get(Calendar.MINUTE))
  }
}
