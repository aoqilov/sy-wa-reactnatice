import Octicons from "@expo/vector-icons/Octicons";
import { View } from "react-native";

import { CusCard, CusText } from "@/components/ui";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";
import { notifySwitchesSupported } from "@/shared/watch/notify-switches";

// "Soat" sahifasi, faqat iPhone: telefonda chiqqan bildirishnomalarni soatga iPhone'ning o'zi uzatadi (notify-switches.ts);
// kelmasa qayerdan yoqishni aytamiz. Android'da ular soatga uzatilmaydi.
export function NotifyCard() {
  const t = useT();
  const primary = useThemeColor("primary", "#1E6FEB");

  if (!notifySwitchesSupported()) return null;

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
      <CusText variant="caption" tone="muted">
        {t("watchNotify.iphoneNote")}
      </CusText>
    </CusCard>
  );
}
