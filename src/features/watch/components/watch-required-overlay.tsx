import Octicons from "@expo/vector-icons/Octicons";
import { ActivityIndicator, StyleSheet, View } from "react-native";

import { CusButton, CusCard, CusText } from "@/components/ui";
import type { TranslationKey } from "@/shared/i18n/translations";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";
import { CONNECT_SUPPORTED, openWatchConnect } from "@/shared/watch/connect-prompt";
import { useWatchConnection } from "@/shared/watch/watch-connection";
import { useTabBarSpace } from "@/widgets/app-tabs/AppTabs";

type Props = {
  /** Bu sahifaga soat nima uchun kerak (bir gap). */
  description: TranslationKey;
};

// Soatsiz ishlamaydigan sahifa (Bosh sahifa, Rejam) ustidagi yarim shaffof qora fon: sahifa orqada xira ko'rinadi,
// o'rtada "Soat ulanmagan" va "Soatni ulash" (ulash oynasini ochadi). Sahifaning oxirgi bolasi bo'lib, faqat sahifa
// maydonini yopadi: header va tab bar (u sahifa ustida suzadi) ochiq qoladi, Tarix va Profilga o'tish mumkin.
// Ostidagi sahifaga tegib bo'lmaydi. Soat ulanganda, web namoyishida va dev'da modulsiz (Expo Go) chiqmaydi.
export function WatchRequiredOverlay({ description }: Props) {
  const t = useT();
  const { status } = useWatchConnection();
  const warning = useThemeColor("warning", "#E58A00");
  const tabBarSpace = useTabBarSpace();

  if (!CONNECT_SUPPORTED || status === "ready" || (__DEV__ && status === "unavailable")) return null;
  const connecting = status === "connecting";

  return (
    <View
      accessibilityViewIsModal
      style={[styles.backdrop, { paddingBottom: tabBarSpace }]}
      className="items-center justify-center px-6"
    >
      <CusCard className="w-full max-w-sm items-center gap-3 py-6">
        <View className="h-14 w-14 items-center justify-center rounded-full bg-warning-soft">
          <Octicons name="clock" size={28} color={warning} />
        </View>
        <CusText variant="heading" className="text-center">
          {connecting ? t("watch.connecting") : t("watch.notConnected")}
        </CusText>
        <CusText tone="muted" className="text-center">
          {t(description)}
        </CusText>
        {connecting ? (
          <ActivityIndicator style={{ marginTop: 4 }} />
        ) : (
          <CusButton title={t("watch.connect")} onPress={openWatchConnect} className="mt-1 self-stretch" />
        )}
      </CusCard>
    </View>
  );
}

// Fon className ga bog'liq bo'lmasligi uchun oddiy style bilan (CusSelect dagi kabi).
const styles = StyleSheet.create({
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.55)" },
});
