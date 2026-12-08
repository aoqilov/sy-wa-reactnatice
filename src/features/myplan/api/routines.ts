import { Platform } from "react-native";

import type { MetricKey } from "@/features/home/api/get-metrics";
import { getJSON, setJSON } from "@/shared/storage/storage";
import { MEASURE_MAX_MS } from "@/shared/watch/measure";

import watchModule from "../../../../modules/veepoo-watch";

// "Rutinalar" = ilova soatdan muntazam o'lchashni so'raydi (rutina: o'lchov + interval). S105/E500 intervalni soatning
// o'ziga yozishni qo'llamaydi (SDK `isSupportAutoMeasure` = false), shuning uchun jadvalni telefon yuritadi:
// `lib/routine-runner.ts` belgilangan vaqtda o'lchovni boshlaydi va natijani saqlaydi. Rutinalar telefonda saqlanadi.
// Android'da ro'yxat native'ga ham yuboriladi: u keyingi vaqtga budilnik qo'yadi, ilova yopiq bo'lsa ham o'lchov bo'ladi.

export type Routine = {
  key: MetricKey;
  /** Necha daqiqada bir marta (kun boshidan hisoblangan to'r bo'yicha: 15 daq → 12:00, 12:15, ...). */
  intervalMin: number;
  enabled: boolean;
};

/** Tanlanadigan intervallar (daqiqa): 5 ... 60, 2 soat, 3 soat. */
export const INTERVALS = [5, 10, 15, 20, 25, 30, 40, 50, 60, 120, 180] as const;

/**
 * Rutinaga qo'shiladigan o'lchovlar. EKG va tana tarkibi yo'q: ular barmoqni elektrodga qo'yishni talab qiladi.
 * HRV ham yo'q: S105 uni ilovadan boshlashga ruxsat bermaydi (faqat soatning o'zida o'lchanadi).
 */
export const ROUTINE_KEYS: readonly MetricKey[] = [
  "pulse",
  "oxygen",
  "pressurePump",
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

const isRoutine = (r: unknown): r is Routine => {
  const x = r as Partial<Routine> | null;
  return (
    !!x &&
    ROUTINE_KEYS.includes(x.key as MetricKey) &&
    typeof x.intervalMin === "number" &&
    x.intervalMin > 0 &&
    typeof x.enabled === "boolean"
  );
};

/** Saqlangan rutinalarni xotiradan o'qiydi (bir marta). */
export async function loadRoutines(): Promise<void> {
  if (loaded) return;
  const saved = (await getJSON<unknown[]>(STORAGE_KEY)) ?? [];
  if (loaded) return; // o'qish paytida o'zgartirilgan bo'lsa, uni bosib yubormaymiz
  routines = saved.filter(isRoutine);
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
    watchModule.setRoutineSchedule(list.map(({ key, intervalMin, enabled }) => ({ key, intervalMin, enabled })));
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
