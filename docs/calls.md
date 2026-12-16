# Qo'ng'iroqlarni soatga uzatish

Holat (2026-11-12): sinov tugmalari soatda ishladi (qo'ng'iroq oynasi chiqdi, tugmalar `phoneControl` bo'lib keldi).
Haqiqiy qo'ng'iroqlar uchun kalit yozildi, **soatda sinalmagan**.

## Qayerda

- UI: "Soat" sahifasi (`/watch`) → "Bildirishnomalar" kartasi → "Qo'ng'iroqlar" qatori (`src/features/watch/components/notify-card.tsx`, `useCallRow`; 2026-12-16 gacha alohida karta edi). Android'da qator uzatishni yoqadi va soatdagi "Phone" kalitini yozadi; iPhone'da faqat soatdagi kalit.
- JS: `src/shared/watch/call-forward.ts` — ruxsatlar, kalit, holat.
- Native: `CallBridge.kt` (telefon holati, tugmalar), `WatchController.kt` ("qo'ng'iroq" bo'limi).
- Sinov tugmalari: dev panel → "Qo'ng'iroq (sinov)".

## Oqim

1. Kalit yoqilganda JS ruxsat so'raydi: `READ_PHONE_STATE` (majburiy), `READ_CALL_LOG`, `READ_CONTACTS`,
   `ANSWER_PHONE_CALLS` (ixtiyoriy). Kalit native `SharedPreferences` da saqlanadi, soatdagi qo'ng'iroq kaliti ham yoqiladi.
2. Telefon: `PHONE_STATE` broadcast (dinamik ro'yxat, ilova jarayoni tirik bo'lganda).
   - `RINGING` → soatga `sendSocialMsgContent(ContentPhoneSetting(PHONE, ism, raqam))`. Ism kontaktlardan
     (`PhoneLookup`), bo'lmasa raqam, raqam ham bo'lmasa "Noma'lum raqam".
   - Android 9+ broadcast ikki marta keladi (raqamsiz va raqamli): raqamsizida 800 ms kutiladi.
   - `OFFHOOK` / `IDLE` → `offhookOrIdlePhone` (soat qo'ng'iroq oynasini yopadi).
3. Soatdagi tugmalar (`settingPhoneListener`, ulanishda o'rnatiladi):
   - `rejectPhone` → `TelecomManager.endCall()` (Android 9+, `ANSWER_PHONE_CALLS`);
   - `cliencePhone` (ovozsiz) → `STREAM_RING` ni `ADJUST_MUTE`, qo'ng'iroq tugagach qaytariladi;
   - `appAnswerCall` → `acceptRingingCall()`.
   Natija `callAction {action, ok}` hodisasida (jurnal).

## Ovoz: audio aloqa faqat qo'ng'iroq uchun (2026-12-16)

- Foydalanuvchi qarori: soat telefonga audio orqali faqat qo'ng'iroq uchun ulanadi va faqat "Bildirishnomalar" →
  "Qo'ng'iroqlar" yoqiq bo'lsa. Musiqa doim telefonda. Alohida "Soat dinamigi" kartasi olib tashlandi (2026-12-08 dan bor edi).
- Sabab: Veepoo SDK soatning klassik Bluetooth'iga o'zi ulanadi (`setAutoConnectBTBySdk`, standart `true`) va telefonni
  soatga HFP (qo'ng'iroq) bilan birga A2DP (media) orqali ham ulaydi, musiqa soat dinamigidan chiqardi.
- Moslash ("BT звонок" = kalit, "Медиа-аудио" = o'chiq): kalit bosilganda va har ulanishda bir marta.
  - Android (`WatchController.kt`): `setCallForwarding` → `writeCallAudio`; ulanishdan 2 s keyin `syncCallAudio` → `onBtInfo`.
    Kalit yoqiq deb ilovadagi uzatish ham, soatdagi "Phone" ham yoqiq bo'lsa hisoblanadi (`callsOn`).
  - iOS (`BtAudioChannel.swift`, xom `0xBD` kadrlar): `setNotifySwitch("call")` → `set(calls:)`; ulanishdan 3 s keyin soatdagi
    "Phone" o'qiladi → `follow(calls:)`.
- Yoqiq, lekin 10 s ichida audio aloqa bo'lmasa, qator ostida "telefonning Bluetooth sozlamalarida ulang" chiqadi
  (`hooks/use-call-pairing.ts`).
- Ilova kalitni o'chirgach ham musiqa soatda chiqsa: Android sozlamalari → Bluetooth → soat → "Media audio" ni o'chirish.
- Soatda sinalmagan.

## Cheklovlar [?]

- **Ilova butunlay yopilsa ishlamaydi**: o'z foreground servisimiz hali yo'q, BLE ulanish ham jarayon bilan birga
  yo'qoladi. Kerak bo'lsa: `connectedDevice` foreground servis + manifestdagi `PHONE_STATE` qabul qilgich.
- Play Market: `READ_CALL_LOG` cheklangan ruxsat (deklaratsiya kerak). Do'konga chiqishda raqamsiz variant yoki
  `CallScreeningService` ni ko'rib chiqish.
- Ba'zi telefonlarda "Bezovta qilmang" ruxsatisiz ovozni o'chirib bo'lmaydi (`callAction ok: false`).
- Kontaktlarni soatga yozish (`addContact`, SOS) hali qilinmagan.
