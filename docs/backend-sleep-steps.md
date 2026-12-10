# Backend: uyqu (sleep) va qadamlar (steps) — reja

Hozirgi API (`swiger.json`, v0.1.0) `POST /sync/batch` da `sleep[]` va `steps[]` ni qabul qiladi, lekin saqlamaydi
("Sleep va steps hali qo'llanmaydi"). Bu hujjat ularni oxirigacha qo'shish uchun: sxemalar, saqlash qoidasi,
endpointlar va qabul testlari.

## 1. Umumiy qoidalar (mavjud API bilan bir xil)

- Maydonlar `snake_case`. Vaqt — **millisekund** (Unix ms), swagger misolidagi `at: 1796100000000` kabi.
- Yozuv `id` sini ilova beradi va u doim bir xil chiqadi (deterministik). Bir yozuv qayta kelsa — **upsert**, dublikat emas.
- Har bir yozuvda `server_time` (versiya). O'zgarmagan yozuv qayta kelsa `server_time` **ko'tarilmaydi**, aks holda
  `sync/changes` keraksiz yozuvlar bilan to'lib ketadi.
- Kun kaliti `day` / `night` — `"YYYY-MM-DD"`, **telefonning mahalliy sanasi**. Kun chegarasini soat va ilova
  belgilaydi, server uni qayta hisoblamaydi.
- Xatolar mavjud formatda: yozuv bo'yicha `rejected[]` (`entity: "sleep" | "steps"`, `index`, `id`, `code`, `field`).

## 2. Qadamlar (steps)

**Ma'lumot qayerdan:** soat har 5 daqiqada qadam, kkal va masofani yozadi. Ilova ularni kunga yig'adi: kunlik jami +
48 ta 30 daqiqalik bo'lak (00:00 dan). Bugungi kun kun davomida bir necha marta qayta yuboriladi, qiymat o'sib boradi.

Bitta yozuv = bitta kun.

### StepsDayInput

| Maydon | Tip | Majburiy | Cheklov / izoh |
|---|---|---|---|
| `id` | string | ha | `steps-YYYY-MM-DD`, 1–256 |
| `day` | string | ha | `^\d{4}-\d{2}-\d{2}$`, mahalliy sana |
| `watch_device_id` | uuid | yo'q | `PUT /watch/device` qaytargan `id` |
| `steps` | integer | ha | 0–100 000 |
| `kcal` | number | ha | 0–20 000 |
| `km` | number | ha | 0–300 |
| `slots` | integer[] | ha | **aynan 48 ta**, har biri 0–30 000 (30 daqiqadagi qadam) |

```json
{
  "id": "steps-2026-12-07",
  "day": "2026-12-07",
  "watch_device_id": "8f0c1c3e-2b7a-4f0e-9d7a-2a4b6c1e9f10",
  "steps": 9240,
  "kcal": 386.2,
  "km": 6.91,
  "slots": [0,0,0,0,0,0,0,0,0,0,0,0,0,0,412,380,910,1022,305,120,96,210,180,240,388,702,655,190,88,140,
            160,95,120,210,180,320,640,710,402,180,96,0,0,0,0,0,0,0]
}
```

`steps` har doim ham `sum(slots)` ga teng emas (misolda 9240 va 9151): bugungi jami soatdan alohida o'qiladi va 5 daqiqalik yig'indidan
oldinda bo'lishi mumkin. Server tenglikni tekshirmasin.

### Saqlash qoidasi

Kalit `(user_id, day)`. Mavjud kun qayta kelsa — **maydonlar bo'yicha maksimum**:

```
steps    = max(eski.steps, yangi.steps)
kcal     = max(eski.kcal,  yangi.kcal)
km       = max(eski.km,    yangi.km)
slots[i] = max(eski.slots[i], yangi.slots[i])   // i = 0..47
watch_device_id = yangi (bo'lsa), aks holda eski
```

Sabab: kun davomida qiymat faqat o'sadi. Soat bir necha kunni saqlaydi xolos. Ilova qayta o'rnatilsa yoki ikkinchi
telefon ulansa, u kamroq ma'lumot o'qib yuborishi mumkin. "Oxirgi yozuv yutadi" qoidasi bo'lsa, bunday yuborish tarixni
kamaytirib yuboradi. Natija o'zgarmasa `server_time` ko'tarilmaydi.

### StepsDayResponse

`StepsDayInput` + `watch_device_id` (uuid, nullable) + `server_time` (integer).

## 3. Uyqu (sleep)

**Ma'lumot qayerdan:** soat uyquni o'zi aniqlaydi va bir kechani bir yoki bir necha **bo'lak** (segment) qilib beradi,
masalan tungi uyqu + tushki uyqu. Ilova bo'laklarni uyg'ongan kun bo'yicha kechaga yig'adi. Bo'lak yuborilgandan keyin
soat uni qayta o'qisa, tarkibi aniqlashgan bo'lishi mumkin.

Bitta yozuv = bitta bo'lak.

### SleepInput

| Maydon | Tip | Majburiy | Cheklov / izoh |
|---|---|---|---|
| `id` | string | ha | `sleep-<down_at>`, 1–256 |
| `night` | string | ha | `^\d{4}-\d{2}-\d{2}$`, **uyg'ongan** kun (mahalliy). Kechalarga guruhlash shu bo'yicha |
| `watch_device_id` | uuid | yo'q | |
| `down_at` | integer (ms) | ha | uxlagan vaqt |
| `up_at` | integer (ms) | ha | `up_at > down_at`, `up_at − down_at ≤ 20 soat` |
| `total_min` | integer | ha | 1–1200 |
| `deep_min` | integer | ha | 0–1200 |
| `light_min` | integer | ha | 0–1200 |
| `rem_min` | integer | ha | 0–1200 (oddiy rejimda 0) |
| `awake_min` | integer | ha | 0–1200 |
| `wake_count` | integer | ha | 0–500 |
| `quality` | number | ha | 0–1000, soatning xom bahosi (ma'nosi modelga bog'liq) |
| `precise` | boolean | ha | soat "aniq uyqu" rejimida o'lchaganmi (REM shundagina bor) |
| `stages` | object[] | ha | 0–2000 ta, quyida |
| `scores` | object | yo'q | faqat `precise: true` da, quyida |
| `insomnia_times` | integer | yo'q | ≥ 0 |
| `first_deep_min` | integer | yo'q | ≥ 0 |

`stages[]` elementi — gipnogramma bo'lagi:

| Maydon | Tip | Cheklov |
|---|---|---|
| `stage` | string | `deep` \| `light` \| `rem` \| `awake` |
| `from_min` | number | ≥ 0, `down_at` dan boshlab daqiqa |
| `to_min` | number | `> from_min` |

`scores`: `deep`, `efficiency`, `fall_asleep`, `time`, `get_up`, `insomnia` — har biri number, 0–1000, hammasi ixtiyoriy.

```json
{
  "id": "sleep-1796578200000",
  "night": "2026-12-07",
  "watch_device_id": "8f0c1c3e-2b7a-4f0e-9d7a-2a4b6c1e9f10",
  "down_at": 1796578200000,
  "up_at": 1796604600000,
  "total_min": 420,
  "deep_min": 95,
  "light_min": 240,
  "rem_min": 85,
  "awake_min": 20,
  "wake_count": 2,
  "quality": 78,
  "precise": true,
  "stages": [
    { "stage": "light", "from_min": 0, "to_min": 35 },
    { "stage": "deep", "from_min": 35, "to_min": 90 },
    { "stage": "rem", "from_min": 90, "to_min": 115 }
  ],
  "scores": { "deep": 80, "efficiency": 92, "fall_asleep": 75, "time": 88, "get_up": 70, "insomnia": 95 },
  "insomnia_times": 0,
  "first_deep_min": 35
}
```

### Saqlash qoidasi

Kalit `(user_id, id)`. Mavjud bo'lak qayta kelsa — **to'liq almashtirish** (oxirgi yozuv yutadi). Kontent o'zgarmagan
bo'lsa `server_time` ko'tarilmaydi. O'chirish hozircha kerak emas.

### SleepResponse

`SleepInput` + `watch_device_id` (uuid, nullable) + `server_time` (integer).

## 4. Endpoint o'zgarishlari

### 4.1 `POST /api/v1/sync/batch`

- `sleep.items` → `SleepInput`, `steps.items` → `StepsDayInput`. Har bir yozuv alohida tekshiriladi, xatolilari
  `rejected[]` ga tushadi (`entity: "sleep"` yoki `"steps"`).
- `accepted.sleep` va `accepted.steps` — haqiqatda saqlangan (yoki o'zgarishsiz upsert qilingan) yozuvlar soni.
- Description'dagi "Sleep va steps hali qo'llanmaydi" olib tashlanadi.
- Mavjud cheklovlar o'zgarmaydi: 1000 yozuv yoki 5 MiB. Bitta uyqu bo'lagi `stages` bilan odatda 2–10 KB.

### 4.2 `GET /api/v1/sync/changes`

Javobga ikkita massiv qo'shiladi:

```
sleep: SleepResponse[]
steps: StepsDayResponse[]
```

Qoidalar mavjudlari bilan bir xil: `since=0` → oxirgi 30 kun (`night` / `day` bo'yicha), `next_cursor` tugamaguncha
sahifalar, bir yozuv bir necha versiyada kelishi mumkin.

### 4.3 `GET /api/v1/history/steps` (yangi)

| Query | Tip | Izoh |
|---|---|---|
| `from_day` | `YYYY-MM-DD` | kiradi |
| `to_day` | `YYYY-MM-DD` | kiradi |
| `limit` | string | standart 100, maksimum 400 |
| `cursor` | string | |

Javob: `{ items: StepsDayResponse[], next_cursor: string | null }`, `day` bo'yicha kamayish tartibida.

### 4.4 `GET /api/v1/history/sleep` (yangi)

Query: `from_day`, `to_day` (`night` bo'yicha, ikkalasi kiradi), `limit` (standart 100, maksimum 500), `cursor`.

Javob: `{ items: SleepResponse[], next_cursor: string | null }`, `down_at` bo'yicha kamayish tartibida. Kechalarga
yig'ishni ilova o'zi qiladi.

### 4.5 `GET /api/v1/history/summary` (ixtiyoriy, 2-bosqich)

Ilova 7 va 30 kunlik grafiklarni 4.3/4.4 dan o'zi hisoblaydi, shuning uchun bu hozir shart emas. Uzoq davrlar
(3–12 oy) uchun keyinroq `kind` ga qo'shiladi:

- `kind=steps`: `metric` = `steps`, `kcal`, `km` (kunlik qiymat; `day` = yozuvning `day` i);
- `kind=sleep`: `metric` = `total_min`, `deep_min`, `light_min`, `rem_min`, `awake_min` (kecha bo'yicha yig'indi;
  `day` = `night`).

## 5. Profil: maqsadlar (ixtiyoriy)

Ilova soatga qadam va uyqu maqsadini yuboradi, "maqsadga yetdi" ham shundan hisoblanadi. Hozir maqsadlar faqat
telefonda saqlanadi. Yangi telefonda saqlanib qolishi uchun `UserResponse` va `PATCH /me` ga qo'shish kerak:

| Maydon | Tip | Cheklov | Standart |
|---|---|---|---|
| `step_goal` | integer | 100–100 000 | 10 000 |
| `sleep_goal_min` | integer | 60–960 | 480 |

## 6. Shu bilan birga swagger'da tuzatish

1. `POST /sync/batch` da `measurements.items` va `ecg.items` hozir `{}`. Shu sabab kod generatori tip chiqarmaydi.
   - `measurements.items` → `MeasurementInput_*` lar `oneOf` qilib, `discriminator: kind` bilan;
   - `ecg.items` → `$ref: EcgInput`;
   - yangi `sleep.items` va `steps.items` ham `$ref` bilan.
2. `at`, `down_at`, `up_at`, `last_connected_at`, `profile_completed_at` description'iga "Unix vaqt, millisekund" deb yozish.

## 7. Bajarish tartibi

1. **Jadvallar.** Taklif (Postgres):
   - `steps_days(user_id, day date, watch_device_id, steps int, kcal numeric, km numeric, slots int[48], server_time bigint)`,
     PK `(user_id, day)`, indeks `(user_id, server_time)`;
   - `sleep_segments(user_id, id text, night date, watch_device_id, down_at bigint, up_at bigint, total_min, deep_min,
     light_min, rem_min, awake_min, wake_count, quality, precise, stages jsonb, scores jsonb, insomnia_times,
     first_deep_min, server_time bigint)`, PK `(user_id, id)`, indekslar `(user_id, night)` va `(user_id, server_time)`.
2. **`sync/batch`:** validatsiya + upsert (2- va 3-bo'limdagi qoidalar), `accepted` sonlari.
3. **`sync/changes`:** `sleep[]`, `steps[]`.
4. **`history/steps`, `history/sleep`.**
5. **Swagger** yangilash (4- va 6-bo'limlar).
6. *(ixtiyoriy)* `history/summary` kengaytmasi va profil maqsadlari.

## 8. Qabul testlari

| # | Holat | Kutilgan natija |
|---|---|---|
| 1 | Batch: 1 ta to'g'ri `steps` kuni | `accepted.steps = 1`, `GET /history/steps` da bor |
| 2 | Shu kun qayta, `steps` kichikroq, ba'zi `slots` kattaroq | `steps` eski (katta) qoladi, `slots` har biri maksimum |
| 3 | Shu kun aynan bir xil qayta | `server_time` o'zgarmaydi, `sync/changes?since=<oldingi>` da chiqmaydi |
| 4 | Shu kun `steps` kattaroq | Yangilanadi, `server_time` ko'tariladi, `sync/changes` da chiqadi |
| 5 | `slots` 47 ta | `rejected[]`: `entity: "steps"`, `field: "slots"` |
| 6 | Bir xil `id` li uyqu bo'lagi 2 marta, kontent farqli | Bitta yozuv, ikkinchi kontent |
| 7 | Uyqu `up_at <= down_at` yoki 20 soatdan uzun | `rejected[]`: `entity: "sleep"` |
| 8 | `stages[].stage = "nap"` | `rejected[]`, `field: "stages"` |
| 9 | Bitta batch'da 2 ta to'g'ri + 1 ta xato uyqu | `accepted.sleep = 2`, `rejected` da 1 ta, to'g'rilari saqlangan |
| 10 | `sync/changes?since=0` | Oxirgi 30 kunning `sleep` va `steps` yozuvlari, sahifalab |
| 11 | Boshqa foydalanuvchi tokeni bilan `history/*` | Birinchi foydalanuvchi ma'lumoti ko'rinmaydi |

## 9. Ilova tomonida nima qilinadi (ma'lumot uchun)

- Soat bilan sinxron bo'lgach (Tarix va Uyqu sahifalari, fondagi sinxron) yangi va o'zgargan kunlar/bo'laklar
  navbatga tushadi va `sync/batch` bilan yuboriladi. Bugungi qadamlar kun davomida qayta yuboriladi.
- Yangi telefonda yoki qayta o'rnatishda `sync/changes` orqali tiklanadi. Ilova o'zi 90 kunni saqlaydi.
