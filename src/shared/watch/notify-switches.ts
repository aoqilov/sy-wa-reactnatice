import { useEffect, useState, useSyncExternalStore } from "react";
import { AppState, Platform } from "react-native";

import watchModule, { type WatchEvent } from "../../../modules/veepoo-watch";
import { uiPlatform, watchDemo } from "./demo";

// Soatdagi Settings → Notifications kalitlaridan ilovada ishlatiladiganlari, Android va iPhone'da bir xil ("Soat" sahifasi →
// "Bildirishnomalar"): qo'ng'iroqlar va uchta ilova (foydalanuvchi qarori, 2026-12-16). Soatdagi qolgan kalitlarga ilova
// tegmaydi. Kalit soatga kelgan xabarni ko'rsatish-ko'rsatmaslikni hal qiladi, xabarning o'zini telefon uzatadi:
// - iPhone hamma bildirishnomani soatga o'zi uzatadi (ANCS), ilova matnini ko'rmaydi;
// - Android o'zi uzatmaydi: ilova Telegram, WhatsApp va Instagram bildirishnomalarini o'qib, kaliti yoqiqlarini soatga
//   yuboradi (WatchNotifyListener.kt). Buning uchun foydalanuvchi "Bildirishnomalarga kirish" ruxsatini beradi
//   (shu fayl oxirida). Qo'ng'iroqlar alohida: call-forward.ts.
// Ilova kalitlarni o'zi yoqmaydi: foydalanuvchi qo'ygan holat saqlanadi (2026-12-16; undan oldin iPhone'da har ulanishda
// hammasi yoqilardi).

/** Synapse Watch eslatmalari soatda shu kalit orqali chiqadi. Kartada yo'q: o'chiq bo'lsa Rejam ogohlantiradi. */
export const OTHER_KEY = "other";
/** Nomlari native qism bilan umumiy: WatchController.swift → notifyTypes, WatchController.kt → SOCIAL_FIELDS. */
const ALL_KEYS = ["call", "telegram", "whatsapp", "instagram", OTHER_KEY] as const;

export type NotifyKey = (typeof ALL_KEYS)[number];
/** `unknown` — soat javob bermadi yoki xato qaytardi. */
export type NotifyState = "on" | "off" | "unsupported" | "unknown";

/** Soatsiz dev (web, Expo Go — `watchDemo`): "Soat" va Rejam kartalari uchun. */
const DEMO_STATES: Partial<Record<NotifyKey, NotifyState>> = {
  call: "on",
  telegram: "on",
  whatsapp: "on",
  instagram: "off",
  other: "on",
};
const DEMO_DELAY_MS = 400;
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/**
 * O'qish: shuncha jimlikdan keyin "o'qilmadi". iOS kalitlarni birma-bir so'raydi, har biri yoki {op: "wait"} kutishni
 * uzaytiradi (soat kunlik ma'lumotni uzatayotganda 2 daqiqagacha).
 */
const READ_IDLE_MS = 15_000;
/** Yozish: Android soat javobini 5 s kutadi va kerak bo'lsa yana bir marta qayta o'qiydi. */
const SET_TIMEOUT_MS = 13_000;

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
/** O'qishlar va yozishlar alohida navbatda: uzoq o'qish foydalanuvchi bosgan kalitni kutdirmaydi (native ham shunday). */
const queues: Record<"read" | "set", Promise<unknown>> = { read: Promise.resolve(), set: Promise.resolve() };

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
  if (started || !watchModule || Platform.OS === "web") return;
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

/** Mos "notifySwitches" hodisasini kutadi; kelmasa `null`. `alive` mos kelgan har hodisa kutishni boshidan boshlaydi. */
function waitFor(
  match: (e: WatchEvent) => boolean,
  timeoutMs: number,
  alive: (e: WatchEvent) => boolean = () => false,
): Promise<WatchEvent | null> {
  return new Promise((resolve) => {
    const done = (e: WatchEvent | null) => {
      clearTimeout(timer);
      waiters.delete(waiter);
      resolve(e);
    };
    const waiter = (e: WatchEvent) => {
      if (match(e)) {
        done(e);
      } else if (alive(e)) {
        clearTimeout(timer);
        timer = setTimeout(() => done(null), timeoutMs);
      }
    };
    let timer = setTimeout(() => done(null), timeoutMs);
    waiters.add(waiter);
  });
}

function enqueue<T>(kind: "read" | "set", job: () => Promise<T>): Promise<T> {
  const next = queues[kind].then(job, job);
  queues[kind] = next.catch(() => {});
  return next;
}

/** Native modulda kalitlar bormi (web va eski build'da yo'q). Dev web'da — namuna ma'lumot. */
export function notifySwitchesSupported(): boolean {
  return (
    watchDemo() ||
    (Platform.OS !== "web" &&
      typeof watchModule?.readNotifySwitches === "function" &&
      typeof watchModule.setNotifySwitch === "function")
  );
}

/** Kalitlarni soatdan o'qiydi. Muvaffaqiyatli bo'lsa true. */
export function readNotifySwitches(keys: readonly NotifyKey[]): Promise<boolean> {
  ensureStarted();
  return enqueue("read", async () => {
    if (watchDemo()) {
      await sleep(DEMO_DELAY_MS);
      const states = { ...state.states };
      for (const key of keys) states[key] = DEMO_STATES[key] ?? "unsupported";
      setState({ states });
      return true;
    }
    const watch = watchModule;
    if (!notifySwitchesSupported() || !watch?.readNotifySwitches) return false;
    const reply = waitFor(
      (e) => e.op === "read" || e.op === "readFailed",
      READ_IDLE_MS,
      (e) => e.op === "item" || e.op === "wait",
    );
    try {
      watch.readNotifySwitches([...keys]);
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
  return enqueue("set", async () => {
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

// ---------------------------------------------------------------- Android: "Bildirishnomalarga kirish" ruxsati

/** Android: ilovalarning xabarlarini soatga uzatish uchun ruxsat kerak. */
export const notifyAccessNeeded = () =>
  uiPlatform() === "android" && (watchDemo() || typeof watchModule?.getNotifyAccess === "function");

/** Demo (web, `?ui=android`): ruxsat berilmagan holatdan boshlanadi, "Ruxsat berish" uni beradi. */
let demoAccess = false;
const accessListeners = new Set<() => void>();

/** Ruxsat berilganmi (kerak bo'lmagan platformada true). */
function readNotifyAccess(): boolean {
  if (!notifyAccessNeeded()) return true;
  if (watchDemo()) return demoAccess;
  try {
    return watchModule?.getNotifyAccess?.() ?? false;
  } catch {
    return false;
  }
}

/** Telefon sozlamalaridagi ruxsat oynasini ochadi. */
export function openNotifyAccessSettings() {
  if (watchDemo()) {
    // Telefon sozlamalaridan qaytgandek.
    setTimeout(() => {
      demoAccess = true;
      accessListeners.forEach((l) => l());
    }, DEMO_DELAY_MS);
    return;
  }
  try {
    watchModule?.openNotifyAccessSettings?.();
  } catch {
    // Oyna ochilmadi: karta o'z holida qoladi.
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
