import { useEffect } from "react";
import { Platform } from "react-native";

import { getRoutines, loadRoutines, subscribeRoutines } from "@/features/myplan/api/routines";
import { getJSON, setJSON } from "@/shared/storage/storage";
import {
  applyNotifyPolicy,
  getNotifySwitches,
  notifySwitchesSupported,
  OTHER_KEY,
  setNotifySwitch,
} from "@/shared/watch/notify-switches";
import { getWatchConnection, useWatchConnection } from "@/shared/watch/watch-connection";
import { logWatch } from "@/shared/watch/watch-log";

/** Birinchi ulanish o'tgan soatlar (id): Telegram va Instagram ularda endi foydalanuvchi tanlovida. */
const APPLIED_KEY = "watch.notifyDefaults";
/** Ulangandan keyin SDK o'z buyruqlarini, ilova esa batareya va dinamik kalitlarini (3 s) tugatib olsin. */
const SETTLE_MS = 5_000;

/**
 * iPhone: rutina eslatmasi soatga "Boshqa ilovalar" kaliti orqali boradi. Android'da eslatmani ilova soatga o'zi yuboradi
 * va kalitni o'sha yerda yoqadi (WatchController.kt sendNotification), shuning uchun bu yerda tegmaymiz.
 */
const needsOther = () => Platform.OS === "ios" && getRoutines().some((r) => r.enabled);

/** Rutina eslatmalari soatga "Boshqa ilovalar" orqali boradi: o'chiq (yoki noma'lum) bo'lsa yoqiladi. */
async function ensureOtherOn() {
  const known = getNotifySwitches().states[OTHER_KEY];
  if (known === "on" || known === "unsupported") return;
  if (!(await setNotifySwitch(OTHER_KEY, true))) logWatch("[bildirishnoma] soat \"Boshqa ilovalar\"ni yoqmadi");
}

async function prepare(id: string, alive: () => boolean) {
  const [applied] = await Promise.all([getJSON<string[]>(APPLIED_KEY), loadRoutines()]);
  if (!alive()) return;
  const otherOn = needsOther();
  const list = applied ?? [];
  const firstRun = !list.includes(id);
  if (firstRun) logWatch("[bildirishnoma] birinchi ulanish: Telegram va Instagram ham soatda o'chiriladi");
  if (await applyNotifyPolicy({ firstRun, otherOn })) {
    if (firstRun) await setJSON(APPLIED_KEY, [...list, id]).catch(() => {});
    return;
  }
  // Keyingi ulanishda qayta urinamiz; rutina eslatmasi uchun kerakli kalitni alohida yoqib ko'ramiz.
  logWatch("[bildirishnoma] soatdagi ilovalar kalitlari o'zgartirilmadi");
  if (otherOn && alive()) await ensureOtherOn();
}

// Soatdagi bildirishnoma kalitlari, iPhone va Android (src/shared/watch/notify-switches.ts). Ilovaning butun ishlash
// vaqtida (AppLayout).
//  - Soat har ulanganda: Telegram va Instagram'dan boshqa hamma ilovalar (WhatsApp, Facebook ...) soatda o'chiriladi —
//    ular doim o'chiq (2026-12-14 qarori). Qo'ng'iroq va SMS o'zgarmaydi.
//  - Soat shu ilovaga birinchi marta ulanganda Telegram va Instagram ham o'chiriladi; keyin ularni foydalanuvchi
//    "Bildirishnomalar" sahifasida o'zi yoqadi va ilova ularga boshqa tegmaydi. Android'da ularni ilova o'zi uzatadi.
//  - iPhone: rutina yoqiq bo'lsa, soat har ulanganda va rutina yoqilganda "Boshqa ilovalar" yoqiladi: rutina
//    eslatmasi soatga shu kalit orqali boradi.
export function useWatchNotifyDefaults() {
  const { status, info } = useWatchConnection();
  const id = status === "ready" ? info.address : null;

  useEffect(() => {
    if (!id || !notifySwitchesSupported()) return;
    let alive = true;
    const isAlive = () => alive && getWatchConnection().status === "ready";
    const timer = setTimeout(() => void prepare(id, isAlive), SETTLE_MS);
    return () => {
      alive = false;
      clearTimeout(timer);
    };
  }, [id]);

  useEffect(() => {
    if (!notifySwitchesSupported() || Platform.OS !== "ios") return;
    let active = needsOther();
    return subscribeRoutines(() => {
      const now = needsOther();
      if (now && !active && getWatchConnection().status === "ready") void ensureOtherOn();
      active = now;
    });
  }, []);
}
