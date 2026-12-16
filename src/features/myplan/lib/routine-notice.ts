import {
  AndroidImportance,
  AndroidNotificationPriority,
  dismissNotificationAsync,
  getPermissionsAsync,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
  setNotificationHandler,
} from "expo-notifications";
import { Platform } from "react-native";

import type { MetricKey } from "@/features/home/api/get-metrics";
import { currentT } from "@/shared/i18n/use-t";
import { logWatch } from "@/shared/watch/watch-log";

import watchModule, { type NotifyVariant } from "../../../../modules/veepoo-watch";

// Rutina o'lchovidan oldingi eslatma: "5 soniyadan keyin bosim o'lchash boshlanadi, qo'lingizni to'g'rilab oling".
// Ikki joyda chiqadi: telefonda (ovoz va tebranish bilan, ilova yopiq bo'lsa ham) va soat ekranida. Eslatmadan keyin
// routine-runner NOTICE_LEAD_S soniya kutadi, so'ng o'lchovni boshlaydi; o'lchov tugaganda telefondagi eslatma yopiladi.

/** Eslatma bilan o'lchanadigan rutinalar: nasosli bosimda qo'l yurak balandligida va qimirlamasdan turishi kerak. */
const NOTICE_KEYS: readonly MetricKey[] = ["pressurePump"];
/** Eslatmadan o'lchov boshlanguncha (soniya). */
export const NOTICE_LEAD_S = 5;

const CHANNEL_ID = "routine-notice";
const NOTIFICATION_ID = "routine-notice";
/**
 * Soatga yuboriladigan xabar turi. E500'da "custom" (APP_CUSTOM_MSG) ko'rinmadi (2026-12-08 sinov), shuning uchun
 * hujjatlashtirilgan OTHER. Soatdagi "Boshqa ilovalar" kaliti yoqiq bo'lishi kerak: o'chiq bo'lsa Rejam sahifasi
 * ogohlantiradi (components/watch-notify-card.tsx).
 */
const WATCH_VARIANT: NotifyVariant = "other";

export const hasNotice = (key: MetricKey | null): boolean => key !== null && NOTICE_KEYS.includes(key);

/** iOS'dagi rutina vaqti eslatmasi (lib/routine-alerts.ts): ilova ochiq bo'lsa ko'rsatilmaydi, o'lchovni ilova o'zi boshlaydi. */
export const ROUTINE_ALERT_KIND = "routineSlot";

let setup: Promise<void> | null = null;

/**
 * Bildirishnomalarga bir marta tayyorlaydi: ilova ochiq bo'lsa ham ko'rsatish va Android kanali. Ruxsat bu yerda
 * so'ralmaydi (fonda oyna ochib bo'lmaydi) va eslab qolinmaydi: har safar qayta tekshiriladi (avval birinchi
 * tekshiruv natijasi saqlanib qolardi, keyin berilgan ruxsat ilova qayta ishga tushmaguncha ko'rinmasdi).
 */
export function ensureNotificationSetup(): Promise<void> {
  setup ??= (async () => {
    if (Platform.OS === "web") return;
    setNotificationHandler({
      handleNotification: async (n) => {
        const slot = n.request.content.data?.kind === ROUTINE_ALERT_KIND;
        return { shouldShowBanner: !slot, shouldShowList: !slot, shouldPlaySound: !slot, shouldSetBadge: false };
      },
    });
    if (Platform.OS === "android") {
      // Yuqori muhimlik: ekran tepasida ochiladi, ovoz va tebranish bilan (fon servisi kanali esa ovozsiz).
      await setNotificationChannelAsync(CHANNEL_ID, {
        name: currentT("routine.notice.channel"),
        importance: AndroidImportance.HIGH,
        vibrationPattern: [0, 400, 200, 400],
        sound: "default",
      });
    }
  })().catch(() => {});
  return setup;
}

/** Telefon bildirishnomasiga tayyor: sozlama qilingan va ruxsat bor (Android'da ilova ochilganda so'raladi). */
async function ensurePhone(): Promise<boolean> {
  if (Platform.OS === "web") return false;
  await ensureNotificationSetup();
  const { granted } = await getPermissionsAsync().catch(() => ({ granted: false }));
  return granted;
}

async function showOnPhone(title: string, body: string) {
  if (!(await ensurePhone())) return;
  await scheduleNotificationAsync({
    identifier: NOTIFICATION_ID,
    content: { title, body, sound: "default", priority: AndroidNotificationPriority.MAX },
    trigger: Platform.OS === "android" ? { channelId: CHANNEL_ID } : null,
  });
}

function showOnWatch(title: string, body: string) {
  if (typeof watchModule?.sendNotification !== "function") return;
  watchModule.sendNotification(title, body, WATCH_VARIANT);
}

/** Eslatmani telefon va soatga chiqaradi. Xato bo'lsa ham o'lchov to'xtamaydi (eslatma yordamchi). */
export async function showRoutineNotice(key: MetricKey): Promise<void> {
  if (!hasNotice(key)) return;
  const title = currentT("routine.notice.title");
  const body = currentT("routine.notice.body", { n: NOTICE_LEAD_S });
  try {
    showOnWatch(title, body);
  } catch {
    logWatch("[rutina] soatga eslatma yuborilmadi");
  }
  await showOnPhone(title, body).catch(() => logWatch("[rutina] telefonda eslatma chiqmadi"));
}

/** O'lchov tugadi yoki bekor bo'ldi: telefondagi eslatma yopiladi (soatdagi xabar o'zi yo'qoladi). */
export function hideRoutineNotice(): void {
  if (Platform.OS === "web") return;
  dismissNotificationAsync(NOTIFICATION_ID).catch(() => {});
}
