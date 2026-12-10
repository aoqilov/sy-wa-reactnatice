# Backend: ilovani ulash va do'konga chiqarishdan oldin qolgan talablar

2026-12-08 da yangilangan swagger (`swiger.json`) tekshirildi. Quyidagilar bizning hujjatlarimizdagidek qilingan:

- oila ([backend-family.md](backend-family.md));
- uyqu va qadamlar ([backend-sleep-steps.md](backend-sleep-steps.md));
- profil maqsadlari;
- yangi maydon nomlari, `meta/metrics` va tiplangan `sync/batch`.

Bu hujjatda qolgan 5 ta talab va 2 ta mayda swagger tuzatishi.

| # | Talab | Qachongacha kerak |
|---|---|---|
| 1 | Harorat validatsiyasi (`multipleOf: 0.1`) | ilovani ulashdan oldin |
| 2 | Refresh token: qayta ishlatish oynasi va aniq xato kodlari | ilovani ulashdan oldin |
| 3 | SMS orqali haqiqiy OTP | do'konga chiqishdan oldin |
| 4 | Akkauntni o'chirish (`DELETE /me`) | do'konga chiqishdan oldin |
| 5 | Push tokenni yangilash | oila push bildirishnomalaridan oldin |
| 6 | Swagger: xato kodlari ro'yxati, versiya | ilovani ulashdan oldin |

**Ilova haqida eslatma.** Ilova internetsiz to'liq ishlaydi: o'lchovlar telefonda saqlanadi, server faqat sinxron va
zaxira uchun. Foydalanuvchilar orasida keksa odamlar ko'p, ularda internet uzilib-ulanib turadi. Shuning uchun
tarmoq uzilishi hech qachon akkauntdan chiqarib yubormasligi va ma'lumot yo'qotmasligi kerak (2-bo'lim shu haqida).

## 1. Harorat: `multipleOf: 0.1`

**Muammo.** `temperature_c` da `multipleOf: 0.1` bor (`MeasurementInput_temperature` va `MeasurementResponse`).
JavaScript'da kasr sonlar aniq emas: `36.9 / 0.1 = 368.99999999999994`. Ajv `multipleOfPrecision` sozlamasisiz
bunday qiymatni butun son emas deb hisoblaydi va rad etadi.

Ajv 8 bilan sinov: 30.0 dan 45.0 gacha 0.1 qadamdagi 151 ta qiymatdan **56 tasi rad etildi**. Ular orasida
normal oraliqdagi 36.3, 36.4, 36.8, 36.9 ham bor. Server boshqa validator ishlatsa, natija boshqacha bo'lishi mumkin,
shuning uchun avval 1-qabul testi bilan tekshiring.

**Talab.** 0.1 aniqlikdagi har qanday harorat 30.0–45.0 oralig'ida qabul qilinsin. Variantlar:

- `multipleOf` ni olib tashlash va serverda yaxlitlab saqlash: `Math.round(v * 10) / 10`;
- yoki Ajv'da `multipleOfPrecision: 6` ni yoqish. `sync/batch` yozuvlari alohida Ajv nusxasi bilan tekshirilsa,
  sozlama o'sha nusxada ham bo'lishi kerak.

Ilova haroratni 0.1 aniqlikda yuboradi (`36.9`).

## 2. Refresh token: qayta ishlatish oynasi

**Muammo.** Hozir refresh token bir marta ishlatiladi. Internet beqaror bo'lganda shunday bo'ladi:

1. Ilova `POST /auth/refresh` ni R1 bilan yuboradi.
2. Server R1 ni bekor qilib, yangi juftlik (R2) beradi.
3. Javob telefonga yetib kelmaydi: internet uzildi yoki ilova fonda to'xtatildi.
4. Ilovada faqat R1 qoladi. Keyingi urinishda 401 keladi va foydalanuvchi akkauntdan chiqib qoladi.
   Qayta kirish uchun SMS kodi kerak bo'ladi, keksa foydalanuvchi uchun bu qiyin.

Ilova tomonida buni hal qilib bo'lmaydi: R2 telefonga hech qachon yetib kelmagan.

**Talab.**

- Rotatsiya qoladi.
- **Qayta ishlatish oynasi, 60 soniya.** R1 almashtirilganidan keyin 60 soniya ichida qayta kelsa, xato qaytmaydi:
  yangi juftlik beriladi, R1 almashtirilganda berilgan juftlik (R2) esa bekor qilinadi.
- **Qayta ishlatishni aniqlash.** R1 60 soniyadan keyin kelsa, token o'g'irlangan deb hisoblanadi: shu sessiyaning
  hamma tokenlari bekor qilinadi, javob 401 `refresh_reused`.
- **Sirpanuvchi muddat.** Har bir refresh'da `refresh_expires_in` (60 kun) yangidan boshlansin. Hozir shundaymi, swagger'da
  yozib qo'ying.
- **401 faqat token haqiqatan yaroqsiz bo'lganda,** aniq kod bilan:

  | Kod | Qachon |
  |---|---|
  | `refresh_expired` | muddati o'tgan |
  | `refresh_revoked` | `logout` yoki akkaunt o'chirilgan |
  | `refresh_reused` | oynadan keyin qayta ishlatilgan |

  Server muammosi (baza, tarmoq) bo'lsa, 5xx qaytsin, 401 emas.

**Ilova nima qiladi (ma'lumot uchun).** Refresh'ni bitta so'rovga yig'adi: fondagi vazifa va ilova bir vaqtda
refresh qilmaydi. Tarmoq xatosi va 5xx bo'lsa, tokenni saqlab, keyin qayta urinadi. Faqat yuqoridagi uchta kodda qayta
kirishni so'raydi. O'shanda ham telefondagi ma'lumot o'chmaydi va yuborilmagan o'lchovlar navbatda qoladi.

## 3. SMS orqali OTP

**Hozir.** `otp/request` SMS yubormaydi, kod doim `666777`.

**Talab.**

- Tasodifiy 6 xonali kod haqiqiy SMS orqali yuboriladi. Kod 5 daqiqa amal qiladi (hozirgidek), `retry_after` saqlanadi.
- Bitta kodga noto'g'ri urinishlar chegarasi, masalan 5 ta. Undan keyin kod bekor bo'ladi va yangisini so'rash kerak.
- **Doimiy kod faqat sinov raqamlari uchun.** Raqamlar ro'yxati env orqali beriladi, boshqa raqamlarda `666777` ishlamaydi.
  Sabab: App Store va Google Play tekshiruvchilariga kirish uchun demo akkaunt berish kerak, unga SMS kelmaydi.
- SMS matnida faqat kod va ilova nomi bo'lsin.

## 4. Akkauntni o'chirish: `DELETE /api/v1/me`

**Sabab.** App Store (Review Guidelines 5.1.1(v)) va Google Play talabi: ilovada akkaunt ochish mumkin bo'lsa, uni ilova
ichidan o'chirish ham mumkin bo'lishi kerak. Google Play bundan tashqari o'chirishni so'rash uchun veb-sahifa havolasini
ham so'raydi (Data safety formasi). Bularsiz ilova tekshiruvdan o'tmaydi.

**Oqim.**

1. Ilova foydalanuvchining o'z raqamiga `POST /auth/otp/request` yuboradi, foydalanuvchi kodni kiritadi.
2. `DELETE /api/v1/me`, Bearer bilan:

   ```json
   { "code": "123456" }
   ```

   Kod talab qilinadi: o'g'irlangan access token bilan akkauntni o'chirib bo'lmasin.
3. Javob: 200 `{ "success": true }`. Noto'g'ri yoki muddati o'tgan kod: mavjud xato formatida (`invalid_code` va hokazo).

**Nima o'chadi.**

- foydalanuvchi;
- barcha sessiyalar va refresh tokenlar;
- o'lchovlar, EKG, uyqu, qadamlar va soatlar;
- oila bog'lanishlari, ikkala yo'nalishda ham. Qarindoshlarda bu odam ro'yxatdan yo'qoladi, uning tarixiga so'rov 403
  `no_access` qaytaradi.

Kirish darhol yopiladi. Ma'lumot darhol o'chiriladimi yoki biroz saqlanadimi, bu mahsulot qarori (9-bo'lim, 2-savol).
Shu raqam bilan keyingi `otp/verify` yangi akkaunt ochadi (`is_new: true`).

## 5. Push tokenni yangilash

**Hozir.** `push_token` faqat `otp/verify` da yuboriladi. Lekin token keyin o'zgaradi:

- ilova qayta o'rnatilganda yoki ma'lumoti tozalanganda;
- FCM yoki APNs tokenni yangilaganda;
- foydalanuvchi bildirishnomaga ruxsatni kirgandan keyin berganda.

Oila push bildirishnomalari (taklif keldi, qabul qilindi; [backend-family.md](backend-family.md) 2.4, 2-bosqich)
shu tokenga bog'liq.

**Talab.** `PUT /api/v1/me/device`, Bearer bilan:

```json
{ "device_id": "…", "platform": "android", "app_version": "1.0.3", "push_token": "…" }
```

- Joriy sessiyaning qurilma yozuvini yangilaydi. Javob: 200 `{ "success": true }`. Idempotent.
- `push_token: null`: bu sessiyaga push yuborilmaydi (foydalanuvchi ruxsatni o'chirgan).
- `logout` da shu sessiyaning push tokeni o'chiriladi: chiqib ketgan telefonga boshqa odamning bildirishnomasi bormasin.
- Bitta `push_token` boshqa akkauntga kelsa (shu telefonda boshqa akkauntga kirildi), eski akkauntdan olib tashlanadi.

## 6. Swagger: mayda tuzatishlar

1. **Xato kodlari ro'yxati.** `rejected[].code` va `error.code` hozir oddiy `string`. Ilova xabarlarni shu kodlar
   bo'yicha tarjima qiladi, shuning uchun har bir endpoint uchun mumkin bo'lgan kodlarni `enum` yoki description'da
   sanab chiqing. Masalan, `family/lookup` da `user_not_found, self, already_shared, limit` deb yozilgan, boshqalarida yo'q.
   `rejected[].entity` ham enum bo'lsin: `measurements`, `ecg`, `steps`, `sleep`.
2. **Versiya.** Sxema katta o'zgardi, lekin `info.version` hali `0.1.0`. Har o'zgarishda versiyani ko'taring
   (masalan, hozir `0.2.0`) va qisqa o'zgarishlar ro'yxatini yuritib boring. Ilova qaysi sxema bo'yicha yozilganini shundan biladi.

## 7. Bajarish tartibi

1. Harorat (1-bo'lim). Kichik o'zgarish, ulashdan oldin.
2. Refresh oynasi va xato kodlari (2-bo'lim).
3. Swagger tuzatishlari (6-bo'lim).
4. `DELETE /me` (4-bo'lim).
5. SMS (3-bo'lim).
6. Push token (5-bo'lim), oila push bildirishnomalari bilan birga.

## 8. Qabul testlari

| # | Bo'lim | Holat | Kutilgan natija |
|---|---|---|---|
| 1 | 1 | Batch: 151 ta `temperature`, 30.0 dan 45.0 gacha 0.1 qadam bilan | `accepted.measurements = 151`, `rejected` bo'sh |
| 2 | 2 | R1 bilan refresh, keyin 10 soniya ichida yana R1 | Ikkalasi 200. Birinchisida berilgan refresh token endi 401 |
| 3 | 2 | R1 almashtirilgandan 61 soniya keyin R1 | 401 `refresh_reused`, sessiyaning hamma tokenlari bekor |
| 4 | 2 | Muddati o'tgan refresh / `logout` dan keyingi refresh | 401 `refresh_expired` / 401 `refresh_revoked` |
| 5 | 2 | Baza ishlamayotganda refresh | 503, 401 emas. Token bekor qilinmaydi |
| 6 | 3 | Haqiqiy raqamga `otp/request` | SMS keladi, `666777` bu raqamda ishlamaydi |
| 7 | 3 | Sinov raqamiga `666777` | Kirish ishlaydi |
| 8 | 3 | Bitta kodga 5 marta noto'g'ri | Kod bekor, to'g'ri kod ham endi ishlamaydi |
| 9 | 4 | `DELETE /me` noto'g'ri kod bilan | Xato, akkaunt o'chmaydi |
| 10 | 4 | `DELETE /me` to'g'ri kod bilan, keyin eski access/refresh token | 200; keyin 401 |
| 11 | 4 | A o'chirildi, B A ning kuzatuvchisi edi | B ning `GET /family/links` ida A yo'q; `history/measurements?user_id=A` 403 |
| 12 | 4 | O'chirilgan raqam bilan `otp/verify` | `is_new: true`, tarix bo'sh |
| 13 | 5 | `PUT /me/device` yangi `push_token` bilan, ikki marta | Ikkalasi 200, bitta yozuv |
| 14 | 5 | `logout`, keyin shu tokenga oila hodisasi | Push yuborilmaydi |
| 15 | 5 | Shu telefonda B akkauntiga kirildi (bir xil `push_token`) | A ning hodisalari bu telefonga bormaydi |

## 9. Ochiq savollar (mahsulot qarori)

1. **Refresh muddati.** 60 kun yetadimi? Keksa foydalanuvchi telefonni oylab internetga ulamasligi mumkin. Ilova
   offline baribir ishlaydi, faqat sinxron va oila to'xtaydi. Taklif: 180 kun.
2. **O'chirilgan ma'lumot.** Darhol o'chadimi yoki adashib o'chirganlar uchun 30 kun saqlanib, keyin o'chadimi?
   Ikkinchisida kirish darhol yopiladi, shu raqam bilan 30 kun ichida kirilsa tiklash taklif qilinadi.
3. **SMS.** Qaysi provayder, narxi, SMS matni qaysi tilda?
4. **Oila.** Akkaunt o'chirilganda uning kuzatuvchilariga xabar beriladimi ("Otam akkauntini o'chirdi")?
