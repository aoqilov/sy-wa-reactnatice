import Octicons from "@expo/vector-icons/Octicons";
import { ActivityIndicator, View } from "react-native";

import { CusButton, CusCard, CusText } from "@/components/ui";
import type { TranslationKey } from "@/shared/i18n/translations";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";
import { CONNECT_SUPPORTED, openWatchConnect } from "@/shared/watch/connect-prompt";
import { useWatchConnection } from "@/shared/watch/watch-connection";

type Props = {
  /** Bu bo'limga soat nima uchun kerak (bir gap). */
  description: TranslationKey;
  className?: string;
};

// Soat kerak bo'lgan bo'lim tepasida: "Soat ulanmagan", nima uchun kerakligi va "Soatni ulash" (ulash oynasini ochadi).
// Ilova soatsiz ham ishlaydi, shuning uchun to'siq emas, faqat karta. Soat ulangan bo'lsa yoki web namoyishida chiqmaydi;
// ulanayotganda tugma o'rnida spinner.
export function WatchRequiredCard({ description, className = "" }: Props) {
  const t = useT();
  const { status } = useWatchConnection();
  const warning = useThemeColor("warning", "#E58A00");

  if (!CONNECT_SUPPORTED || status === "ready") return null;
  const connecting = status === "connecting";

  return (
    <CusCard className={`gap-3 ${className}`}>
      <View className="flex-row items-center gap-3">
        <View className="h-10 w-10 items-center justify-center rounded-xl bg-surface-alt">
          <Octicons name="clock" size={20} color={warning} />
        </View>
        <View className="flex-1">
          <CusText className="font-semibold">{connecting ? t("watch.connecting") : t("watch.notConnected")}</CusText>
          <CusText variant="caption" tone="muted">
            {t(description)}
          </CusText>
        </View>
        {connecting ? <ActivityIndicator /> : null}
      </View>
      {connecting ? null : <CusButton title={t("watch.connect")} onPress={openWatchConnect} />}
    </CusCard>
  );
}
