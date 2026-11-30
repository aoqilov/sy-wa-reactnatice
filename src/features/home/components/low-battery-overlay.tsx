import { BlurView } from "expo-blur";
import { router } from "expo-router";
import { useColorScheme } from "nativewind";
import { StyleSheet, View } from "react-native";

import { CusButton, CusCard, CusText } from "@/components/ui";
import { useT } from "@/shared/i18n/use-t";
import { BatteryIndicator } from "@/widgets/app-header/battery-indicator";

// Soat batareyasi past bo'lganda o'lchov sahifasini xira oyna bilan yopadi: markazda sabab va "Orqaga".
// Ostidagi "Boshlash" bosilmaydi (BlurView butun sahifani egallaydi va bosishlarni o'zi oladi).
export function LowBatteryOverlay({ battery, min }: { battery: number; min: number }) {
  const t = useT();
  const { colorScheme } = useColorScheme();

  return (
    <BlurView
      intensity={40}
      tint={colorScheme === "dark" ? "dark" : "light"}
      experimentalBlurMethod="dimezisBlurView"
      style={StyleSheet.absoluteFill}
    >
      <View className="flex-1 items-center justify-center px-6">
        <CusCard className="w-full max-w-sm items-center gap-3 p-6">
          <BatteryIndicator level={battery} />
          <CusText className="text-center text-xl font-bold">{t("measure.lowBattery.title")}</CusText>
          <CusText tone="muted" className="text-center">
            {t("measure.lowBattery.text", { v: battery, min })}
          </CusText>
          <CusButton
            title={t("common.back")}
            className="mt-2 self-stretch"
            onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))}
          />
        </CusCard>
      </View>
    </BlurView>
  );
}
