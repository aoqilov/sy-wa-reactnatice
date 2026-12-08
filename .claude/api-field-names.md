# Synapse Watch API: maydon nomlari (Claude uchun ma'lumotnoma)

Manba: [api-field-names.pdf](api-field-names.pdf), backend jamoasidan, 2026-12-07.
Ilovani backendga ulaganda (`sync/batch`, `history/*`, `sync/changes`, `ecg`) maydon nomlarini shu fayldan olish kerak.

> **2026-12-08:** repodagi [swiger.json](../swiger.json) yangilandi va endi shu fayldagi yangi nomlarda. Unga qo'shilgan:
> oila (`/family/*`, tarixda `user_id`), uyqu va qadamlar (`history/sleep`, `history/steps`, `sync/*`), profil
> maqsadlari (`step_goal`, `sleep_goal_min`), `GET /meta/metrics`. Versiya raqami hali `0.1.0`.

## Qoidalar

- Qisqa tibbiy nomlar to'liq nomlarga almashtirildi. **Nomning oxiri birlikni bildiradi:** `_bpm`, `_ms`, `_mmhg`,
  `_mmol_l`, `_umol_l`, `_pct`, `_kg`, `_kcal`, `_hz`.
- **Faqat nomlar o'zgardi.** Server qiymatni boshqa birlikka o'girmaydi. Ilovadagi birliklar API'dagi bilan bir xil,
  shuning uchun son o'zgarmaydi, faqat kalit almashtiriladi.
- Umumiy `value` maydoni yo'q. Har bir `kind` o'z nomli maydoni bilan keladi.
- **Eski nom bilan yuborilgan yozuv `rejected[]` ga tushadi.**
- Ta'sir qiladigan endpointlar:
  - `POST /sync/batch` (kiruvchi);
  - `GET /history/measurements`, `GET /sync/changes`;
  - `GET /history/ecg`, `GET /history/ecg/{id}`;
  - `GET /history/summary`. Undagi `metric` qiymatlari ham yangi nomda: `heart_rate_bpm`, `systolic_mmhg`, ...
- **`GET /api/v1/meta/metrics`** (auth kerak emas) har bir maydon uchun quyidagilarni qaytaradi:
  - uz/ru nom va izoh;
  - birlik;
  - qabul qilinadigan oraliq va normal oraliq.

  Ilovadagi normal/xavfli chegaralarni shu bilan solishtirish mumkin. Normal oraliqlar kattalar uchun umumiy mo'ljal,
  tashxis emas.

## 1. Oddiy o'lchovlar

| `kind` | Ilova (`RawReading`) | Eski API | **Yangi API** | Birlik | Normal |
|---|---|---|---|---|---|
| `pulse` | `value` | `value` | **`heart_rate_bpm`** | bpm | 60–100 |
| `oxygen` | `value` | `value` | **`spo2_pct`** | % | 95–100 |
| `temperature` | `value` | `value` | **`temperature_c`** | °C, 0.1 aniqlikda | 36.1–37.2 |
| `sugar` | `value` | `value` | **`glucose_mmol_l`** | mmol/L (soat taxmini) | 3.9–5.6 (och qoringa) |
| `sugar` | `risk` | `risk` | `risk` (o'zgarmadi) | `LOW` / `MIDDLE` / `HIGH` | — |
| `hrv` | `value` | `value` | **`hrv_ms`** | ms | individual |
| `stress` | `value` | `value` | **`stress_score`** | ball 0–100 | ≤ 50 |

Stress shkalasi: 0–25 bo'shashgan, 26–50 normal, 51–75 o'rtacha, 76–100 yuqori.

## 2. Qon bosimi (`kind: pressure_pump`)

| Ilova (`key: "pressurePump"`) | Eski API | **Yangi API** | Birlik | Normal |
|---|---|---|---|---|
| `sys` | `sys` | **`systolic_mmhg`** | mmHg | ≤ 120 |
| `dia` | `dia` | **`diastolic_mmhg`** | mmHg | ≤ 80 |
| `pulse` (ixtiyoriy) | `pulse` | **`heart_rate_bpm`** | bpm | 60–100 |

## 3. EKG yozuvi

| Ilova (`RawReading` ecg / `EcgRecord`) | Eski API | **Yangi API** | Birlik | Normal |
|---|---|---|---|---|
| `value` (o'rtacha puls) | `value` | **`heart_rate_bpm`** | bpm | 60–100 |
| `hrMin` | `hr_min` | **`heart_rate_min_bpm`** | bpm | — |
| `hrMax` | `hr_max` | **`heart_rate_max_bpm`** | bpm | — |
| `rr` | `rr` | **`rr_interval_ms`** | ms (60000 / rr = puls) | 600–1000 |
| `qt` | `qt` | **`qt_interval_ms`** | ms | — |
| `qtc` | `qtc` | **`qtc_interval_ms`** | ms | 350–450 |
| `hrv` | `hrv` | **`hrv_ms`** | ms | individual |
| `br` | `br` | **`breathing_rate_per_min`** | nafas/daq | 12–20 |
| `contactPct` | `contact_pct` | **`skin_contact_pct`** | % (sifat) | ≥ 90 |
| `leadOffs` | `lead_offs` | **`finger_lift_count`** | marta (sifat) | 0 |
| `trace.rate` | `trace.rate` | **`trace.sample_rate_hz`** | Hz | — |
| — | `trace_rate` (ro'yxat/sync, to'lqinsiz) | **`sample_rate_hz`** | Hz | — |

**O'zgarmagan maydonlar:**
- `duration_s`;
- `trace_unit` va `trace.unit` (`mv` / `raw` / `unknown`);
- `sample_count`;
- `trace.samples`;
- `device {model, firmware, address}`.

Misol (yangi):

```json
{
  "id": "ecg-1", "at": 1796100000000, "duration_s": 30,
  "heart_rate_bpm": 72,
  "heart_rate_min_bpm": 60, "heart_rate_max_bpm": 85,
  "rr_interval_ms": 830, "qt_interval_ms": 380, "qtc_interval_ms": 410,
  "hrv_ms": 50, "breathing_rate_per_min": 16,
  "skin_contact_pct": 98, "finger_lift_count": 0,
  "trace": { "sample_rate_hz": 64, "unit": "mv", "samples": [] },
  "device": { "model": null, "firmware": null, "address": null }
}
```

**Validatsiya kuchaydi.** EKG ko'rsatkichlari endi `0…1e9` emas, real oraliqda qabul qilinadi: masalan
`qtc_interval_ms` 200–700, `rr_interval_ms` 200–2500. PDF'ga ko'ra oraliqlar ilova filtrlari bilan bir xil. Aniq
qiymatlarni `meta/metrics` dan tekshirish kerak.

## 4. Qon tahlili (`kind: blood`)

| Ilova (`BloodParts`) | Eski API | **Yangi API** | Birlik | Normal |
|---|---|---|---|---|
| `uricAcid` | `uric_acid` | **`uric_acid_umol_l`** | µmol/L | 150–420 |
| `tcho` | `tcho` | **`total_cholesterol_mmol_l`** | mmol/L | ≤ 5.2 |
| `tag` | `tag` | **`triglycerides_mmol_l`** | mmol/L | ≤ 1.7 |
| `hdl` | `hdl` | **`hdl_cholesterol_mmol_l`** | mmol/L ("yaxshi") | ≥ 1.0 |
| `ldl` | `ldl` | **`ldl_cholesterol_mmol_l`** | mmol/L ("yomon") | ≤ 3.4 |

## 5. Tana tarkibi (`kind: body_comp`)

| Ilova (`BodyParts`) | Eski API | **Yangi API** | Birlik | Normal |
|---|---|---|---|---|
| `bmi` | `bmi` | `bmi` (o'zgarmadi) | kg/m² | 18.5–24.9 |
| `fatPct` | `fat_pct` | **`body_fat_pct`** | % | yosh/jinsga bog'liq |
| `fatKg` | `fat_kg` | **`body_fat_kg`** | kg | — |
| `subFatPct` | `sub_fat_pct` | **`subcutaneous_fat_pct`** | % | — |
| `musclePct` | `muscle_pct` | `muscle_pct` (o'zgarmadi) | % | — |
| `muscleKg` | `muscle_kg` | `muscle_kg` (o'zgarmadi) | kg | — |
| `skeletalPct` | `skeletal_pct` | **`skeletal_muscle_pct`** | % | — |
| `ffmKg` | `ffm_kg` | **`fat_free_mass_kg`** | kg | — |
| `waterPct` | `water_pct` | **`body_water_pct`** | % | — |
| `waterKg` | `water_kg` | **`body_water_kg`** | kg | — |
| `proteinPct` | `protein_pct` | `protein_pct` (o'zgarmadi) | % | 16–20 |
| `proteinKg` | `protein_kg` | `protein_kg` (o'zgarmadi) | kg | — |
| `boneKg` | `bone_kg` | **`bone_mass_kg`** | kg | — |
| `bmr` | `bmr` | **`basal_metabolic_rate_kcal`** | kcal/sutka | — |

## 6. Ilovani ulashda

- **Backend repoda tayyor mapper bor:** `src/contracts/mobile-health.ts` (`mapMobileReading`, `mapMobileEcgRecord`).
  U soatning camelCase nomlarini (`hrMin`, `contactPct`, `uricAcid`, `fatPct`, ...) API nomlariga o'tkazadi. Bu
  fayl shu repoda yo'q. Ulashdan oldin foydalanuvchidan nusxasini so'rash yoki yuqoridagi jadvallar bo'yicha
  o'zimiz yozish kerak.
- Ilovadagi `key` → API `kind`: `pressurePump` → `pressure_pump`, `bodyComp` → `body_comp`. Qolganlari bir xil.
  `ecg` esa `measurements[]` emas, alohida `ecg[]` ga ketadi.
- Ilovada ba'zi qiymatlar matn ko'rinishida saqlanadi (`StoredReading.value: "126/82"`). API'ga son yuboriladi:
  `RawReading` yoki `nums` dan olinadi.
- **Uyqu va qadamlar** backendda nomlari o'zgargan holda qilindi (7-bo'lim). Server
  [docs/backend-sleep-steps.md](../docs/backend-sleep-steps.md) dagi eski nomlarni ham input sifatida qabul qiladi,
  lekin javoblar faqat yangi nomlarda. Ilova yangi nomlarda yuboradi.

## 7. Qadamlar va uyqu (2026-12-08)

**Qadamlar** (`StepsDayInput` / `StepsDayResponse`). Kalit `(user_id, day)`. Qayta kelsa, har bir maydon bo'yicha maksimum saqlanadi.

| Bizning hujjat | **API** | Birlik |
|---|---|---|
| `steps` | **`step_count`** | qadam, 0–100 000 |
| `kcal` | **`calories_kcal`** | kcal |
| `km` | **`distance_km`** | km |
| `slots` | **`steps_per_30min`** | aynan 48 ta, [0] = 00:00–00:30 |
| `id`, `day`, `watch_device_id` | o'zgarmadi | `id` = `steps-YYYY-MM-DD` |

**Uyqu** (`SleepInput` / `SleepResponse`). Bir xil `id` qayta kelsa, yozuv to'liq almashtiriladi.

| Bizning hujjat | **API** |
|---|---|
| `total_min` | **`total_sleep_min`** |
| `deep_min` / `light_min` / `rem_min` | **`deep_sleep_min`** / **`light_sleep_min`** / **`rem_sleep_min`** |
| `quality` | **`quality_score`** |
| `insomnia_times` | **`insomnia_count`** |
| `first_deep_min` | **`first_deep_sleep_min`** |
| `scores.deep` / `efficiency` / `fall_asleep` / `time` / `get_up` / `insomnia` | `scores.deep_score` / `efficiency_score` / `fall_asleep_score` / **`duration_score`** / `get_up_score` / `insomnia_score` |
| `id`, `night`, `down_at`, `up_at`, `awake_min`, `wake_count`, `precise`, `stages` | o'zgarmadi |

**Validatsiyada tekshirilishi kerak:** `temperature_c` da `multipleOf: 0.1` bor. Agar server Ajv'ni
`multipleOfPrecision` siz ishlatsa, 36.3, 36.4, 36.8, 36.9 kabi qiymatlar rad etiladi (suzuvchi nuqta xatosi).
Jonli serverda sinab ko'rish kerak.
