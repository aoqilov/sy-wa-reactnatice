import type { MetricKey } from "@/features/home/api/get-metrics";
import { appendReading, toStoredReading } from "@/features/home/lib/readings";
import { getJSON, setJSON } from "@/shared/storage/storage";
import { canMeasure, isMeasuring, startMeasure } from "@/shared/watch/measure";
import { getWatchConnection, startWatchConnection } from "@/shared/watch/watch-connection";
import { logWatch } from "@/shared/watch/watch-log";

import watchModule from "../../../../modules/veepoo-watch";
import { getRoutines, loadRoutines, routinesLoaded } from "../api/routines";

// Rutinalarni ishga tushiradi: belgilangan vaqtda soatdan o'lchashni so'raydi va natijani saqlaydi (Home'dagi "Boshlash"
// bilan bir xil o'lchash oqimi, shared/watch/measure.ts). S105/E500 intervalni soatning o'ziga yozishni qo'llamaydi,
// shuning uchun jadvalni telefonda yuritamiz. Ikki yo'l bilan:
//  - ilova ochiq: har TICK_MS da tekshiruv ([startRoutineRunner]);
//  - ilova yopiq (Android): native budilnik vaqtida Headless JS vazifasi [runDueRoutines] ni chaqiradi (index.ts,
//    modules/veepoo-watch/.../RoutineScheduler.kt). Ikkalasi bitta holatdan foydalanadi: bitta o'lchov ikki marta bo'lmaydi.
//
// Jadval kun boshidan hisoblangan to'r bo'yicha: 15 daqiqa → 12:00, 12:15, 12:30 ... (Rejam kartasidagi "Keyingisi"
// shu to'rdan hisoblanadi). To'rning har bir bo'lagida ko'pi bilan bitta o'lchov. Rutina qo'shilganda yoki yoqilganda joriy
// bo'lak o'tgan deb olinadi: birinchi o'lchov keyingi to'r vaqtida bo'ladi (darhol emas). Qaysi bo'lak o'lchangani
// telefonga saqlanadi: fondagi vazifa yangi JS muhitida ishga tushsa ham shu holatdan davom etadi.

const TICK_MS = 15_000;
const WATCHDOG_MS = 5 * 60_000; // o'lchov oqimi hech qachon tugamasa, ishga tushirgich qotib qolmasin
const SEEN_KEY = "myplan.routines.seen.v1";
/** Fondagi vazifa: soat (qayta) ulanishini shuncha kutadi. */
const TASK_WAIT_WATCH_MS = 45_000;
/** Fondagi vazifaning umumiy vaqti (native HeadlessJsTaskConfig chegarasidan kichik bo'lsin: 15 daq). */
const TASK_BUDGET_MS = 14 * 60_000;
const POLL_MS = 1_000;

type Seen = { intervalMin: number; slot: string };

const seen = new Map<MetricKey, Seen>();
let seenLoaded = false;
/** Hozir ketayotgan rutina o'lchovi (bir vaqtda bittasi). */
let current: Promise<void> | null = null;

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Joriy to'r bo'lagining belgisi: bugungi kun + kun boshidan necha-bo'lak. */
function slotOf(now: Date, intervalMin: number) {
  const minutes = now.getHours() * 60 + now.getMinutes();
  return `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}:${Math.floor(minutes / intervalMin)}`;
}

const isSeen = (v: unknown): v is Seen =>
  !!v && typeof (v as Seen).intervalMin === "number" && typeof (v as Seen).slot === "string";

async function loadSeen() {
  if (seenLoaded) return;
  const saved = await getJSON<Record<string, unknown>>(SEEN_KEY);
  if (seenLoaded) return;
  for (const [key, value] of Object.entries(saved ?? {})) {
    if (isSeen(value) && !seen.has(key as MetricKey)) seen.set(key as MetricKey, value);
  }
  seenLoaded = true;
}

function saveSeen() {
  setJSON(SEEN_KEY, Object.fromEntries(seen)).catch(() => {});
}

/** Android: servis bildirishnomasidagi "Oxirgi: puls 72 zarb/daq · 14:30" qatori (birlikni native joriy tilda qo'yadi). */
function showInNotice(key: MetricKey, value: string, at: number) {
  if (typeof watchModule?.setRoutineLast !== "function") return;
  try {
    watchModule.setRoutineLast(key, value, at);
  } catch {
    // Eski build: bildirishnomada oxirgi natija ko'rinmaydi, o'lchov baribir saqlangan.
  }
}

/** Bitta o'lchov: tugaganda (natija, xato yoki vaqt tugashi) resolve bo'ladi. */
function run(key: MetricKey): Promise<void> {
  return new Promise((resolve) => {
    if (!canMeasure(key)) {
      resolve();
      return;
    }
    logWatch(`[rutina] ${key}: o'lchash boshlandi`);
    let finished = false;
    let cancel: () => void = () => {};
    const finish = (message: string) => {
      if (finished) return;
      finished = true;
      clearTimeout(watchdog);
      logWatch(`[rutina] ${key}: ${message}`);
      resolve();
    };
    const watchdog = setTimeout(() => {
      cancel();
      finish("vaqt tugadi");
    }, WATCHDOG_MS);
    cancel = startMeasure(key, {
      onProgress: () => {},
      onDone: (raw) => {
        const reading = toStoredReading(raw);
        appendReading(reading).catch(() => {});
        showInNotice(reading.key, reading.value, reading.at);
        finish("natija saqlandi");
      },
      // Xato bo'lsa (soat band, taqilmagan ...) keyingi to'r bo'lagida qayta uriniladi.
      onError: (code) => finish(`xato ${code}`),
    });
  });
}

/**
 * Holatni yuritadi va vaqti kelgan rutinalarni qaytaradi: o'chirilgan/olib tashlangan rutina unutiladi; yangi yoki
 * intervali o'zgargan rutinada joriy bo'lak "o'tgan" deb belgilanadi.
 */
function dueRoutines(now: Date): MetricKey[] {
  const routines = getRoutines();
  let changed = false;
  for (const key of [...seen.keys()]) {
    if (!routines.some((r) => r.key === key && r.enabled)) {
      seen.delete(key);
      changed = true;
    }
  }
  const due: MetricKey[] = [];
  for (const r of routines) {
    if (!r.enabled) continue;
    const slot = slotOf(now, r.intervalMin);
    const prev = seen.get(r.key);
    if (!prev || prev.intervalMin !== r.intervalMin) {
      seen.set(r.key, { intervalMin: r.intervalMin, slot });
      changed = true;
    } else if (prev.slot !== slot) {
      due.push(r.key);
    }
  }
  if (changed) saveSeen();
  return due;
}

/** Bo'lakni "o'lchandi" deb belgilab, o'lchovni boshlaydi. */
function start(key: MetricKey, now: Date): Promise<void> {
  const routine = getRoutines().find((r) => r.key === key);
  if (routine) {
    seen.set(key, { intervalMin: routine.intervalMin, slot: slotOf(now, routine.intervalMin) });
    saveSeen();
  }
  const job = run(key).finally(() => {
    if (current === job) current = null;
  });
  current = job;
  return job;
}

function tick() {
  if (!seenLoaded || !routinesLoaded()) return;
  const now = new Date();
  const due = dueRoutines(now);
  // Soat bir ishni bajaradi: boshqa o'lchov (Home, rutina) ketayotgan yoki soat ulanmagan bo'lsa kutamiz.
  if (due.length === 0 || current || isMeasuring() || getWatchConnection().status !== "ready") return;
  // Bitta o'lchov: qolganlari keyingi tickda (agar o'z bo'lagi hali tugamagan bo'lsa).
  void start(due[0], now);
}

/** Ilova ochilganda bir marta ishga tushiriladi. Qaytgan funksiya to'xtatadi. */
export function startRoutineRunner(): () => void {
  void loadRoutines();
  void loadSeen();
  const id = setInterval(tick, TICK_MS);
  return () => clearInterval(id);
}

/** Soat "ready" bo'lguncha kutadi (native o'zi qayta ulanayotgan bo'lishi mumkin). */
async function waitForWatch(timeoutMs: number): Promise<boolean> {
  const until = Date.now() + timeoutMs;
  while (getWatchConnection().status !== "ready") {
    if (Date.now() >= until) return false;
    await sleep(POLL_MS);
  }
  return true;
}

let task: Promise<void> | null = null;

/**
 * Fondagi vazifa (Headless JS "WatchRoutines", ilova yopiq bo'lsa ham): vaqti kelgan rutinalarni birin-ketin o'lchaydi.
 * Yangi o'lchov faqat to'liq sig'adigan vaqt qolgan bo'lsa boshlanadi; qolganlari keyingi budilnikda.
 */
export function runDueRoutines(): Promise<void> {
  task ??= (async () => {
    startWatchConnection();
    await Promise.all([loadRoutines(), loadSeen()]);
    const deadline = Date.now() + TASK_BUDGET_MS;
    logWatch("[rutina] fondagi vazifa boshlandi");
    while (Date.now() + WATCHDOG_MS < deadline) {
      if (current) {
        await current;
        continue;
      }
      if (getWatchConnection().status !== "ready" && !(await waitForWatch(TASK_WAIT_WATCH_MS))) {
        logWatch("[rutina] soat ulanmadi: keyingi vaqtda");
        return;
      }
      if (isMeasuring()) {
        await sleep(5_000); // Home'dagi o'lchov tugashini kutamiz
        continue;
      }
      const now = new Date();
      const due = dueRoutines(now);
      if (due.length === 0) return;
      await start(due[0], now);
    }
  })().finally(() => {
    task = null;
  });
  return task;
}
