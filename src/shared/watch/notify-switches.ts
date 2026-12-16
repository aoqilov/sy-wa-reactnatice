import { useSyncExternalStore } from "react";
import { Platform } from "react-native";

import watchModule, { type WatchEvent } from "../../../modules/veepoo-watch";
import { uiPlatform, watchDemo } from "./demo";

// iPhone: telefon bildirishnomalari soatda. Ularni soatga iPhone o'zi uzatadi (ANCS), ilova matnini ko'rmaydi; soat esa faqat
// o'zidagi kaliti yoqiq turlarni ko'rsatadi, shuning uchun soat har ulanganda hamma kalitlar yoqiladi
// (2026-12-15 qarori, features/watch/hooks/use-notify-defaults.ts). Soat buyruqlarni parallel bajarmaydi: hamma
// o'qish/yozish bitta navbatdan o'tadi.
//
// Android bildirishnomalarni soatga o'zi uzatmaydi, ilova ham uzatmaydi (2026-12-16 qarori): buning uchun kerak bo'lgan
// "Bildirishnomalarga kirish" servisi (NotificationListenerService) bor APK'ni Play Protect bloklaydi. Soatga faqat
// Synapse Watch'ning o'z eslatmalari (WatchController.kt sendNotification) va qo'ng'iroqlar boradi.

/** Soat tanimaydigan ilovalar; Synapse Watch eslatmalari ham shu kalit orqali keladi. */
export const OTHER_KEY = "other";
/**
 * Soat har ulanganda yoqiladigan kalitlar (soat qo'llamaydiganlarini native tashlab ketadi). Nomlari:
 * WatchController.swift'dagi notifyTypes. Qo'ng'iroq ("call") yo'q: u o'zgartirilmaydi.
 */
const ALL_KEYS = [
  "sms",
  "telegram",
  "instagram",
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
  OTHER_KEY,
] as const;

export type NotifyKey = (typeof ALL_KEYS)[number];
/** `unknown` — soat javob bermadi yoki xato qaytardi. */
export type NotifyState = "on" | "off" | "unsupported" | "unknown";

/** Soatsiz dev (web, Expo Go — `watchDemo`): Rejam kartasi uchun. */
const DEMO_STATES: Partial<Record<NotifyKey, NotifyState>> = { other: "on" };
const DEMO_DELAY_MS = 400;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** iOS har kalitni alohida so'raydi (javob kelmasa 3 s): kutish chegarasi shundan. */
const READ_MS_PER_KEY = 3_500;
const SET_TIMEOUT_MS = 8_000;
const BATCH_TIMEOUT_MS = 12_000;

export type NotifySwitches = {
  states: Partial<Record<NotifyKey, NotifyState>>;
  /** Yuborilgan, soat javobi kutilayotgan qiymatlar. */
  pending: Partial<Record<NotifyKey, boolean>>;
  /** Soat o'zgartirmadi. */
  failed: Partial<Record<NotifyKey, boolean>>;
};

const EMPTY: NotifySwitches = { states: {}, pending: {}, failed: {} };

let state: NotifySwitches = EMPTY;
const listeners = new Set<() => void>();
const waiters = new Set<(e: WatchEvent) => void>();
let started = false;
let queue: Promise<unknown> = Promise.resolve();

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

const isKey = (v: unknown): v is NotifyKey => typeof v === "string" && (ALL_KEYS as readonly string[]).includes(v);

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
  if (started || !watchModule || Platform.OS !== "ios") return;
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

/** Faqat iPhone (dev web'da — `?ui=ios` namunasi). */
export function notifySwitchesSupported(): boolean {
  if (watchDemo()) return uiPlatform() === "ios";
  return (
    Platform.OS === "ios" &&
    typeof watchModule?.readNotifySwitches === "function" &&
    typeof watchModule.setNotifySwitch === "function" &&
    typeof watchModule.setNotifySwitches === "function"
  );
}

/** Kalitlarni soatdan o'qiydi. Muvaffaqiyatli bo'lsa true. */
export function readNotifySwitches(keys: NotifyKey[]): Promise<boolean> {
  ensureStarted();
  return enqueue(async () => {
    if (watchDemo()) {
      await sleep(DEMO_DELAY_MS);
      const states = { ...state.states };
      for (const key of keys) states[key] = DEMO_STATES[key] ?? "unsupported";
      setState({ states });
      return true;
    }
    const watch = watchModule;
    if (!notifySwitchesSupported() || !watch?.readNotifySwitches) return false;
    const reply = waitFor((e) => e.op === "read" || e.op === "readFailed", keys.length * READ_MS_PER_KEY + 3_000);
    try {
      watch.readNotifySwitches(keys);
    } catch {
      // javob kelmaydi: kutish muddati tugaydi
    }
    return (await reply)?.op === "read";
  });
}

/** Bitta kalit. Javob kelguncha `pending` da yangi qiymat turadi. Soat qabul qilsa true. */
export function setNotifySwitch(key: NotifyKey, on: boolean): Promise<boolean> {
  ensureStarted();
  setState({ pending: { ...state.pending, [key]: on }, failed: without(state.failed, key) });
  return enqueue(async () => {
    if (watchDemo()) {
      await sleep(DEMO_DELAY_MS);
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

/** Soat har ulanganda bitta buyruq: hamma bildirishnoma turlari yoqiladi. Soat qabul qilsa true. */
export function enableAllNotifications(): Promise<boolean> {
  ensureStarted();
  return enqueue(async () => {
    const watch = watchModule;
    if (!notifySwitchesSupported() || !watch?.setNotifySwitches) return false;
    const reply = waitFor((e) => e.op === "batch", BATCH_TIMEOUT_MS);
    try {
      watch.setNotifySwitches([...ALL_KEYS], []);
    } catch {
      // javob kelmaydi
    }
    const ok = (await reply)?.ok === true;
    if (ok && state.states.other !== "unsupported") setState({ states: { ...state.states, other: "on" } });
    return ok;
  });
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
