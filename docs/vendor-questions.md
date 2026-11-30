 6
  Synapse Watch × Veepoo SDK: open issues and requests

**Device:** S105 / E500 (Veepoo / H Band platform)
**SDKs in use:**
- Android: `vpprotocol-2.3.95.15.aar` + `vpbluetooth-1.20.aar` + Jieli AARs (`github.com/HBandSDK/Android_Ble_SDK`, commit `02fe17e`)
- iOS: `VeepooBleSDK.framework` 2.2.113.15 (`github.com/HBandSDK/iOS_Ble_SDK`, commit `e283b1b`)

**Our app:** a native Android and iOS app that will be published on Google Play and the App Store. It connects to the watch, starts measurements from the phone, reads the watch's history, sets auto-measurement, sends the app's own notifications to the watch and installs watch faces.

The integration works on Android today. Below are the problems we found while reading the SDK documentation, the SDK binaries and the demo apps, and while testing on a real S105. Many of our features depend on things that are **not documented**, or that we had to work out from the SDK bytecode. A firmware or SDK update could break them without warning. For each item we explain what we need from you.

Items are sorted by priority: **P1**: blocks a feature or the store release, **P2**: risk of breaking later, **P3**: missing documentation.

---

## A. Undocumented APIs we already rely on (P1)

### A1. Cuff (air-pump) blood pressure on Android: `startDetectCuffBP`
- This method is in the AAR, but not in the official Android documentation. It is the **only way** to start a cuff BP measurement from the app on the S105.
- From the bytecode, the SDK only sends the command when `FunctionCheckUtil.checkSportModel()` / `isSupportSportModel` is true. It is not clear why a **sport-mode** flag controls the blood pressure measurement.
- The meaning of the `boolean` parameter is not documented. We pass `false`.

**Request:**
1. Official documentation for `startDetectCuffBP` / `stopDetectCuffBP`, `ICuffBPDetectDataListener`, `VPCuffBPTestData` and all `EVPCuffBPTestStatus` values.
2. Please confirm that this API will stay in future SDK versions.
3. Which device flag is the correct support check for cuff BP? Is `isSupportSportModel` correct?
4. What does the `boolean` parameter do?

### A2. Cuff blood pressure on iOS: no API at all
- The iOS SDK has no method to start a cuff BP measurement. `veepooSDKTestBloodStart` is optical only, and the S105 does not support optical BP.
- As a temporary workaround we write the raw frame `90 01 05 00` to characteristic `F0080003` on the SDK's `CBPeripheral`. We read the `0x90` replies from `F0080002` by attaching to the SDK delegate through the Objective-C runtime. This is fragile and could stop working after any SDK update.
- We do not know if the SDK treats these foreign `0x90` frames as its own optical BP replies.

**Request:**
1. An official iOS API for cuff BP, with the same features as Android `startDetectCuffBP`.
2. If that is not possible: official documentation of the `0x90` cuff BP frames (start, stop, reply format), and confirmation that writing them directly is safe alongside the SDK.
3. Does Health Glance (`veepooSDK_healthGlanceTestStart`, `VPHealthGlanceTypeCuffBp`) support cuff BP on the S105? Can we use it instead?

### A3. Sending the app's own notifications to the watch
- Android: we use `sendSocialMsgContent`. The enum `ESocailMsg.APP_CUSTOM_MSG` exists in the AAR but is not documented. The documented fallback is `OTHER`.
- The maximum length of the title and body is not documented.
- iOS: the app cannot send text to the watch. We rely on ANCS forwarding of local notifications. `veepooSDKSendStartTransmissionMessage` is described only for devices with `textAndImageTransmissionType == 1`.

**Request:**
1. Which message type should a third-party app use for its own messages: `APP_CUSTOM_MSG` or `OTHER`? Is `APP_CUSTOM_MSG` supported and stable?
2. What are the maximum title and body lengths (in bytes or characters)? Which encoding is used for Cyrillic and Uzbek Latin characters (`oʻ`, `gʻ`)?
3. Does the S105 support `veepooSDKSendStartTransmissionMessage` on iOS?
4. Does a notification shown on the watch interrupt a measurement that is running at the same moment?

---

## B. Features that fail silently (P1)

### B1. SDK methods return without any callback
From the bytecode, when the SDK's internal support check (`FunctionCheckUtil`) fails, several methods **return silently without calling the listener**. Some of them also show their own `Toast` ("This feature is not supported"). Examples:
- `startDetectBP`: no command, no callback;
- `startDetectBloodComponent`: no command, no callback;
- `readAutoMeasureSettingData` / `setAutoMeasureSettingData`: a Toast, and the listener is never called;
- `startDetectCuffBP`: see A1;
- `startDetectHrv`, `startDetectMet`: see B2.

The app cannot tell the difference between "the watch is not responding" and "the feature is not supported". The user waits until a timeout. A Toast from a library is also against our UI rules.

**Request:**
1. Every method should always report a result: an error callback, a return value or an "unsupported" status.
2. Please remove the Toast from the SDK, or add an option to turn it off.
3. Until then: a list of which support flag each method checks, so we can check it before calling.

### B2. HRV and MET cannot be started from the app on the S105
- The S105 reports `isSupportHRV = true`, but `isSupportHrvAppDetect = false`, so `startDetectHrv` is blocked by the SDK. MET is blocked in the same way (`isSupportMetAppDetect = false`).
- The user can measure HRV only from the watch menu.

**Request:** Is this a firmware limitation? Will a future firmware allow starting HRV from the app?

---

## C. Auto-measurement ("My plan") (P1)

### C1. Interval cannot be set on the S105
- `isSupportAutoMeasure` is false on the S105, so `setAutoMeasureSettingData` (interval and time window) does not work. Only on/off switches work, through `readCustomSetting` / `changeCustomSetting` and `settingSpo2hAutoDetect`.
- Because of this, our app runs the measurement schedule itself, which needs a permanent foreground service on Android.

**Request:**
1. Will the S105 firmware support a configurable auto-measurement interval and time window?
2. When an auto switch is on (heart rate, BP, HRV, temperature, glucose, blood component), **when exactly does the watch measure?** What is the interval, the time window, and does it start at 00:00? We need this to send a reminder to the user before each measurement.
3. Does the SpO2 night measurement have a fixed time window (for example 00:00–07:00)? On iOS we found no way to set the start and end time.
4. iOS: which `VPSettingBaseFunctionType` key controls the blood component auto-measurement? We could not find one.

### C2. How long data is stored on the watch
- `FunctionDeviceSupportData.wathcDay` says 3 days. If the user does not open the app for more than 3 days, the auto-measurement data is lost.

**Request:** Please confirm how many days of each data type (5-minute daily data, manual measurements, sleep, ECG) the S105 stores. What happens when the memory is full?

---

## D. Data units and formats that are not documented (P2)

We currently guess these from field names or from the bytecode. A wrong guess means wrong medical values shown to the user.

| # | Data | Problem | What we need |
|---|---|---|---|
| D1 | **ECG waveform** | For the S105's `ecgType`, `EcgUtil.convertToMvWithValue` returns raw units, hundreds or thousands of times larger than mV. We cannot draw a calibrated ECG (10 mm/mV) | Exact ADC → mV formula and gain for the S105, the real sample rate, and the unit of iOS `VPECGTestDataModel.originalSignals` / `filterSignals` |
| D2 | **Body composition** (`BodyComponent`) | The 14 fields have no units. We assume `fatRate`, `FFM`, `waterContent`, `proteinMass` are kg and the others are %. The docs say values may be "10 times" larger, but not when | Unit and scale of each field, and the rule for the ×10 scaling |
| D3 | **Stress** (`startDetectPressure`) | Result range is not documented | Is it 0–100? What do the ranges mean? |
| D4 | **MET** (`MetoManualData.meto`) | Unit is not documented | Unit and scale |
| D5 | **iOS manual data** (`readManualTestDataWithTimestamp`) | The docs give cholesterol in "umol/L" and uric acid in "mmol/L". This looks reversed compared to Android | Correct units for glucose, lipids and uric acid |
| D6 | **Sleep** (`sleepLine`) | The meaning of each character for normal and precise sleep comes only from the docs and has not been confirmed. On iOS the time format of `VPAccurateSleepModel` and the `sleepType` key are not documented | Confirmed `sleepLine` encoding for both sleep types, time formats, and how to tell which type the device uses |
| D7 | **iOS steps** (`veepooSDK_readStepDataWithDayNumber`) | The dictionary keys (`Step` / `Cal` / `Dis`?) and value types are not documented. On iOS we do not receive steps at all yet | Key names, types and units |
| D8 | **iOS temperature** | The keys are not declared in the header | Key names, and confirmation that the value is ×10 |
| D9 | **Text alarm** `repeatStatus` | The order of the days is not documented | Bit and character order for Monday–Sunday |
| D10 | **Glucose** | Android computes `(raw & 0x1FFF) / 100`. What do the upper bits mean? | Meaning of the upper bits; `risk` levels and their thresholds |

---

## E. SDK bugs we found (P2)

1. **`syncPersonInfo`:** if the sleep goal is outside 0–1440 minutes, it corrupts the step goal. We clamp it on our side.
2. **Optical BP fake progress:** on devices without progress the SDK generates a fake +2% every 1.1 s. When it reaches 100% it drops the real result that arrives later (`isDetectingBp` is false). This does not affect the S105 today, but please fix it.
3. **iOS, several apps connected:** the docs warn that if H Band and another app are connected to the same watch, the SDK can enter an endless read loop. Is there a fix, or a way to detect this so we can warn the user?
4. **Android release builds (R8):** `vpbluetooth` has no consumer ProGuard rules, and the rules in `vpprotocol` are incomplete. In a release build R8 broke device scanning (`ClassCastException: $Proxy12 cannot be cast to e80`). Gson `TypeToken` in the dial list also failed. **Request:** please ship complete `consumer-rules.pro` inside the AARs.
5. **Blood component methods** take the inuker `BleWriteResponse`, while all other methods take `IBleWriteResponse`. Please make this consistent, or document it.

---

## F. Watch faces (dial server) (P1 for the store release)

1. **Package name:** `UiServerHttpUtil.getThemeInfo` takes `appPackName`. Our package is `uz.synapse.watch`. Does it need to be registered on your server? If yes, please register it. We will not use another app's package name.
2. **Every dial was rejected on the S105** with `16896 "File information does not match"` (Jieli `ERR_VERSION_NOT_MATCH`), while the G Band app installs the same dial. The cause: `WatchFileUtil.getJsonFileName` requires the downloaded file to keep its **original file name**. This is not documented. Please document it, or make the SDK independent of the file name.
3. **Unencrypted HTTP:** the SDK contains `http://120.79.208.77:88/api/` next to `https://www.vphband.com:9001/api/`. Android blocks cleartext traffic by default, and the stores require HTTPS. Is the HTTP address still used? Can it be removed?
4. **Availability:** Is there a service level for the dial server and the dial list? What happens to installed apps if the server address changes?
5. Does the S105 (Jieli) need all Jieli libraries (`JL_Watch`, `jl_rcsp`, `jl_bt_ota`, `BmpConvert`) only for watch faces? Can we leave them out if we do not use watch faces?

---

## G. Privacy, medical claims and store review (P1 for the store release)

1. **Data sent to your servers:** which requests does the SDK make to Veepoo servers (dial market, OTA, analytics, anything else)? Which data is sent: MAC address, device number, firmware, user data? We need this for the Google Play Data Safety form, the App Store privacy labels, and the personal data law of Uzbekistan, which requires citizens' personal data to be stored locally.
2. **Medical accuracy:** glucose, blood lipids, uric acid, body composition and ECG are estimates. Do you have published accuracy figures, validation studies or certificates (CE, FDA, other) for the S105? What disclaimer text do you recommend? The App Store and Google Play review health claims strictly.
3. **Paid features:** the docs mention paid features (HRV analysis, ECG diagnosis and rhythm analysis). What are the terms and prices, and how are they activated?
4. **Calibration:** Android `setBloodGlucoseAdjustingData` and `settingBloodComponentCalibration`, and iOS `veepooSDKBloodGlucosePersonalWithOpCode` / `...MultiPersonalWithOpCode`. Are they supported on the S105? Does calibration change the accuracy you report?
5. **Pairing password:** we use the default `"0000"`. If a user has changed the password in H Band, how should a third-party app handle it?

---

## H. Platform and maintenance (P2)

1. **iOS simulator:** all iOS frameworks contain only `arm64` (device). Without a simulator slice we cannot build or test in the simulator or on CI. **Request:** an `.xcframework` with device and simulator slices.
2. **Xcode version:** `VeepooBleSDK` is built with Xcode 26.2. Please keep building with a stable Xcode release and tell us the minimum supported Xcode version.
3. **iOS dependencies:** does `VeepooBleSDK` link without `JL_BLEKit`, `DFUnits`, `JLDialUnit`, `ZipZap` and `GRDFUSDK` when we do not use watch faces or OTA?
4. **SDK versions and changelog:** the Android AAR changed from 2.3.94 to 2.3.95 within one day, and Android (2.3.95.15) and iOS (2.2.113.15) are numbered differently. **Request:** a changelog for each release, advance notice of breaking changes, and a list of which Android and iOS versions match.
5. **Firmware updates:** if the S105 firmware is updated (by H Band or OTA), its behaviour can change, as with the support flags above. How will we know about firmware changes? Is there a firmware changelog? Should our app also do OTA updates (`GRDFUSDK`, `jl_bt_ota`)?
6. **Future models:** if the S105 / E500 is replaced by a new model, will it use the same SDK and protocol? How long will the S105 be produced and supported?
7. **Android requirements:** please confirm that the SDK supports `targetSdk 35/36` (Android 15/16), 16 KB memory pages (the `.so` files we checked are already 16 KB aligned), and the new Bluetooth permissions. Does the SDK request any permissions itself?
8. **Command queue:** the watch runs one command at a time (for example, a measurement while daily data is being read gives "busy"). Please document which commands can run in parallel and what the watch returns when it is busy.

---

## I. Hardware (P1 for mass deployment)

We have tested only a few S105 units, so we have no field data yet. Our users are mostly 45+ and will measure blood pressure every day, often on auto-measurement. These questions decide our warranty, support and stock planning.

### I1. Cuff (air bladder) and pump
1. What is the rated lifetime of the pump and the air bladder (number of inflations)? With auto BP every 30–60 minutes, a user makes 15–30 inflations a day.
2. Does cuff BP accuracy drift as the bladder ages? Is periodic recalibration or replacement needed?
3. Is the strap with the bladder replaceable, and do you sell spare straps? What happens if a user fits a normal strap?
4. Which wrist sizes (circumference) does the cuff support? Is there a size the measurement does not work for?
5. Is cuff BP validated to a standard (ISO 81060-2, ESH, AAMI)? Is there a test report?
6. What is the typical failure mode (leak, pump noise, `SLOW_DEFLATION`, `TOO_MUCH_PRESSURE`)? How should the app detect a broken cuff and tell the user?

### I2. Battery
1. Battery capacity, and rated charge cycles before capacity drops below 80%.
2. Battery life with typical use, and how much one cuff measurement, one ECG and one optical measurement cost (in %). How many cuff measurements fit in one charge?
3. Below what level does the watch refuse measurements (`LOW_POWER`)? The SDK docs say dial installation needs 30% or more.
4. Is the battery replaceable at a service centre?

### I3. Sensors
1. **Optical (HR, SpO2, glucose, lipids):** how do dark skin, tattoos, hair, cold hands and a loose fit affect accuracy? Recommended fit and position?
2. **ECG and body composition electrode:** can the electrode coating wear or corrode with sweat? What contact quality is needed?
3. **Temperature:** is the value wrist skin temperature or an estimated body temperature? How long does it take to settle after the watch is put on? What does `deviceState = 9` (sensor error) mean in hardware?
4. Do sensor values differ between production units? Is each unit calibrated in the factory?

### I4. Hardware variants and production batches
1. The S105 uses a Jieli chip (`CPUType`, `binDataType`, `matchVersions`). Will all future batches use the **same chip, firmware line and support flags**? A different chip or flag in a new batch would break features in our app (see B1, F2).
2. How can the app identify the exact hardware revision (`deviceNumber`, `testFirmware`, other fields)?
3. Will you notify us before a hardware change in a batch we buy?

### I5. Durability and environment
1. Water resistance rating (IP67, IP68, 5 ATM?) **with the cuff**: does the air inlet let water in? Can users shower or swim with it?
2. Operating temperature range. Does cuff BP work in cold weather (our winters go down to −15 °C)?
3. Expected lifetime of the device, and the most common reasons for returns.

### I6. Bluetooth
1. Typical range, and behaviour when the phone is out of range (does the watch keep measuring and storing data?).
2. Only one app can be connected at a time (see E3). What happens if the user also has H Band installed?
3. How much flash memory is free for data and dials? What happens when it is full?

### I7. Certification, warranty and supply
1. Radio and safety certificates: CE (RED), FCC, Bluetooth SIG listing. Documents for import and certification in Uzbekistan.
2. Is the S105 registered as a medical device anywhere? If not, what can we say in marketing?
3. Warranty period, defect rate, RMA process, and spare parts (chargers, straps).
4. Minimum order, lead time, and how long the S105 will be produced (end-of-life notice).

---

## Summary: what we need most

1. Official, stable cuff BP API on **Android and iOS** (A1, A2).
2. The S105 auto-measurement schedule and interval support (C1).
3. SDK methods must always report a result, with no silent return and no Toast (B1).
4. ECG mV formula and body composition units (D1, D2).
5. Dial server package registration and HTTPS only (F1, F3).
6. Data sent to servers and medical accuracy and certificates, for store review (G1, G2).
7. Changelog and notice for SDK and firmware changes (H4, H5).
8. Cuff and battery lifetime, BP validation, and the same hardware in every batch (I1, I2, I4).

Thank you. We can send logs, raw ECG files and test builds for any item.
