import type { Translate } from "@/shared/i18n/use-t";

const pad = (n: number) => String(n).padStart(2, "0");

export const DAY_END = 1439; // 23:59

/** Kun boshidan daqiqa → "08:00". */
export function hhmm(min: number) {
  const m = Math.max(0, Math.min(DAY_END, Math.round(min)));
  return `${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}

// "har 30 daqiqada", "har 2 soatda" (kichik harf bilan: gap ichida ishlatiladi).
export function intervalText(min: number, t: Translate) {
  return min >= 60 && min % 60 === 0 ? t("schedule.everyHour", { n: min / 60 }) : t("schedule.everyMin", { n: min });
}

/** Tanlov tugmasi uchun qisqa: "5 daq", "1 soat". */
export function intervalShort(min: number, t: Translate) {
  return min >= 60 && min % 60 === 0 ? t("schedule.hour", { n: min / 60 }) : t("schedule.min", { n: min });
}

/** Gap boshidagi birinchi harfni katta qiladi. */
export const capitalize = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

/** Vaqt oynasi: butun kun bo'lsa "kun bo'yi", aks holda "08:00–22:00". */
export function windowText(startMin: number, endMin: number, t: Translate) {
  return startMin <= 0 && endMin >= DAY_END ? t("schedule.allDay") : `${hhmm(startMin)}–${hhmm(endMin)}`;
}

/** Kuniga taxminan nechta o'lchov: vaqt oynasi ichida. */
export function perDay(min: number, startMin = 0, endMin = DAY_END) {
  if (min <= 0) return 0;
  return Math.floor(Math.max(0, endMin - startMin) / min) + 1;
}

/**
 * Rutinaning tungi tanaffusi: shu oraliqda o'lchanmaydi. Vaqtlar kun boshidan daqiqada; `from > to` — yarim tundan
 * o'tadi (23:00–07:00). `on` o'chiq bo'lsa ham vaqtlar saqlanadi (qayta yoqilganda o'sha vaqtlar).
 */
export type QuietHours = { on: boolean; from: number; to: number };

/** Kun boshidan `minute` tanaffus ichidami: `from` kiradi, `to` kirmaydi (23:00–07:00 → 07:00 da o'lchanadi). */
export function inQuiet(q: QuietHours, minute: number): boolean {
  if (!q.on || q.from === q.to) return false;
  return q.from < q.to ? minute >= q.from && minute < q.to : minute >= q.from || minute < q.to;
}

/**
 * Rutina o'lchaydigan vaqtlar (kun boshidan daqiqa): kun boshidan interval qadamidagi to'r, tanaffusdagilari
 * tashlanadi. routine-runner ham shu to'r bo'yicha ishlaydi (bo'lak boshi tanaffusda bo'lsa, o'tkazib yuboriladi).
 */
export function routineSlots(intervalMin: number, quiet: QuietHours): number[] {
  if (intervalMin <= 0) return [];
  const slots: number[] = [];
  for (let m = 0; m < 1440; m += intervalMin) if (!inQuiet(quiet, m)) slots.push(m);
  return slots;
}

/** Rutinaning keyingi o'lchovi: bugungi keyingi to'r vaqti yoki "ertaga 07:00". */
export function routineNext(now: Date, t: Translate, intervalMin: number, quiet: QuietHours) {
  const slots = routineSlots(intervalMin, quiet);
  if (slots.length === 0) return "—";
  const minutes = now.getHours() * 60 + now.getMinutes();
  const next = slots.find((m) => m > minutes);
  return next !== undefined ? hhmm(next) : t("schedule.tomorrow", { v: hhmm(slots[0]) });
}

/** Keyingi o'lchov vaqti: oyna boshidan interval bo'yicha; oynadan tashqarida bo'lsa — keyingi oyna boshi. */
export function nextRun(now: Date, t: Translate, min: number, startMin = 0, endMin = DAY_END) {
  const minutes = now.getHours() * 60 + now.getMinutes();
  if (min <= 0) return "—";
  if (minutes < startMin) return hhmm(startMin);
  const next = startMin + (Math.floor((minutes - startMin) / min) + 1) * min;
  if (next > endMin || next >= 1440) return t("schedule.tomorrow", { v: hhmm(startMin) });
  return hhmm(next);
}
