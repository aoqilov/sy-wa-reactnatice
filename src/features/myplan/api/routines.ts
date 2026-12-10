import { Platform } from "react-native";

import type { MetricKey } from "@/features/home/api/get-metrics";
import { getJSON, setJSON } from "@/shared/storage/storage";
import { MEASURE_MAX_MS } from "@/shared/watch/measure";

import watchModule from "../../../../modules/veepoo-watch";
import type { QuietHours } from "../lib/schedule";
import { DEMO_ROUTINES, myplanDemo } from "./myplan-demo";

// "Rutinalar" = ilova soatdan muntazam o'lchashni so'raydi (rutina: o'lchov + interval). S105/E500 intervalni soatning
// o'ziga yozishni qo'llamaydi (SDK `isSupportAutoMeasure` = false), shuning uchun jadvalni telefon yuritadi:
// `lib/routine-runner.ts` belgilangan vaqtda o'lchovni boshlaydi va natijani saqlaydi. Rutinalar telefonda saqlanadi.
// Android'da ro'yxat native'ga ham yuboriladi: u keyingi vaqtga budilnik qo'yadi, ilova yopiq bo'lsa ham o'lchov bo'ladi.

export type Routine = {
  key: MetricKey;
  /** Necha daqiqada bir marta (kun boshidan hisoblangan to'r bo'yicha: 15 daq → 12:00, 12:15, ...). */
  intervalMin: number;
  enabled: boolean;
  /** Tungi tanaffus: shu oraliqda o'lchanmaydi (foydalanuvchi yoqadi/o'chiradi, vaqtini o'zi tanlaydi). */
  quiet: QuietHours;
};

/** Tanlanadigan intervallar (daqiqa): 5 ... 60, 2 soat, 3 soat. */
export const INTERVALS = [5, 10, 15, 20, 25, 30, 40, 50, 60, 120, 180] as const;

/**
 * Eng qisqa interval. Nasosli bosim: yostiqcha har safar qo'lni siqadi, tez-tez o'lchash noqulay va batareyani yeydi
 * (kun bo'yi bosim kuzatuvida odatda 15–30 daqiqada bir). Eski, qisqaroq rutina yuklanganda shu qiymatga ko'tariladi.
 */
export const MIN_INTERVAL: Partial<Record<MetricKey, number>> = { pressurePump: 15 };

/** Shu o'lchov uchun tanlanadigan intervallar. */
export const intervalsFor = (key: MetricKey | null): number[] =>
  INTERVALS.filter((m) => m >= ((key && MIN_INTERVAL[key]) || 0));

/**
 * Yangi rutinaning tanaffusi (23:00–07:00). Nasosli bosimda yoqiq: yostiqcha kechasi uyg'otadi. Optik o'lchovlarda
 * o'chiq: ular sezilmaydi, kechasi o'lchash foydali ham bo'lishi mumkin (masalan uyqudagi SpO2).
 */
export function defaultQuiet(key: MetricKey): QuietHours {
  return { on: key === "pressurePump", from: 23 * 60, to: 7 * 60 };
}

/**
 * Rutinaga qo'shiladigan o'lchovlar. EKG va tana tarkibi yo'q: ular barmoqni elektrodga qo'yishni talab qiladi.
 * HRV ham yo'q: S105 uni ilovadan boshlashga ruxsat bermaydi (faqat soatning o'zida o'lchanadi).
 * Nasosli bosim yo'q (2026-12-08, foydalanuvchi qarori): avval saqlangan bosim rutinasi o'qishda tushib qoladi
 * ([isRoutine]). Bosimga oid qoidalar (MIN_INTERVAL, defaultQuiet, lib/routine-notice.ts) qaytarilsa ishlaydi.
 */
export const ROUTINE_KEYS: readonly MetricKey[] = [
  "pulse",
  "oxygen",
  "temperature",
  "sugar",
  "blood",
  "stress",
];

/** Shundan qisqa (yoki teng) intervalda Rejam "batareya tezroq tugaydi" deb ogohlantiradi. */
export const BATTERY_WARN_MIN = 10;

/**
 * Bir vaqtga to'g'ri kelgan yoqiq rutinalar eng qisqa intervalga sig'adimi. Soat bir vaqtda bitta o'lchov qiladi
 * (routine-runner ketma-ket bajaradi): hammasining eng uzun davomiyligi yig'indisi intervaldan oshsa, soat band bo'lgan
 * paytdagi o'lchovlar o'tkazib yuboriladi. true — sig'maydi (Rejam ogohlantiradi, saqlashni to'smaydi).
 */
export function routinesOverflow(list: Routine[]): boolean {
  const on = list.filter((r) => r.enabled);
  if (on.length < 2) return false;
  const totalMs = on.reduce((sum, r) => sum + (MEASURE_MAX_MS[r.key] ?? 0), 0);
  return totalMs > Math.min(...on.map((r) => r.intervalMin)) * 60_000;
}

const STORAGE_KEY = "myplan.routines.v1";

// Bitta umumiy nusxa: Rejam ekrani ham, fondagi ishga tushirgich (routine-runner) ham shuni o'qiydi.
let routines: Routine[] = [];
let loaded = false;
const listeners = new Set<() => void>();

const emit = () => listeners.forEach((l) => l());

export function subscribeRoutines(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const getRoutines = () => routines;
export const routinesLoaded = () => loaded;

type StoredRoutine = Omit<Routine, "quiet"> & { quiet?: unknown };

const isRoutine = (r: unknown): r is StoredRoutine => {
  const x = r as Partial<Routine> | null;
  return (
    !!x &&
    ROUTINE_KEYS.includes(x.key as MetricKey) &&
    typeof x.intervalMin === "number" &&
    x.intervalMin > 0 &&
    typeof x.enabled === "boolean"
  );
};

const isMinute = (v: unknown): v is number => typeof v === "number" && Number.isInteger(v) && v >= 0 && v < 1440;

/**
 * Saqlangan rutinani joriy qoidalarga keltiradi: interval eng qisqa chegaradan kam bo'lmaydi (eski "bosim har 5 daq" →
 * 15), tanaffusi yo'q (eski) rutinaga standart tanaffus beriladi.
 */
function normalize(x: StoredRoutine): Routine {
  const q = x.quiet as Partial<QuietHours> | undefined;
  const quiet =
    q && typeof q.on === "boolean" && isMinute(q.from) && isMinute(q.to)
      ? { on: q.on, from: q.from, to: q.to }
      : defaultQuiet(x.key);
  return { key: x.key, intervalMin: Math.max(x.intervalMin, MIN_INTERVAL[x.key] ?? 0), enabled: x.enabled, quiet };
}

/** Saqlangan rutinalarni xotiradan o'qiydi (bir marta). */
export async function loadRoutines(): Promise<void> {
  if (loaded) return;
  const saved = await getJSON<unknown[]>(STORAGE_KEY);
  if (loaded) return; // o'qish paytida o'zgartirilgan bo'lsa, uni bosib yubormaymiz
  // Soatsiz dev (web, Expo Go): hech qachon saqlanmagan bo'lsa namuna (xotiraga yozilmaydi).
  if (saved === null && myplanDemo()) {
    routines = DEMO_ROUTINES;
  } else {
    routines = (saved ?? []).filter(isRoutine).map(normalize);
    // Qoidaga keltirilgan bo'lsa (interval ko'tarildi, tanaffus qo'shildi), shu holat saqlanadi.
    if (saved && JSON.stringify(routines) !== JSON.stringify(saved)) setJSON(STORAGE_KEY, routines).catch(() => {});
  }
  loaded = true;
  emit();
  syncNative(routines);
}

function commit(next: Routine[]) {
  routines = next;
  loaded = true;
  emit();
  setJSON(STORAGE_KEY, next).catch(() => {}); // saqlanmasa ham ro'yxat ishlashda davom etadi
  syncNative(next);
}

/** Android: jadval native budilnikka (RoutineScheduler.kt). Eski build'da funksiya yo'q — rutinalar faqat ilova ochiqda. */
function syncNative(list: Routine[]) {
  if (Platform.OS !== "android" || typeof watchModule?.setRoutineSchedule !== "function") return;
  try {
    // Tanaffus: native keyingi budilnikni tanaffusdan keyingi vaqtga qo'yadi (eski build buni bilmaydi va kechasi ham
    // uyg'otadi; o'lchovni baribir routine-runner o'tkazib yuboradi).
    watchModule.setRoutineSchedule(
      list.map(({ key, intervalMin, enabled, quiet }) => ({
        key,
        intervalMin,
        enabled,
        quietOn: quiet.on,
        quietFrom: quiet.from,
        quietTo: quiet.to,
      })),
    );
  } catch {
    // Native xato: ilova ochiq paytdagi ishga tushirgich baribir ishlaydi.
  }
}

/** Yangi rutina qo'shadi yoki shu o'lchovning mavjudini almashtiradi (har o'lchovga bitta rutina). */
export function upsertRoutine(routine: Routine) {
  const exists = routines.some((r) => r.key === routine.key);
  commit(exists ? routines.map((r) => (r.key === routine.key ? routine : r)) : [...routines, routine]);
}

export function removeRoutine(key: MetricKey) {
  commit(routines.filter((r) => r.key !== key));
}

export function toggleRoutine(key: MetricKey) {
  commit(routines.map((r) => (r.key === key ? { ...r, enabled: !r.enabled } : r)));
}
