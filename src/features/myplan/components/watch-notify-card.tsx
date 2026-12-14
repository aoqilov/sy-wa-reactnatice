import Octicons from "@expo/vector-icons/Octicons";
import { useEffect } from "react";
import { View } from "react-native";

import { CusButton, CusCard, CusText } from "@/components/ui";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";
import { uiPlatform, watchDemo } from "@/shared/watch/demo";
import {
  notifySwitchesSupported,
  OTHER_KEY,
  readNotifySwitches,
  setNotifySwitch,
  useNotifySwitches,
} from "@/shared/watch/notify-switches";
import { useWatchConnection } from "@/shared/watch/watch-connection";

// Rejam → Rutinalar (faqat iPhone): rutina eslatmasi soatga iPhone orqali, soatdagi "Boshqa ilovalar" kaliti bilan boradi.
// Ilova uni o'zi yoqadi (features/watch/hooks/use-notify-defaults.ts); soat rad etsa yoki foydalanuvchi o'chirib qo'ysa,
// shu karta chiqadi. Kalit yoqiq yoki holati noma'lum bo'lsa ko'rinmaydi.
export function WatchNotifyCard({ active }: { active: boolean }) {
  const t = useT();
  const warning = useThemeColor("warning", "#E58A00");
  const { status } = useWatchConnection();
  // Soatsiz dev (web): namuna ma'lumot bilan (notify-switches.ts → DEMO_STATES).
  const connected = status === "ready" || watchDemo();
  const s = useNotifySwitches();
  // Android'da rutina eslatmasini ilova soatga o'zi yuboradi va kalitni o'zi yoqadi (WatchController.kt sendNotification).
  const supported = notifySwitchesSupported() && uiPlatform() !== "android";
  const known = s.states[OTHER_KEY];

  // Faqat shu kalitni o'qiymiz (butun ro'yxat "Bildirishnomalar" sahifasida).
  useEffect(() => {
    if (supported && active && connected && known === undefined) void readNotifySwitches([OTHER_KEY]);
  }, [supported, active, connected, known]);

  const pending = s.pending[OTHER_KEY];
  if (!supported || !active || !connected || known !== "off" || pending === true) return null;

  return (
    <CusCard className="gap-3">
      <View className="flex-row items-center gap-3">
        <View className="h-10 w-10 items-center justify-center rounded-xl bg-warning-soft">
          <Octicons name="bell-slash" size={20} color={warning} />
        </View>
        <CusText variant="heading" className="flex-1">
          {t("routine.watchNotify.title")}
        </CusText>
      </View>
      <CusText tone="muted">{t("routine.watchNotify.desc")}</CusText>
      {s.failed[OTHER_KEY] ? (
        <CusText variant="caption" tone="danger">
          {t("watchNotify.failed")}
        </CusText>
      ) : null}
      <CusButton
        title={t("routine.watchNotify.action")}
        variant="outline"
        size="sm"
        onPress={() => void setNotifySwitch(OTHER_KEY, true)}
      />
    </CusCard>
  );
}
