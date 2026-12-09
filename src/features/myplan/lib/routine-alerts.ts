import {
  cancelScheduledNotificationAsync,
  getAllScheduledNotificationsAsync,
  getPermissionsAsync,
  type NotificationTriggerInput,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
} from "expo-notifications";
import { AppState, Platform } from "react-native";

import type { MetricKey } from "@/features/home/api/get-metrics";
import type { TranslationKey } from "@/shared/i18n/translations";
import { currentT } from "@/shared/i18n/use-t";
import { logWatch } from "@/shared/watch/watch-log";

import { type Routine, ROUTINE_KEYS } from "../api/routines";
import { ensureNotificationSetup, ROUTINE_ALERT_KIND } from "./routine-notice";
import { routineSlots } from "./schedule";

// iOS: rutina vaqtida eslatma. iOS ilovani belgilangan vaqtda o'zi uyg'otib kod ishlatishga ruxsat bermaydi (Android'dagi
// budilnik + fon servisi + Headless JS yo'q), lekin oldindan rejalashtirilgan bildirishnomani ilova yopiq bo'lsa ham aniq
// vaqtda chiqaradi (soat ANCS orqali ham ko'rsatadi). Foydalanuvchi uni bossa ilova ochiladi va routine-runner o'sha
// bo'lakni o'zi o'lchaydi. Ilova ochiq paytda bu eslatma ko'rsatilmaydi (routine-notice.ts handler): o'lchov o'zi boshlanadi.
//
// iOS bitta ilovaga 64 tagacha rejalashtirilgan bildirishnoma beradi. Kunlik vaqtlar (barcha rutinalar birlashgan) shundan
// oshmasa — har kuni takrorlanadigan (DAILY) eslatmalar, ilova ochilmasa ham ishlayveradi. Oshsa (masalan har 15 daqiqa) —
// yaqin 60 ta vaqt (DATE), ilova har ochilganda yangilanadi.

const MAX_ALERTS = 60;
const DAY_MS = 24 * 60 * 60 * 1000;

let queue: Promise<void> = Promise.resolve();
let lastDaily = "";

/** Rutinalar o'zgardi yoki ilova oldinga chiqdi: iOS eslatmalarini qayta rejalashtiradi (boshqa platformalarda hech narsa). */
export function syncRoutineAlerts(list: Routine[]): Promise<void> {
  if (Platform.OS !== "ios") return Promise.resolve();
  queue = queue.then(() => apply(list)).catch(() => logWatch("[rutina] iOS eslatmalari rejalashtirilmadi"));
  return queue;
}

async function apply(list: Routine[]): Promise<void> {
  const active = list.filter((r) => r.enabled && ROUTINE_KEYS.includes(r.key));
  // Kun boshidan daqiqa → shu vaqtda o'lchanadiganlar (bir vaqtga to'g'ri kelgan rutinalar bitta eslatmada).
  const byMinute = new Map<number, MetricKey[]>();
  for (const r of active) {
    for (const m of routineSlots(r.intervalMin, r.quiet)) byMinute.set(m, [...(byMinute.get(m) ?? []), r.key]);
  }
  const minutes = [...byMinute.keys()].sort((a, b) => a - b);
  const daily = minutes.length <= MAX_ALERTS;
  const title = currentT("routine.alert.title");
  const bodyOf = (keys: MetricKey[]) =>
    currentT("routine.alert.body", {
      names: keys.map((k) => currentT(`metric.${k}.title` as TranslationKey)).join(", "),
    });

  // Kunlik rejim o'zgarmagan bo'lsa (ilova har oldinga chiqqanda chaqiriladi) qayta yozmaymiz.
  const signature = daily ? JSON.stringify(minutes.map((m) => [m, bodyOf(byMinute.get(m) ?? [])])) + title : "";
  if (daily && signature === lastDaily) return;

  if (active.length > 0 && !(await ensurePermission())) return;
  await ensureNotificationSetup();

  const scheduled = await getAllScheduledNotificationsAsync();
  await Promise.all(
    scheduled
      .filter((n) => n.content.data?.kind === ROUTINE_ALERT_KIND)
      .map((n) => cancelScheduledNotificationAsync(n.identifier)),
  );
  lastDaily = "";
  if (active.length === 0) return;

  const items: { id: string; keys: MetricKey[]; trigger: NotificationTriggerInput }[] = [];
  if (daily) {
    for (const m of minutes) {
      items.push({
        id: `routine-slot-${m}`,
        keys: byMinute.get(m) ?? [],
        trigger: { type: SchedulableTriggerInputTypes.DAILY, hour: Math.floor(m / 60), minute: m % 60 },
      });
    }
  } else {
    const now = Date.now();
    const today = new Date();
    const dayStart = new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime();
    for (let day = 0; day < 2 && items.length < MAX_ALERTS; day++) {
      for (const m of minutes) {
        // DST kunlari uchun soat milidan hisoblanadi (kun boshi + daqiqa emas).
        const d = new Date(dayStart + day * DAY_MS);
        const at = new Date(d.getFullYear(), d.getMonth(), d.getDate(), Math.floor(m / 60), m % 60).getTime();
        if (at <= now) continue;
        items.push({ id: `routine-slot-${at}`, keys: byMinute.get(m) ?? [], trigger: { type: SchedulableTriggerInputTypes.DATE, date: at } });
        if (items.length >= MAX_ALERTS) break;
      }
    }
  }

  for (const it of items) {
    await scheduleNotificationAsync({
      identifier: it.id,
      content: { title, body: bodyOf(it.keys), sound: "default", data: { kind: ROUTINE_ALERT_KIND } },
      trigger: it.trigger,
    });
  }
  if (daily) lastDaily = signature;
  logWatch(`[rutina] iOS eslatmalari: ${items.length} ta (${daily ? "har kuni" : "yaqin vaqtlar"})`);
}

/** Ruxsat: bor bo'lsa — true. Hali so'ralmagan bo'lsa va ilova ochiq bo'lsa — iOS oynasi bilan so'raladi (bir marta). */
async function ensurePermission(): Promise<boolean> {
  const current = await getPermissionsAsync();
  if (current.granted) return true;
  if (!current.canAskAgain || AppState.currentState !== "active") return false;
  const asked = await requestPermissionsAsync();
  return asked.granted;
}
