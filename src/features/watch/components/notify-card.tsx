import Octicons from "@expo/vector-icons/Octicons";
import { router } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";

import { CusButton, CusCard, CusText } from "@/components/ui";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";
import { watchDemo } from "@/shared/watch/demo";
import {
  APP_KEYS,
  ensureNotifySwitchesRead,
  notifyAccessNeeded,
  type NotifyKey,
  notifySwitchesSupported,
  OTHER_KEY,
  PHONE_KEYS,
  useNotifyAccess,
  useNotifySwitches,
} from "@/shared/watch/notify-switches";

import { notifyLabel } from "../lib/notify-label";

const ORDER: NotifyKey[] = [...PHONE_KEYS, ...APP_KEYS, OTHER_KEY];

// "Soat" sahifasi: soatda qaysi bildirishnomalar ko'rinadi. Kartada qisqa xulosa, kalitlar "Bildirishnomalar" sahifasida
// (/watch/notifications). iPhone'da qo'ng'iroq kaliti ham o'sha yerda; Android'da faqat Telegram va Instagram (ilova
// uzatadi, "Bildirishnomalarga kirish" ruxsati kerak).
export function NotifyCard({ connected: watchReady }: { connected: boolean }) {
  const t = useT();
  const primary = useThemeColor("primary", "#1E6FEB");
  const s = useNotifySwitches();
  const access = useNotifyAccess();
  // Soatsiz dev (web): namuna ma'lumot bilan (notify-switches.ts → DEMO_STATES).
  const connected = watchReady || watchDemo();

  useEffect(() => {
    if (connected) ensureNotifySwitchesRead();
  }, [connected]);

  if (!notifySwitchesSupported()) return null;

  // Javob kutilayotgan kalit yangi qiymati bilan hisoblanadi.
  const on = ORDER.filter((k) => s.states[k] !== "unsupported" && (s.pending[k] ?? (s.states[k] === "on")));
  const summary = !connected
    ? null
    : s.read
      ? on.length > 0
        ? t("watchNotify.summary", { list: on.map((k) => notifyLabel(k, t)).join(", ") })
        : t("watchNotify.summaryNone")
      : s.reading || !s.readFailed
        ? t("watchNotify.reading")
        : t("watchNotify.readFailed");

  return (
    <CusCard className="gap-3">
      <View className="flex-row items-center gap-3">
        <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary-soft">
          <Octicons name="bell" size={20} color={primary} />
        </View>
        <CusText variant="heading" className="flex-1">
          {t("watchNotify.title")}
        </CusText>
      </View>
      <CusText tone="muted">{t("watchNotify.desc")}</CusText>
      {summary ? <CusText className="font-semibold">{summary}</CusText> : null}
      {/* Android: ilova yoqilgan, lekin ruxsat yo'q — bildirishnomalar soatga bormaydi */}
      {notifyAccessNeeded() && !access && on.some((k) => (APP_KEYS as readonly string[]).includes(k)) ? (
        <CusText variant="caption" tone="warning">
          {t("watchNotify.access.missing")}
        </CusText>
      ) : null}
      {!connected ? (
        <CusText variant="caption" tone="warning">
          {t("watchNotify.notConnected")}
        </CusText>
      ) : null}
      <CusButton title={t("watchNotify.open")} disabled={!connected} onPress={() => router.push("/watch/notifications")} />
    </CusCard>
  );
}
