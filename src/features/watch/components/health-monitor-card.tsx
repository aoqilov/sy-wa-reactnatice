import Octicons from "@expo/vector-icons/Octicons";
import type { ComponentProps } from "react";
import { ActivityIndicator, View } from "react-native";

import { CusCard, CusSwitch, CusText } from "@/components/ui";
import type { TranslationKey } from "@/shared/i18n/translations";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";
import { watchDemo } from "@/shared/watch/demo";

import {
  HEALTH_KEYS,
  type HealthKey,
  healthSwitchesSupported,
  type HealthValues,
  useHealthSwitches,
} from "../hooks/use-health-switches";

type IconName = ComponentProps<typeof Octicons>["name"];

/** Belgilar Home'dagi o'lchov kartalari bilan bir xil (features/home/api/get-metrics.ts). */
const ROWS: Record<HealthKey, { icon: IconName; title: TranslationKey; desc: TranslationKey }> = {
  heartRate: { icon: "pulse", title: "metric.pulse.title", desc: "watchHealth.desc.allDay" },
  temperature: { icon: "flame", title: "metric.temperature.title", desc: "watchHealth.desc.allDay" },
  scientificSleep: { icon: "moon", title: "watchHealth.sleep", desc: "watchHealth.desc.sleep" },
  bloodGlucose: { icon: "sparkle", title: "metric.sugar.title", desc: "watchHealth.desc.estimate" },
  stress: { icon: "smiley", title: "metric.stress.title", desc: "watchHealth.desc.allDay" },
  bloodComponent: { icon: "beaker", title: "metric.blood.title", desc: "watchHealth.desc.estimate" },
};

type RowsProps = {
  keys: readonly HealthKey[];
  values: HealthValues;
  busy?: HealthKey;
  disabled: boolean;
  muted?: boolean;
  onToggle?: (key: HealthKey, on: boolean) => void;
};

function Rows({ keys, values, busy, disabled, muted = false, onToggle }: RowsProps) {
  const t = useT();
  const primary = useThemeColor("primary", "#1E6FEB");
  const gray = useThemeColor("muted", "#6B7385");
  return (
    <View>
      {keys.map((key, i) => (
        <View
          key={key}
          className={`min-h-14 flex-row items-center gap-3 py-2 ${i > 0 ? "border-t border-border" : ""}`}
        >
          <View className="w-6 items-center">
            <Octicons name={ROWS[key].icon} size={18} color={muted ? gray : primary} />
          </View>
          <View className="flex-1 gap-0.5">
            <CusText className="font-semibold">{t(ROWS[key].title)}</CusText>
            <CusText variant="caption" tone="muted">
              {t(ROWS[key].desc)}
            </CusText>
          </View>
          {busy === key ? <ActivityIndicator /> : null}
          <CusSwitch value={values[key] ?? false} onValueChange={(v) => onToggle?.(key, v)} disabled={disabled} />
        </View>
      ))}
    </View>
  );
}

/** Soat ulangan: holat soatdan o'qiladi, soat qo'llamaydigan kalitlar ko'rsatilmaydi. */
function ConnectedRows() {
  const t = useT();
  const { values, readFailed, change, failed, toggle, retry } = useHealthSwitches();

  if (values === null) {
    if (!readFailed) return <ActivityIndicator />;
    return (
      <View className="gap-1">
        <CusText variant="caption" tone="danger">
          {t("watchHealth.readFailed")}
        </CusText>
        <CusText variant="caption" tone="primary" accessibilityRole="button" onPress={retry}>
          {t("watchHealth.retry")}
        </CusText>
      </View>
    );
  }

  const keys = HEALTH_KEYS.filter((key) => values[key] !== undefined);
  if (keys.length === 0) {
    return (
      <CusText variant="caption" tone="warning">
        {t("watchHealth.none")}
      </CusText>
    );
  }
  return (
    <>
      <Rows
        keys={keys}
        values={change ? { ...values, [change.key]: change.on } : values}
        busy={change?.key}
        disabled={change !== null}
        onToggle={toggle}
      />
      {failed ? (
        <CusText variant="caption" tone="danger">
          {t("watchHealth.failed")}
        </CusText>
      ) : null}
    </>
  );
}

// "Soat" sahifasi: soatdagi Settings → Health monitor kalitlari ilovadan. Yoqilgan ko'rsatkichni soat ilova yopiq bo'lsa
// ham o'zi o'lchaydi, natijalar Tarix'ga tushadi. Kalit soat tasdiqlagandagina o'zgaradi.
export function HealthMonitorCard({ connected }: { connected: boolean }) {
  const t = useT();
  const primary = useThemeColor("primary", "#1E6FEB");

  if (!healthSwitchesSupported()) return null;
  const on = connected || watchDemo();

  return (
    <CusCard className="gap-3">
      <View className="flex-row items-center gap-3">
        <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary-soft">
          <Octicons name="shield-check" size={20} color={primary} />
        </View>
        <CusText variant="heading" className="flex-1">
          {t("watchHealth.title")}
        </CusText>
      </View>
      <CusText tone="muted">{t("watchHealth.desc")}</CusText>

      {on ? (
        <ConnectedRows />
      ) : (
        <>
          <CusText variant="caption" tone="warning">
            {t("watchHealth.notConnected")}
          </CusText>
          <Rows keys={HEALTH_KEYS} values={{}} disabled muted />
        </>
      )}

      <CusText variant="caption" tone="muted">
        {t("watchHealth.note")}
      </CusText>
    </CusCard>
  );
}
