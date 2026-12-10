package expo.modules.veepoowatch

import android.content.Intent
import com.facebook.react.HeadlessJsTaskService
import com.facebook.react.bridge.Arguments
import com.facebook.react.jstasks.HeadlessJsTaskConfig

/**
 * Rutinalarni fonda bajaradigan Headless JS vazifasi ([RoutineScheduler] budilnigi boshlaydi). JS tomoni:
 * `AppRegistry.registerHeadlessTask("WatchRoutines", ...)` (index.ts) → routine-runner.ts `runDueRoutines`.
 *
 * React ishlamayotgan bo'lsa (ilova keshdan o'chirilgan, jarayon qayta yaratilgan) servis uni o'zi ishga tushiradi.
 * Ilova ochiq bo'lsa ham ruxsat (`isAllowedInForeground`): JS ikki marta o'lchamaydi (umumiy holat va saqlangan bo'laklar).
 */
class WatchRoutineTaskService : HeadlessJsTaskService() {
  override fun getTaskConfig(intent: Intent?): HeadlessJsTaskConfig =
    HeadlessJsTaskConfig(TASK_KEY, Arguments.createMap(), TASK_TIMEOUT_MS, true)

  companion object {
    const val TASK_KEY = "WatchRoutines"
    /**
     * Soatga qayta ulanishni kutish + bir necha o'lchov (nasosli bosim 3 daq gacha). JS o'zi 14 daqiqada to'xtaydi
     * (routine-runner.ts TASK_BUDGET_MS), bu esa zaxira chegara.
     */
    private const val TASK_TIMEOUT_MS = 15 * 60_000L
  }
}
