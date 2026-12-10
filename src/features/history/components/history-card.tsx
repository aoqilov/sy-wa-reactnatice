import Octicons from "@expo/vector-icons/Octicons";
import { View } from "react-native";

import { CusBadge, CusCard, CusText } from "@/components/ui";
import type { MetricStatus } from "@/features/home/api/get-metrics";
import { METRIC_COLORS, withAlpha } from "@/features/home/constants/metric-colors";
import type { TranslationKey } from "@/shared/i18n/translations";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";

import { Summary } from "../lib/summarize";
import { MiniBars } from "./mini-bars";

export const STATUS: Record<MetricStatus, { label: TranslationKey; tone: "success" | "warning" | "danger" }> = {
  normal: { label: "status.normal", tone: "success" },
  warning: { label: "status.warning", tone: "warning" },
  danger: { label: "status.danger", tone: "danger" },
};

type Props = {
  summary: Summary;
  highlighted?: boolean; // Home'dan shu o'lchov tanlab kelingan
  onPress: () => void;
};

// Bitta o'lchov bo'yicha davr xulosasi: o'rtacha qiymat, oralig'i, grafik va o'lchovlar soni.
export function HistoryCard({ summary: s, highlighted = false, onPress }: Props) {
  const color = METRIC_COLORS[s.meta.key]; // Home kartasidagi shu o'lchov rangi
  const muted = useThemeColor("muted", "#6B7385");
  const empty = s.count === 0;
  const t = useT();

  return (
    <CusCard
      onPress={onPress}
      className={`gap-3 ${empty ? "opacity-60" : ""} ${highlighted ? "border-primary" : ""}`}
    >
      <View className="flex-row items-center gap-2">
        <View className="h-8 w-8 items-center justify-center rounded-lg" style={{ backgroundColor: withAlpha(color, 0.18) }}>
          <Octicons name={s.meta.icon} size={16} color={color} />
        </View>
        <CusText variant="heading" className="flex-1" numberOfLines={1}>
          {s.meta.title}
        </CusText>
        {s.status ? <CusBadge label={t(STATUS[s.status].label)} tone={STATUS[s.status].tone} /> : null}
      </View>

      {empty ? (
        <CusText tone="muted">{t("history.empty")}</CusText>
      ) : (
        <>
          <View className="flex-row items-end justify-between gap-3">
            <View className="flex-1">
              <View className="flex-row items-end gap-1">
                <CusText className="text-3xl font-bold" numberOfLines={1} adjustsFontSizeToFit>
                  {s.avg}
                </CusText>
                <CusText variant="caption" tone="muted" className="pb-1" numberOfLines={1}>
                  {s.meta.unit}
                </CusText>
              </View>
              {s.min && s.max ? (
                <CusText variant="caption" tone="muted">
                  {t("stat.minMax", { min: s.min, max: s.max })}
                </CusText>
              ) : null}
            </View>
            <MiniBars values={s.bars} />
          </View>

          <View className="flex-row items-center justify-between">
            <CusText variant="caption" tone="muted">
              {t("history.count", { n: s.count })}
            </CusText>
            <Octicons name="chevron-right" size={16} color={muted} />
          </View>
        </>
      )}
    </CusCard>
  );
}
