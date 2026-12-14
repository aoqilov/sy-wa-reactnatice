import { useEffect, useState, useSyncExternalStore } from "react";
import { AppState, Platform } from "react-native";

import watchModule, { type WatchEvent } from "../../../modules/veepoo-watch";
import { uiPlatform, watchDemo } from "./demo";
import { logWatch } from "./watch-log";

// iPhone: soatdagi bildirishnoma kalitlari. Bildirishnomalarni soatga iPhone o'zi uzatadi (ANCS), soat esa faqat kaliti
// yoqiq turlarni ko'rsatadi: qo'ng'iroq, SMS, Telegram, WhatsApp ... va "Boshqa ilovalar" (soat tanimaydigan hammasi,
// Synapse Watch eslatmalari ham shu orqali keladi). Ilova bildirishnoma matnini ko'rmaydi, faqat kalitlarni boshqaradi.
// Android telefon bildirishnomalarni soatga o'zi uzatmaydi: Telegram va Instagram'nikini ilova o'qib, soatga o'zi yuboradi
// (WatchNotifyListener.kt, "Bildirishnomalarga kirish" ruxsati bilan); qolgan ilovalarniki umuman o'qilmaydi.
//
// Ilovalardan foydalanuvchi faqat Telegram va Instagram'ni tanlaydi; qolgan hammasi soatda doim o'chiq: ilova ularni
// soat har ulanganda o'chiradi (2026-12-14 qarori, hooks/use-notify-defaults.ts).
//
// Holat ulanish davomida shu yerda turadi ("Soat" kartasi, "Bildirishnomalar" sahifasi, Rejam → Rutinalar). Soat
// buyruqlarni parallel bajarmaydi, shuning uchun hamma o'qish/yozish bitta navbatdan o'tadi.

export const PHONE_KEYS = ["call", "sms"] as const;
/** Sahifada ko'rsatiladigan, foydalanuvchi o'zi yoqadigan ilovalar. Soat qo'llamaganlari yashiriladi. */
export const APP_KEYS = ["telegram", "instagram"] as const;
/** Ko'rsatilmaydi va soatda doim o'chiq: soat har ulanganda o'chiriladi. Kalit nomlari: WatchController.notifyTypes. */
const FORCED_OFF_KEYS = [
  "whatsapp",
  "facebook",
  "messenger",
  "tiktok",
  "x",
  "gmail",
  "skype",
  "linkedin",
  "snapchat",
  "line",
  "wechat",
  "kakaotalk",
  "qq",
  "sina",
  "flickr",
  "dingtalk",
  "wechatWork",
  "connected2",
  "jingyou",
  "zalo",
  "viber",
] as const;
export const OTHER_KEY = "other";

export type AppKey = (typeof APP_KEYS)[number];
export type NotifyKey = (typeof PHONE_KEYS)[number] | AppKey | typeof OTHER_KEY;
/** `unknown` — soat javob bermadi yoki xato qaytardi. */
export type NotifyState = "on" | "off" | "unsupported" | "unknown";

/**
 * Sahifadagi kalitlar. Android'da faqat ilovalar: qo'ng'iroq — "Qo'ng'iroqlar soatda" kartasi, SMS va boshqa ilovalar
 * soatga bormaydi (ilova ularni uzatmaydi), "boshqa ilovalar" kalitini rutina eslatmasi o'zi yoqadi (WatchController.kt).
 */
const shownKeys = (): NotifyKey[] =>
  uiPlatform() === "android" ? [...APP_KEYS] : [...PHONE_KEYS, ...APP_KEYS, OTHER_KEY];

/** Ilova nomlari tarjima qilinmaydi. */
export const APP_NAME: Record<AppKey, string> = {
  telegram: "Telegram",
  instagram: "Instagram",
};

/** Soatsiz dev (web, Expo Go — `watchDemo`): UI'ni ko'rish uchun birinchi ulanishdan keyingi holat. */
const DEMO_STATES: Partial<Record<NotifyKey, NotifyState>> = {
  call: "on",
  sms: "on",
  telegram: "off",
  instagram: "off",
  other: "on",
};
/** Demo: soat javobiga o'xshash kechikish ("o'qilmoqda" va kalit kutish holati ham ko'rinsin). */
const DEMO_READ_MS = 120;
const DEMO_SET_MS = 500;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Native kalitni ketma-ket o'qiydi (javob kelmasa 3 s): butun ro'yxat uchun kutish chegarasi shundan. */
const READ_MS_PER_KEY = 3_500;
const SET_TIMEOUT_MS = 8_000;
const BATCH_TIMEOUT_MS = 12_000;

export type NotifySwitches = {
  states: Partial<Record<NotifyKey, NotifyState>>;
  /** Soatdan o'qilmoqda. */
  reading: boolean;
  /** Shu ulanishda butun ro'yxat o'qildi. */
  read: boolean;
  /** Oxirgi o'qish muvaffaqiyatsiz (soat ulanmagan yoki javob bermadi). */
  readFailed: boolean;
  /** Yuborilgan, soat javobi kutilayotgan qiymatlar. */
  pending: Partial<Record<NotifyKey, boolean>>;
  /** Soat o'zgartirmadi. */
  failed: Partial<Record<NotifyKey, boolean>>;
};

const EMPTY: NotifySwitches = { states: {}, reading: false, read: false, readFailed: false, pending: {}, failed: {} };

let state: NotifySwitches = EMPTY;
const listeners = new Set<() => void>();
const waiters = new Set<(e: WatchEvent) => void>();
let started = false;
let queue: Promise<unknown> = Promise.resolve();
let fullReadQueued = false;

function setState(patch: Partial<NotifySwitches>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

function without<T extends object>(map: T, key: keyof T): T {
  const next = { ...map };
  delete next[key];
  return next;
}

function asState(v: unknown): NotifyState {
  if (v === "SUPPORT_OPEN") return "on";
  if (v === "SUPPORT_CLOSE") return "off";
  if (v === "UNSUPPORT") return "unsupported";
  return "unknown";
}

const isKey = (v: unknown): v is NotifyKey => typeof v === "string" && (shownKeys() as string[]).includes(v);

/** Hodisadan holatni yangilaydi (kim so'raganidan qat'i nazar). */
function apply(e: WatchEvent) {
  if (!isKey(e.key)) return;
  const key = e.key;
  if (e.op === "item") {
    setState({ states: { ...state.states, [key]: asState(e.state) } });
  } else if (e.op === "set") {
    setState({ states: { ...state.states, [key]: asState(e.state) }, pending: without(state.pending, key) });
  } else if (e.op === "setFailed") {
    setState({ pending: without(state.pending, key), failed: { ...state.failed, [key]: true } });
  }
}

function ensureStarted() {
  if (started || !watchModule || (Platform.OS !== "ios" && Platform.OS !== "android")) return;
  started = true;
  watchModule.addListener("event", (e) => {
    if (e.type !== "notifySwitches") return;
    apply(e);
    waiters.forEach((w) => w(e));
  });
  // Uzilganda eski holat qolmasin: boshqa soat yoki soatda qo'lda o'zgartirilgan bo'lishi mumkin.
  watchModule.addListener("connection", (e) => {
    if (e.state !== "ready" && state !== EMPTY) setState(EMPTY);
  });
}

/** Mos "notifySwitches" hodisasini kutadi; kelmasa `null`. */
function waitFor(match: (e: WatchEvent) => boolean, timeoutMs: number): Promise<WatchEvent | null> {
  return new Promise((resolve) => {
    const done = (e: WatchEvent | null) => {
      clearTimeout(timer);
      waiters.delete(waiter);
      resolve(e);
    };
    const waiter = (e: WatchEvent) => {
      if (match(e)) done(e);
    };
    const timer = setTimeout(() => done(null), timeoutMs);
    waiters.add(waiter);
  });
}

function enqueue<T>(job: () => Promise<T>): Promise<T> {
  const next = queue.then(job, job);
  queue = next.catch(() => {});
  return next;
}

export function notifySwitchesSupported(): boolean {
  if (watchDemo()) return true;
  return (
    (Platform.OS === "ios" || Platform.OS === "android") &&
    typeof watchModule?.readNotifySwitches === "function" &&
    typeof watchModule.setNotifySwitch === "function" &&
    typeof watchModule.setNotifySwitches === "function"
  );
}

/** Soatdan o'qiydi; `keys` berilmasa sahifadagi hammasi. Muvaffaqiyatli bo'lsa true. */
export function readNotifySwitches(keys: NotifyKey[] = shownKeys()): Promise<boolean> {
  ensureStarted();
  const full = keys.length === shownKeys().length;
  return enqueue(async () => {
    if (watchDemo()) {
      setState({ reading: true, readFailed: false });
      for (const key of keys) {
        await sleep(DEMO_READ_MS);
        setState({ states: { ...state.states, [key]: DEMO_STATES[key] ?? "unsupported" } });
      }
      if (full) fullReadQueued = false;
      setState({ reading: false, read: state.read || full });
      return true;
    }
    const watch = watchModule;
    if (!notifySwitchesSupported() || !watch?.readNotifySwitches) return false;
    setState({ reading: true, readFailed: false });
    const reply = waitFor((e) => e.op === "read" || e.op === "readFailed", keys.length * READ_MS_PER_KEY + 3_000);
    try {
      watch.readNotifySwitches(keys);
    } catch {
      // javob kelmaydi: kutish muddati tugaydi
    }
    const ok = (await reply)?.op === "read";
    if (full) fullReadQueued = false;
    setState({ reading: false, read: state.read || (ok && full), readFailed: !ok });
    if (!ok) logWatch("[bildirishnoma] soatdagi kalitlar o'qilmadi");
    return ok;
  });
}

/** Butun ro'yxat shu ulanishda hali o'qilmagan bo'lsa o'qiydi (karta va sahifa ochilganda). */
export function ensureNotifySwitchesRead() {
  if (state.read || fullReadQueued || !notifySwitchesSupported()) return;
  fullReadQueued = true;
  void readNotifySwitches();
}

/** Bitta kalit. Javob kelguncha `pending` da yangi qiymat turadi. Soat qabul qilsa true. */
export function setNotifySwitch(key: NotifyKey, on: boolean): Promise<boolean> {
  ensureStarted();
  setState({ pending: { ...state.pending, [key]: on }, failed: without(state.failed, key) });
  return enqueue(async () => {
    if (watchDemo()) {
      await sleep(DEMO_SET_MS);
      setState({ states: { ...state.states, [key]: on ? "on" : "off" }, pending: without(state.pending, key) });
      return true;
    }
    const watch = watchModule;
    const reply = waitFor((e) => (e.op === "set" || e.op === "setFailed") && e.key === key, SET_TIMEOUT_MS);
    try {
      if (!notifySwitchesSupported() || !watch?.setNotifySwitch) throw new Error("unsupported");
      watch.setNotifySwitch(key, on);
    } catch {
      // javob kelmaydi: pastda "o'zgartirilmadi" deb belgilanadi
    }
    const e = await reply;
    if (!e) setState({ pending: without(state.pending, key), failed: { ...state.failed, [key]: true } });
    return e?.op === "set";
  });
}

/**
 * Soat har ulanganda bitta buyruq: Telegram va Instagram'dan boshqa hamma ilovalar o'chiriladi (doim o'chiq).
 * `firstRun` — shu soat birinchi marta ulandi: Telegram va Instagram ham o'chiriladi, keyin ularni foydalanuvchi o'zi
 * yoqadi. `otherOn` — "Boshqa ilovalar" yoqiladi (rutina eslatmalari shu orqali keladi). Qo'ng'iroq va SMS o'zgarmaydi.
 * Soat qabul qilsa true.
 */
export function applyNotifyPolicy({ firstRun, otherOn }: { firstRun: boolean; otherOn: boolean }): Promise<boolean> {
  ensureStarted();
  return enqueue(async () => {
    const watch = watchModule;
    if (!notifySwitchesSupported() || !watch?.setNotifySwitches) return false;
    const reply = waitFor((e) => e.op === "batch", BATCH_TIMEOUT_MS);
    try {
      watch.setNotifySwitches(otherOn ? [OTHER_KEY] : [], [...FORCED_OFF_KEYS, ...(firstRun ? APP_KEYS : [])]);
    } catch {
      // javob kelmaydi
    }
    const ok = (await reply)?.ok === true;
    if (ok) {
      // O'qilgan holat eskirdi: o'zgartirilganlarni shu yerda ham yangilaymiz (keyingi o'qish aniqlaydi).
      const states = { ...state.states };
      if (firstRun) for (const key of APP_KEYS) if (states[key] === "on") states[key] = "off";
      if (otherOn && states.other !== "unsupported") states.other = "on";
      setState({ states });
    }
    return ok;
  });
}

// ---------------------------------------------------------------- Android: "Bildirishnomalarga kirish" ruxsati

/** Android: Telegram va Instagram bildirishnomalarini soatga uzatish uchun ruxsat kerak. */
export const notifyAccessNeeded = () =>
  uiPlatform() === "android" && (watchDemo() || typeof watchModule?.getNotifyAccess === "function");

/** Demo (web, `?platform=android`): ruxsat berilmagan holatdan boshlanadi, "Ruxsat berish" uni beradi. */
let demoAccess = false;
const accessListeners = new Set<() => void>();

/** Ruxsat berilganmi (kerak bo'lmagan platformada true). */
export function readNotifyAccess(): boolean {
  if (!notifyAccessNeeded()) return true;
  if (watchDemo()) return demoAccess;
  if (!watchModule?.getNotifyAccess) return true;
  try {
    return watchModule.getNotifyAccess();
  } catch {
    return false;
  }
}

/** Telefon sozlamalaridagi ruxsat oynasi. Ochilsa true. */
export function openNotifyAccessSettings(): boolean {
  if (watchDemo()) {
    // Telefon sozlamalaridan qaytgandek.
    setTimeout(() => {
      demoAccess = true;
      accessListeners.forEach((l) => l());
    }, DEMO_SET_MS);
    return true;
  }
  try {
    return watchModule?.openNotifyAccessSettings?.() ?? false;
  } catch {
    return false;
  }
}

/** Ruxsat holati: foydalanuvchi sozlamalardan qaytganda qayta o'qiladi. */
export function useNotifyAccess(): boolean {
  const [granted, setGranted] = useState(readNotifyAccess);
  useEffect(() => {
    if (!notifyAccessNeeded()) return;
    const refresh = () => setGranted(readNotifyAccess());
    accessListeners.add(refresh);
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") refresh();
    });
    return () => {
      accessListeners.delete(refresh);
      sub.remove();
    };
  }, []);
  return granted;
}

export function getNotifySwitches(): NotifySwitches {
  return state;
}

function subscribe(listener: () => void) {
  ensureStarted();
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getSnapshot = () => state;

export function useNotifySwitches(): NotifySwitches {
  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
