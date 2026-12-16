import { NativeModule, requireOptionalNativeModule } from 'expo';

import type { CallForwardStatus, ConnectionEvent, NotifyVariant, VeepooWatchEvents } from './VeepooWatch.types';

declare class VeepooWatchModule extends NativeModule<VeepooWatchEvents> {
  /** Native qismdagi joriy ulanish holati (JS qayta yuklangandan keyin holatni tiklash uchun). */
  getConnectionState(): ConnectionEvent;
  isBluetoothEnabled(): boolean;
  /** Android'ning "Bluetooth'ni yoqing" tizim oynasi. true — yoqildi, false — rad etildi. */
  requestEnableBluetooth(): Promise<boolean>;
  startScan(): void;
  stopScan(): void;
  /** `confirmOnWatch`: true — qo'lda ulash (soat ekranida tasdiq), false — avto-qayta ulash. */
  connect(id: string, confirmOnWatch: boolean): void;
  disconnect(): void;
  /**
   * Telefonga ulangan hamma soatlarni uzadi (Android: o'z ulanishimiz va tizimdagi BLE aloqalari; iOS: faqat o'zimiznikini).
   * ~4 s dan keyin "event" {type: "disconnectAll", found, left: string[]} — hali ulangan qolganlar.
   */
  disconnectAll(): void;
  /**
   * Android: soat fonda ulanib turadi (foreground servis, foydalanuvchi uzmaguncha). Servis bildirishnomasi matnlari
   * joriy tilda — kalitlar: channel, connected, reconnecting, bluetoothOff, disconnect; rutinalar uchun shablonlar
   * (routineOne, routineMany, routineLine, routineNext, routineLast, routinePaused*), `every.*`, `name.*`, `metric.*`,
   * `unit.*` va `openUrl` (bosilganda ochiladigan sahifa). Eski build'da va iOS'da yo'q.
   */
  setBackgroundTexts?(texts: Record<string, string>): void;
  /**
   * Android: rutinalar fonda — jadval saqlanadi va keyingi vaqtga budilnik qo'yiladi; vaqti kelganda Headless JS vazifasi
   * "WatchRoutines" ishga tushadi (ilova yopiq bo'lsa ham). Servis bildirishnomasi rutinalarni ko'rsatadi.
   * Eski build'da va iOS'da yo'q.
   */
  setRoutineSchedule?(
    routines: { key: string; intervalMin: number; enabled: boolean; quietOn?: boolean; quietFrom?: number; quietTo?: number }[],
  ): void;
  /**
   * Android: oxirgi rutina o'lchovi (servis bildirishnomasidagi "Oxirgi: ..." qatori). `value` — ko'rsatiladigan qiymat
   * birliksiz ("72", "126/82"), birlikni native joriy tilda qo'shadi; `at` — ms. Eski build'da va iOS'da yo'q.
   */
  setRoutineLast?(key: string, value: string, at: number): void;
  /**
   * Android: rutinalar fonda o'z vaqtida ishlashi uchun sozlamalar. `exactAlarm` — aniq budilnik ruxsati (Android 14+ da
   * odatda o'chiq), `batteryUnrestricted` — ilova batareya cheklovidan ozod.
   */
  getBackgroundStatus?(): { exactAlarm: boolean; batteryUnrestricted: boolean };
  /** Android 12+: "Budilnik va eslatmalar" ruxsati oynasini ochadi. Ochilsa — true. */
  openExactAlarmSettings?(): boolean;
  /** Android: "Batareya cheklovini olib tashlash" tizim oynasi (bo'lmasa — umumiy ro'yxat). Ochilsa — true. */
  requestIgnoreBatteryOptimizations?(): boolean;

  readBattery(): void;
  startHeart(): void;
  stopHeart(): void;
  startSpo2(): void;
  stopSpo2(): void;
  /** Optik qon bosimi (umumiy rejim). */
  /** EKG: hodisalar "ecg" (soniyada holat), "ecgResult" (natija), "ecgWave" (to'lqin nuqtalari soni). */
  startEcg(): void;
  stopEcg(): void;
  startTemp(): void;
  stopTemp(): void;
  /**
   * Shakar (optik, taxminiy). Hodisalar: "glucose" {progress 0..100, value mmol/l, risk NONE|LOW|MIDDLE|HIGH},
   * "glucoseError" {status NONSUPPORT|LOW_POWER|BUSY|WEARING_ERROR}, "glucoseStop", "glucoseSupport" {detect, any}.
   */
  startGlucose(): void;
  stopGlucose(): void;
  /**
   * Qon tahlili (Normal rejim). Hodisalar: "blood" {progress, uricAcid µmol/l, tcho, tag, hdl, ldl mmol/l},
   * "bloodDone" {qiymatlar}, "bloodError" {state UNSUPPORTED|LOW_POWER|BUSY|WEAR_ERROR|UNKNOWN}, "bloodStop".
   */
  startBloodComponent(): void;
  stopBloodComponent(): void;
  /** HRV (ms). Hodisalar: "hrv" {value}, "hrvError" {state}, "hrvStop". */
  startHrv(): void;
  stopHrv(): void;
  /** Stress 0..100. Hodisalar: "stress" {progress}, "stressDone" {value}, "stressError" {state}, "stressStop". */
  startStress(): void;
  stopStress(): void;
  /** MET. Hodisalar: "met" {progress, value}, "metError" {state}, "metStop". */
  startMet(): void;
  stopMet(): void;
  /**
   * Tana tarkibi (elektrod orqali). Hodisalar: "body" {progress, lead (0 — barmoq tegib turibdi)},
   * "bodyDone" {bmi, fatPct, musclePct, muscleKg, waterPct, boneKg, bmr}, "bodyError" {state}, "bodyStop".
   */
  startBodyComp(): void;
  stopBodyComp(): void;
  /**
   * Soatning o'zida o'lchangan tana tarkibi natijalari. Hodisa "bodyHistory" `{records: [{at: {y, mo, d, h, mi}, id,
   * bmi, fatPct, ...}]}` yoki `{unsupported: true}`.
   */
  readBodyHistory(): void;
  startCuffBp(rawFlag: boolean): void;
  stopCuffBp(): void;
  /** Soatning o'zida o'lchangan bosim yozuvlarini o'qish: natija "manualBp" hodisasi bilan keladi. `sinceSec` — epoch soniya. */
  readManualBp(sinceSec: number): void;
  /**
   * History sinxroni: soat xotirasidagi yozuvlar. `kinds`: "bp" | "hr" | "spo2" | "temp" | "glucose" | "blood".
   * Hodisa "manualData": `{kind, records}` har tur uchun, oxirida `{complete}` yoki `{failed}`.
   */
  readManualData(sinceSec: number, kinds: string[]): void;
  /**
   * Soatning kunlik 5 daqiqalik ma'lumoti (avto-o'lchovlar), bugundan `days` kun. Hodisa "dailyData":
   * `{records}` (har yozuv: y, mo, d, h, mi va hr / hrs / sys / dia / temp / spo2 / glucose / blood), oxirida
   * `{complete}` yoki `{timeout}`.
   */
  readDailyData(days: number): void;
  /** Bitta kun (0 — bugun) [position]-paketdan: faqat yangi qism. "dailyData" {records} / {day, allPackage} / {complete}. */
  readDailyDay(day: number, position: number): void;
  /** Soatdagi matnli budilniklar. Hodisa "textAlarm": `{op, alarms: [{id, hour, minute, repeat, content, open}]}`. */
  readTextAlarms(): void;
  /** `repeat`: 7 belgi, masalan "1111111" (har kuni). */
  addTextAlarm(hour: number, minute: number, repeat: string, content: string): void;
  deleteTextAlarm(id: number): void;
  setTextAlarmOpen(id: number, open: boolean): void;

  readNotificationSwitches(): void;
  setOtherNotifications(on: boolean): void;
  sendNotification(title: string, body: string, variant: NotifyVariant): void;

  /** Soatdagi "qo'ng'iroq eslatmasi" kaliti. Javob "socialSwitch" hodisasida (`phone`). */
  setCallNotifications(on: boolean): void;
  /**
   * Soatdagi Settings → Notifications kalitlari — qaysi turlar soatda ko'rinadi. `keys`: call, sms, telegram, whatsapp, ...,
   * other (ro'yxat: src/shared/watch/notify-switches.ts). Hodisa "notifySwitches": har kalit uchun
   * `{op: "item", key, state}` (SUPPORT_OPEN | SUPPORT_CLOSE | UNSUPPORT | UNKONW), oxirida `{op: "read"}` yoki
   * `{op: "readFailed"}`; iOS'da o'qish cho'zilsa `{op: "wait"}`. Eski build'da yo'q.
   */
  readNotifySwitches?(keys: string[]): void;
  /** Bitta kalit (avval o'qilgan bo'lishi kerak). Hodisa "notifySwitches" `{op: "set" | "setFailed", key, state}`. */
  setNotifySwitch?(key: string, on: boolean): void;
  /**
   * Android: "Bildirishnomalarga kirish" ruxsati berilganmi. Busiz Telegram, WhatsApp, Instagram xabarlari soatga uzatilmaydi
   * (WatchNotifyListener.kt). iOS'da va eski build'da yo'q.
   */
  getNotifyAccess?(): boolean;
  /** Android: shu ruxsat oynasi (Android 11+ da to'g'ridan-to'g'ri ilovaniki). Ochilsa — true. */
  openNotifyAccessSettings?(): boolean;
  /**
   * Soatga kiruvchi qo'ng'iroqni ko'rsatadi (sinov). Hodisalar: "callSent"; soatdagi tugmalar —
   * "phoneControl" {action: "reject" | "silence" | "answer"}.
   */
  sendIncomingCall(name: string, number: string): void;
  /** Qo'ng'iroq tugadi / javob berildi: soat qo'ng'iroq ekranini yopadi. Hodisa "callEnded". */
  endIncomingCall(): void;

  /**
   * Soatning klassik Bluetooth'i (soatdagi "Связь" bo'limi): qo'ng'iroqda soat orqali gaplashish. Hodisa "btInfo":
   * `{op: "read" | "set" | "report", supported: true, status: "CONNECTED" | "DISCONNECTED" | "BROADCASTING", btOpen,
   * autoConnect, media, paired}`, `{op: "readFailed" | "setFailed"}` yoki `{op: "unsupported", supported: false}`.
   * Yozish alohida yo'q: native uni "Qo'ng'iroqlar" kalitiga o'zi moslaydi (Android — `setCallForwarding`, iOS —
   * `setNotifySwitch("call")`, ikkalasida har ulanishda ham), musiqa doim telefonda. Eski build'da yo'q.
   */
  readBtInfo?(): void;
  /** Diagnostika (Android): soatdan kelgan xom kadrlar, hodisa "raw" {hex}. Sinov paneli: raw-probe.ts. */
  setRawLog?(on: boolean): void;
  /** Diagnostika (Android): xom kadr yozish, hex. */
  sendRaw?(hex: string): void;

  /**
   * Haqiqiy qo'ng'iroqlarni soatga uzatish (kalit saqlanadi, ilova qayta ochilganda ham yoqiq qoladi).
   * Ruxsatlarni JS oldindan so'raydi. Hodisalar: "callForward" (holat), "callIncoming", "callAction" {action, ok}.
   */
  setCallForwarding(on: boolean): void;
  getCallForwardStatus(): CallForwardStatus;

  /** Bugungi jami. Hodisa "sportStep" {step, kcal, dis (km)}. */
  readSteps(): void;
  /**
   * Uyqu (soat saqlagan kunlar). Hodisa "sleepData": `{records: [{day, date, down, up ({y, mo, d, h, mi}), all, deep,
   * light (daq), wake, quality, line, precise, ...aniq uyqu ballari}]}` har bo'lak uchun, oxirida `{complete}`.
   */
  readSleep(): void;
  /**
   * Soatdagi salomatlik eslatmalari. Hodisa "healthRemind" {op: "item", item: {type, on, start, end (daqiqa),
   * interval}} har biri uchun, so'ng {op: "read"}; yoki {op: "readFailed" | "unsupported"}.
   */
  readHealthReminds(): void;
  /** Hodisa "healthRemind" {op: "set", item} yoki {op: "setFailed", type}. */
  setHealthRemind(type: string, on: boolean, startMin: number, endMin: number, interval: number): void;
  /** Harakatsizlik eslatmasi (eski API). Hodisa "longSeat" {status, on, start, end, threshold}. */
  readLongSeat(): void;
  setLongSeat(on: boolean, startMin: number, endMin: number, threshold: number): void;
  /** Puls ogohlantirishi. Hodisa "heartWarning" {status, on, high, low}. */
  readHeartWarning(): void;
  setHeartWarning(on: boolean, high: number, low: number): void;
  /** Soatga shaxsiy ma'lumot va maqsadlar (kkal/masofa hisobi, maqsad halqasi). Hodisa "personInfo" {status}. */
  syncPersonInfo(male: boolean, heightCm: number, weightKg: number, age: number, stepGoal: number, sleepGoalMin: number): void;

  readAutoMeasure(): void;
  /** `startMin`/`endMin` manfiy bo'lsa soatdagi joriy oraliq saqlanadi. */
  setAutoMeasure(typeValue: number, on: boolean, intervalMin: number, startMin: number, endMin: number): void;

  /** Soat siferblatlarni qanday qo'llashi. Hodisa "dialInfo" {jl, screenStyle, serverUi, bigTranType, serverCount, appPackage, appVersion}. */
  readDialInfo(): void;
  /**
   * Siferblat do'koni ro'yxati (Veepoo serveri). Hodisa "dialMarket": `{items: [{crc, name, previewUrl, fileUrl, shape,
   * size, available}], currentCrc, shape}` yoki `{error: UNSUPPORTED | NO_INFO | NETWORK, message}`.
   */
  loadDialMarket(deviceNumber: string, deviceTestVersion: string): void;
  /** Yuklab olib soatga o'rnatadi. Hodisa "dialInstall" {stage: download | prepare | clear | transfer | done | error, progress, error?}. */
  installDial(fileUrl: string, crc: string): void;

  /**
   * Avto-o'lchash kalitlari (intervalsiz): S105/E500 intervalli `readAutoMeasure` ni qo'llamaydi, lekin shu kalitlarni biladi.
   * Hodisa "autoSwitches": `{status, heartRate, bloodPressure, hrv, temperature, bloodGlucose, bloodComponent, stress,
   * scientificSleep}` — `status` READ_SUCCESS | SETTING_SUCCESS | FAIL | UNKNOW (iOS: SETTING_FAIL), qolganlari
   * `EFunctionStatus` nomi (SUPPORT_OPEN | SUPPORT_CLOSE | UNSUPPORT). iOS yozishdan keyin faqat o'zgargan kalitni yuboradi,
   * `bloodPressure` va `hrv` ni o'qimaydi; o'qishda status yana READ_WAIT (soat kunlik ma'lumotni uzatyapti, kutilsin) va
   * READ_FAIL (birorta kalit o'qilmadi) bo'ladi.
   */
  readAutoSwitches(): void;
  /**
   * `key`: heartRate | temperature | bloodGlucose | bloodComponent | stress | scientificSleep; faqat Android'da yana
   * bloodPressure | hrv.
   * Avval `readAutoSwitches` kerak; Android'da har yozishdan keyin ham (SDK buyruqni oxirgi o'qilgan holatdan quradi).
   */
  setAutoSwitch(key: string, on: boolean): void;
  /** Kechasi SpO2 avto-o'lchash. Hodisa "spo2Night": `{result, open, startMin, endMin}` (`result` — `EAllSetStatus` nomi). */
  readSpo2Night(): void;
  /** `startMin`/`endMin` — kun boshidan daqiqa (masalan 22:00 = 1320 .. 08:00 = 480). */
  setSpo2Night(on: boolean, startMin: number, endMin: number): void;
}

// Native modulni JSI orqali yuklaydi. Web'da `VeepooWatch.web.ts` (bo'sh stub) ishlatiladi.
// Modul faqat uni o'z ichiga olgan dev build'da bor. Expo Go'da, eski build'da va iOS'da (iOS qismi
// hali yozilmagan) u topilmaydi: `requireNativeModule` import paytida xato tashlab, butun ekranni
// yiqitardi, shuning uchun `null` qaytaramiz va chaqiruvchi tekshiradi.
export default requireOptionalNativeModule<VeepooWatchModule>('VeepooWatch');
