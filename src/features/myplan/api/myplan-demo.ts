import { Platform } from "react-native";

import type { MetricKey } from "@/features/home/api/get-metrics";
import type { TranslationKey } from "@/shared/i18n/translations";
import { currentT } from "@/shared/i18n/use-t";

import watchModule from "../../../../modules/veepoo-watch";
import type { Reminder, ReminderResult } from "./reminders";
import type { Routine } from "./routines";
import type { HealthRemind, HeartWarning, LongSeat, Result, WatchReminders } from "./watch-reminders";

// "Rejam" uchun namuna ma'lumot: soatsiz dev muhitda (web `npm run web` yoki Expo Go) uchala tab ham ma'lumot bilan
// ko'rinadi. Soat ro'yxatlari (matnli eslatmalar, soatning o'z eslatmalari) shu yerda xotirada yashaydi: qo'shish,
// o'chirish va yoqish/o'chirish ishlaydi, sahifa qayta yuklansa boshlang'ich holatga qaytadi. Soatga hech narsa
// yuborilmaydi, release build'ga ta'sir qilmaydi.

/**
 * Dev va soat yo'q: web'da modul bor, lekin bo'sh stub (VeepooWatch.web.ts), Expo Go'da modul umuman yo'q.
 * Boshqa demolar (uyqu, qadam, tana) faqat `!watchModule` ni tekshiradi, shuning uchun web'da ishlamaydi.
 */
export function myplanDemo(): boolean {
  return __DEV__ && (Platform.OS === "web" || !watchModule);
}

/** Soat javobiga o'xshash kechikish: "o'qilmoqda" holati ham ko'rinsin. */
const DELAY_MS = 400;
const later = <T>(value: T) => new Promise<T>((resolve) => setTimeout(() => resolve(value), DELAY_MS));

// ---------------------------------------------------------------- Rutinalar (telefonda saqlanadi)

/** Rutina hech qachon saqlanmagan bo'lsa ko'rsatiladi (xotiraga yozilmaydi, birinchi o'zgarishda o'rnini egallaydi). */
export const DEMO_ROUTINES: Routine[] = [
  { key: "pulse", intervalMin: 30, enabled: true, quiet: { on: false, from: 23 * 60, to: 7 * 60 } },
  { key: "oxygen", intervalMin: 60, enabled: true, quiet: { on: false, from: 23 * 60, to: 7 * 60 } },
];

// ---------------------------------------------------------------- Eslatmalar (soatdagi matnli budilnik)

/** SDK'ning "har kuni" belgisi (reminders.ts dagi EVERY_DAY; import qilinmaydi: reminders.ts shu fayldan import qiladi). */
const EVERY_DAY = "1111111";

let reminders: Reminder[] | null = null;
let nextId = 4;

/** Matn reminder-sheet'dagidek ("Bosim o'lchash vaqti"), birinchi o'qilgan paytdagi tilda: soatda ham shunday qoladi. */
function initialReminders(): Reminder[] {
  const text = (key: MetricKey) => currentT("rem.text", { v: currentT(`metric.${key}.title` as TranslationKey) });
  return [
    { id: 1, hour: 8, minute: 0, repeat: EVERY_DAY, content: text("blood"), open: true },
    { id: 2, hour: 13, minute: 0, repeat: EVERY_DAY, content: text("pressurePump"), open: true },
    { id: 3, hour: 20, minute: 0, repeat: EVERY_DAY, content: text("sugar"), open: false },
  ];
}

function reminderList(next?: Reminder[]): ReminderResult {
  reminders = next ?? reminders ?? initialReminders();
  const list = [...reminders].sort((a, b) => a.hour * 60 + a.minute - (b.hour * 60 + b.minute));
  return { ok: true, list };
}

export const demoReminders = {
  read: () => later(reminderList()),
  add: (hour: number, minute: number, content: string) =>
    later(reminderList([...(reminders ?? initialReminders()), { id: nextId++, hour, minute, repeat: EVERY_DAY, content, open: true }])),
  remove: (id: number) => later(reminderList((reminders ?? initialReminders()).filter((r) => r.id !== id))),
  setOpen: (id: number, open: boolean) =>
    later(reminderList((reminders ?? initialReminders()).map((r) => (r.id === id ? { ...r, open } : r)))),
};

// ---------------------------------------------------------------- Soatda (soatning o'z eslatmalari)

const h = (hours: number) => hours * 60;

/** Hamma 8 tur: haqiqiy soat faqat qo'llaydiganlarini qaytaradi. Intervallar watch-reminder-sheet tanlovlaridan. */
const initialWatchReminders = (): WatchReminders => ({
  health: [
    { type: "SEDENTARY", on: true, start: h(9), end: h(18), interval: 60 },
    { type: "DRINK_WATER", on: true, start: h(8), end: h(22), interval: 90 },
    { type: "OVERLOOK", on: false, start: h(9), end: h(18), interval: 45 },
    { type: "SPORTS", on: false, start: h(18), end: h(21), interval: 120 },
    { type: "TAKE_MEDICINE", on: true, start: h(8), end: h(20), interval: 120 },
    { type: "READING", on: false, start: h(20), end: h(22), interval: 60 },
    { type: "GOING_OUT", on: false, start: h(10), end: h(18), interval: 120 },
    { type: "WASH", on: false, start: h(8), end: h(20), interval: 120 },
  ],
  // Salomatlik eslatmalarida harakatsizlik bor: eski API o'qilmaydi (watch-reminders.ts dagidek).
  longSeat: null,
  heart: { on: true, high: 120, low: 50 },
});

let watchReminders: WatchReminders | null = null;
const current = () => (watchReminders ??= initialWatchReminders());

function saved<T>(value: T, apply: (d: WatchReminders) => WatchReminders): Promise<Result<T>> {
  watchReminders = apply(current());
  return later({ ok: true, value });
}

export const demoWatchReminders = {
  read: (): Promise<Result<WatchReminders>> => later({ ok: true, value: current() }),
  saveHealth: (r: HealthRemind) =>
    saved(r, (d) => ({ ...d, health: d.health?.map((x) => (x.type === r.type ? r : x)) ?? null })),
  saveLongSeat: (r: LongSeat) => saved(r, (d) => ({ ...d, longSeat: r })),
  saveHeart: (r: HeartWarning) => saved(r, (d) => ({ ...d, heart: r })),
};
