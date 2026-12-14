package expo.modules.veepoowatch

import android.app.Activity
import android.bluetooth.BluetoothAdapter
import android.content.Intent
import android.os.Handler
import android.os.Looper
import expo.modules.kotlin.Promise
import expo.modules.kotlin.functions.Queues
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

/**
 * Expo ko'prigi: JavaScript <-> [WatchController]. Natijalar chaqiruvlardan emas, hodisa oqimidan keladi
 * (SDK ham shunday ishlaydi): "scan", "connection", "event".
 */
class VeepooWatchModule : Module() {
  private var controllerInstance: WatchController? = null

  /** Shu modul nusxasining hodisa yetkazuvchisi: controller jarayon uchun bitta, modul (JS) esa almashishi mumkin. */
  private val sink: (String, Map<String, Any?>) -> Unit = { name, body -> sendEvent(name, body) }

  /** Ochiq turgan "Bluetooth'ni yoqing" tizim oynasining javobi (bir vaqtda faqat bittasi). */
  private var enablePromise: Promise? = null
  private val mainHandler = Handler(Looper.getMainLooper())

  @Synchronized
  private fun controller(): WatchController {
    controllerInstance?.let { return it }
    val context = appContext.reactContext?.applicationContext
      ?: throw IllegalStateException("React konteksti mavjud emas")
    return WatchController.shared(context)
      .also {
        it.sink = sink
        controllerInstance = it
      }
  }

  override fun definition() = ModuleDefinition {
    Name("VeepooWatch")

    Events("scan", "connection", "event", "bluetooth")

    // Modul yaratilishi bilan controllerga ulanamiz: saqlangan soat bo'lsa, ilova ochilishi bilan qayta ulanish boshlanadi.
    OnCreate {
      try {
        controller()
      } catch (ignored: Throwable) {
        // React konteksti hali tayyor emas: birinchi chaqiruvda ulanadi.
      }
    }

    // JS yo'q qilinsa (qayta yuklash, ilova keshdan o'chirilishi) ulanish controller va servisda qoladi:
    // faqat hodisalarni shu modulga yuborish to'xtaydi (yangi modul o'z sink'ini ulagan bo'lsa, unga tegmaymiz).
    OnDestroy {
      controllerInstance?.let { if (it.sink === sink) it.sink = null }
      controllerInstance = null
    }

    // Bluetooth
    Function("isBluetoothEnabled") { controller().isBluetoothEnabled() }

    // Android'ning "Ilova Bluetooth'ni yoqmoqchi" oynasi. Android 13+ da ilova Bluetooth'ni o'zi yoqa olmaydi
    // (`adapter.enable()` ishlamaydi), yagona yo'l shu oyna. Android 12+ da BLUETOOTH_CONNECT ruxsati kerak (JS oldin so'raydi).
    // Natija: true — Bluetooth yoqildi, false — foydalanuvchi rad etdi yoki oynani ochib bo'lmadi.
    AsyncFunction("requestEnableBluetooth") { promise: Promise ->
      if (controller().isBluetoothEnabled()) {
        promise.resolve(true)
        return@AsyncFunction
      }
      val activity = appContext.currentActivity
      if (activity == null) {
        promise.resolve(false)
        return@AsyncFunction
      }
      enablePromise?.resolve(false) // oldingi so'rov javobsiz qolmasin
      enablePromise = promise
      try {
        activity.startActivityForResult(Intent(BluetoothAdapter.ACTION_REQUEST_ENABLE), REQUEST_ENABLE_BT)
      } catch (t: Throwable) {
        // Masalan, BLUETOOTH_CONNECT ruxsati yo'q (SecurityException).
        enablePromise = null
        promise.reject("ERR_BLUETOOTH_ENABLE", t.message ?: t.javaClass.simpleName, t)
      }
    }.runOnQueue(Queues.MAIN)

    OnActivityResult { _, payload ->
      if (payload.requestCode != REQUEST_ENABLE_BT) return@OnActivityResult
      val promise = enablePromise ?: return@OnActivityResult
      enablePromise = null
      if (payload.resultCode != Activity.RESULT_OK) {
        promise.resolve(false)
        return@OnActivityResult
      }
      // "Ruxsat berish" bosilgach adapter bir-ikki soniyada yoqiladi: skan/ulanish shundan keyin ishlaydi.
      awaitBluetoothOn(promise, ENABLE_WAIT_STEPS)
    }

    // Skan va ulanish
    Function("startScan") { controller().startScan() }
    Function("stopScan") { controller().stopScan() }
    Function("connect") { id: String, confirmOnWatch: Boolean -> controller().connect(id, confirmOnWatch) }
    Function("disconnect") { controller().disconnect() }
    Function("disconnectAll") { controller().disconnectAll() }
    Function("getConnectionState") { controller().connectionSnapshot() }
    // Fonda ulanib turish: servis bildirishnomasi matnlari joriy tilda (channel, connected, reconnecting, bluetoothOff, disconnect).
    Function("setBackgroundTexts") { texts: Map<String, String> -> controller().setBackgroundTexts(texts) }
    // Rutinalar fonda: jadval ({key, intervalMin, enabled}) saqlanadi, keyingi vaqtga budilnik qo'yiladi (RoutineScheduler).
    Function("setRoutineSchedule") { routines: List<Map<String, Any?>> ->
      val context = appContext.reactContext?.applicationContext ?: return@Function
      RoutineScheduler.save(context, routines)
    }
    // Rutinalar o'z vaqtida ishlashi uchun: aniq budilnik ruxsati va batareya cheklovi (BackgroundReliability.kt).
    Function("getBackgroundStatus") {
      val context = appContext.reactContext?.applicationContext
        ?: return@Function mapOf("exactAlarm" to true, "batteryUnrestricted" to true)
      BackgroundReliability.status(context)
    }
    Function("openExactAlarmSettings") {
      val context = appContext.reactContext?.applicationContext ?: return@Function false
      BackgroundReliability.openExactAlarmSettings(context, appContext.currentActivity)
    }
    Function("requestIgnoreBatteryOptimizations") {
      val context = appContext.reactContext?.applicationContext ?: return@Function false
      BackgroundReliability.requestIgnoreBatteryOptimizations(context, appContext.currentActivity)
    }
    // Oxirgi rutina o'lchovi: servis bildirishnomasidagi "Oxirgi: puls 72 zarb/daq · 14:30" qatori.
    Function("setRoutineLast") { key: String, value: String, at: Double ->
      val context = appContext.reactContext?.applicationContext ?: return@Function
      RoutineScheduler.saveLast(context, key, value, at.toLong())
      WatchForegroundService.refresh(context)
    }

    // O'lchovlar
    Function("readBattery") { controller().readBattery() }
    Function("startHeart") { controller().startHeart() }
    Function("stopHeart") { controller().stopHeart() }
    Function("startSpo2") { controller().startSpo2() }
    Function("stopSpo2") { controller().stopSpo2() }
    Function("startEcg") { controller().startEcg() }
    Function("stopEcg") { controller().stopEcg() }
    Function("startTemp") { controller().startTemp() }
    Function("stopTemp") { controller().stopTemp() }
    Function("startGlucose") { controller().startGlucose() }
    Function("stopGlucose") { controller().stopGlucose() }
    Function("startBloodComponent") { controller().startBloodComponent() }
    Function("stopBloodComponent") { controller().stopBloodComponent() }
    Function("startHrv") { controller().startHrv() }
    Function("stopHrv") { controller().stopHrv() }
    Function("startStress") { controller().startStress() }
    Function("stopStress") { controller().stopStress() }
    Function("startMet") { controller().startMet() }
    Function("stopMet") { controller().stopMet() }
    Function("startBodyComp") { controller().startBodyComp() }
    Function("stopBodyComp") { controller().stopBodyComp() }
    Function("readBodyHistory") { controller().readBodyHistory() }
    Function("startCuffBp") { rawFlag: Boolean -> controller().startCuffBp(rawFlag) }
    Function("stopCuffBp") { controller().stopCuffBp() }
    Function("readManualBp") { sinceSec: Int -> controller().readManualBp(sinceSec) }
    Function("readManualData") { sinceSec: Int, kinds: List<String> -> controller().readManualData(sinceSec, kinds) }
    Function("readDailyData") { days: Int -> controller().readDailyData(days) }
    Function("readDailyDay") { day: Int, position: Int -> controller().readDailyDay(day, position) }

    // Soatdagi eslatmalar (matnli budilnik)
    Function("readTextAlarms") { controller().readTextAlarms() }
    Function("addTextAlarm") { hour: Int, minute: Int, repeat: String, content: String ->
      controller().addTextAlarm(hour, minute, repeat, content)
    }
    Function("deleteTextAlarm") { id: Int -> controller().deleteTextAlarm(id) }
    Function("setTextAlarmOpen") { id: Int, open: Boolean -> controller().setTextAlarmOpen(id, open) }

    // Bildirishnoma
    Function("readNotificationSwitches") { controller().readNotificationSwitches() }
    Function("setOtherNotifications") { on: Boolean -> controller().setOtherNotifications(on) }
    Function("sendNotification") { title: String, body: String, variant: String ->
      controller().sendNotification(title, body, variant)
    }

    // Qo'ng'iroq (sinov bosqichi)
    Function("setCallNotifications") { on: Boolean -> controller().setCallNotifications(on) }
    // Soatdagi bildirishnoma kalitlari ("Bildirishnomalar" sahifasi, iOS bilan bir xil): hodisa "notifySwitches"
    Function("readNotifySwitches") { keys: List<String> -> controller().readNotifySwitches(keys) }
    Function("setNotifySwitch") { key: String, on: Boolean -> controller().setNotifySwitch(key, on) }
    Function("setNotifySwitches") { on: List<String>, off: List<String> -> controller().setNotifySwitches(on, off) }
    // Telegram va Instagram bildirishnomalarini soatga uzatish uchun "Bildirishnomalarga kirish" ruxsati (WatchNotifyListener)
    Function("getNotifyAccess") {
      val context = appContext.reactContext?.applicationContext ?: return@Function false
      WatchNotifyListener.hasAccess(context)
    }
    Function("openNotifyAccessSettings") {
      val context = appContext.reactContext?.applicationContext ?: return@Function false
      WatchNotifyListener.openAccessSettings(context, appContext.currentActivity)
    }
    Function("sendIncomingCall") { name: String, number: String -> controller().sendIncomingCall(name, number) }
    Function("endIncomingCall") { controller().endIncomingCall() }
    // Soatning klassik Bluetooth'i: qo'ng'iroqda soat orqali gaplashish va musiqa soat dinamigidan
    Function("readBtInfo") { controller().readBtInfo() }
    Function("setBtSwitches") { call: Boolean, media: Boolean -> controller().setBtSwitches(call, media) }
    // Faollik: bugungi qadam/kkal/masofa va soatga shaxsiy ma'lumot + maqsadlar
    Function("readSteps") { controller().readSteps() }
    Function("readSleep") { controller().readSleep() }
    Function("readHealthReminds") { controller().readHealthReminds() }
    Function("setHealthRemind") { type: String, on: Boolean, startMin: Int, endMin: Int, interval: Int ->
      controller().setHealthRemind(type, on, startMin, endMin, interval)
    }
    Function("readLongSeat") { controller().readLongSeat() }
    Function("setLongSeat") { on: Boolean, startMin: Int, endMin: Int, threshold: Int ->
      controller().setLongSeat(on, startMin, endMin, threshold)
    }
    Function("readHeartWarning") { controller().readHeartWarning() }
    Function("setHeartWarning") { on: Boolean, high: Int, low: Int -> controller().setHeartWarning(on, high, low) }
    Function("syncPersonInfo") { male: Boolean, heightCm: Int, weightKg: Int, age: Int, stepGoal: Int, sleepGoalMin: Int ->
      controller().syncPersonInfo(male, heightCm, weightKg, age, stepGoal, sleepGoalMin)
    }

    // Haqiqiy qo'ng'iroqlarni soatga uzatish ("Soat" sahifasidagi kalit)
    Function("setCallForwarding") { on: Boolean -> controller().setCallForwarding(on) }
    Function("getCallForwardStatus") { controller().callForwardStatus() }

    // Avto-o'lchash ("Mening rejam")
    Function("readAutoMeasure") { controller().readAutoMeasure() }
    Function("setAutoMeasure") { typeValue: Int, on: Boolean, intervalMin: Int, startMin: Int, endMin: Int ->
      controller().setAutoMeasure(typeValue, on, intervalMin, startMin, endMin)
    }

    // Siferblatlar (soat siferblati do'koni)
    Function("readDialInfo") { controller().readDialInfo() }
    Function("loadDialMarket") { deviceNumber: String, deviceTestVersion: String ->
      controller().loadDialMarket(deviceNumber, deviceTestVersion)
    }
    Function("installDial") { fileUrl: String, crc: String -> controller().installDial(fileUrl, crc) }

    // Avto-o'lchash kalitlari (intervalsiz; S105/E500 shuni qo'llaydi)
    Function("readAutoSwitches") { controller().readAutoSwitches() }
    Function("setAutoSwitch") { key: String, on: Boolean -> controller().setAutoSwitch(key, on) }
    Function("readSpo2Night") { controller().readSpo2Night() }
    Function("setSpo2Night") { on: Boolean, startMin: Int, endMin: Int -> controller().setSpo2Night(on, startMin, endMin) }
  }

  private fun awaitBluetoothOn(promise: Promise, stepsLeft: Int) {
    if (controllerInstance?.isBluetoothEnabled() == true || stepsLeft <= 0) {
      promise.resolve(controllerInstance?.isBluetoothEnabled() == true)
      return
    }
    mainHandler.postDelayed({ awaitBluetoothOn(promise, stepsLeft - 1) }, ENABLE_WAIT_STEP_MS)
  }

  companion object {
    private const val REQUEST_ENABLE_BT = 0x5B01
    private const val ENABLE_WAIT_STEP_MS = 100L
    private const val ENABLE_WAIT_STEPS = 50 // 5 soniyagacha
  }
}
