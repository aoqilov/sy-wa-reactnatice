import Octicons from "@expo/vector-icons/Octicons";
import { useEffect, useState } from "react";
import { AppState, Platform, View } from "react-native";

import { CusButton, CusCard, CusText } from "@/components/ui";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";

import watchModule from "../../../../modules/veepoo-watch";

type Status = { exactAlarm: boolean; batteryUnrestricted: boolean };

const supported = () => Platform.OS === "android" && typeof watchModule?.getBackgroundStatus === "function";

function readStatus(): Status | null {
  if (!supported() || !watchModule?.getBackgroundStatus) return null;
  try {
    return watchModule.getBackgroundStatus();
  } catch {
    return null;
  }
}

// Rejam → Rutinalar (Android): rutinalar ilova yopiq bo'lsa ham o'z vaqtida ishlashi uchun ikki tizim sozlamasi.
// Aniq budilnik ruxsati (Android 14+ da odatda o'chiq) va batareya cheklovi (Xiaomi, Samsung ... fon servisini o'ldiradi).
// Ikkalasi joyida bo'lsa karta ko'rinmaydi. Foydalanuvchi tizim oynasidan qaytganda holat qayta o'qiladi.
export function BackgroundCheckCard({ active }: { active: boolean }) {
  const t = useT();
  const warning = useThemeColor("warning", "#E58A00");
  const [status, setStatus] = useState<Status | null>(readStatus);

  useEffect(() => {
    if (!supported()) return;
    const sub = AppState.addEventListener("change", (s) => {
      if (s === "active") setStatus(readStatus());
    });
    return () => sub.remove();
  }, []);

  if (!active || !status || (status.exactAlarm && status.batteryUnrestricted)) return null;

  return (
    <CusCard className="gap-3">
      <View className="flex-row items-center gap-3">
        <View className="h-10 w-10 items-center justify-center rounded-xl bg-warning-soft">
          <Octicons name="alert" size={20} color={warning} />
        </View>
        <CusText variant="heading" className="flex-1">
          {t("routine.bg.title")}
        </CusText>
      </View>

      {!status.exactAlarm ? (
        <View className="gap-2">
          <CusText tone="muted">{t("routine.bg.exact")}</CusText>
          <CusButton
            title={t("routine.bg.exactAction")}
            variant="outline"
            size="sm"
            onPress={() => watchModule?.openExactAlarmSettings?.()}
          />
        </View>
      ) : null}

      {!status.batteryUnrestricted ? (
        <View className="gap-2">
          <CusText tone="muted">{t("routine.bg.battery")}</CusText>
          <CusButton
            title={t("routine.bg.batteryAction")}
            variant="outline"
            size="sm"
            onPress={() => watchModule?.requestIgnoreBatteryOptimizations?.()}
          />
        </View>
      ) : null}
    </CusCard>
  );
}
