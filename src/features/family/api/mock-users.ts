import type { TranslationKey } from "@/shared/i18n/translations";
import type { WatchRecord } from "@/shared/watch/watch-history";

// MOCK "server": ilovada ro'yxatdan o'tgan boshqa foydalanuvchilar va ularning soat o'lchovlari. Backend ulanganda
// bu fayl o'rniga API keladi (raqam bo'yicha qidirish va qarindosh o'lchovlarini o'qish), qolgan kod o'zgarmaydi.

export type MockUser = {
  id: string;
  phone: string; // "998901234567"
  firstName: string;
  lastName: string;
  /** Sinovdagi kiruvchi taklif: bu odam meni nima deb saqlagani (mening jinsimga qarab). */
  callsMe: { male: TranslationKey; female: TranslationKey };
  /** O'lchovlarning odatdagi qiymati: namunaviy ma'lumot shu atrofida tebranadi. */
  base: { sys: number; dia: number; hr: number; spo2: number; temp: number; glucose: number };
};

export const MOCK_USERS: MockUser[] = [
  {
    id: "u-akmal",
    phone: "998901234567",
    firstName: "Akmal",
    lastName: "Karimov",
    callsMe: { male: "family.rel.eldestSon", female: "family.rel.eldestDaughter" },
    // Yoshi katta: bosim va shakar biroz yuqori (ba'zan "xavfli" o'lchov ham chiqadi)
    base: { sys: 136, dia: 86, hr: 74, spo2: 96, temp: 36.6, glucose: 6.4 },
  },
  {
    id: "u-dilnoza",
    phone: "998912345678",
    firstName: "Dilnoza",
    lastName: "Karimova",
    callsMe: { male: "family.rel.son", female: "family.rel.daughter" },
    base: { sys: 124, dia: 79, hr: 78, spo2: 97, temp: 36.7, glucose: 5.6 },
  },
  {
    id: "u-jasur",
    phone: "998935556677",
    firstName: "Jasur",
    lastName: "Karimov",
    callsMe: { male: "family.rel.olderBrother", female: "family.rel.olderSister" },
    base: { sys: 117, dia: 75, hr: 68, spo2: 98, temp: 36.6, glucose: 5.0 },
  },
  {
    id: "u-malika",
    phone: "998977778899",
    firstName: "Malika",
    lastName: "Karimova",
    callsMe: { male: "family.rel.olderBrother", female: "family.rel.olderSister" },
    base: { sys: 112, dia: 72, hr: 76, spo2: 98, temp: 36.7, glucose: 4.9 },
  },
];

export const fullName = (u: MockUser) => `${u.lastName} ${u.firstName}`;

export const findMockUser = (id: string) => MOCK_USERS.find((u) => u.id === id) ?? null;

// --- Namunaviy o'lchovlar ---------------------------------------------------------------------------------------
// Har bir kun uchun qiymatlar (odam + sana) dan hosil qilinadi: sahifa qayta ochilsa ham o'zgarmaydi, kun davomida
// esa vaqti kelgan o'lchovlar qo'shilib boradi (xuddi soat sinxron qilayotgandek).

const MIN = 60_000;
const HOUR = 60 * MIN;

/** Kunlik o'lchov vaqtlari: ertalab va kechqurun qo'lda, kunduzi soat "Rejam" bo'yicha o'zi (auto). */
const SLOTS = [
  { hour: 7, auto: false, bp: true, temp: true, glucose: true },
  { hour: 12, auto: true, bp: true, temp: false, glucose: false },
  { hour: 17, auto: true, bp: false, temp: false, glucose: false },
  { hour: 21, auto: false, bp: true, temp: true, glucose: false },
];

/** Har 5 kunda bir marta qon tahlili. */
const BLOOD_EVERY_DAYS = 5;

function hash(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

/** Urug'dan (seed) takrorlanadigan tasodifiy sonlar, 0..1. */
function random(seed: number) {
  let a = seed;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const round1 = (v: number) => Math.round(v * 10) / 10;
const round2 = (v: number) => Math.round(v * 100) / 100;

/** Oxirgi `days` kunlik namunaviy soat yozuvlari (hozirgi vaqtgacha). */
export function mockRecords(user: MockUser, days: number, now = Date.now()): WatchRecord[] {
  const out: WatchRecord[] = [];
  const today = new Date(now);
  const b = user.base;

  for (let d = 0; d < days; d++) {
    const day = new Date(today.getFullYear(), today.getMonth(), today.getDate() - d);
    const rand = random(hash(`${user.id}:${day.getFullYear()}-${day.getMonth() + 1}-${day.getDate()}`));
    const dayStart = day.getTime();

    for (const slot of SLOTS) {
      // Tasodifiy sonlar vaqtdan qat'i nazar bir xil tartibda olinadi: qiymatlar kun davomida o'zgarmaydi.
      const at = dayStart + slot.hour * HOUR + Math.floor(rand() * 40) * MIN;
      const hr = Math.round(b.hr + (rand() - 0.4) * 16);
      const sys = Math.round(b.sys + (rand() - 0.4) * 22);
      const dia = Math.round(b.dia + (rand() - 0.4) * 14);
      const spo2 = Math.min(100, Math.round(b.spo2 + (rand() - 0.5) * 4));
      const temp = round1(b.temp + (rand() - 0.4) * 0.6);
      const glucose = round1(b.glucose + (rand() - 0.4) * 1.4);
      if (at > now) continue;

      const auto = slot.auto ? { auto: true } : {};
      out.push({ kind: "hr", at, value: hr, ...auto });
      out.push({ kind: "spo2", at: at + MIN, value: spo2, ...auto });
      if (slot.bp) out.push({ kind: "bp", at: at + 2 * MIN, sys, dia, hr, ...auto });
      if (slot.temp) out.push({ kind: "temp", at: at + 3 * MIN, value: temp, ...auto });
      if (slot.glucose) out.push({ kind: "glucose", at: at + 4 * MIN, value: glucose, ...auto });
    }

    const at = dayStart + 9 * HOUR + Math.floor(rand() * 50) * MIN;
    const parts = {
      uricAcid: round1(330 + rand() * 110),
      tcho: round2(4.5 + rand() * 1.3),
      tag: round2(1.1 + rand() * 0.8),
      hdl: round2(1.0 + rand() * 0.45),
      ldl: round2(2.5 + rand() * 1.1),
    };
    if (d % BLOOD_EVERY_DAYS === 1 && at <= now) out.push({ kind: "blood", at, parts });
  }

  return out.sort((x, y) => y.at - x.at);
}
