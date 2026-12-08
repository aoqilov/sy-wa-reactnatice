# Backend: Oila (family) moduli — reja

Oila moduli foydalanuvchiga o'z sog'liq o'lchovlarini yaqinlariga **faqat ko'rish uchun** ochishga imkon beradi.
Ilovada u to'liq tayyor, lekin hozir **mock**: ikkinchi tomon, raqam bo'yicha qidiruv va qarindoshning o'lchovlari
telefonda taqlid qilinadi. Bu hujjat: 1) ilovada qanday ishlashi, 2) backendga nima kerakligi.

## 1. Ilovada qanday ishlaydi

### 1.1 Asosiy tushuncha: bog'lanish = bir yo'nalishli ruxsat

- **Egasi (owner)** — ma'lumotini ulashadigan odam. **Kuzatuvchi (viewer)** — uni ko'radigan odam.
- Bitta bog'lanish faqat bir tomonga ishlaydi: ota o'g'liga ruxsat bersa, o'g'il otani ko'radi, ota o'g'ilni emas.
  Ikki tomonlama bo'lishi uchun ikkita alohida bog'lanish kerak.
- Har tomon ikkinchisini o'zi xohlagan nom bilan saqlaydi (nom 1–30 belgi):
  - `owner_label` — egasi kuzatuvchini nima deb saqlagan ("Katta o'g'lim"). Kuzatuvchiga taklifda ko'rsatiladi:
    "Sizni «Katta o'g'lim» deb saqladi".
  - `viewer_label` — kuzatuvchi egasini nima deb saqlagan ("Otam"). Faqat kuzatuvchining o'ziga ko'rinadi.
    Tarix sahifasida qarindosh shu nom bilan chiqadi.

### 1.2 Oqim

1. **Egasi taklif yuboradi.** Profil → Oila → "Ruxsat berish" → telefon raqami → "Qidirish".
   - Raqam ilovada ro'yxatdan o'tmagan bo'lsa: "Bu raqam ilovada ro'yxatdan o'tmagan".
   - Bu odamga allaqachon ruxsat berilgan bo'lsa (kutilmoqda yoki qabul qilingan): "allaqachon ruxsat berilgan".
   - Topilsa, uning ism-familiyasi va raqami ko'rsatiladi. Egasi "U siz uchun kim?" degan nomni yozadi (tayyor
     variantlar bor: "Katta o'g'lim", "Qizim", "Turmush o'rtog'im"...). Rozilik matnini ko'radi va "Ruxsat berish" ni
     bosadi. Holat: **Kutilmoqda**.
2. **Kuzatuvchi taklifni oladi.** Bildirishnoma "Yangi taklif" → taklif sahifasi: egasining ismi, raqami,
   "Sizni «Katta o'g'lim» deb saqladi". Kuzatuvchi "U siz uchun kim?" nomini yozadi ("Otam") →
   **Qabul qilish** yoki **Rad etish**.
3. **Qabul qilinsa.** Egasiga bildirishnoma: "«Katta o'g'lim» (Karimov Akmal) endi ma'lumotlaringizni ko'ra oladi".
   Egasida holat **Ko'ra oladi**. Kuzatuvchida egasi "Men kuzatayotganlar" bo'limiga o'tadi. Tarix sahifasining
   tepasida odamlar tablari paydo bo'ladi ("Men", "Otam" ...). Tab tanlansa, o'sha odamning o'lchovlari faqat
   o'qish uchun ko'rinadi.
4. **Rad etilsa.** Taklif kuzatuvchida yo'qoladi. Egasida holat **Rad etdi**. Egasi qayta taklif yuborishi mumkin,
   yangi taklif eskisining o'rnini oladi.
5. **Bekor qilish.**
   - Egasi: "Ruxsatni bekor qilish" (yoki rad etilganini "Ro'yxatdan o'chirish").
   - Kuzatuvchi: "Kuzatishni to'xtatish".
   - Ikkala holatda bog'lanish o'chadi va kuzatuvchi **darhol** ko'rish huquqini yo'qotadi.

Oila sahifasi uch bo'limdan iborat:

| Bo'lim | Nima | Server tomonidan |
|---|---|---|
| Yangi takliflar | menga kelgan, javob berilmagan | `incoming`, `pending` |
| Men kuzatayotganlar | men qabul qilganlar | `incoming`, `accepted` |
| Ma'lumotlarimni ko'radiganlar | men ruxsat berganlar, holati bilan | `outgoing`, istalgan holat |

### 1.3 Qarindoshning tarixida nima ko'rinadi

- O'lchov turlari: `pulse`, `pressure_pump`, `oxygen`, `temperature`, `sugar`, `blood`. Rozilik matnida aynan shular
  sanab o'tilgan: "puls, bosim, kislorod, harorat, shakar, qon tahlili".
- Oxirgi 15 kun, barcha manbalar (`app`, `watch`, `auto`). Sarlavhada "Otam · oxirgi o'lchov: 2 soat oldin".
- **Ko'rinmaydi:** qadam, uyqu, tana tarkibi (`body_comp`), EKG, HRV. Ilovada "hozircha faqat o'zingiz uchun" deb
  yozilgan.

### 1.4 Mock'da nima taqlid qilinadi (backendda bo'lmaydi)

- 4 ta soxta foydalanuvchi va ularning raqamlari. Ularning o'lchovlari ilovada generatsiya qilinadi.
- Yuborilgan taklifni "ikkinchi tomon" 5 soniyada o'zi qabul qiladi.
- "Sinov" tugmasi menga kiruvchi taklif yuboradi.
- Bildirishnomalar ilova ichidagi banner. Push yo'q.

Bularning hammasi API bilan almashtiriladi, ekranlar o'zgarmaydi.

## 2. Backendga nima kerak

### 2.1 Ma'lumot modeli

```
family_links
  id             uuid PK
  owner_id       uuid → users   // ma'lumot egasi
  viewer_id      uuid → users   // ko'radigan
  owner_label    text 1–30      // egasi kuzatuvchini nima deb saqlagan
  viewer_label   text 1–30 null // kuzatuvchi egasini nima deb saqlagan (qabul qilganda)
  status         pending | accepted | declined
  created_at, updated_at, responded_at   bigint (ms)
  UNIQUE (owner_id, viewer_id)
  CHECK  (owner_id <> viewer_id)
```

Bir juftlik va bir yo'nalish uchun bitta qator bo'ladi. Qayta taklif shu qatorni yangilaydi. `DELETE` qatorni
o'chiradi.

Holatlar:

```
            yaratish
               │
               ▼
          ┌─────────┐   accept    ┌──────────┐
          │ pending │ ──────────▶ │ accepted │
          └─────────┘             └──────────┘
             │   ▲
     decline │   │ qayta taklif (egasi)
             ▼   │
          ┌──────────┐
          │ declined │
          └──────────┘

  Istalgan holatdan: DELETE (egasi yoki kuzatuvchi) → qator o'chadi
```

### 2.2 Endpointlar

Hammasi `BearerAuth` bilan ishlaydi, xatolar mavjud formatda: `{ error: { code, message, field? } }`.

| Metod | Yo'l | Kim | Vazifasi |
|---|---|---|---|
| POST | `/api/v1/family/lookup` | har kim | raqam bo'yicha ro'yxatdan o'tgan foydalanuvchini topish |
| POST | `/api/v1/family/links` | egasi | taklif yaratish (yoki rad etilganini qayta yuborish) |
| GET | `/api/v1/family/links` | har kim | mening kiruvchi va chiquvchi bog'lanishlarim |
| POST | `/api/v1/family/links/{id}/accept` | kuzatuvchi | qabul qilish + o'z nomini berish |
| POST | `/api/v1/family/links/{id}/decline` | kuzatuvchi | rad etish |
| DELETE | `/api/v1/family/links/{id}` | egasi yoki kuzatuvchi | ruxsatni bekor qilish / kuzatishni to'xtatish |
| GET | `/api/v1/history/measurements?user_id=` | kuzatuvchi | qarindoshning o'lchovlari (mavjud endpoint + parametr) |
| GET | `/api/v1/history/summary?user_id=` | kuzatuvchi | qarindoshning kunlik agregatlari (mavjud endpoint + parametr) |

**`POST /family/lookup`.** Raqam URL va loglarda qolmasligi uchun body orqali yuboriladi.

```json
// so'rov
{ "phone": "+998901234567" }
// 200
{ "user": { "id": "5b0c…", "first_name": "Akmal", "last_name": "Karimov", "phone": "+998901234567" } }
```

| Holat | Javob |
|---|---|
| ro'yxatdan o'tmagan | 404 `user_not_found` |
| o'z raqami | 400 `self` |
| allaqachon `pending` yoki `accepted` bog'lanish bor | 409 `already_shared` |

**`POST /family/links`.**

```json
{ "user_id": "5b0c…", "label": "Katta o'g'lim" }
```

- Javob: 201 `FamilyLink` (`direction: "out"`, `status: "pending"`).
- Avvalgi `declined` qator bo'lsa, u `pending` ga qaytadi, `owner_label` yangilanadi, `viewer_label` tozalanadi.
- Xatolar: 404 `user_not_found`, 400 `self`, 409 `already_shared`, 400 `label` (bo'sh yoki 30 dan uzun),
  429 `limit` (bog'lanishlar soni chegarasi).

**`GET /family/links`.** Ro'yxat chaqiruvchining nuqtai nazaridan qaytadi:

```json
{
  "outgoing": [
    {
      "id": "c1f2…", "direction": "out", "status": "accepted",
      "user": { "id": "9a7d…", "first_name": "Jasur", "last_name": "Karimov", "phone": "+998935556677" },
      "my_label": "Katta o'g'lim", "their_label": null,
      "created_at": 1796500000000, "updated_at": 1796500300000
    }
  ],
  "incoming": [
    {
      "id": "e8b4…", "direction": "in", "status": "pending",
      "user": { "id": "5b0c…", "first_name": "Akmal", "last_name": "Karimov", "phone": "+998901234567" },
      "my_label": null, "their_label": "Katta o'g'lim",
      "created_at": 1796600000000, "updated_at": 1796600000000
    }
  ],
  "server_time": 1796600100000
}
```

| | `outgoing` (men egasiman) | `incoming` (men kuzatuvchiman) |
|---|---|---|
| `user` | kuzatuvchi | egasi |
| `my_label` | `owner_label` | `viewer_label` (`pending` da `null`) |
| `their_label` | har doim `null` (kuzatuvchining nomi egasiga ko'rinmaydi) | `owner_label` |
| `declined` | ko'rinadi ("Rad etdi") | **ko'rinmaydi** |

**`POST /family/links/{id}/accept`.**

- So'rov: `{ "label": "Otam" }`. Javob: 200 `FamilyLink` (`direction: "in"`, `accepted`).
- Faqat shu bog'lanishning kuzatuvchisi va faqat `pending` holatda. Aks holda 404 `link_not_found`. Ilova buni
  "Taklif topilmadi yoki unga allaqachon javob berilgan" deb ko'rsatadi.

**`POST /family/links/{id}/decline`.** Faqat kuzatuvchi va faqat `pending` holatda. Javob:
`{ "success": true }`, aks holda 404.

**`DELETE /family/links/{id}`.** Egasi (istalgan holatda) yoki kuzatuvchi (`accepted`) chaqiradi. Javob:
`{ "success": true }`. Boshqa foydalanuvchi uchun 404.

### 2.3 Qarindoshning ma'lumoti va ruxsat qoidalari (eng muhim qism)

`GET /history/measurements` va `GET /history/summary` ga ixtiyoriy `user_id` qo'shiladi. Berilmasa, avvalgidek
o'zimniki qaytadi. Berilsa:

1. **Har bir so'rovda** `family_links` da `owner_id = user_id`, `viewer_id = men`, `status = accepted` qator bo'lishi
   tekshiriladi. Bo'lmasa 403 `no_access`. Natija keshlanmaydi: ruxsat bekor qilinsa, keyingi so'rovdayoq yopiladi.
2. Faqat ruxsat etilgan turlar qaytadi: `pulse`, `oxygen`, `pressure_pump`, `temperature`, `sugar`, `blood`.
   `kind` da boshqa tur so'ralsa, u natijadan tushib qoladi (xato emas).
3. Boshqa endpointlar `user_id` ni qabul qilmaydi: `sync/*`, `history/ecg*`, uyqu va qadamlar, `me`, `watch/device`.
   Kuzatuvchi faqat o'qiydi.
4. Bog'lanish id'lari va `user_id` ni taxmin qilib boshqaning ma'lumotiga kirib bo'lmasligi kerak. Begona
   bog'lanishga har qanday amal 404 qaytaradi.

### 2.4 Bildirishnomalar

- **1-bosqich (push yo'q).** Ilova ochilganda va Oila sahifasida `GET /family/links` ni o'qiydi. Oldin ko'rmagan
  o'zgarishni (yangi taklif, qabul qilindi) ilova ichidagi banner bilan ko'rsatadi. Backenddan qo'shimcha narsa
  kerak emas.
- **2-bosqich (push).** `otp/verify` da `device.push_token` allaqachon yig'iladi. Ikki hodisa:
  - taklif keldi → kuzatuvchiga;
  - taklif qabul qilindi → egasiga.

  Rad etish va bekor qilish uchun push yuborilmaydi.

### 2.5 Cheklovlar

- `label`: trim qilinadi, 1–30 belgi.
- `phone`: auth'dagi kabi E.164 (`^\+[1-9][0-9]{1,14}$`).
- Chegara (taklif): 20 ta chiquvchi va 20 ta kiruvchi bog'lanish. `lookup` uchun rate limit, masalan soatiga 30 ta,
  chunki u raqam bo'yicha ismni ochib beradi.
- Akkaunt o'chirilsa, uning ikkala yo'nalishdagi bog'lanishlari ham o'chadi.

## 3. Bajarish tartibi

1. `family_links` jadvali va migratsiya.
2. `lookup`, `POST /family/links`, `GET /family/links`.
3. `accept`, `decline`, `DELETE`.
4. `history/measurements` va `history/summary` ga `user_id` + ruxsat tekshiruvi.
5. Swagger: `Family` tegi, `FamilyLink` va `FamilyUser` sxemalari.
6. *(2-bosqich)* push bildirishnomalar.

## 4. Qabul testlari

A — egasi, B — kuzatuvchi, C — begona.

| # | Holat | Kutilgan natija |
|---|---|---|
| 1 | A `lookup` B ning raqami | B ning ismi va id |
| 2 | `lookup` ro'yxatdan o'tmagan raqam / A ning o'z raqami | 404 `user_not_found` / 400 `self` |
| 3 | A → B taklif ("Katta o'g'lim") | A da `outgoing` `pending`; B da `incoming` `pending`, `their_label: "Katta o'g'lim"` |
| 4 | A shu taklifni qayta yuboradi | 409 `already_shared` |
| 5 | B `history/measurements?user_id=A` (hali qabul qilmagan) | 403 `no_access` |
| 6 | B qabul qiladi ("Otam") | Ikkala tomonda `accepted`. B da `my_label: "Otam"`; A da `their_label: null` |
| 7 | B `history/measurements?user_id=A` | A ning puls/bosim/… o'lchovlari; `body_comp`, `hrv` yo'q |
| 8 | B `history/ecg?user_id=A`, `sync/changes?user_id=A` | 400 (noma'lum parametr). A ning ma'lumoti hech qachon qaytmaydi |
| 9 | C `history/measurements?user_id=A` | 403 `no_access` |
| 10 | C A→B bog'lanishini `accept` / `DELETE` qiladi | 404 |
| 11 | A `DELETE` qiladi, keyin B o'qiydi | Ikkala ro'yxatdan yo'qolgan; B ga 403 |
| 12 | B rad etadi | B ning `incoming` i bo'sh; A da `declined`. A qayta yuboradi → shu qator `pending` |
| 13 | B o'chirilgan bog'lanishni `accept` qiladi | 404 `link_not_found` |
| 14 | B ham A ga ruxsat beradi | Ikkita mustaqil bog'lanish; biri o'chsa, ikkinchisi qoladi |

## 5. Ochiq savollar (mahsulot qarori)

1. **Maxfiylik.** `lookup` istalgan ro'yxatdan o'tgan raqam egasining to'liq ismini ochadi. Muqobil variant:
   qabul qilinmaguncha faqat ism va familiyaning bosh harfi ko'rsatiladi ("Akmal K.").
2. **Ro'yxatdan o'tmagan raqam.** Hozir xato chiqadi. Keyin SMS taklif kerakmi?
3. **Kuzatuvchining nomi** ("Otam") egasiga ko'rinishi kerakmi? Hozir ko'rinmaydi.
4. **Qadam, uyqu, EKG ni ulashish** keyin kerak bo'lsa, rozilik matni o'zgaradi. Mavjud bog'lanishlar uchun qayta
   rozilik so'raladimi?
