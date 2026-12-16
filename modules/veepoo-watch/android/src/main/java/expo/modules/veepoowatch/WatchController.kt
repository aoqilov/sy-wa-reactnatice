package expo.modules.veepoowatch

import android.annotation.SuppressLint
import android.bluetooth.BluetoothAdapter
import android.bluetooth.BluetoothDevice
import android.bluetooth.BluetoothGatt
import android.bluetooth.BluetoothGattCallback
import android.bluetooth.BluetoothManager
import android.bluetooth.BluetoothProfile
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Build
import com.inuker.bluetooth.library.Code
import com.inuker.bluetooth.library.Constants
import com.inuker.bluetooth.library.model.BleGattProfile
import com.inuker.bluetooth.library.search.SearchResult
import com.inuker.bluetooth.library.search.response.SearchResponse
import com.veepoo.protocol.VPOperateManager
import com.veepoo.protocol.listener.base.IABleConnectStatusListener
import com.veepoo.protocol.listener.base.IBleWriteResponse
import com.veepoo.protocol.listener.base.IConnectResponse
import com.veepoo.protocol.listener.base.IBleNotifyResponse
import com.veepoo.protocol.listener.base.INotifyResponse
import com.veepoo.protocol.listener.data.IAllSetDataListener
import com.veepoo.protocol.listener.data.IAutoMeasureSettingDataListener
import com.veepoo.protocol.listener.data.IBatteryDataListener
import com.veepoo.protocol.listener.data.ICustomSettingDataListener
import com.inuker.bluetooth.library.connect.response.BleWriteResponse
import com.veepoo.protocol.listener.data.IBloodComponentDetectListener
import com.veepoo.protocol.listener.data.IBodyComponentDetectListener
import com.veepoo.protocol.listener.data.IBodyComponentReadDataListener
import com.veepoo.protocol.listener.data.IHrvDetectListener
import com.veepoo.protocol.listener.data.IMetDetectListener
import com.veepoo.protocol.listener.data.IPressureDetectListener
import com.veepoo.protocol.model.datas.BodyComponent
import com.veepoo.protocol.model.enums.DetectState
import com.veepoo.protocol.model.enums.HrvDetectState
import com.veepoo.protocol.model.enums.MetDetectState
import com.veepoo.protocol.model.enums.PressureDetectState
import com.veepoo.protocol.listener.data.IBloodGlucoseChangeListener
import com.veepoo.protocol.model.datas.BloodComponent
import com.veepoo.protocol.model.enums.EBloodComponentDetectState
import com.veepoo.protocol.model.datas.MealInfo
import com.veepoo.protocol.model.enums.EBloodGlucoseRiskLevel
import com.veepoo.protocol.model.enums.EBloodGlucoseStatus
import com.veepoo.protocol.listener.data.ICuffBPDetectDataListener
import com.veepoo.protocol.listener.data.IDeviceBTInfoListener
import com.veepoo.protocol.listener.data.IDeviceFuctionDataListener
import com.veepoo.protocol.listener.data.IHeartDataListener
import com.veepoo.protocol.listener.data.IPwdDataListener
import com.veepoo.protocol.listener.data.ISocialMsgDataListener
import com.veepoo.protocol.listener.data.ISpo2hDataListener
import com.veepoo.protocol.listener.data.ITemptureDetectDataListener
import com.veepoo.protocol.model.datas.AllSetData
import com.veepoo.protocol.model.datas.AutoMeasureData
import com.veepoo.protocol.model.datas.BTInfo
import com.veepoo.protocol.model.datas.BatteryData
import com.veepoo.protocol.model.datas.DeviceFunctionPackage1
import com.veepoo.protocol.model.datas.DeviceFunctionPackage2
import com.veepoo.protocol.model.datas.DeviceFunctionPackage3
import com.veepoo.protocol.model.datas.DeviceFunctionPackage4
import com.veepoo.protocol.model.datas.DeviceFunctionPackage5
import com.veepoo.protocol.model.datas.FunctionDeviceSupportData
import com.veepoo.protocol.model.datas.FunctionSocailMsgData
import com.veepoo.protocol.model.datas.HeartData
import com.veepoo.protocol.model.datas.PwdData
import com.veepoo.protocol.model.datas.Spo2hData
import com.veepoo.protocol.model.datas.TemptureDetectData
import com.veepoo.protocol.model.datas.VPCuffBPTestData
import com.veepoo.protocol.model.enums.EAllSetType
import com.veepoo.protocol.model.enums.EAutoMeasureType
import com.veepoo.protocol.model.enums.EFunctionStatus
import com.veepoo.protocol.model.enums.EPwdStatus
import com.veepoo.protocol.model.enums.ESocailMsg
import com.veepoo.protocol.model.settings.AllSetSetting
import com.veepoo.protocol.model.settings.LongSeatSetting
import com.veepoo.protocol.model.settings.HeartWaringSetting
import com.veepoo.protocol.model.datas.LongSeatData
import com.veepoo.protocol.model.datas.HeartWaringData
import com.veepoo.protocol.model.datas.HealthRemind
import com.veepoo.protocol.model.enums.HealthRemindType
import com.veepoo.protocol.listener.IHealthRemindListener
import com.veepoo.protocol.listener.data.ILongSeatDataListener
import com.veepoo.protocol.listener.data.IHeartWaringDataListener
import com.veepoo.protocol.model.settings.ContentSocailSetting
import com.veepoo.protocol.model.settings.ContentPhoneSetting
import com.veepoo.protocol.listener.data.IPhoneListener
import com.veepoo.protocol.listener.data.ISportDataListener
import com.veepoo.protocol.listener.data.IPersonInfoDataListener
import com.veepoo.protocol.model.datas.SportData
import com.veepoo.protocol.model.datas.PersonInfoData
import com.veepoo.protocol.model.enums.ESex
import com.veepoo.protocol.model.enums.EOprateStauts
import com.veepoo.protocol.model.settings.CustomSetting
import com.veepoo.protocol.model.settings.CustomSettingData
import com.veepoo.protocol.listener.data.IOriginData3Listener
import com.veepoo.protocol.listener.data.IOriginDataListener
import com.veepoo.protocol.listener.data.IOriginProgressListener
import com.veepoo.protocol.listener.data.ITextAlarmDataListener
import com.veepoo.protocol.listener.data.ISleepDataListener
import com.veepoo.protocol.model.datas.SleepData
import com.veepoo.protocol.model.datas.SleepPrecisionData
import com.veepoo.protocol.model.datas.HRVOriginData
import com.veepoo.protocol.model.datas.OriginData
import com.veepoo.protocol.model.datas.OriginData3
import com.veepoo.protocol.model.datas.OriginHalfHourData
import com.veepoo.protocol.model.datas.Spo2hOriginData
import com.veepoo.protocol.model.datas.TextAlarmData
import com.veepoo.protocol.model.datas.TimeData
import com.veepoo.protocol.model.settings.TextAlarm2Setting
import com.veepoo.protocol.shareprence.VpSpGetUtil
import com.veepoo.protocol.util.EcgUtil
import com.veepoo.protocol.listener.data.IDeviceManualDetectDataListener
import com.veepoo.protocol.listener.data.IECGDetectListener
import com.veepoo.protocol.model.datas.EcgDetectInfo
import com.veepoo.protocol.model.datas.EcgDetectResult
import com.veepoo.protocol.model.datas.EcgDetectState
import com.veepoo.protocol.model.datas.EcgDiagnosis
import com.veepoo.protocol.model.datas.BloodComponentManualData
import com.veepoo.protocol.model.datas.BloodGlucoseManualData
import com.veepoo.protocol.model.datas.BloodOxygenManualData
import com.veepoo.protocol.model.datas.BloodPressureManualData
import com.veepoo.protocol.model.datas.BodyTemperatureManualData
import com.veepoo.protocol.model.datas.EmotionManualData
import com.veepoo.protocol.model.datas.FatigueManualData
import com.veepoo.protocol.model.datas.HeartRateManualData
import com.veepoo.protocol.model.datas.HrvManualData
import com.veepoo.protocol.model.datas.MetoManualData
import com.veepoo.protocol.model.datas.MiniCheckupManualData
import com.veepoo.protocol.model.datas.PressureManualData
import com.veepoo.protocol.model.datas.SkinConductanceManualData
import com.veepoo.protocol.model.enums.DeviceManualDataType
import android.os.Handler
import android.os.Looper
import android.os.SystemClock
import com.inuker.bluetooth.library.connect.response.BleNotifyResponse
import com.inuker.bluetooth.library.jieli.dial.JLWatchFaceManager
import com.inuker.bluetooth.library.jieli.dial.JLWatchHolder
import com.inuker.bluetooth.library.jieli.response.RcspAuthResponse
import com.jieli.jl_fatfs.model.FatFile
import com.jieli.jl_rcsp.model.base.BaseError
import com.veepoo.protocol.listener.data.IMtuChangeListener
import com.veepoo.protocol.listener.data.IUIBaseInfoFormServerListener
import com.veepoo.protocol.listener.data.IUiUpdateListener
import com.veepoo.protocol.listener.oad.OnDownLoadListener
import com.veepoo.protocol.model.TUiTheme
import com.veepoo.protocol.model.datas.UIDataServer
import com.veepoo.protocol.model.enums.EUIFromType
import com.veepoo.protocol.model.enums.EUiUpdateError
import com.veepoo.protocol.util.UiServerHttpUtil
import com.veepoo.protocol.util.UiUpdateUtil
import java.io.File
import java.io.FileInputStream
import java.util.UUID
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors

/**
 * Veepoo SDK (VPOperateManager) bilan ishlaydi, JavaScript'ga bog'liq emas.
 * Natijalar [emitEvent] orqali uch oqimga bo'linadi: "scan", "connection", "event".
 *
 * SDK buyruqlarni parallel bajarmaydi (hujjatda ogohlantirilgan). 1-bosqichda buyruqlar qo'lda,
 * birin-ketin yuboriladi; buyruqlar navbati 2-bosqichda qo'shiladi (docs/watch-integration-plan.md).
 */
class WatchController private constructor(context: Context) {
  private val appContext: Context = context.applicationContext
  private val manager: VPOperateManager

  /**
   * Hodisalarni JS'ga yetkazuvchi (Expo moduli ulaydi). Controller butun jarayon uchun bitta ([shared]): ilova
   * keshdan o'chirilsa yoki JS qayta yuklansa ham ulanish shu yerda qoladi, faqat sink almashadi (yoki null bo'ladi).
   */
  @Volatile var sink: ((String, Map<String, Any?>) -> Unit)? = null

  private fun emitEvent(name: String, body: Map<String, Any?>) {
    sink?.invoke(name, body)
  }

  @Volatile private var currentId: String? = null
  @Volatile private var ready = false
  @Volatile private var lastState = "disconnected"
  @Volatile private var lastSocial: FunctionSocailMsgData? = null
  /** Telefon qo'ng'iroqlarini soatga uzatish (CallBridge.kt). */
  private val callBridge: CallBridge
  private var statusListener: IABleConnectStatusListener? = null
  private var spo2Listener: ISpo2hDataListener? = null
  @Volatile private var ecgType = 0 // EKG ADC -> mV formulasining turi (EcgDetectState.ecgType)
  @Volatile private var glucoseListener: IBloodGlucoseChangeListener? = null
  @Volatile private var watchDays = 3 // soat saqlaydigan kunlik ma'lumot (kun); ulanishda soat aytadi
  private val textAlarmCache = ConcurrentHashMap<Int, TextAlarm2Setting>()
  private val autoMeasureCache = ConcurrentHashMap<Int, AutoMeasureData>()
  /** Soatdan oxirgi o'qilgan "shaxsiylashtirish" sozlamasi: kalit yozishda shundan nusxa olinadi ([setAutoSwitch]). */
  @Volatile private var customSettingCache: CustomSettingData? = null

  /** Ulanish urinishining raqami: Bluetooth o'chirilgan yoki uzilgandan keyin eski urinishning kech kelgan javoblari e'tiborsiz. */
  @Volatile private var session = 0
  @Volatile private var lastReason: String? = null
  @Volatile private var scanning = false

  // ---- Fonda ulanib turish ("AirPods kabi", docs/watch-integration-plan.md 7.6) ----
  // Soat bir marta ulangach uning manzili saqlanadi ([KEY_KEEP_ID]) va foydalanuvchi o'zi uzmaguncha ([disconnect])
  // ulanish ushlab turiladi: foreground servis jarayonni tirik saqlaydi, uzilsa o'zimiz qayta ulanamiz.
  // `init` dan oldin e'lon qilingan: init ichida ishlatiladi (pastdagi mainHandler esa hali yaratilmagan bo'ladi).
  private val prefs = appContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
  private val keepHandler = Handler(Looper.getMainLooper())
  @Volatile private var reconnectAttempt = 0
  private val reconnectRunnable = Runnable { tryReconnect() }

  // Telefonda Bluetooth o'chirilsa SDK uzilishni kech yoki umuman bildirmasligi mumkin: holatni o'zimiz kuzatamiz.
  private val bluetoothReceiver = object : BroadcastReceiver() {
    override fun onReceive(context: Context?, intent: Intent?) {
      if (intent?.action != BluetoothAdapter.ACTION_STATE_CHANGED) return
      when (intent.getIntExtra(BluetoothAdapter.EXTRA_STATE, BluetoothAdapter.ERROR)) {
        BluetoothAdapter.STATE_TURNING_OFF, BluetoothAdapter.STATE_OFF -> onBluetoothOff()
        BluetoothAdapter.STATE_ON -> {
          emitEvent("bluetooth", mapOf("on" to true))
          // Bluetooth qayta yoqildi: saqlangan soatga darhol qayta ulanamiz.
          if (keepAliveId() != null) {
            reconnectAttempt = 0
            scheduleReconnect(immediate = true)
          }
        }
      }
    }
  }

  init {
    synchronized(WatchController::class.java) {
      if (!sdkInitialized) {
        VPOperateManager.getInstance().init(appContext)
        sdkInitialized = true
      }
    }
    manager = VPOperateManager.getInstance()

    callBridge = CallBridge(
      appContext,
      isReady = { ready },
      showCall = { name, number ->
        ensurePhoneListener()
        manager.sendSocialMsgContent(writer("callIncoming"), ContentPhoneSetting(ESocailMsg.PHONE, name, number))
      },
      hideCall = { manager.offhookOrIdlePhone(writer("callOver")) },
      emit = { type, data -> emitData(type, *data.toList().toTypedArray()) },
    )

    val filter = IntentFilter(BluetoothAdapter.ACTION_STATE_CHANGED)
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
      appContext.registerReceiver(bluetoothReceiver, filter, Context.RECEIVER_NOT_EXPORTED)
    } else {
      appContext.registerReceiver(bluetoothReceiver, filter)
    }

    // Jarayon qayta yaratildi (ilova keshdan o'chirilgach qayta ochildi, yoki tizim servisni qayta ishga tushirdi) va
    // foydalanuvchi soatni uzmagan: servis va qayta ulanish o'zi boshlanadi.
    if (keepAliveId() != null) {
      WatchForegroundService.start(appContext)
      keepHandler.postDelayed({ scheduleReconnect(immediate = true) }, INIT_RECONNECT_DELAY_MS)
    }
    // Rutina budilnigi (jarayon qayta yaratilganda yo'qolgan bo'lishi mumkin): saqlangan jadvaldan qayta qo'yiladi.
    RoutineScheduler.schedule(appContext)
  }

  // ---------------------------------------------------------------- fonda ulanib turish

  /** Foydalanuvchi uzmagan soat (null — uzgan yoki hech qachon ulanmagan). */
  private fun keepAliveId(): String? = prefs.getString(KEY_KEEP_ID, null)

  fun hasKeepAlive(): Boolean = keepAliveId() != null

  /** Ulangach: soat eslab qolinadi, servis boshlanadi (yoki bildirishnomasi yangilanadi). */
  private fun rememberKeepAlive() {
    val id = currentId ?: return
    prefs.edit().putString(KEY_KEEP_ID, id).apply()
    reconnectAttempt = 0
    keepHandler.removeCallbacks(reconnectRunnable)
    if (WatchForegroundService.running) WatchForegroundService.refresh(appContext) else WatchForegroundService.start(appContext)
  }

  /** Foydalanuvchi uzdi: qayta ulanmaymiz, servis to'xtaydi. */
  private fun forgetKeepAlive() {
    prefs.edit().remove(KEY_KEEP_ID).apply()
    keepHandler.removeCallbacks(reconnectRunnable)
    reconnectAttempt = 0
    WatchForegroundService.stop(appContext)
  }

  /** Servis (qayta) ishga tushdi: ulanmagan bo'lsak, ulanishni boshlaymiz. */
  fun ensureKeepAliveConnection() {
    if (keepAliveId() == null || ready || connecting()) return
    scheduleReconnect(immediate = true)
  }

  private fun connecting() = lastState == "connecting" || lastState == "authenticating"

  /** Keyingi qayta ulanish urinishi: 5 s, 15 s, 1 daq, 2 daq, keyin har 5 daq. Bluetooth o'chiq bo'lsa — yoqilishini kutamiz. */
  private fun scheduleReconnect(immediate: Boolean = false) {
    if (keepAliveId() == null) return
    keepHandler.removeCallbacks(reconnectRunnable)
    WatchForegroundService.refresh(appContext)
    if (!isBluetoothEnabled()) return
    val delay = if (immediate) 0L else RECONNECT_DELAYS_MS[minOf(reconnectAttempt, RECONNECT_DELAYS_MS.size - 1)]
    reconnectAttempt += 1
    keepHandler.postDelayed(reconnectRunnable, delay)
  }

  private fun tryReconnect() {
    val id = keepAliveId() ?: return
    if (ready || connecting() || !isBluetoothEnabled()) return
    connect(id, false)
    // SDK javob bermay qolsa (soat uzoqda) urinish osilib qolmasin: vaqt tugasa tashlab, keyingisini rejalashtiramiz.
    val token = session
    keepHandler.postDelayed({
      // Faqat shu urinish hali "ulanmoqda" holatida osilib turgan bo'lsa (xato bilan tugagani o'zi qayta rejalashtirilgan).
      if (token == session && !ready && connecting() && keepAliveId() != null) {
        dropConnection()
        emitConn("disconnected", "Ulanish vaqti tugadi")
        scheduleReconnect()
      }
    }, RECONNECT_TIMEOUT_MS)
  }

  /** Ulanish urinishi xato bilan tugadi: saqlangan soat bo'lsa, keyinroq yana urinamiz. */
  private fun onConnectFailed(id: String) {
    if (keepAliveId() == id) scheduleReconnect()
  }

  /** Servis bildirishnomasi uchun holat: "connected", "bluetoothOff" yoki "reconnecting". */
  fun backgroundState(): String = when {
    ready -> "connected"
    !isBluetoothEnabled() -> "bluetoothOff"
    else -> "reconnecting"
  }

  /**
   * Servis bildirishnomasi matnlari joriy tilda (JS yuboradi, ilova yopiq bo'lganda ham ishlatish uchun saqlanadi).
   * Kalitlar: channel, connected, reconnecting, bluetoothOff, disconnect; rutinalar uchun shablonlar, `name.*`,
   * `metric.*`, `unit.*`, `every.*` va `openUrl` ([RoutineNotice], standartlari [DEFAULT_TEXTS] da).
   */
  fun setBackgroundTexts(texts: Map<String, String>) {
    val edit = prefs.edit()
    texts.forEach { (key, value) -> edit.putString("text_$key", value) }
    edit.apply()
    WatchForegroundService.refresh(appContext)
  }

  fun backgroundText(key: String): String = prefs.getString("text_$key", null) ?: (DEFAULT_TEXTS[key] ?: key)

  // ---------------------------------------------------------------- yordamchilar

  /** [reason] — JS tarjima qiladigan sabab kodi (hozircha faqat "bluetoothOff"), [message] esa faqat o'zbekcha. */
  private fun emitConn(state: String, message: String? = null, reason: String? = null) {
    lastState = state
    lastReason = reason
    emitEvent("connection", mapOf("state" to state, "id" to currentId, "message" to message, "reason" to reason))
  }

  /**
   * Joriy ulanish holati. JS qayta yuklansa (dev'da tez-tez) native qism ulanishni saqlab turadi,
   * shuning uchun JS ishga tushganda shu holatni so'rab oladi.
   */
  fun connectionSnapshot(): Map<String, Any?> =
    mapOf("state" to lastState, "id" to currentId, "message" to null, "reason" to lastReason)

  // ---------------------------------------------------------------- Bluetooth

  fun isBluetoothEnabled(): Boolean =
    appContext.getSystemService(BluetoothManager::class.java)?.adapter?.isEnabled == true

  /** Bluetooth o'chirildi: skan to'xtaydi, soat (ulangan yoki ulanayotgan) uziladi. */
  private fun onBluetoothOff() {
    if (scanning) {
      scanning = false
      try {
        manager.stopScanDevice()
      } catch (ignored: Throwable) {
        // Adapter o'chayotganda SDK xato berishi mumkin.
      }
      emitEvent("scan", mapOf("state" to "bluetoothOff"))
    }
    val active = ready || lastState == "connecting" || lastState == "authenticating"
    if (active) {
      dropConnection()
      emitConn("disconnected", "Bluetooth o'chirildi", "bluetoothOff")
    }
    emitEvent("bluetooth", mapOf("on" to false))
    // Saqlangan soat eslab qolinadi: Bluetooth qayta yoqilganda ulanamiz (bluetoothReceiver), hozircha kutamiz.
    keepHandler.removeCallbacks(reconnectRunnable)
    WatchForegroundService.refresh(appContext)
  }

  /** Ulanishni tashlaydi; kech kelgan SDK javoblari [session] tufayli hech narsa yubormaydi. */
  private fun dropConnection() {
    session += 1
    ready = false
    val id = currentId
    statusListener?.let { listener -> id?.let { manager.unregisterConnectStatusListener(it, listener) } }
    statusListener = null
    try {
      manager.disconnectWatch(writer("disconnectWatch"))
    } catch (ignored: Throwable) {
      // Bluetooth o'chiq bo'lsa SDK xato berishi mumkin: aloqa baribir yo'q.
    }
  }

  private fun emitData(type: String, vararg pairs: Pair<String, Any?>) {
    emitEvent("event", mapOf<String, Any?>("type" to type) + pairs)
  }

  private fun writer(op: String): IBleWriteResponse = object : IBleWriteResponse {
    override fun onResponse(code: Int) {
      if (code != Code.REQUEST_SUCCESS) {
        emitData("writeError", "op" to op, "code" to code, "message" to Code.toString(code))
      }
    }
  }

  private inline fun safe(op: String, block: () -> Unit) {
    try {
      block()
    } catch (t: Throwable) {
      emitData("error", "op" to op, "message" to (t.message ?: t.javaClass.simpleName))
    }
  }

  private fun requireReady(op: String): Boolean {
    if (ready) return true
    emitData("error", "op" to op, "message" to "Soat bilan aloqa tayyor emas (avval ulaning)")
    return false
  }

  // ---------------------------------------------------------------- skan

  fun startScan() = safe("startScan") {
    // Bluetooth o'chiq bo'lsa SDK skani jimgina ishlamaydi (hujjat): foydalanuvchiga aytish uchun alohida holat.
    if (!manager.isBluetoothOpened) {
      emitEvent("scan", mapOf("state" to "bluetoothOff"))
      return@safe
    }
    manager.startScanDevice(object : SearchResponse {
      override fun onSearchStarted() {
        scanning = true
        emitEvent("scan", mapOf("state" to "started"))
      }

      override fun onDeviceFounded(device: SearchResult?) {
        if (device == null) return
        emitEvent(
          "scan",
          mapOf("state" to "found", "id" to device.address, "name" to device.name, "rssi" to device.rssi),
        )
      }

      override fun onSearchStopped() {
        scanning = false
        emitEvent("scan", mapOf("state" to "stopped"))
      }

      override fun onSearchCanceled() {
        scanning = false
        emitEvent("scan", mapOf("state" to "stopped"))
      }
    })
  }

  fun stopScan() = safe("stopScan") { manager.stopScanDevice() }

  // ---------------------------------------------------------------- ulanish

  /** [confirmOnWatch] true: qo'lda ulash, soat ekranida tasdiq so'raydi. false: avto-qayta ulash. */
  fun connect(id: String, confirmOnWatch: Boolean) = safe("connect") {
    // Zaxira tekshiruv (JS avval Bluetooth'ni yoqishni so'raydi): aks holda SDK tushunarsiz kod bilan yiqiladi.
    if (!isBluetoothEnabled()) {
      currentId = id
      ready = false
      emitConn("error", "Telefonda Bluetooth o'chiq", "bluetoothOff")
      return@safe
    }
    manager.stopScanDevice()
    keepHandler.removeCallbacks(reconnectRunnable) // qo'lda ulanish yoki urinish boshlandi: rejadagisi kerak emas
    currentId = id
    ready = false
    val token = ++session
    manager.setDeviceShowConfirm(confirmOnWatch)
    emitConn("connecting")
    manager.connectDevice(
      id,
      object : IConnectResponse {
        override fun connectState(code: Int, profile: BleGattProfile?, isOadModel: Boolean) {
          if (token != session) return
          if (code == Code.REQUEST_SUCCESS) {
            emitData("log", "message" to "BLE ulandi (OAD rejimi: $isOadModel)")
          } else {
            emitConn("error", "Ulanib bo'lmadi: ${Code.toString(code)}")
            onConnectFailed(id)
          }
        }
      },
      object : INotifyResponse {
        override fun notifyState(state: Int) {
          if (token != session) return
          if (state == Code.REQUEST_SUCCESS) {
            authenticate(token)
          } else {
            emitConn("error", "Aloqa kanali ochilmadi: ${Code.toString(state)}")
            onConnectFailed(id)
          }
        }
      },
    )
  }

  private fun authenticate(token: Int) = safe("confirmDevicePwd") {
    emitConn("authenticating")
    socialStates.clear() // bildirishnoma kalitlari shu ulanishda soatdan yangidan keladi
    manager.confirmDevicePwd(
      writer("confirmDevicePwd"),
      object : IPwdDataListener {
        override fun onPwdDataChange(data: PwdData?) {
          if (token != session) return
          val status = data?.getmStatus()
          emitData(
            "pwd",
            "status" to status?.name,
            "deviceVersion" to data?.deviceVersion,
            "deviceTestVersion" to data?.deviceTestVersion,
            "deviceNumber" to data?.deviceNumber,
          )
          when (status) {
            EPwdStatus.CHECK_SUCCESS, EPwdStatus.CHECK_AND_TIME_SUCCESS -> markReady()
            EPwdStatus.CHECK_FAIL -> {
              emitConn("error", "Soat paroli noto'g'ri (standart: 0000)")
              disconnect()
            }
            else -> Unit
          }
        }

        override fun onConnectionConfirmTimeout() {
          if (token != session) return
          emitConn("error", "Soat ekranida tasdiqlash vaqti tugadi")
          disconnect()
        }
      },
      object : IDeviceFuctionDataListener {
        override fun onFunctionSupportDataChange(data: FunctionDeviceSupportData?) {
          // Soat necha kunlik kunlik (5 daqiqalik) ma'lumot saqlaydi: readDailyData shundan foydalanadi.
          data?.wathcDay?.let { if (it > 0) watchDays = it }
          // Shakar (qon glyukozasi): o'lchov, bitta qiymatli va ko'p nuqtali kalibrlash imkoniyatlari.
          emitData(
            "features",
            "bloodGlucose" to data?.bloodGlucose?.name,
            "bloodGlucoseAdjusting" to data?.bloodGlucoseAdjusting?.name,
            "bloodGlucoseMultipleAdjusting" to data?.bloodGlucoseMultipleAdjusting?.name,
            "bloodComponent" to data?.bloodComponent?.name,
            "precisionSleep" to data?.precisionSleep?.name,
          )
        }

        override fun onDeviceFunctionPackage1Report(data: DeviceFunctionPackage1?) {
          emitData(
            "features",
            "bloodPressure" to data?.bloodPressure?.name,
            "heartRateDetect" to data?.heartRateDetect?.name,
          )
        }

        override fun onDeviceFunctionPackage2Report(data: DeviceFunctionPackage2?) {
          // Yostiqchali bosim buyrug'i shu imkoniyatga bog'liq (startCuffBp izohiga qarang).
          emitData(
            "features",
            "sportModel" to data?.sportModelFunction?.name,
            "precisionSleep" to data?.precisionSleepFunction?.name,
          )
        }

        override fun onDeviceFunctionPackage3Report(data: DeviceFunctionPackage3?) {
          emitData(
            "features",
            "temperature" to data?.temperatureFunction?.name,
            "bloodGlucose" to data?.bloodGlucose?.name,
          )
        }

        override fun onDeviceFunctionPackage4Report(data: DeviceFunctionPackage4?) {
          emitData(
            "features",
            "autoMeasure" to data?.autoMeasure?.name,
            "bloodComponent" to data?.bloodComponent?.name,
          )
        }

        override fun onDeviceFunctionPackage5Report(data: DeviceFunctionPackage5?) {
          emitData("features", "textImagePush" to data?.textImagePush?.name)
        }
      },
      socialListener(),
      DEFAULT_PASSWORD,
      true,
    )
  }

  private fun markReady() {
    if (ready) return
    readyAt = SystemClock.elapsedRealtime()
    ready = true
    jlAuthed = false // yangi ulanish: Jieli autentifikatsiyasi qaytadan
    phoneListenerSet = false // qo'ng'iroq tugmalari tinglovchisi ham qaytadan o'rnatiladi
    dialServerInfo = null
    registerStatusListener()
    if (callBridge.enabled) ensurePhoneListener()
    emitConn("ready")
    rememberKeepAlive()
    callAudioSynced = false
    mediaOffSent = false
    mainHandler.postDelayed({ syncCallAudio() }, BT_MEDIA_DELAY_MS)
  }

  private fun registerStatusListener() {
    val id = currentId ?: return
    statusListener?.let { manager.unregisterConnectStatusListener(id, it) }
    val listener = object : IABleConnectStatusListener() {
      override fun onConnectStatusChanged(mac: String?, status: Int) {
        if (status == Constants.STATUS_DISCONNECTED) {
          ready = false
          // SDK uzilishni Bluetooth o'chishi haqidagi xabardan oldin bildirishi mumkin: sababni shu yerda ham aniqlaymiz.
          if (isBluetoothEnabled()) {
            emitConn("disconnected", "Soat bilan aloqa uzildi")
          } else {
            emitConn("disconnected", "Bluetooth o'chirildi", "bluetoothOff")
          }
          // Foydalanuvchi uzmagan (soat uzoqlashdi, zaryadi tugadi ...): o'zimiz qayta ulanamiz.
          scheduleReconnect()
        }
      }
    }
    statusListener = listener
    manager.registerConnectStatusListener(id, listener)
  }

  /**
   * Foydalanuvchi uzdi (ilovadagi "Uzish", "Bekor qilish", servis bildirishnomasidagi "Uzish") yoki parol xato: soat
   * unutiladi, qayta ulanmaymiz va servis to'xtaydi. Keyingi ulanish faqat foydalanuvchi "Ulash"ni bosganda.
   */
  fun disconnect() = safe("disconnect") {
    forgetKeepAlive()
    dropConnection()
    emitConn("disconnected")
  }

  /**
   * "Hamma soatlarni uzish": o'z ulanishimiz, keyin telefonga BLE (GATT) orqali ulangan har bir qurilma. Har biriga
   * qisqa ulanib, darhol uzamiz: aloqani boshqa ilova (masalan soatning rasmiy ilovasi) ushlab turmagan bo'lsa,
   * tizim uni yopadi (oldingi sessiyadan osilib qolgan aloqa ham). Boshqa ilova ushlab turgan aloqani va klassik
   * Bluetooth juftlashuvini (qo'ng'iroq uchun) oddiy ilova uza olmaydi: ular "left" ro'yxatida qaytadi, foydalanuvchi
   * Bluetooth sozlamalaridan uzadi.
   * Natija: "event" {type: "disconnectAll", found, left: [nomi yoki manzili]}.
   */
  @SuppressLint("MissingPermission")
  fun disconnectAll() = safe("disconnectAll") {
    if (scanning) {
      scanning = false
      try {
        manager.stopScanDevice()
      } catch (ignored: Throwable) {
        // Skan allaqachon to'xtagan.
      }
      emitEvent("scan", mapOf("state" to "stopped"))
    }
    forgetKeepAlive()
    dropConnection()
    emitConn("disconnected")

    val found = connectedGattDevices()
    val gatts = found.mapNotNull { device ->
      try {
        device.connectGatt(
          appContext,
          false,
          object : BluetoothGattCallback() {
            override fun onConnectionStateChange(gatt: BluetoothGatt, status: Int, newState: Int) {
              if (newState == BluetoothProfile.STATE_CONNECTED) gatt.disconnect()
            }
          },
        )
      } catch (ignored: Throwable) {
        null
      }
    }
    // Tizim aloqani yopishi uchun vaqt beramiz, keyin hammasini yopib, qolganlarini aytamiz.
    mainHandler.postDelayed({
      gatts.forEach { gatt ->
        try {
          gatt.disconnect()
          gatt.close()
        } catch (ignored: Throwable) {
          // Allaqachon yopilgan.
        }
      }
      val left = connectedGattDevices().map { device ->
        val name = try { device.name } catch (ignored: SecurityException) { null }
        name ?: device.address
      }
      emitData("disconnectAll", "found" to found.size, "left" to left)
    }, DISCONNECT_ALL_WAIT_MS)
  }

  /** Telefonga hozir BLE (GATT) orqali ulangan qurilmalar (har qanday ilova ulagan). Ruxsat bo'lmasa — bo'sh. */
  @SuppressLint("MissingPermission")
  private fun connectedGattDevices(): List<BluetoothDevice> =
    try {
      appContext.getSystemService(BluetoothManager::class.java)?.getConnectedDevices(BluetoothProfile.GATT).orEmpty()
    } catch (ignored: SecurityException) {
      emptyList() // BLUETOOTH_CONNECT ruxsati yo'q
    }

  // ---------------------------------------------------------------- o'qishlar

  fun readBattery() = safe("readBattery") {
    if (!requireReady("readBattery")) return@safe
    manager.readBattery(
      writer("readBattery"),
      object : IBatteryDataListener {
        override fun onDataChange(data: BatteryData?) {
          if (data == null) return
          emitData(
            "battery",
            "level" to data.batteryLevel,
            "percent" to data.batteryPercent,
            "isPercent" to data.isPercent,
            "isLow" to data.isLowBattery,
            "state" to data.state,
          )
        }
      },
    )
  }

  fun startHeart() = safe("startHeart") {
    if (!requireReady("startHeart")) return@safe
    manager.startDetectHeart(
      writer("startDetectHeart"),
      object : IHeartDataListener {
        override fun onDataChange(data: HeartData?) {
          if (data == null) return
          emitData("heart", "status" to data.heartStatus?.name, "value" to data.data)
        }
      },
    )
  }

  // To'xtatish buyruqlari ulanish uzilganda jim o'tadi: JS bekor qilish/xatodan keyin ham chaqiradi.
  fun stopHeart() = safe("stopHeart") {
    if (!ready) return@safe
    manager.stopDetectHeart(writer("stopDetectHeart"))
  }

  /** Qondagi kislorod (SpO2): soat to'xtatilmaguncha qiymatlarni oqim bilan yuboradi. */
  fun startSpo2() = safe("startSpo2") {
    if (!requireReady("startSpo2")) return@safe
    val listener = object : ISpo2hDataListener {
      override fun onSpO2HADataChange(data: Spo2hData?) {
        if (data == null) return
        emitData(
          "spo2",
          "value" to data.value,
          "rate" to data.rateValue,
          "deviceState" to data.deviceState?.name,
          "checking" to data.isChecking,
          "progress" to data.checkingProgress,
        )
      }
    }
    spo2Listener = listener
    manager.startDetectSPO2H(writer("startDetectSPO2H"), listener)
  }

  fun stopSpo2() = safe("stopSpo2") {
    if (!ready) return@safe
    manager.stopDetectSPO2H(writer("stopDetectSPO2H"), spo2Listener)
  }

  /** Tana harorati: soat o'zi yakunlaydi, jarayonni `progress` bilan bildiradi. */
  fun startTemp() = safe("startTemp") {
    if (!requireReady("startTemp")) return@safe
    manager.startDetectTempture(
      writer("startDetectTempture"),
      object : ITemptureDetectDataListener {
        override fun onDataChange(data: TemptureDetectData?) {
          if (data == null) return
          emitData(
            "temp",
            "temp" to data.tempture,
            "base" to data.temptureBase,
            "progress" to data.progress,
            "deviceState" to data.deviceState,
            "oprate" to data.oprate,
          )
        }
      },
    )
  }

  /**
   * EKG: odam boshqa qo'lining barmog'ini soatning metall qismiga (elektrodga) tegizib turadi. Holat soniyada bir
   * keladi ("ecg": dataType, wear, hr1/hr2, hrv, qtc, br2, progress), natija oxirida ("ecg" dataType 2/4 yoki
   * "ecgResult"). To'lqin har paketda keladi; hozircha chizilmaydi, faqat signal borligi uchun nuqtalar soni.
   */
  fun startEcg() = safe("startEcg") {
    if (!requireReady("startEcg")) return@safe
    ecgType = 0 // har o'lchovda holat paketidan qayta olinadi
    manager.startDetectECG(
      writer("startDetectECG"),
      true,
      object : IECGDetectListener {
        override fun onEcgDetectInfoChange(info: EcgDetectInfo?) {
          if (info == null) return
          emitData("ecgInfo", "frequency" to info.frequency, "drawFrequency" to info.drawFrequency)
        }

        override fun onEcgDetectStateChange(state: EcgDetectState?) {
          if (state == null) return
          if (state.ecgType > 0) ecgType = state.ecgType
          emitData(
            "ecg",
            "dataType" to state.dataType,
            "deviceState" to state.deviceState?.name,
            "wear" to state.wear,
            "hr1" to state.hr1,
            "hr2" to state.hr2,
            "hrv" to state.hrv,
            "br1" to state.br1,
            "br2" to state.br2,
            "qtc" to state.qtc,
            "progress" to state.progress,
            "ecgType" to state.ecgType,
          )
        }

        override fun onEcgDetectResultChange(result: EcgDetectResult?) {
          if (result == null) return
          emitData(
            "ecgResult",
            "success" to result.isSuccess,
            "hr" to result.aveHeart,
            "hrv" to result.aveHrv,
            "qtc" to result.aveQT,
            "br" to result.aveResRate,
            "duration" to result.duration,
          )
        }

        override fun onEcgDetectDiagnosisChange(diagnosis: EcgDiagnosis?) {
          if (diagnosis == null) return
          emitData(
            "ecgResult",
            "success" to diagnosis.isSuccess,
            "hr" to diagnosis.heartRate,
            "hrv" to diagnosis.hrv,
            "qtc" to diagnosis.qtTime,
            "br" to diagnosis.respRate,
            "duration" to diagnosis.duration,
          )
        }

        override fun onEcgADCChange(data: IntArray?, power: IntArray?) {
          if (data == null) return
          // Xom ADC -> mV: SDK'ning EcgUtil'i (vendor demo EcgHeartRealthView kabi). Formula soat turiga (ecgType) bog'liq,
          // noto'g'ri tur 0 qaytaradi, shuning uchun tur holat paketidan, bo'lmasa SDK saqlagan qurilma sozlamasidan.
          // Kuchaytirish doim 20: ikkinchi massiv (`power`) SDK hujjatiga ko'ra charchoq ma'lumoti, kuchaytirish emas,
          // vendor demo ham amalda doim 20 beradi. (Avval power[i] ishlatilgani paket boshidagi nuqtalarni buzardi.)
          // Int.MAX_VALUE — yaroqsiz nuqta (SDK hujjati), tashlanadi.
          val type = if (ecgType > 0) ecgType else VpSpGetUtil.getVpSpVariInstance(appContext).getECGType()
          val mv = ArrayList<Double>(data.size)
          val adcs = ArrayList<Int>(data.size)
          for (adc in data) {
            if (adc == Int.MAX_VALUE) continue
            val value = EcgUtil.convertToMvWithValue(adc, type, false, ECG_GAIN)
            mv.add(Math.round(value * 1000.0) / 1000.0)
            adcs.add(adc)
          }
          // `adc` — o'girishdan oldingi xom qiymatlar: diagnostika uchun (EKG "to'rtburchak" bo'lib chiqishi — mV ga
          // o'girish formulasi yoki soat turi noto'g'ri bo'lsa shunday bo'ladi; xom qiymatdan to'g'ri formulani topamiz).
          emitData(
            "ecgWave",
            "n" to mv.size,
            "mv" to mv,
            "adc" to adcs,
            "ecgType" to type,
            "powerSize" to (power?.size ?: 0),
          )
        }
      },
    )
  }

  fun stopEcg() = safe("stopEcg") {
    if (!ready) return@safe
    manager.stopDetectECG(writer("stopDetectECG"), true, null) // vendor demo ham listener o'rniga null beradi
  }

  fun stopTemp() = safe("stopTemp") {
    if (!ready) return@safe
    manager.stopDetectTempture(writer("stopDetectTempture"), null) // hujjat: listener o'rniga null berish mumkin
  }

  /**
   * Shakar (qon glyukozasi), optik, taxminiy. Soat jarayonni `progress` (0..100) bilan bildiradi, qiymat (mmol/l —
   * SDK xom sonni 100 ga bo'ladi) va xavf darajasi oxirida keladi. Holat xatolari: NONSUPPORT, LOW_POWER, BUSY,
   * WEARING_ERROR. Kalibrlash (setBloodGlucoseAdjustingData) hozircha ishlatilmaydi.
   * Supported flag: [VpSpGetUtil.isSupportBloodGlucoseDetect] (ulanishdan keyin SDK saqlaydi).
   */
  fun startGlucose() = safe("startGlucose") {
    if (!requireReady("startGlucose")) return@safe
    val listener = object : AbsGlucoseListener() {
      override fun onDetectError(opt: Int, status: EBloodGlucoseStatus?) {
        emitData("glucoseError", "status" to status?.name, "opt" to opt)
      }

      override fun onBloodGlucoseDetect(progress: Int, bloodGlucose: Float, level: EBloodGlucoseRiskLevel?) {
        emitData(
          "glucose",
          "progress" to progress,
          "value" to Math.round(bloodGlucose * 100.0) / 100.0,
          "risk" to level?.name,
        )
      }

      override fun onBloodGlucoseStopDetect() {
        emitData("glucoseStop")
      }
    }
    glucoseListener = listener
    emitData(
      "glucoseSupport",
      "detect" to VpSpGetUtil.getVpSpVariInstance(appContext).isSupportBloodGlucoseDetect,
      "any" to VpSpGetUtil.getVpSpVariInstance(appContext).isSupportBloodGlucose,
    )
    manager.startBloodGlucoseDetect(writer("startBloodGlucoseDetect"), listener)
  }

  fun stopGlucose() = safe("stopGlucose") {
    if (!ready) return@safe
    // SDK to'xtatish javobini ham shu listener orqali beradi: start'dagi listener qayta beriladi.
    val listener = glucoseListener ?: object : AbsGlucoseListener() {}
    manager.stopBloodGlucoseDetect(writer("stopBloodGlucoseDetect"), listener)
  }

  /**
   * Qon tahlili (lipidlar va siydik kislotasi), optik, taxminiy. `false` — Normal rejim (Personal = kalibrlash, keyinroq).
   * SDK: qurilmada funksiya yo'q bo'lsa (`isSupportBloodComponent`) buyruqni jimgina yubormaydi, shuning uchun o'zimiz
   * tekshirib "UNSUPPORTED" xatosini beramiz. Qiymatlar SDK ichida: siydik kislotasi /10 (µmol/l), qolganlari /100 (mmol/l).
   * Hodisalar: "blood" (progress + joriy qiymatlar), "bloodDone" (yakuniy), "bloodError" {state}, "bloodStop".
   */
  fun startBloodComponent() = safe("startBloodComponent") {
    if (!requireReady("startBloodComponent")) return@safe
    if (!VpSpGetUtil.getVpSpVariInstance(appContext).isSupportBloodComponent) {
      emitData("bloodError", "state" to "UNSUPPORTED")
      return@safe
    }
    manager.startDetectBloodComponent(
      bleWriter("startDetectBloodComponent"),
      false,
      object : IBloodComponentDetectListener {
        override fun onDetectFailed(errorState: EBloodComponentDetectState) {
          emitData("bloodError", "state" to errorState.name)
        }

        override fun onDetecting(progress: Int, bloodComponent: BloodComponent) {
          emitData("blood", "progress" to progress, *bloodParts(bloodComponent))
        }

        override fun onDetectStop() {
          emitData("bloodStop")
        }

        override fun onDetectComplete(bloodComponent: BloodComponent) {
          emitData("bloodDone", *bloodParts(bloodComponent))
        }
      },
    )
  }

  fun stopBloodComponent() = safe("stopBloodComponent") {
    if (!ready) return@safe
    manager.stopDetectBloodComponent(bleWriter("stopDetectBloodComponent"))
  }

  private fun bloodParts(b: BloodComponent): Array<Pair<String, Any?>> {
    val r = { v: Float -> Math.round(v * 100.0) / 100.0 }
    return arrayOf(
      "uricAcid" to r(b.uricAcid),
      "tcho" to r(b.tCHO),
      "tag" to r(b.tAG),
      "hdl" to r(b.hDL),
      "ldl" to r(b.lDL),
    )
  }

  // ---------------------------------------------------------------- HRV, stress, MET, tana tarkibi
  //
  // To'rttasida bir xil sxema (SDK hujjati, "HRV function" / "Pressure (Stress) Function" / "MET Feature" /
  // "Body composition function"): "<tur>" — jarayon (progress, joriy qiymat), "<tur>Done" — yakuniy natija,
  // "<tur>Error" {state} — SDK holat nomi yoki "UNSUPPORTED", "<tur>Stop" — o'lchov to'xtadi.
  // Qo'llab-quvvatlash SDK bayrog'i bilan oldindan tekshiriladi: funksiya bo'lmasa SDK jim qolishi mumkin.
  // Listener interfeyslari Kotlin'da, parametrlari non-null (AAR bayt-kodi bilan tekshirilgan).

  private var hrvListener: IHrvDetectListener? = null

  /** HRV (ms). Soat qiymatlarni o'lchov davomida yuboradi, yakunda "hrvStop". */
  fun startHrv() = safe("startHrv") {
    if (!requireReady("startHrv")) return@safe
    val sp = VpSpGetUtil.getVpSpVariInstance(appContext)
    if (!sp.isSupportHRV() || !sp.isSupportHrvAppDetect()) {
      emitData("hrvError", "state" to "UNSUPPORTED")
      return@safe
    }
    val listener = object : IHrvDetectListener {
      override fun onHrvDetect(hrv: Int) {
        emitData("hrv", "value" to hrv)
      }

      override fun onDetectFailed(detectState: HrvDetectState) {
        emitData("hrvError", "state" to detectState.name)
      }

      override fun onDetectStop() {
        emitData("hrvStop")
      }
    }
    hrvListener = listener
    manager.startDetectHrv(bleWriter("startDetectHrv"), listener)
  }

  fun stopHrv() = safe("stopHrv") {
    if (!ready) return@safe
    val listener = hrvListener ?: return@safe
    manager.stopDetectHrv(bleWriter("stopDetectHrv"), listener)
  }

  /** Stress (SDK'da "pressure"): 0..100. Natija "stressDone" {value}. */
  fun startStress() = safe("startStress") {
    if (!requireReady("startStress")) return@safe
    if (!VpSpGetUtil.getVpSpVariInstance(appContext).isSupportStress()) {
      emitData("stressError", "state" to "UNSUPPORTED")
      return@safe
    }
    manager.startDetectPressure(
      bleWriter("startDetectPressure"),
      object : IPressureDetectListener {
        override fun onDetecting(progress: Int) {
          emitData("stress", "progress" to progress)
        }

        override fun onDetectSuccess(pressure: Int) {
          emitData("stressDone", "value" to pressure)
        }

        override fun onDetectFailed(detectState: PressureDetectState) {
          emitData("stressError", "state" to detectState.name)
        }

        override fun onDetectStop() {
          emitData("stressStop")
        }
      },
    )
  }

  fun stopStress() = safe("stopStress") {
    if (!ready) return@safe
    manager.stopDetectPressure(bleWriter("stopDetectPressure"))
  }

  /** MET: "met" {progress, value}; progress 100 da qiymat yakuniy. */
  fun startMet() = safe("startMet") {
    if (!requireReady("startMet")) return@safe
    val sp = VpSpGetUtil.getVpSpVariInstance(appContext)
    if (!sp.isSupportMet() || !sp.isSupportMetAppDetect()) {
      emitData("metError", "state" to "UNSUPPORTED")
      return@safe
    }
    manager.startDetectMet(
      bleWriter("startDetectMet"),
      object : IMetDetectListener {
        override fun onMetDetect(progress: Int, met: Float) {
          emitData("met", "progress" to progress, "value" to Math.round(met * 10.0) / 10.0)
        }

        override fun onDetectFailed(detectState: MetDetectState) {
          emitData("metError", "state" to detectState.name)
        }

        override fun onDetectStop() {
          emitData("metStop")
        }
      },
    )
  }

  fun stopMet() = safe("stopMet") {
    if (!ready) return@safe
    manager.stopDetectMet(bleWriter("stopDetectMet"))
  }

  /**
   * Tana tarkibi (elektrod orqali, EKG kabi barmoq soatning metall qismiga tegib turadi). "body" {progress, lead}:
   * lead 0 — barmoq tegib turibdi, 1 — ko'tarildi (SDK: 4 marta ketma-ket ko'tarilsa ilova o'lchovni to'xtatadi).
   */
  fun startBodyComp() = safe("startBodyComp") {
    if (!requireReady("startBodyComp")) return@safe
    if (!VpSpGetUtil.getVpSpVariInstance(appContext).isSupportBodyComponent()) {
      emitData("bodyError", "state" to "UNSUPPORTED")
      return@safe
    }
    manager.startDetectBodyComponent(
      bleWriter("startDetectBodyComponent"),
      object : IBodyComponentDetectListener {
        override fun onDetecting(progress: Int, leadState: Int) {
          emitData("body", "progress" to progress, "lead" to leadState)
        }

        override fun onDetectSuccess(bodyComponent: BodyComponent) {
          emitData("bodyDone", *bodyParts(bodyComponent))
        }

        override fun onDetectFailed(detectState: DetectState) {
          emitData("bodyError", "state" to detectState.name)
        }

        override fun onDetectStop() {
          emitData("bodyStop")
        }
      },
    )
  }

  fun stopBodyComp() = safe("stopBodyComp") {
    if (!ready) return@safe
    manager.stopDetectBodyComponent(bleWriter("stopDetectBodyComponent"))
  }

  /**
   * BodyComponent'ning 14 ta qiymati. Birliklar maydon nomlari bo'yicha (SDK hujjatida yozilmagan): fatKg, ffmKg,
   * waterKg, proteinKg — kg; subFatPct, skeletalPct, proteinPct — %. JS (shared/watch/measure.ts) oraliqni tekshiradi.
   */
  private fun bodyParts(b: BodyComponent): Array<Pair<String, Any?>> {
    val r = { v: Float -> Math.round(v * 10.0) / 10.0 }
    return arrayOf(
      "bmi" to r(b.BMI),
      "fatPct" to r(b.bodyFatRate),
      "fatKg" to r(b.fatRate),
      "ffmKg" to r(b.FFM),
      "musclePct" to r(b.muscleRate),
      "muscleKg" to r(b.muscleMass),
      "subFatPct" to r(b.subcutaneousFat),
      "waterPct" to r(b.bodyWater),
      "waterKg" to r(b.waterContent),
      "skeletalPct" to r(b.skeletalMuscleRate),
      "boneKg" to r(b.boneMass),
      "proteinPct" to r(b.proteinProportion),
      "proteinKg" to r(b.proteinMass),
      "bmr" to r(b.basalMetabolicRate),
    )
  }

  /**
   * Soatning o'zida o'lchangan tana tarkibi natijalari. Hodisa "bodyHistory" `{records: [{at: {y, mo, d, h, mi},
   * id, ...bodyParts}]}`; qo'llanmasa `{unsupported: true}`. Tinglovchi Proxy orqali: SDK interfeysi Kotlin'da
   * (List yoki MutableList ekanini bilmaymiz), Proxy ikkalasida ham kompilyatsiya bo'ladi.
   */
  fun readBodyHistory() = safe("readBodyHistory") {
    if (!requireReady("readBodyHistory")) return@safe
    if (!VpSpGetUtil.getVpSpVariInstance(appContext).isSupportBodyComponent()) {
      emitData("bodyHistory", "unsupported" to true)
      return@safe
    }
    val iface = IBodyComponentReadDataListener::class.java
    val listener = java.lang.reflect.Proxy.newProxyInstance(iface.classLoader, arrayOf(iface)) { proxy, method, args ->
      when (method.name) {
        "readBodyComponentDataFinish" -> {
          val list = (args?.getOrNull(0) as? List<*>).orEmpty().filterIsInstance<BodyComponent>()
          emitData(
            "bodyHistory",
            "records" to list.map { b -> mapOf<String, Any?>("at" to timeMap(b.timeBean), "id" to b.id, *bodyParts(b)) },
          )
          null
        }
        "hashCode" -> System.identityHashCode(proxy)
        "equals" -> proxy === args?.getOrNull(0)
        "toString" -> "BodyHistoryListener"
        else -> null
      }
    } as IBodyComponentReadDataListener
    manager.readBodyComponentData(bleWriter("readBodyComponentData"), listener)
  }

  /** Ba'zi SDK metodlari (qon tahlili) inuker kutubxonasining `BleWriteResponse` ini kutadi. */
  private fun bleWriter(op: String): BleWriteResponse = BleWriteResponse { code ->
    if (code != Code.REQUEST_SUCCESS) {
      emitData("writeError", "op" to op, "code" to code, "message" to Code.toString(code))
    }
  }

  /** IBloodGlucoseChangeListener'ning kalibrlash metodlari bizga kerak emas: bo'sh. */
  private abstract class AbsGlucoseListener : IBloodGlucoseChangeListener {
    override fun onDetectError(opt: Int, status: EBloodGlucoseStatus?) = Unit
    override fun onBloodGlucoseDetect(progress: Int, bloodGlucose: Float, level: EBloodGlucoseRiskLevel?) = Unit
    override fun onBloodGlucoseStopDetect() = Unit
    override fun onBloodGlucoseAdjustingSettingSuccess(isOpen: Boolean, adjustingValue: Float) = Unit
    override fun onBloodGlucoseAdjustingSettingFailed() = Unit
    override fun onBloodGlucoseAdjustingReadSuccess(isOpen: Boolean, adjustingValue: Float) = Unit
    override fun onBloodGlucoseAdjustingReadFailed() = Unit
    override fun onBGMultipleAdjustingReadSuccess(isOpen: Boolean, breakfast: MealInfo?, lunch: MealInfo?, dinner: MealInfo?) = Unit
    override fun onBGMultipleAdjustingReadFailed() = Unit
    override fun onBGMultipleAdjustingSettingSuccess() = Unit
    override fun onBGMultipleAdjustingSettingFailed() = Unit
  }

  /** Havo yostiqchali bosim. `startDetectCuffBP` rasmiy hujjatda yo'q, faqat AAR ichida bor. */
  fun startCuffBp(rawFlag: Boolean) = safe("startCuffBp") {
    if (!requireReady("startCuffBp")) return@safe
    // AAR bytecode'i (VPOperateManager.startDetectCuffBP): `FunctionCheckUtil.checkSportModel()` false bo'lsa
    // buyruq yuborilmaydi va callback ham kelmaydi. Jim kutib qolmaslik uchun oldindan aniq xabar beramiz.
    if (!VpSpGetUtil.getVpSpVariInstance(appContext).isSupportSportModel) {
      emitData("cuffBp", "unsupported" to true)
      return@safe
    }
    manager.startDetectCuffBP(
      writer("startDetectCuffBP"),
      rawFlag,
      object : ICuffBPDetectDataListener {
        override fun onCuffDataChange(flag: Boolean, data: VPCuffBPTestData?) {
          if (data == null) return
          emitData(
            "cuffBp",
            "flag" to flag,
            "sbp" to data.sbpValue,
            "dbp" to data.dbpValue,
            "status" to data.status?.name,
            "heart" to data.heartValue,
            "pressure" to data.pressureValue,
            "rate" to data.rate,
          )
        }
      },
    )
  }

  fun stopCuffBp() = safe("stopCuffBp") {
    if (!ready) return@safe
    manager.stopDetectCuffBP(writer("stopDetectCuffBP"))
  }

  /**
   * Soatning o'zida o'lchangan qon bosimi yozuvlarini o'qiydi. Bu SDK hujjatida yozilgan rasmiy yo'l
   * ("Reading Device Manual Measurement Data", faqat nasosli bosimi bor soatlar uchun); ilovadan nasosni
   * boshlash esa hujjatlashtirilmagan. [sinceSec]: shu vaqtdan (soniya, epoch) yangi yozuvlar.
   * Natija "manualBp" hodisasi bilan keladi: `records`, keyin `complete` yoki `failed`.
   */
  fun readManualBp(sinceSec: Int) = safe("readManualBp") {
    if (!requireReady("readManualBp")) return@safe
    val types = listOf(DeviceManualDataType.BLOOD_PRESSURE)
    manager.readDeviceManualData(
      writer("readDeviceManualData"),
      sinceSec.toLong(),
      types,
      types,
      object : IDeviceManualDetectDataListener {
        override fun onBloodPressureDataChange(list: MutableList<BloodPressureManualData>?) {
          val records = (list ?: emptyList()).map { d ->
            mapOf<String, Any?>(
              "at" to d.timeStamp,
              "sys" to d.systolic,
              "dia" to d.diastolic,
              "hr" to d.heartRate,
              "mode" to d.measurementMode,
              "version" to d.version,
              "status" to d.testStatus,
              "credibility" to d.resultCredibility,
            )
          }
          emitData("manualBp", "records" to records)
        }

        override fun onHeartRateDataChange(list: MutableList<HeartRateManualData>?) = Unit
        override fun onBloodGlucoseDataChange(list: MutableList<BloodGlucoseManualData>?) = Unit
        override fun onPressureManualDataChange(list: MutableList<PressureManualData>?) = Unit
        override fun onBloodOxygenDataChange(list: MutableList<BloodOxygenManualData>?) = Unit
        override fun onBodyTemperatureDataChange(list: MutableList<BodyTemperatureManualData>?) = Unit
        override fun onMetoManualDataChange(list: MutableList<MetoManualData>?) = Unit
        override fun onHrvManualDataChange(list: MutableList<HrvManualData>?) = Unit
        override fun onBloodComponentManualDataChange(list: MutableList<BloodComponentManualData>?) = Unit
        override fun onMiniCheckupManualDataChange(list: MutableList<MiniCheckupManualData>?) = Unit
        override fun onEmotionManualDataChange(list: MutableList<EmotionManualData>?) = Unit
        override fun onFatigueManualDataChange(list: MutableList<FatigueManualData>?) = Unit
        override fun onSkinConductanceManualDataChange(list: MutableList<SkinConductanceManualData>?) = Unit

        override fun onReadProgress(progress: Float) = Unit

        override fun onReadComplete() {
          emitData("manualBp", "complete" to true)
        }

        override fun onReadFail() {
          emitData("manualBp", "failed" to true)
        }
      },
    )
  }

  /**
   * History sinxroni: soatning o'zida (yoki ilovadan) o'lchanib soat xotirasida qolgan yozuvlar, bir necha tur birga.
   * [kinds]: "bp", "hr", "spo2", "temp", "glucose", "blood". [sinceSec]: shu vaqtdan (soniya, epoch) yangilari.
   * Qiymatlarni SDK o'zi birlikka o'giradi (shakar va lipidlar /100, siydik kislotasi /10 — AAR bytecode'i, vp_aa).
   * Natija "manualData" hodisasi bilan keladi: har tur uchun `{kind, records}`, oxirida `complete` yoki `failed`.
   */
  fun readManualData(sinceSec: Int, kinds: List<String>) = safe("readManualData") {
    if (!requireReady("readManualData")) return@safe
    val types = kinds.mapNotNull { MANUAL_TYPES[it] }.distinct()
    if (types.isEmpty()) {
      emitData("manualData", "complete" to true)
      return@safe
    }
    val emit = { kind: String, records: List<Map<String, Any?>> -> emitData("manualData", "kind" to kind, "records" to records) }
    manager.readDeviceManualData(
      writer("readDeviceManualData"),
      sinceSec.toLong(),
      types,
      types,
      object : IDeviceManualDetectDataListener {
        override fun onBloodPressureDataChange(list: MutableList<BloodPressureManualData>?) = emit(
          "bp",
          (list ?: emptyList()).map { d ->
            mapOf("at" to d.timeStamp, "sys" to d.systolic, "dia" to d.diastolic, "hr" to d.heartRate, "mode" to d.measurementMode)
          },
        )

        override fun onHeartRateDataChange(list: MutableList<HeartRateManualData>?) = emit(
          "hr",
          (list ?: emptyList()).map { d -> mapOf("at" to d.timeStamp, "values" to (d.rate?.toList() ?: emptyList())) },
        )

        override fun onBloodOxygenDataChange(list: MutableList<BloodOxygenManualData>?) = emit(
          "spo2",
          (list ?: emptyList()).map { d -> mapOf("at" to d.timeStamp, "values" to (d.oxygen?.toList() ?: emptyList())) },
        )

        override fun onBodyTemperatureDataChange(list: MutableList<BodyTemperatureManualData>?) = emit(
          "temp",
          (list ?: emptyList()).map { d -> mapOf("at" to d.timeStamp, "value" to d.temperature.toDouble()) },
        )

        override fun onBloodGlucoseDataChange(list: MutableList<BloodGlucoseManualData>?) = emit(
          "glucose",
          (list ?: emptyList()).map { d ->
            mapOf("at" to d.timeStamp, "value" to d.bloodGlucoseValue.toDouble(), "risk" to d.risk?.name)
          },
        )

        override fun onBloodComponentManualDataChange(list: MutableList<BloodComponentManualData>?) = emit(
          "blood",
          (list ?: emptyList()).map { d ->
            mapOf(
              "at" to d.timeStamp,
              "uricAcid" to d.uricAcid.toDouble(),
              "tcho" to d.gettCHO().toDouble(),
              "tag" to d.gettAG().toDouble(),
              "hdl" to d.gethDL().toDouble(),
              "ldl" to d.getlDL().toDouble(),
            )
          },
        )

        // HRV va MET: S105 ularni ilovadan boshlashga ruxsat bermaydi (isSupportHrvAppDetect / isSupportMetAppDetect =
        // false, SDK buyruqni yubormaydi), lekin soatning o'zida o'lchanganini xotiradan shu yerda o'qiymiz.
        override fun onHrvManualDataChange(list: MutableList<HrvManualData>?) = emit(
          "hrv",
          (list ?: emptyList()).map { d -> mapOf("at" to d.timeStamp, "values" to (d.hrv?.toList() ?: emptyList())) },
        )

        override fun onMetoManualDataChange(list: MutableList<MetoManualData>?) = emit(
          "met",
          (list ?: emptyList()).map { d -> mapOf("at" to d.timeStamp, "value" to d.meto) },
        )

        override fun onPressureManualDataChange(list: MutableList<PressureManualData>?) = Unit
        override fun onMiniCheckupManualDataChange(list: MutableList<MiniCheckupManualData>?) = Unit
        override fun onEmotionManualDataChange(list: MutableList<EmotionManualData>?) = Unit
        override fun onFatigueManualDataChange(list: MutableList<FatigueManualData>?) = Unit
        override fun onSkinConductanceManualDataChange(list: MutableList<SkinConductanceManualData>?) = Unit

        override fun onReadProgress(progress: Float) = Unit

        override fun onReadComplete() {
          emitData("manualData", "complete" to true)
        }

        override fun onReadFail() {
          emitData("manualData", "failed" to true)
        }
      },
    )
  }

  // ---------------------------------------------------------------- kunlik ma'lumot (avto-o'lchovlar)

  /**
   * Soatning kunlik 5 daqiqalik ma'lumoti: avto-o'lchash ("Rejam") natijalari shu yerga yoziladi — puls, bosim,
   * harorat, (yangi protokolda) SpO2, shakar, stress, qon tahlili. Bugundan boshlab [days] kun (soat saqlaganidan ko'p emas).
   * SDK hujjati: protokol versiyasi 3 yoki 5 bo'lsa `IOriginData3Listener`, aks holda `IOriginDataListener`.
   * Faqat biror o'lchov bor 5 daqiqalik yozuvlar yuboriladi: "dailyData" `{records}` (bo'laklab), oxirida
   * `{complete}`, vaqt tugasa `{timeout}`. Vaqt soatning mahalliy vaqti (y, mo, d, h, mi) — JS Date'ga o'giradi.
   */
  fun readDailyData(days: Int) = safe("readDailyData") {
    if (!requireReady("readDailyData")) return@safe
    readDaily(days.coerceIn(1, watchDays.coerceAtLeast(1)), -1, 1)
  }

  /**
   * Bitta kunni ([day]: 0 — bugun, 1 — kecha ...) [position]-paketdan (1 dan) boshlab o'qiydi: sinxron faqat yangi
   * qismini oladi (SDK `readOriginDataSingleDay` → `ReadOriginSetting(day, position, onlyReadOneDay = true, watchday)`).
   * "dailyData" `{day, allPackage}` — kundagi jami paketlar (keyingi safar shundan davom etiladi).
   */
  fun readDailyDay(day: Int, position: Int) = safe("readDailyDay") {
    if (!requireReady("readDailyDay")) return@safe
    val days = watchDays.coerceAtLeast(1)
    readDaily(days, day.coerceIn(0, days - 1), position.coerceAtLeast(1))
  }

  private fun readDaily(span: Int, singleDay: Int, position: Int) {
    val records = ArrayList<Map<String, Any?>>()

    fun flush() {
      if (records.isEmpty()) return
      emitData("dailyData", "records" to ArrayList(records))
      records.clear()
    }

    fun positive(xs: IntArray?): List<Int>? = xs?.filter { it > 0 }?.takeIf { it.isNotEmpty() }

    fun add(t: TimeData?, fields: Map<String, Any?>) {
      if (t == null || fields.values.none { it != null }) return
      records.add(mapOf("y" to t.year, "mo" to t.month, "d" to t.day, "h" to t.hour, "mi" to t.minute) + fields)
      if (records.size >= 200) flush()
    }

    fun fromBase(d: OriginData): Map<String, Any?> = mapOf(
      "hr" to d.rateValue.takeIf { it > 0 },
      "sys" to d.highValue.takeIf { it > 0 },
      "dia" to d.lowValue.takeIf { it > 0 },
      "temp" to d.temperature.takeIf { it > 0 },
      // Faollik: shu 5 daqiqadagi qadam, kkal, masofa (History'dagi kunlik qadamlar shundan yig'iladi).
      "step" to d.stepValue.takeIf { it > 0 },
      "cal" to d.calValue.takeIf { it > 0 },
      "dis" to d.disValue.takeIf { it > 0 },
    )

    // Kun bo'yicha jami paketlar: JS bugungi kunni keyingi safar shu joydan davom ettiradi.
    val reported = HashSet<Int>()
    fun progressDetail(day: Int, allPackage: Int) {
      if (reported.add(day)) emitData("dailyData", "day" to day, "allPackage" to allPackage, "watchDays" to watchDays)
    }

    fun readOrigin(listener: IOriginProgressListener) {
      if (singleDay >= 0) {
        manager.readOriginDataSingleDay(writer("readOriginDataSingleDay"), listener, singleDay, position, span)
      } else {
        manager.readOriginData(writer("readOriginData"), listener, span)
      }
    }

    val useV3 = VpSpGetUtil.getVpSpVariInstance(appContext).originProtocolVersion.let { it == 3 || it == 5 }
    if (useV3) {
      readOrigin(
        object : IOriginData3Listener {
          override fun onOriginFiveMinuteListDataChange(list: MutableList<OriginData3>?) {
            for (d in list ?: emptyList()) {
              val bc = d.bloodComponent
              val blood = bc?.let {
                mapOf(
                  "uricAcid" to it.uricAcid.toDouble(),
                  "tcho" to it.tCHO.toDouble(),
                  "tag" to it.tAG.toDouble(),
                  "hdl" to it.hDL.toDouble(),
                  "ldl" to it.lDL.toDouble(),
                ).takeIf { m -> m.values.any { v -> v > 0 } }
              }
              add(
                d.getmTime(),
                fromBase(d) + mapOf(
                  "hrs" to positive(d.ppgs),
                  "spo2" to positive(d.oxygens),
                  "glucose" to d.bloodGlucose.toDouble().takeIf { it > 0 },
                  "stress" to d.pressure.takeIf { it in 1..100 }, // SDK'da stress "pressure" deb ataladi
                  "blood" to blood,
                ),
              )
            }
            flush()
          }

          override fun onOriginHalfHourDataChange(data: OriginHalfHourData?) = Unit
          override fun onOriginHRVOriginListDataChange(list: MutableList<HRVOriginData>?) = Unit
          override fun onOriginSpo2OriginListDataChange(list: MutableList<Spo2hOriginData>?) = Unit
          override fun onReadOriginProgressDetail(day: Int, date: String?, allPackage: Int, currentPackage: Int) =
            progressDetail(day, allPackage)
          override fun onReadOriginProgress(progress: Float) = Unit

          override fun onReadOriginComplete() {
            flush()
            emitData("dailyData", "complete" to true)
          }

          override fun onReadTimeout(day: Int) {
            flush()
            emitData("dailyData", "timeout" to true, "day" to day)
          }
        },
      )
    } else {
      readOrigin(
        object : IOriginDataListener {
          override fun onOringinFiveMinuteDataChange(d: OriginData?) {
            if (d != null) add(d.getmTime(), fromBase(d))
          }

          override fun onOringinHalfHourDataChange(data: OriginHalfHourData?) = Unit
          override fun onReadOriginProgressDetail(day: Int, date: String?, allPackage: Int, currentPackage: Int) {
            flush()
            progressDetail(day, allPackage)
          }
          override fun onReadOriginProgress(progress: Float) = Unit

          override fun onReadOriginComplete() {
            flush()
            emitData("dailyData", "complete" to true)
          }

          override fun onReadTimeout(day: Int) {
            flush()
            emitData("dailyData", "timeout" to true, "day" to day)
          }
        },
      )
    }
  }

  // ---------------------------------------------------------------- soatdagi eslatmalar (matnli budilnik)

  /**
   * Matnli budilnik: soat belgilangan vaqtda o'z matnimizni ko'rsatib tebranadi (masalan "EKG o'lchash vaqti").
   * Ko'pi bilan 10 ta (SDK hujjati). Har bir amaldan keyin "textAlarm" `{op, alarms}` keladi (op: SETTING_SUCCESS,
   * ALARM_FULL, CLEAR_SUCCESS, READ_SUCCESS ...; soatda funksiya bo'lmasa UNSUPPORTED). O'chirish va yoqish/o'chirish
   * uchun SDK obyektning o'zini oladi: oxirgi ro'yxatdan (textAlarmCache).
   */
  private fun textAlarmListener() = object : ITextAlarmDataListener {
    override fun onAlarmDataChangeListListener(textAlarmData: TextAlarmData?) {
      val list = textAlarmData?.textAlarm2SettingList ?: emptyList()
      textAlarmCache.clear()
      list.forEach { textAlarmCache[it.alarmId] = it }
      emitData(
        "textAlarm",
        "op" to textAlarmData?.oprate?.name,
        "alarms" to list.map {
          mapOf(
            "id" to it.alarmId,
            "hour" to it.alarmHour,
            "minute" to it.alarmMinute,
            "repeat" to it.repeatStatus,
            "content" to it.content,
            "open" to it.isOpen,
          )
        },
      )
    }
  }

  private fun textAlarmSupported(): Boolean {
    if (VpSpGetUtil.getVpSpVariInstance(appContext).isSupportTextAlarm) return true
    emitData("textAlarm", "op" to "UNSUPPORTED")
    return false
  }

  fun readTextAlarms() = safe("readTextAlarms") {
    if (!requireReady("readTextAlarms") || !textAlarmSupported()) return@safe
    manager.readTextAlarm(writer("readTextAlarm"), textAlarmListener())
  }

  /** [repeat]: 7 belgi, masalan "1111111" (vendor demo kabi: har kuni). */
  fun addTextAlarm(hour: Int, minute: Int, repeat: String, content: String) = safe("addTextAlarm") {
    if (!requireReady("addTextAlarm") || !textAlarmSupported()) return@safe
    val setting = TextAlarm2Setting()
    setting.isOpen = true
    setting.repeatStatus = repeat
    setting.unRepeatDate = "0000-00-00"
    setting.alarmHour = hour
    setting.alarmMinute = minute
    setting.content = content
    manager.addTextAlarm(writer("addTextAlarm"), textAlarmListener(), setting)
  }

  fun deleteTextAlarm(id: Int) = safe("deleteTextAlarm") {
    if (!requireReady("deleteTextAlarm")) return@safe
    val setting = textAlarmCache[id]
    if (setting == null) {
      emitData("error", "op" to "deleteTextAlarm", "message" to "Eslatma topilmadi: avval ro'yxatni o'qing")
      return@safe
    }
    manager.deleteTextAlarm(writer("deleteTextAlarm"), textAlarmListener(), setting)
  }

  fun setTextAlarmOpen(id: Int, open: Boolean) = safe("setTextAlarmOpen") {
    if (!requireReady("setTextAlarmOpen")) return@safe
    val setting = textAlarmCache[id]
    if (setting == null) {
      emitData("error", "op" to "setTextAlarmOpen", "message" to "Eslatma topilmadi: avval ro'yxatni o'qing")
      return@safe
    }
    setting.isOpen = open
    manager.modifyTextAlarm(writer("modifyTextAlarm"), textAlarmListener(), setting)
  }

  // ---------------------------------------------------------------- bildirishnoma (7.2)

  private fun socialListener(): ISocialMsgDataListener = object : ISocialMsgDataListener {
    override fun onSocialMsgSupportDataChange(data: FunctionSocailMsgData?) = onSocial(data, second = false)
    override fun onSocialMsgSupportDataChange2(data: FunctionSocailMsgData?) = onSocial(data, second = true)
  }

  private fun onSocial(data: FunctionSocailMsgData?, second: Boolean) {
    if (data == null) return
    lastSocial = data
    // Har paketdan faqat o'z maydonlari olinadi: ikkinchi paket obyektidagi birinchi paket maydonlari (va aksincha)
    // standart qiymatda bo'lishi mumkin.
    for (key in if (second) SOCIAL_PACKET2 else SOCIAL_PACKET1) {
      val status = SOCIAL_FIELDS[key]?.get?.invoke(data) ?: continue
      if (status != EFunctionStatus.UNKONW) socialStates[key] = status
    }
    emitData("socialSwitch", "other" to data.other?.name, "phone" to data.phone?.name, "sms" to data.msg?.name)
    // Ikkinchi paket kelsa javob to'liq; kelmasa (soat 17 tadan kam turni qo'llaydi) biroz kutib yakunlaymiz.
    if (notifyRead != null || notifySets.isNotEmpty()) {
      mainHandler.removeCallbacks(notifySettle)
      mainHandler.postDelayed(notifySettle, if (second) 0L else SOCIAL_PACKET2_WAIT_MS)
    }
  }

  // ---------------------------------------------------------------- soatdagi bildirishnoma kalitlari
  //
  // "Bildirishnomalar" kartasi: soatdagi Settings → Notifications. iPhone bilan bir xil JS API (readNotifySwitches /
  // setNotifySwitch, hodisa "notifySwitches"). SDK hamma kalitni bitta obyektda (FunctionSocailMsgData) o'qiydi va yozadi;
  // holat soat ulanganda (parol tekshiruvi) o'zi ham keladi. Ikkinchi paket (TikTok, Telegram, ...) alohida javobda keladi.
  // Android telefon bildirishnomalarni soatga o'zi uzatmaydi: Telegram, WhatsApp va Instagram'nikini WatchNotifyListener o'qib,
  // [forwardNotification] orqali yuboradi (kaliti yoqiq bo'lsa).

  /** Soatdan kelgan kalit holatlari (JS kaliti → holat), ikki paket birlashtirilgan. Har ulanishda yangidan. */
  private val socialStates = ConcurrentHashMap<String, EFunctionStatus>()
  @Volatile private var notifyRead: List<String>? = null
  /** Yozilgan, javobi kutilayotgan kalitlar (kalit → kerakli holat). */
  private val notifySets = ConcurrentHashMap<String, EFunctionStatus>()
  /** Yozish javobida hali eski holat turgani uchun qayta o'qilayotgan kalitlar. */
  private val notifyRechecks: MutableSet<String> = ConcurrentHashMap.newKeySet()
  private val notifySettle = Runnable { settleNotify() }

  /** Javob kelgach (yoki kutish tugagach) o'qish/yozish natijasini JS'ga beradi. */
  private fun settleNotify() {
    mainHandler.removeCallbacks(notifySettle)
    notifyRead?.let { keys ->
      notifyRead = null
      if (socialStates.isEmpty()) {
        emitData("notifySwitches", "op" to "readFailed")
      } else {
        for (key in keys) emitData("notifySwitches", "op" to "item", "key" to key, "state" to (socialStates[key]?.name ?: "UNSUPPORT"))
        emitData("notifySwitches", "op" to "read")
      }
    }
    var recheck = false
    for ((key, want) in notifySets.entries.toList()) {
      val now = socialStates[key]
      // Yozish javobi eski holat bilan kelishi mumkin: xato deyishdan oldin soatdan bir marta qayta o'qiymiz.
      if (now != want && ready && notifyRechecks.add(key)) {
        recheck = true
        continue
      }
      notifySets.remove(key)
      notifyRechecks.remove(key)
      emitData("notifySwitches", "op" to (if (now == want) "set" else "setFailed"), "key" to key, "state" to now?.name)
    }
    if (recheck) readSocial()
  }

  private fun readSocial() = safe("readSocialMsg") {
    mainHandler.removeCallbacks(notifySettle)
    mainHandler.postDelayed(notifySettle, SOCIAL_REPLY_WAIT_MS) // javob kelmasa bor holat bilan
    manager.readSocialMsg(writer("readSocialMsg"), socialListener())
  }

  /**
   * Yozish uchun obyekt: SDK keshi, yo'q bo'lsa oxirgi javob. SDK hamma kalitni birga yozadi, shuning uchun hamma maydon
   * soatdan kelgan oxirgi holat (va hali tasdiqlanmagan yozuvlar) bilan to'ldiriladi: boshqa kalitlar o'zgarmaydi.
   */
  private fun socialData(): FunctionSocailMsgData? {
    val data = manager.functionSocailMsgData ?: lastSocial ?: return null
    for ((key, field) in SOCIAL_FIELDS) {
      (notifySets[key] ?: socialStates[key])?.let { field.set(data, it) }
    }
    return data
  }

  /** Hodisa "notifySwitches": har kalit uchun {op: "item", key, state}, so'ng {op: "read"} (yoki {op: "readFailed"}). */
  fun readNotifySwitches(keys: List<String>) = safe("readNotifySwitches") {
    if (!requireReady("readNotifySwitches")) {
      emitData("notifySwitches", "op" to "readFailed")
      return@safe
    }
    notifyRead = keys
    readSocial()
  }

  /** Bitta kalit. Hodisa "notifySwitches" {op: "set" | "setFailed", key, state}. */
  fun setNotifySwitch(key: String, on: Boolean) = safe("setNotifySwitch") {
    val field = SOCIAL_FIELDS[key]
    val state = socialStates[key]
    val data = if (ready) socialData() else null
    // Holati soatdan kelmagan kalit ham yozilmaydi: SDK'ga boshqa kalitlarning noma'lum holati ketib qolardi.
    if (field == null || data == null || state == null || state == EFunctionStatus.UNSUPPORT) {
      emitData("notifySwitches", "op" to "setFailed", "key" to key, "state" to state?.name)
      return@safe
    }
    val want = if (on) EFunctionStatus.SUPPORT_OPEN else EFunctionStatus.SUPPORT_CLOSE
    field.set(data, want)
    notifySets[key] = want
    notifyRechecks.remove(key)
    mainHandler.removeCallbacks(notifySettle)
    mainHandler.postDelayed(notifySettle, SOCIAL_REPLY_WAIT_MS)
    manager.settingSocialMsg(writer("settingSocialMsg"), socialListener(), data)
  }

  /** Uzatiladigan keyingi bildirishnoma vaqti (elapsedRealtime). Faqat asosiy oqimda. */
  private var nextForwardAt = 0L
  /** Soat tayyor bo'lgan vaqt (elapsedRealtime). */
  @Volatile private var readyAt = 0L

  /**
   * Telefonda chiqqan bildirishnoma (WatchNotifyListener) soatga. [app] — kartadagi kalit ([FORWARD_KINDS]); o'chiq bo'lsa
   * yuborilmaydi. Bir paytda kelganlari orasida [FORWARD_GAP_MS] qoldiriladi: soat har birini ko'rsatib ulgursin. Matn JS'ga
   * va jurnalga yozilmaydi.
   */
  fun forwardNotification(app: String, title: String, body: String) {
    if (!ready) return
    // Ulanishdan keyin kalit holatlari bir necha soniyada keladi (Telegram ikkinchi paketda): kaliti o'chiq ilovaning xabari
    // shu orada ketib qolmasin.
    val wait = if (socialStates.containsKey(app)) 0L else readyAt + SOCIAL_REPLY_WAIT_MS - SystemClock.elapsedRealtime()
    mainHandler.postDelayed({ queueForward(app, title, body) }, maxOf(0L, wait))
  }

  private fun queueForward(app: String, title: String, body: String) {
    // Holati kutishdan keyin ham kelmagan bo'lsa yuboriladi: soatning o'zi ham shu kalit bilan saralaydi.
    val state = socialStates[app]
    if (!ready || state == EFunctionStatus.SUPPORT_CLOSE || state == EFunctionStatus.UNSUPPORT) return
    val now = SystemClock.elapsedRealtime()
    val at = maxOf(now, nextForwardAt)
    nextForwardAt = at + FORWARD_GAP_MS
    mainHandler.postDelayed({ sendForwarded(app, title, body) }, at - now)
  }

  private fun sendForwarded(app: String, title: String, body: String) = safe("forwardNotification") {
    val kind = FORWARD_KINDS[app]
    if (!ready || kind == null) return@safe
    manager.sendSocialMsgContent(writer("forwardNotification"), ContentSocailSetting(kind, title, body))
    emitData("notifyForwarded", "app" to app)
  }

  fun readNotificationSwitches() = safe("readNotificationSwitches") {
    if (!requireReady("readNotificationSwitches")) return@safe
    manager.readSocialMsg(writer("readSocialMsg"), socialListener())
  }

  /** Soatdagi "boshqa xabarlar" kalitini yoqadi/o'chiradi (ilovaning o'z bildirishnomalari uchun). */
  fun setOtherNotifications(on: Boolean) = safe("setOtherNotifications") {
    if (!requireReady("setOtherNotifications")) return@safe
    val data = lastSocial ?: manager.functionSocailMsgData
    if (data == null) {
      emitData("error", "op" to "setOtherNotifications", "message" to "Kalit holati hali o'qilmagan: avval readNotificationSwitches")
      return@safe
    }
    data.other = if (on) EFunctionStatus.SUPPORT_OPEN else EFunctionStatus.SUPPORT_CLOSE
    manager.settingSocialMsg(writer("settingSocialMsg"), socialListener(), data)
  }

  /**
   * Soatga o'z bildirishnomamizni yuboradi. [variant]: "custom" = ESocailMsg.APP_CUSTOM_MSG
   * (hujjatda yo'q, AAR'da topilgan), "other" = hujjatlashtirilgan ESocailMsg.OTHER.
   * 1-bosqichda ikkalasi ham soatda ko'rinishi sinaladi.
   */
  fun sendNotification(title: String, body: String, variant: String) = safe("sendNotification") {
    if (!requireReady("sendNotification")) return@safe
    val kind = if (variant == "other") ESocailMsg.OTHER else ESocailMsg.APP_CUSTOM_MSG
    // OTHER faqat soatdagi "Boshqa ilovalar" kaliti yoqiq bo'lsa ko'rinadi. Kalitni o'zimiz yoqmaymiz: foydalanuvchi uni
    // soatda o'chirgan bo'lishi mumkin. O'chiq bo'lsa Rejam sahifasi ogohlantiradi (watch-notify-card.tsx).
    manager.sendSocialMsgContent(writer("sendSocialMsgContent"), ContentSocailSetting(kind, title, body))
    emitData("notifySent", "variant" to kind.name, "title" to title, "body" to body)
  }

  // ---------------------------------------------------------------- soatning klassik Bluetooth'i: qo'ng'iroq va musiqa
  //
  // Soatdagi "Связь" bo'limi: "BT звонок" (BTInfo.isBTOpen: qo'ng'iroqda soat dinamigi va mikrofoni orqali gaplashish)
  // va "Медиа-аудио" (isAudioOpen: musiqa soat dinamigidan). "Подключено" qatori — BTInfo.status
  // (CONNECTED / DISCONNECTED / BROADCASTING: soat telefon ulanishini kutyapti).
  //
  // SDK soatning klassik Bluetooth'iga o'zi ulanadi (setAutoConnectBTBySdk, standart qiymati true) va bunda telefonni
  // soatga qo'ng'iroq (HFP) bilan birga media (A2DP) profili orqali ham ulaydi (AAR: "connectDeviceA2dp"): natijada
  // musiqa soat dinamigidan chiqadi. Foydalanuvchi qarori (2026-12-16): audio aloqa faqat qo'ng'iroq uchun va faqat
  // "Bildirishnomalar" kartasidagi "Qo'ng'iroqlar" yoqiq bo'lsa; musiqa doim telefonda. Har ulanishda va kalit bosilganda
  // "BT звонок" shu kalitga moslanadi, "Медиа-аудио" o'chiriladi.
  //
  // Baytlar (AAR'dan; iOS'da BtAudioChannel.swift xuddi shularni o'zi yozadi):
  // - yozish (setBTStatus): [0xBD, 1, btOpen ? (autoCon ? 1 : 2) : 0, audio, p4 ? 2 : 1]; o'qish: [0xBD, 2];
  // - javob: [0xBD, op (1 yozish, 2 o'qish, 3 soatning o'zi xabari, 0 qo'llanmaydi), natija (1 muvaffaqiyat), holat,
  //   bt (0 o'chiq, 1 yoqiq + avto-ulanish, 2 yoqiq), audio, juftlangan].
  // setBTStatus'ga btOpen va autoCon bir xil qiymat bilan beriladi: qo'ng'iroq yoqilsa avto-ulanish ham yoqiq bo'ladi.
  // 4-parametrga SDK'ning o'zi ham doim false beradi.

  /** Shu ulanishda "BT звонок" kalitga moslandi / media o'chirildi: bir martadan, soatning o'zida keyin qilingan o'zgarishga
   * qarshi kurashmaymiz. */
  @Volatile private var callAudioSynced = false
  @Volatile private var mediaOffSent = false

  /** "Qo'ng'iroqlar" yoqiqmi: ilovadagi uzatish ham, soatdagi "Phone" kaliti ham (kartada ham shunday ko'rinadi). */
  private fun callsOn(): Boolean = callBridge.enabled && socialStates["call"] != EFunctionStatus.SUPPORT_CLOSE

  /** Qo'ng'iroqda soat orqali gaplashish [calls] ga qarab, musiqa telefonda. Hodisa "btInfo" {op: "set"}. */
  private fun writeCallAudio(calls: Boolean) = safe("setBTStatus") {
    mediaOffSent = true
    manager.setBTStatus(calls, calls, false, false, writer("setBTStatus"))
  }

  private fun btInfoListener(): IDeviceBTInfoListener = object : IDeviceBTInfoListener {
    override fun onDeviceBTFunctionNotSupport() {
      emitData("btInfo", "op" to "unsupported", "supported" to false)
    }

    override fun onDeviceBTInfoReadSuccess(info: BTInfo) = onBtInfo(info, "read")

    override fun onDeviceBTInfoReport(info: BTInfo) = onBtInfo(info, "report")

    override fun onDeviceBTInfoSettingSuccess(info: BTInfo) = onBtInfo(info, "set")

    override fun onDeviceBTInfoReadFailed() {
      emitData("btInfo", "op" to "readFailed")
      emitData("error", "op" to "readBTInfo", "message" to "Soatning Bluetooth holatini o'qib bo'lmadi")
    }

    override fun onDeviceBTInfoSettingFailed() {
      emitData("btInfo", "op" to "setFailed")
      emitData("error", "op" to "setBTStatus", "message" to "Soatning qo'ng'iroq/musiqa kalitlarini o'zgartirib bo'lmadi")
    }
  }

  private fun onBtInfo(info: BTInfo, op: String) {
    emitData(
      "btInfo",
      "op" to op,
      "supported" to true,
      "status" to info.status.name,
      "btOpen" to info.isBTOpen,
      "autoConnect" to info.isAutoCon,
      "media" to info.isAudioOpen,
      "paired" to info.isHavePairInfo,
    )
    if (!ready) return
    val calls = callsOn()
    val mismatch = !callAudioSynced && info.isBTOpen != calls
    callAudioSynced = true
    if (mismatch) {
      writeCallAudio(calls)
    } else if (info.isBTOpen && info.isAudioOpen && !mediaOffSent) {
      writeCallAudio(true)
    }
  }

  /** Ulangandan keyin: holat o'qiladi, javobda [onBtInfo] audio aloqani moslaydi. */
  private fun syncCallAudio() = safe("readBTInfo") {
    if (!ready) return@safe
    manager.readBTInfo(writer("readBTInfo"), btInfoListener())
  }

  /** Soatdagi qo'ng'iroq va musiqa kalitlari hamda audio aloqa holati. Hodisa "btInfo". */
  fun readBtInfo() = safe("readBTInfo") {
    if (!requireReady("readBtInfo")) return@safe
    manager.readBTInfo(writer("readBTInfo"), btInfoListener())
  }

  // ---------------------------------------------------------------- xom kadrlar (diagnostika)
  //
  // Soatdagi "Входящий звонок" (tebranish / tebranish + ovoz / ovozsiz) uchun SDK'da komanda yo'q. Sinov paneli har rejimda
  // ma'lum sozlamalarni o'qib, xom javoblarini solishtiradi va shu rejimga tegishli baytni topadi (raw-probe.ts).

  @Volatile private var rawLog = false

  /** SDK har kadrni avval shu tinglovchiga beradi, keyin o'zi odatdagidek ishlaydi. */
  private val rawListener = object : IBleNotifyResponse() {
    override fun onNotify(service: UUID?, character: UUID?, value: ByteArray?) {
      if (rawLog && value != null) emitData("raw", "hex" to value.joinToString("") { "%02x".format(it) })
    }

    override fun onResponse(code: Int) = Unit
  }

  /** Soatdan kelgan xom kadrlarni JS'ga berish. Hodisa "raw" {hex}. Faqat sinov paneli yoqadi. */
  fun setRawLog(on: Boolean) = safe("setRawLog") {
    rawLog = on
    if (on) manager.listenDeviceCallbackData(rawListener)
  }

  /** Xom kadr yozish (SDK'ning o'z kanaliga). Sinov paneli faqat o'qish so'rovlarini yuboradi. */
  fun sendRaw(hex: String) = safe("sendRaw") {
    if (!requireReady("sendRaw")) return@safe
    manager.sendCustomCMD(hex.chunked(2).map { it.toInt(16).toByte() }.toByteArray())
  }

  // ---------------------------------------------------------------- qo'ng'iroq (sinov bosqichi)
  //
  // SDK (AAR'dan): kiruvchi qo'ng'iroq — sendSocialMsgContent(ContentPhoneSetting(ESocailMsg.PHONE, ism, raqam));
  // soatdagi tugmalar — settingPhoneListener(IPhoneListener: rejectPhone / cliencePhone (ovozsiz) / appAnswerCall);
  // qo'ng'iroq tugadi yoki javob berildi — offhookOrIdlePhone (soat qo'ng'iroq ekranini yopadi).
  // Hozircha haqiqiy qo'ng'iroqlar kuzatilmaydi (telefon ruxsatlarisiz): faqat soat nimani ko'rsatishi va
  // tugmalari ilovaga yetib kelishi sinaladi.

  @Volatile private var phoneListenerSet = false

  private fun ensurePhoneListener() {
    if (phoneListenerSet) return
    // Soatdagi tugma: JS jurnaliga yoziladi va kalit yoqiq bo'lsa telefonda bajariladi (rad etish / ovozsiz / javob).
    manager.settingPhoneListener(object : IPhoneListener {
      override fun rejectPhone() {
        emitData("phoneControl", "action" to "reject")
        if (callBridge.enabled) callBridge.onWatchReject()
      }

      override fun cliencePhone() {
        emitData("phoneControl", "action" to "silence")
        if (callBridge.enabled) callBridge.onWatchSilence()
      }

      override fun appAnswerCall() {
        emitData("phoneControl", "action" to "answer")
        if (callBridge.enabled) callBridge.onWatchAnswer()
      }
    })
    phoneListenerSet = true
  }

  /**
   * "Bildirishnomalar" kartasidagi "Qo'ng'iroqlar": haqiqiy qo'ng'iroqlarni soatga uzatish. Soatning o'zidagi "Phone"
   * kalitini JS shundan keyin [setNotifySwitch] ("call") bilan yozadi: o'chirilganda soat boshqa manbadan (masalan, G Band
   * ilovasi) kelgan qo'ng'iroq xabarini ham ko'rsatmaydi. Soat orqali gaplashish (audio aloqa) ham shu kalit bilan.
   */
  fun setCallForwarding(on: Boolean) = safe("setCallForwarding") {
    callBridge.setEnabled(on)
    if (!ready) return@safe
    if (on) ensurePhoneListener()
    callAudioSynced = true
    manager.registerBTInfoListener(btInfoListener())
    writeCallAudio(on)
  }

  /** Kalit holati va ruxsatlar (sinxron: sahifa ochilganda o'qiladi). */
  fun callForwardStatus(): Map<String, Any?> = callBridge.status()

  /** Soatdagi "qo'ng'iroq eslatmasi" kalitini yoqadi/o'chiradi. */
  fun setCallNotifications(on: Boolean) = safe("setCallNotifications") {
    if (!requireReady("setCallNotifications")) return@safe
    val data = lastSocial ?: manager.functionSocailMsgData
    if (data == null) {
      emitData("error", "op" to "setCallNotifications", "message" to "Kalit holati hali o'qilmagan: avval readNotificationSwitches")
      return@safe
    }
    data.phone = if (on) EFunctionStatus.SUPPORT_OPEN else EFunctionStatus.SUPPORT_CLOSE
    manager.settingSocialMsg(writer("settingSocialMsg"), socialListener(), data)
  }

  /** Soatga "kiruvchi qo'ng'iroq" yuboradi (sinov: haqiqiy qo'ng'iroq yo'q). */
  fun sendIncomingCall(name: String, number: String) = safe("sendIncomingCall") {
    if (!requireReady("sendIncomingCall")) return@safe
    ensurePhoneListener()
    manager.sendSocialMsgContent(writer("sendIncomingCall"), ContentPhoneSetting(ESocailMsg.PHONE, name, number))
    emitData("callSent", "name" to name, "number" to number)
  }

  /** Qo'ng'iroq tugadi / javob berildi: soat qo'ng'iroq ekranini yopishi kerak. */
  fun endIncomingCall() = safe("endIncomingCall") {
    if (!requireReady("endIncomingCall")) return@safe
    manager.offhookOrIdlePhone(writer("offhookOrIdlePhone"))
    emitData("callEnded")
  }

  // ---------------------------------------------------------------- faollik: qadam, kkal, masofa
  //
  // readSportStep → SportData(step, kcal, dis km): bugungi jami (soat yarim tundan hisoblaydi).
  // syncPersonInfo → PersonInfoData(jins, bo'y sm, vazn kg, yosh, qadam maqsadi, uyqu maqsadi daq): soat kkal va
  // masofani shundan hisoblaydi, maqsad halqasi ham shunga. SDK xatosi: uyqu maqsadi 0..1440 dan tashqarida bo'lsa,
  // qadam maqsadini 480 ga buzadi — shuning uchun qiymatlar shu yerda chegaralanadi.

  fun readSteps() = safe("readSteps") {
    if (!requireReady("readSteps")) return@safe
    manager.readSportStep(writer("readSportStep"), object : ISportDataListener {
      override fun onSportDataChange(data: SportData?) {
        if (data == null) return
        emitData("sportStep", "step" to data.step, "kcal" to data.kcal, "dis" to data.dis)
      }
    })
  }

  // ---------------------------------------------------------------- uyqu
  //
  // readSleepData(w, listener, watchDays) → har bir uyqu bo'lagi uchun onSleepDataChange(kun, SleepData). Soatda aniq
  // uyqu bo'lsa obyekt SleepPrecisionData bo'ladi. sleepLine: oddiy uyquda belgi = 5 daqiqa (0 yengil, 1 chuqur,
  // 2 uyg'oq), aniq uyquda belgi = onePointDuration soniya, hozir 60 (0 chuqur, 1 yengil, 2 REM, 3 uyqusizlik,
  // 4 uyg'oq). Hodisa "sleepData": {records} har bo'lak uchun, oxirida {complete}.

  private fun timeMap(t: TimeData?): Map<String, Any?>? = t?.let {
    mapOf("y" to it.getYear(), "mo" to it.getMonth(), "d" to it.getDay(), "h" to it.getHour(), "mi" to it.getMinute())
  }

  private fun sleepRecord(day: String?, d: SleepData): Map<String, Any?> {
    val base = mapOf<String, Any?>(
      "day" to day,
      "date" to d.getDate(),
      "down" to timeMap(d.getSleepDown()),
      "up" to timeMap(d.getSleepUp()),
      "all" to d.getAllSleepTime(),
      "deep" to d.getDeepSleepTime(),
      "light" to d.getLowSleepTime(),
      "wake" to d.getWakeCount(),
      "quality" to d.getSleepQulity(),
      "line" to d.getSleepLine(),
      "precise" to (d is SleepPrecisionData),
    )
    if (d !is SleepPrecisionData) return base
    return base + mapOf(
      "pointSec" to d.getOnePointDuration(),
      "accurateType" to d.getAccurateType(),
      "getUpScore" to d.getGetUpScore(),
      "deepScore" to d.getDeepScore(),
      "efficiencyScore" to d.getSleepEfficiencyScore(),
      "fallAsleepScore" to d.getFallAsleepScore(),
      "timeScore" to d.getSleepTimeScore(),
      "insomniaScore" to d.getInsomniaScore(),
      "insomniaTimes" to d.getInsomniaTimes(),
      "insomniaMin" to d.getInsomniaDuration(),
      "firstDeepMin" to d.getFirstDeepDuration(),
      "getUpMin" to d.getGetUpDuration(),
      "otherMin" to d.getOtherDuration(),
      "laster" to d.getLaster(),
      "next" to d.getNext(),
    )
  }

  fun readSleep() = safe("readSleep") {
    if (!requireReady("readSleep")) return@safe
    manager.readSleepData(writer("readSleepData"), object : ISleepDataListener {
      override fun onSleepDataChange(day: String?, data: SleepData?) {
        if (data == null) return
        try {
          emitData("sleepData", "records" to listOf(sleepRecord(day, data)))
        } catch (t: Throwable) {
          emitData("error", "op" to "sleepRecord", "message" to (t.message ?: t.javaClass.simpleName))
        }
      }

      override fun onSleepProgress(progress: Float) = Unit
      override fun onSleepProgressDetail(day: String?, packageNumber: Int) = Unit

      override fun onReadSleepComplete() {
        emitData("sleepData", "complete" to true)
      }
    }, watchDays.coerceAtLeast(1))
  }

  // ---- Soatdagi eslatmalar: salomatlik eslatmalari, harakatsizlik (long seat), puls ogohlantirishi ----
  // SDK tinglovchilari Proxy orqali: IHealthRemindListener Kotlin interfeysi (parametr nullability'si noma'lum),
  // Proxy har qanday imzoda kompilyatsiya bo'ladi.

  private fun <T> listenerProxy(iface: Class<T>, onCall: (String, Array<out Any?>?) -> Unit): T {
    val handler = java.lang.reflect.InvocationHandler { proxy, method, args ->
      when (method.name) {
        "hashCode" -> System.identityHashCode(proxy)
        "equals" -> proxy === args?.getOrNull(0)
        "toString" -> iface.simpleName
        else -> {
          try {
            onCall(method.name, args)
          } catch (t: Throwable) {
            emitData("error", "op" to iface.simpleName, "message" to (t.message ?: t.javaClass.simpleName))
          }
          null
        }
      }
    }
    return iface.cast(java.lang.reflect.Proxy.newProxyInstance(iface.classLoader, arrayOf(iface), handler))!!
  }

  private fun minutesOf(t: TimeData?): Int? = t?.let { it.hour * 60 + it.minute }

  private fun timeOf(min: Int): TimeData = TimeData().apply {
    hour = (min / 60).coerceIn(0, 23)
    minute = (min % 60).coerceIn(0, 59)
  }

  private fun healthRemindMap(h: HealthRemind): Map<String, Any?> = mapOf(
    "type" to h.remindType?.name,
    "on" to h.status,
    "start" to minutesOf(h.startTime),
    "end" to minutesOf(h.endTime),
    "interval" to h.interval,
  )

  /**
   * Hodisa "healthRemind" {op}: "item" {item} — har bir eslatma, "read" — o'qish tugadi, "readFailed", "unsupported",
   * "set" {item} — saqlandi, "setFailed" {type}, "report" {item} — soatda o'zgartirildi.
   */
  private fun healthListener(): IHealthRemindListener = listenerProxy(IHealthRemindListener::class.java) { name, args ->
    val h = args?.getOrNull(0) as? HealthRemind
    when (name) {
      "onHealthRemindRead" -> if (h != null) emitData("healthRemind", "op" to "item", "item" to healthRemindMap(h))
      "onHealthRemindReadingComplete" -> emitData("healthRemind", "op" to "read")
      "onHealthRemindReadFailed" -> emitData("healthRemind", "op" to "readFailed")
      "functionNotSupport" -> emitData("healthRemind", "op" to "unsupported")
      "onHealthRemindSettingSuccess" -> emitData("healthRemind", "op" to "set", "item" to h?.let { healthRemindMap(it) })
      "onHealthRemindSettingFailed" ->
        emitData("healthRemind", "op" to "setFailed", "type" to (args?.getOrNull(0) as? HealthRemindType)?.name)
      "onHealthRemindReport" -> if (h != null) emitData("healthRemind", "op" to "report", "item" to healthRemindMap(h))
      "onHealthRemindReportFailed" -> emitData("healthRemind", "op" to "reportFailed")
    }
  }

  /** Salomatlik eslatmalari: harakatsizlik, suv, ko'z, sport, dori, o'qish, tashqariga chiqish, qo'l yuvish. */
  fun readHealthReminds() = safe("readHealthReminds") {
    if (!requireReady("readHealthReminds")) return@safe
    manager.readHealthRemind(HealthRemindType.ALL, healthListener(), writer("readHealthRemind"))
  }

  /** `type` — HealthRemindType nomi; vaqtlar kun boshidan daqiqada; `interval` — daqiqa. */
  fun setHealthRemind(type: String, on: Boolean, startMin: Int, endMin: Int, interval: Int) = safe("setHealthRemind") {
    if (!requireReady("setHealthRemind")) return@safe
    val remind = HealthRemind(HealthRemindType.valueOf(type), timeOf(startMin), timeOf(endMin), interval, on)
    manager.settingHealthRemind(remind, healthListener(), writer("settingHealthRemind"))
  }

  /** Hodisa "longSeat" {status, on, start, end (daqiqa), threshold (daqiqa)}. */
  private fun longSeatListener(): ILongSeatDataListener = listenerProxy(ILongSeatDataListener::class.java) { _, args ->
    val d = args?.getOrNull(0) as? LongSeatData
    if (d != null) {
      emitData(
        "longSeat",
        "status" to d.status?.name,
        "on" to d.isOpen,
        "start" to d.startHour * 60 + d.startMinute,
        "end" to d.endHour * 60 + d.endMinute,
        "threshold" to d.threshold,
      )
    }
  }

  fun readLongSeat() = safe("readLongSeat") {
    if (!requireReady("readLongSeat")) return@safe
    manager.readLongSeat(writer("readLongSeat"), longSeatListener())
  }

  fun setLongSeat(on: Boolean, startMin: Int, endMin: Int, threshold: Int) = safe("setLongSeat") {
    if (!requireReady("setLongSeat")) return@safe
    val setting = LongSeatSetting(startMin / 60, startMin % 60, endMin / 60, endMin % 60, threshold, on)
    manager.settingLongSeat(writer("settingLongSeat"), setting, longSeatListener())
  }

  /** Hodisa "heartWarning" {status, on, high, low} — puls shu chegaralardan chiqsa soat ogohlantiradi. */
  private fun heartWarningListener(): IHeartWaringDataListener =
    listenerProxy(IHeartWaringDataListener::class.java) { _, args ->
      val d = args?.getOrNull(0) as? HeartWaringData
      if (d != null) {
        emitData("heartWarning", "status" to d.status?.name, "on" to d.isOpen, "high" to d.heartHigh, "low" to d.heartLow)
      }
    }

  fun readHeartWarning() = safe("readHeartWarning") {
    if (!requireReady("readHeartWarning")) return@safe
    manager.readHeartWarning(writer("readHeartWarning"), heartWarningListener())
  }

  fun setHeartWarning(on: Boolean, high: Int, low: Int) = safe("setHeartWarning") {
    if (!requireReady("setHeartWarning")) return@safe
    manager.settingHeartWarning(writer("settingHeartWarning"), heartWarningListener(), HeartWaringSetting(high, low, on))
  }

  fun syncPersonInfo(male: Boolean, heightCm: Int, weightKg: Int, age: Int, stepGoal: Int, sleepGoalMin: Int) =
    safe("syncPersonInfo") {
      if (!requireReady("syncPersonInfo")) return@safe
      val info = PersonInfoData(
        if (male) ESex.MAN else ESex.WOMEN,
        heightCm.coerceIn(55, 255),
        weightKg.coerceIn(25, 255),
        age.coerceIn(1, 255),
        stepGoal.coerceIn(1, 65535),
        sleepGoalMin.coerceIn(0, 1440),
      )
      manager.syncPersonInfo(writer("syncPersonInfo"), object : IPersonInfoDataListener {
        override fun OnPersoninfoDataChange(status: EOprateStauts?) {
          emitData("personInfo", "status" to status?.name)
        }
      }, info)
    }

  // ---------------------------------------------------------------- avto-o'lchash (7.5)

  private fun autoMeasureListener(): IAutoMeasureSettingDataListener = object : IAutoMeasureSettingDataListener {
    override fun onSettingDataChange(list: MutableList<AutoMeasureData>?) {
      val items = (list ?: emptyList()).map { d ->
        val type = d.funType
        autoMeasureCache[type.value] = d
        mapOf<String, Any?>(
          "type" to type.name,
          "typeValue" to type.value,
          "on" to d.isSwitchOpen,
          "stepUnit" to d.stepUnit,
          "intervalModifiable" to d.isIntervalModify,
          "slotModifiable" to d.isSlotModify,
          "intervalMin" to d.measureInterval,
          "startMin" to d.currentStartMinute,
          "endMin" to d.currentEndMinute,
          "supportStartMin" to d.supportStartMinute,
          "supportEndMin" to d.supportEndMinute,
        )
      }
      emitData("autoMeasure", "items" to items)
    }

    override fun onSettingDataChangeFail() {
      emitData("autoMeasureResult", "ok" to false)
    }

    override fun onSettingDataChangeSuccess() {
      emitData("autoMeasureResult", "ok" to true)
    }
  }

  fun readAutoMeasure() = safe("readAutoMeasure") {
    if (!requireReady("readAutoMeasure")) return@safe
    manager.readAutoMeasureSettingData(writer("readAutoMeasureSettingData"), autoMeasureListener())
  }

  /**
   * Bitta o'lchov turi uchun avto-o'lchashni yozadi. Avval [readAutoMeasure] chaqirilgan bo'lishi kerak:
   * soat qaytargan sozlama (qadam, ruxsat etilgan oraliq) o'zgartirilib qayta yoziladi.
   * [startMin]/[endMin] manfiy bo'lsa joriy oraliq saqlanadi.
   */
  fun setAutoMeasure(typeValue: Int, on: Boolean, intervalMin: Int, startMin: Int, endMin: Int) =
    safe("setAutoMeasure") {
      if (!requireReady("setAutoMeasure")) return@safe
      val data = autoMeasureCache[typeValue]
      if (data == null) {
        val name = EAutoMeasureType.values().find { it.value == typeValue }?.name ?: typeValue.toString()
        emitData("error", "op" to "setAutoMeasure", "message" to "$name sozlamasi hali o'qilmagan: avval readAutoMeasure")
        return@safe
      }
      data.isSwitchOpen = on
      data.measureInterval = intervalMin
      if (startMin >= 0) data.currentStartMinute = startMin
      if (endMin >= 0) data.currentEndMinute = endMin
      manager.setAutoMeasureSettingData(writer("setAutoMeasureSettingData"), data, autoMeasureListener())
    }

  // ---------------------------------------------------------------- avto-o'lchash kalitlari (7.5, intervalsiz)
  //
  // S105/E500 intervalli `AutoMeasureData` API'sini qo'llamaydi (isSupportAutoMeasure = false: SDK Toast ko'rsatib, javob
  // bermaydi). Soat o'z jadvali bilan o'lchaydi, ilova esa har bir ko'rsatkich uchun faqat yoqish/o'chirish kalitini yozadi:
  // puls, bosim, HRV, harorat, shakar, stress, qon tarkibi, aniq uyqu — "shaxsiylashtirish" sozlamasida
  // (readCustomSetting/changeCustomSetting; soatdagi Settings → Health monitor kalitlari),
  // kechasi SpO2 — alohida (readSpo2hAutoDetect/settingSpo2hAutoDetect). synapse-soat'dagi `VPSettingAutomatic*Test` kalitlari
  // shular. Bu to'rt buyruq SDK'da FunctionCheckUtil tekshiruvidan o'tmaydi: Toast chiqmaydi.

  private fun customSettingListener(): ICustomSettingDataListener = object : ICustomSettingDataListener {
    override fun OnSettingDataChange(customSettingData: CustomSettingData?) {
      val data = customSettingData ?: return
      val status = data.status?.name
      // Faqat muvaffaqiyatli **o'qish** keyingi yozuvlar uchun asos bo'ladi: yozish javobida o'zgargan kalit hali eski bo'lishi mumkin.
      if (status == "READ_SUCCESS") customSettingCache = data
      emitData(
        "autoSwitches",
        "status" to status,
        "heartRate" to data.autoHeartDetect?.name,
        "bloodPressure" to data.autoBpDetect?.name,
        "hrv" to data.autoHrv?.name,
        "temperature" to data.autoTemperatureDetect?.name,
        "bloodGlucose" to data.bloodGlucoseDetection?.name,
        "bloodComponent" to data.bloodComponentDetect?.name,
        "stress" to data.stressDetect?.name,
        // Soatdagi "Scientific Sleep": alohida biti yo'q, uni PPG kaliti boshqaradi (iOS SDK izohi: VPSettingAccurateSleep
        // "hozircha ishlamaydi, VPSettingAutomaticPPGTest ishlatiladi"; uni-app SDK'da ham scientificSleep = shu bit).
        "scientificSleep" to data.ppg?.name,
      )
    }
  }

  fun readAutoSwitches() = safe("readAutoSwitches") {
    if (!requireReady("readAutoSwitches")) return@safe
    manager.readCustomSetting(writer("readCustomSetting"), customSettingListener())
  }

  /**
   * Bitta ko'rsatkichning avto-o'lchash kalitini yozadi. Avval [readAutoSwitches] chaqirilgan bo'lishi kerak: SDK
   * buyruqni soat oxirgi yuborgan sozlamadan quradi (`CustomSetting(CustomSettingData)` hamma maydonni nusxalaydi),
   * shuning uchun faqat shu kalit o'zgaradi. Har yozishdan keyin qayta o'qish shart (JS: use-health-switches.ts), aks holda
   * keyingi yozuv oldingisini qaytarib qo'yadi. `key`: heartRate | bloodPressure | hrv | temperature | bloodGlucose |
   * bloodComponent | stress | scientificSleep.
   */
  fun setAutoSwitch(key: String, on: Boolean) = safe("setAutoSwitch") {
    if (!requireReady("setAutoSwitch")) return@safe
    val data = customSettingCache
    if (data == null) {
      emitData("error", "op" to "setAutoSwitch", "message" to "Kalit holati hali o'qilmagan: avval readAutoSwitches")
      return@safe
    }
    val setting = CustomSetting(data)
    val status = if (on) EFunctionStatus.SUPPORT_OPEN else EFunctionStatus.SUPPORT_CLOSE
    when (key) {
      "heartRate" -> setting.setOpenAutoHeartDetect(on)
      "bloodPressure" -> setting.setOpenAutoBpDetect(on)
      "hrv" -> setting.setIsOpenAutoHRV(status)
      "temperature" -> setting.setIsOpenAutoTemperatureDetect(status)
      "bloodGlucose" -> setting.setIsOpenBloodGlucoseDetect(status)
      "bloodComponent" -> setting.setIsOpenBloodComponentDetect(status)
      "stress" -> setting.setStressDetect(status)
      "scientificSleep" -> setting.setIsOpenPPG(status)
      else -> {
        emitData("error", "op" to "setAutoSwitch", "message" to "Noma'lum kalit: $key")
        return@safe
      }
    }
    manager.changeCustomSetting(writer("changeCustomSetting"), customSettingListener(), setting)
  }

  private fun spo2NightListener(): IAllSetDataListener = object : IAllSetDataListener {
    override fun onAllSetDataChangeListener(allSetData: AllSetData?) {
      val d = allSetData ?: return
      emitData(
        "spo2Night",
        "result" to d.oprateResult?.name,
        "open" to (d.openState == 1),
        "startMin" to d.startHour * 60 + d.startMinute,
        "endMin" to d.endHour * 60 + d.endMinute,
      )
    }
  }

  fun readSpo2Night() = safe("readSpo2Night") {
    if (!requireReady("readSpo2Night")) return@safe
    manager.readSpo2hAutoDetect(writer("readSpo2hAutoDetect"), spo2NightListener())
  }

  /** Kechasi SpO2 ni avto-o'lchash: `startMin`..`endMin` — kun boshidan daqiqa (masalan 22:00 = 1320 .. 08:00 = 480). */
  fun setSpo2Night(on: Boolean, startMin: Int, endMin: Int) = safe("setSpo2Night") {
    if (!requireReady("setSpo2Night")) return@safe
    val fromMin = startMin.coerceIn(0, 1439)
    val untilMin = endMin.coerceIn(0, 1439)
    val setting = AllSetSetting(
      EAllSetType.SPO2H_NIGHT_AUTO_DETECT,
      fromMin / 60,
      fromMin % 60,
      untilMin / 60,
      untilMin % 60,
      0, // oprate: 0 = yozish
      if (on) 1 else 0,
    )
    manager.settingSpo2hAutoDetect(writer("settingSpo2hAutoDetect"), spo2NightListener(), setting)
  }

  // ---------------------------------------------------------------- siferblatlar (soat siferblati do'koni)
  //
  // SDK hujjati, "Watch face function" → "Server watch face": 1) do'kon qo'llanadimi, 2) soatdan asosiy ma'lumot
  // (UIDataServer), 3) Veepoo serveridan ro'yxat (TUiTheme: preview, fayl), 4) faylni yuklab olish, 5) soatga uzatish.
  // Uzatish chip platformasiga bog'liq: oddiy soat — UiUpdateUtil.startSetUiStream; Jieli (isJLDevice) — avval Jieli
  // xabarnomasi + MTU + autentifikatsiya, fayl tizimini ochish (listJLWatchList), so'ng setJLWatchDial.
  // Hodisalar: "dialInfo", "dialMarket" {items | error}, "dialInstall" {stage: download|clear|transfer|done|error, progress}.
  // Barcha klass/metod imzolari AAR bayt-kodidan tekshirilgan (hammasi Java klasslari).

  private val dialExecutor = Executors.newSingleThreadExecutor()
  private val mainHandler = Handler(Looper.getMainLooper())
  @Volatile private var dialServerInfo: UIDataServer? = null
  @Volatile private var dialBusy = false
  @Volatile private var jlAuthed = false

  /** Bizning ilova nomi va versiyasi: Veepoo serveri ro'yxatni shunga qarab beradi (`getThemeInfo`). */
  private fun appIdentity(): Pair<String, String> {
    val pkg = appContext.packageName
    val version = try {
      appContext.packageManager.getPackageInfo(pkg, 0).versionName ?: "1.0.0"
    } catch (t: Throwable) {
      "1.0.0"
    }
    return pkg to version
  }

  /** Soat siferblatlarni qanday qo'llashi (diagnostika va UI qarori uchun). */
  fun readDialInfo() = safe("readDialInfo") {
    if (!requireReady("readDialInfo")) return@safe
    val sp = VpSpGetUtil.getVpSpVariInstance(appContext)
    val (pkg, version) = appIdentity()
    emitData(
      "dialInfo",
      "jl" to manager.isJLDevice(),
      "screenStyle" to sp.isSupportScreenStyle(),
      "serverUi" to UiUpdateUtil.getInstance().isSupportChangeServerUi(),
      "bigTranType" to sp.getBigTranType(),
      "serverCount" to sp.getWatchuiServer(),
      "appPackage" to pkg,
      "appVersion" to version,
    )
  }

  /** Do'kon ro'yxati. `deviceNumber`/`deviceTestVersion` — ulanishdagi "pwd" hodisasidan (JS saqlaydi). */
  fun loadDialMarket(deviceNumber: String, deviceTestVersion: String) = safe("loadDialMarket") {
    if (!requireReady("loadDialMarket")) return@safe
    val ui = UiUpdateUtil.getInstance()
    if (!ui.isSupportChangeServerUi()) {
      emitData("dialMarket", "error" to "UNSUPPORTED")
      return@safe
    }
    ui.init(appContext)
    ui.getServerWatchUiInfo(object : IUIBaseInfoFormServerListener {
      override fun onBaseUiInfoFormServer(uiDataServer: UIDataServer?) {
        val info = uiDataServer
        if (info == null) {
          emitData("dialMarket", "error" to "NO_INFO")
          return
        }
        dialServerInfo = info
        // getThemeInfo — tarmoq so'rovi: asosiy oqimda chaqirib bo'lmaydi (hujjat).
        dialExecutor.execute {
          try {
            val (pkg, version) = appIdentity()
            val raw: List<*> = UiServerHttpUtil().getThemeInfo(info, deviceNumber, deviceTestVersion, pkg, version)
              ?: emptyList<Any>()
            val items = raw.mapNotNull { it as? TUiTheme }.map { th ->
              mapOf(
                "crc" to th.crc,
                "name" to th.name,
                "previewUrl" to th.previewUrl,
                "fileUrl" to th.fileUrl,
                "shape" to th.dialShape,
                "size" to th.fileLenght,
                "available" to th.isAvailable,
                "binProtocol" to th.binProtocol?.toString(),
              )
            }
            // binDataType va shape: soat qaysi formatdagi faylni kutadi (diagnostika, siferblat binProtocol'i bilan solishtirish).
            emitData(
              "dialMarket",
              "items" to items,
              "currentCrc" to info.imgCrcId,
              "shape" to info.deviceAialShape?.toString(),
              "binDataType" to info.binDataType?.toString(),
            )
          } catch (t: Throwable) {
            emitData("dialMarket", "error" to "NETWORK", "message" to (t.message ?: t.javaClass.simpleName))
          }
        }
      }
    })
  }

  private fun dialStage(stage: String, progress: Int = 0, vararg extra: Pair<String, Any?>) {
    emitData("dialInstall", "stage" to stage, "progress" to progress, *extra)
  }

  private fun dialFail(error: String, message: String? = null) {
    dialBusy = false
    dialStage("error", 0, "error" to error, "message" to message)
  }

  /** Siferblatni yuklab olib soatga o'rnatadi. Batareya tekshiruvi JS'da (hujjat: past batareyada soat o'chib qolishi mumkin). */
  fun installDial(fileUrl: String, crc: String) = safe("installDial") {
    if (!requireReady("installDial")) return@safe
    if (dialBusy) {
      dialStage("error", 0, "error" to "BUSY")
      return@safe
    }
    dialBusy = true
    // Fayl serverdagi ASL NOMI bilan saqlanishi shart. Jieli faylni yuborishdan oldin telefonda tekshiradi
    // (FatFileSystem/RcspWatch.isMatchVersion): siferblat fayli — arxiv, SDK uning ichidan "<fayl nomi>.json" ni
    // qidiradi (WatchFileUtil.getJsonFileName). Nom o'zgartirilsa (avval "dial_<crc>.bin" edi) JSON topilmaydi va har
    // qanday siferblat 16896 "File information does not match" bilan rad etiladi. Veepoo SDK nomni o'zi tiklamaydi.
    // Har siferblat o'z papkasida: bir xil nomli fayllar bir-birini bosib ketmasin.
    val key = crc.replace(Regex("[^A-Za-z0-9_-]"), "_")
    val dir = File(File(appContext.cacheDir, "dials"), key).apply {
      deleteRecursively()
      mkdirs()
    }
    val file = File(dir, dialFileName(fileUrl, key))
    dialStage("download", 0)
    dialExecutor.execute {
      try {
        if (file.exists()) file.delete()
        UiServerHttpUtil().downloadFile(
          fileUrl,
          file.absolutePath,
          object : OnDownLoadListener {
            override fun onProgress(progress: Float) {
              dialStage("download", Math.round(progress * 100))
            }

            override fun onFinish() {
              if (!file.exists() || file.length() == 0L) {
                dialFail("DOWNLOAD")
                return
              }
              mainHandler.post { transferDial(file) }
            }
          },
        )
      } catch (t: Throwable) {
        dialFail("DOWNLOAD", t.message ?: t.javaClass.simpleName)
      }
    }
  }

  /** URL'ning oxirgi bo'lagi (so'rov va # qismisiz, dekodlangan): siferblatning serverdagi asl fayl nomi. */
  private fun dialFileName(fileUrl: String, fallback: String): String {
    val last = fileUrl.substringBefore('#').substringBefore('?').trimEnd('/').substringAfterLast('/')
    val decoded = try {
      java.net.URLDecoder.decode(last, "UTF-8")
    } catch (t: Throwable) {
      last
    }
    val name = decoded.replace(Regex("[\\\\/:*?\"<>|]"), "_").trim()
    return if (name.isEmpty() || name == "." || name == "..") "dial_$fallback" else name
  }

  private fun transferDial(file: File) {
    if (!ready) return dialFail("NOT_READY")
    if (manager.isJLDevice()) transferDialJL(file) else transferDialStream(file)
  }

  /** Oddiy (Jieli bo'lmagan) soat: avval asosiy ma'lumot o'qilgan bo'lishi kerak (aks holda NEED_READ_BASE_INFO). */
  private fun transferDialStream(file: File) {
    val ui = UiUpdateUtil.getInstance()
    ui.init(appContext)
    val send = {
      try {
        ui.startSetUiStream(EUIFromType.SERVER, FileInputStream(file), object : IUiUpdateListener {
          override fun onUiUpdateStart() = dialStage("transfer", 0)
          override fun onStartClearCache(sumCount: Int) = dialStage("clear", 0)
          override fun onClearCacheProgress(currentCount: Int, sumCount: Int, progress: Int) = dialStage("clear", progress)
          override fun onFinishClearCache() = dialStage("transfer", 0)
          override fun onUiUpdateProgress(currentBlock: Int, sumBlock: Int, progress: Int) = dialStage("transfer", progress)

          override fun onUiUpdateSuccess() {
            dialBusy = false
            dialStage("done", 100)
          }

          override fun onUiUpdateFail(eUiUpdateError: EUiUpdateError?) {
            // Soatdagi siferblat bilan bir xil fayl: uzatish shart emas (hujjat), o'rnatilgan deb hisoblaymiz.
            if (eUiUpdateError == EUiUpdateError.APP_CRC_SAME_DEVICE_CRC) {
              dialBusy = false
              dialStage("done", 100, "same" to true)
              return
            }
            dialFail(eUiUpdateError?.name ?: "TRANSFER")
          }
        })
      } catch (t: Throwable) {
        dialFail("TRANSFER", t.message ?: t.javaClass.simpleName)
      }
    }
    if (dialServerInfo != null) {
      send()
    } else {
      ui.getServerWatchUiInfo(object : IUIBaseInfoFormServerListener {
        override fun onBaseUiInfoFormServer(uiDataServer: UIDataServer?) {
          dialServerInfo = uiDataServer
          mainHandler.post { send() }
        }
      })
    }
  }

  /** Jieli soat: xabarnoma + MTU + autentifikatsiya (ilova ishga tushgach bir marta), fayl tizimi, so'ng uzatish. */
  private fun transferDialJL(file: File) {
    ensureJLFileSystem { ok, message ->
      if (!ok) return@ensureJLFileSystem dialFail("JL_PREPARE", message)
      try {
        manager.setJLWatchDial(file.absolutePath, object : JLWatchHolder.OnSetJLWatchDialListener {
          override fun onStart() = dialStage("transfer", 0)
          override fun onProgress(progress: Int) = dialStage("transfer", progress)

          override fun onComplete(watchPath: String?) {
            dialBusy = false
            dialStage("done", 100, "path" to watchPath)
          }

          override fun onFiled(code: Int, errorMsg: String?) {
            // 16896 (0x4200) — Jieli WatchError.ERR_VERSION_NOT_MATCH: fayl soat dasturiga mos emas (boshqa firmware uchun).
            if (code == JL_ERR_VERSION_NOT_MATCH) dialFail("VERSION_MISMATCH", "$code")
            else dialFail("JL_TRANSFER", "$code: ${errorMsg ?: ""}")
          }
        })
      } catch (t: Throwable) {
        dialFail("JL_TRANSFER", t.message ?: t.javaClass.simpleName)
      }
    }
  }

  private fun ensureJLFileSystem(next: (Boolean, String?) -> Unit) {
    val openFileSystem = {
      dialStage("prepare", 0)
      manager.listJLWatchList(object : JLWatchFaceManager.OnWatchDialInfoGetListener {
        override fun onGettingWatchDialInfo() = Unit
        override fun onWatchDialInfoGetStart() = Unit
        override fun onWatchDialInfoGetComplete() = Unit

        override fun onWatchDialInfoGetSuccess(systemFatFiles: MutableList<FatFile>?, serverFatFiles: MutableList<FatFile>?, picFatFile: FatFile?) {
          mainHandler.post { next(true, null) }
        }

        override fun onWatchDialInfoGetFailed(error: BaseError?) {
          mainHandler.post { next(false, error?.message ?: "listJLWatchList") }
        }
      })
    }
    val authenticate = {
      if (jlAuthed) {
        openFileSystem()
      } else {
        manager.startJLDeviceAuth(object : RcspAuthResponse {
          override fun onRcspAuthStart() = Unit

          override fun onRcspAuthSuccess() {
            jlAuthed = true
            mainHandler.post { openFileSystem() }
          }

          override fun onRcspAuthFailed() {
            mainHandler.post { next(false, "JL auth") }
          }
        })
      }
    }
    if (manager.isJLNotifyOpened()) {
      authenticate()
    } else {
      manager.openJLDataNotify(object : BleNotifyResponse {
        override fun onNotify(service: UUID?, character: UUID?, value: ByteArray?) = Unit

        override fun onResponse(code: Int) {
          manager.changeMTU(247, IMtuChangeListener { mainHandler.post { authenticate() } })
        }
      })
    }
  }

  companion object {
    private const val DEFAULT_PASSWORD = "0000"
    private const val ECG_GAIN = 20 // EcgUtil kuchaytirishi (vendor demo qiymati)
    private const val DISCONNECT_ALL_WAIT_MS = 4_000L // "hamma soatlarni uzish": tizim aloqalarni yopishini kutish
    private const val BT_MEDIA_DELAY_MS = 2_000L // ulanishdagi dastlabki buyruqlardan keyin audio aloqani moslash
    private const val JL_ERR_VERSION_NOT_MATCH = 16896 // Jieli WatchError: "File information does not match"
    /** History sinxroni: JS'dagi tur nomi → SDK turi. */
    private val MANUAL_TYPES = mapOf(
      "bp" to DeviceManualDataType.BLOOD_PRESSURE,
      "hr" to DeviceManualDataType.HEART_RATE,
      "spo2" to DeviceManualDataType.BLOOD_OXYGEN,
      "temp" to DeviceManualDataType.BODY_TEMPERATURE,
      "glucose" to DeviceManualDataType.BLOOD_GLUCOSE,
      "blood" to DeviceManualDataType.BLOOD_COMPOSITION,
      "hrv" to DeviceManualDataType.HRV,
      "met" to DeviceManualDataType.MET,
    )

    @Volatile private var sdkInitialized = false

    // Fonda ulanib turish
    private const val PREFS_NAME = "veepoo_watch"
    private const val KEY_KEEP_ID = "keep_alive_id"
    private val RECONNECT_DELAYS_MS = longArrayOf(5_000L, 15_000L, 60_000L, 120_000L, 300_000L)
    private const val RECONNECT_TIMEOUT_MS = 40_000L // bitta qayta ulanish urinishi shundan uzoq cho'zilmasin
    private const val INIT_RECONNECT_DELAY_MS = 500L
    /** JS matn yubormagan bo'lsa (eski JS yoki ilova hali ochilmagan). */
    private val DEFAULT_TEXTS = mapOf(
      "channel" to "Soat bilan aloqa",
      "connected" to "Soat ulangan",
      "reconnecting" to "Soat qidirilmoqda…",
      "bluetoothOff" to "Bluetooth o'chiq: soat ulanmagan",
      "disconnect" to "Uzish",
      // Rutinalar (RoutineNotice): shablonlar, o'lchov nomlari (ro'yxat va gap ichida) va birliklar.
      "routineOne" to "Soat {every} {metric} o'lchaydi",
      "routineMany" to "Soat {n} ta o'lchovni avtomatik o'lchaydi",
      "routineLine" to "{name} — {every}",
      "routineNext" to "Keyingisi: {time} · {names}",
      "routineLast" to "Oxirgi: {name} {value} · {time}",
      "routinePausedReconnecting" to "Soat uzildi — o'lchovlar to'xtab turibdi. Qayta ulanmoqda…",
      "routinePausedBluetooth" to "Bluetooth o'chiq — o'lchovlar to'xtab turibdi",
      "every.min" to "har {n} daqiqada",
      "every.hour" to "har {n} soatda",
      "name.pulse" to "Puls",
      "name.pressurePump" to "Bosim (nasos)",
      "name.oxygen" to "Kislorod",
      "name.temperature" to "Temperatura",
      "name.sugar" to "Shakar",
      "name.blood" to "Qon tahlili",
      "name.stress" to "Stress",
      "metric.pulse" to "puls",
      "metric.pressurePump" to "bosim",
      "metric.oxygen" to "qondagi kislorod",
      "metric.temperature" to "harorat",
      "metric.sugar" to "qondagi shakar",
      "metric.blood" to "qon tahlili",
      "metric.stress" to "stress",
      "unit.pulse" to "zarb/daq",
      "unit.pressurePump" to "mmHg",
      "unit.oxygen" to "% SpO2",
      "unit.temperature" to "°C",
      "unit.sugar" to "mmol/l",
      "unit.blood" to "ko'rsatkich me'yorda",
      "unit.stress" to "/ 100",
    )

    private const val FORWARD_GAP_MS = 1_500L // ketma-ket uzatiladigan telefon bildirishnomalari orasida
    private const val SOCIAL_PACKET2_WAIT_MS = 1_200L // birinchi paketdan keyin ikkinchisini kutish
    private const val SOCIAL_REPLY_WAIT_MS = 5_000L // soat umuman javob bermasa

    /** JS kaliti → FunctionSocailMsgData maydoni (iOS'dagi nomlar bilan bir xil: WatchController.swift notifyTypes). */
    private val SOCIAL_FIELDS: Map<String, SocialField> = mapOf(
      "call" to SocialField({ it.phone }, { d, s -> d.phone = s }),
      "sms" to SocialField({ it.msg }, { d, s -> d.msg = s }),
      "wechat" to SocialField({ it.wechat }, { d, s -> d.wechat = s }),
      "qq" to SocialField({ it.qq }, { d, s -> d.qq = s }),
      "sina" to SocialField({ it.sina }, { d, s -> d.sina = s }),
      "facebook" to SocialField({ it.facebook }, { d, s -> d.facebook = s }),
      "x" to SocialField({ it.twitter }, { d, s -> d.twitter = s }),
      "flickr" to SocialField({ it.flickr }, { d, s -> d.flickr = s }),
      "linkedin" to SocialField({ it.linkin }, { d, s -> d.linkin = s }),
      "whatsapp" to SocialField({ it.whats }, { d, s -> d.whats = s }),
      "line" to SocialField({ it.line }, { d, s -> d.line = s }),
      "instagram" to SocialField({ it.instagram }, { d, s -> d.instagram = s }),
      "snapchat" to SocialField({ it.snapchat }, { d, s -> d.snapchat = s }),
      "skype" to SocialField({ it.skype }, { d, s -> d.skype = s }),
      "gmail" to SocialField({ it.gmail }, { d, s -> d.gmail = s }),
      "dingtalk" to SocialField({ it.dingding }, { d, s -> d.dingding = s }),
      "wechatWork" to SocialField({ it.wxWork }, { d, s -> d.wxWork = s }),
      "other" to SocialField({ it.other }, { d, s -> d.other = s }),
      "tiktok" to SocialField({ it.tikTok }, { d, s -> d.tikTok = s }),
      "telegram" to SocialField({ it.telegram }, { d, s -> d.telegram = s }),
      "connected2" to SocialField({ it.connected2_me }, { d, s -> d.connected2_me = s }),
      "kakaotalk" to SocialField({ it.kakaoTalk }, { d, s -> d.kakaoTalk = s }),
      "messenger" to SocialField({ it.messenger }, { d, s -> d.messenger = s }),
      "zalo" to SocialField({ it.zalo }, { d, s -> d.zalo = s }),
      "viber" to SocialField({ it.viber }, { d, s -> d.viber = s }),
    )
    /** SDK hujjati: birinchi paket — 17 tur va "boshqa", ikkinchisi — qolganlari (soat qo'llasa). */
    private val SOCIAL_PACKET2 = setOf("tiktok", "telegram", "connected2", "kakaotalk", "messenger", "zalo", "viber")
    private val SOCIAL_PACKET1 = SOCIAL_FIELDS.keys - SOCIAL_PACKET2
    /** Uzatiladigan ilovalar (WatchNotifyListener) soatga shu turda boradi: ekranda o'z belgisi bilan chiqadi. */
    private val FORWARD_KINDS = mapOf(
      "telegram" to ESocailMsg.TELEGRAM,
      "whatsapp" to ESocailMsg.WHATS,
      "instagram" to ESocailMsg.INSTAGRAM,
    )

    @Volatile private var instance: WatchController? = null

    /** Jarayon uchun yagona controller: Expo moduli ham, foreground servis ham shu bilan ishlaydi. */
    fun shared(context: Context): WatchController =
      instance ?: synchronized(this) {
        instance ?: WatchController(context).also { instance = it }
      }

    /** Bor controller (yaratmaydi): bildirishnoma tinglovchisi soat ulanmagan bo'lsa ulanishni boshlab yubormasin. */
    fun current(): WatchController? = instance
  }
}

/** FunctionSocailMsgData'ning bitta maydoni (soatdagi bitta bildirishnoma kaliti). */
private class SocialField(
  val get: (FunctionSocailMsgData) -> EFunctionStatus?,
  val set: (FunctionSocailMsgData, EFunctionStatus) -> Unit,
)
