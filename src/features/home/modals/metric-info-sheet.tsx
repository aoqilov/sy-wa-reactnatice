import Octicons from "@expo/vector-icons/Octicons";
import { View } from "react-native";

import { CusBottomSheet, CusCard, CusImage, CusText } from "@/components/ui";
import { useT } from "@/shared/i18n/use-t";
import { useLanguage } from "@/shared/settings/settings";
import { useThemeColor } from "@/shared/theme/use-theme-color";

import { Metric } from "../api/get-metrics";
import { METRIC_COLORS, withAlpha } from "../constants/metric-colors";
import { METRIC_IMAGES } from "../constants/metric-images";
import { METRIC_INFO } from "../constants/metric-info";

type Props = {
  metric: Metric;
  visible: boolean;
  onClose: () => void;
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <View className="gap-1">
      <CusText variant="heading">{title}</CusText>
      {children}
    </View>
  );
}

// O'lchov haqida ma'lumot: bu nima, qanday o'lchanadi, normal ko'rsatkich va maslahatlar.
export function MetricInfoSheet({ metric, visible, onClose }: Props) {
  const t = useT();
  const primary = useThemeColor("primary", "#1E6FEB");
  const language = useLanguage();
  const info = METRIC_INFO[language][metric.key];
  const image = METRIC_IMAGES[metric.key];

  return (
    <CusBottomSheet visible={visible} onClose={onClose} initialSnap="full" closeButton title={t("metric.info.title", { title: metric.title })}>
      {/* Tepada o'lchov rasmi, pastki chap burchagida ikon. Rasmi yo'q o'lchovda: o'z rangidagi fon va katta belgi. */}
      <View style={{ height: 180, borderRadius: 16, overflow: "hidden" }}>
        {image !== undefined ? (
          <>
            <CusImage source={image} style={{ width: "100%", height: "100%" }} />
            <View
              className="items-center justify-center rounded-full bg-surface"
              style={{ position: "absolute", left: 12, bottom: 12, width: 40, height: 40 }}
            >
              <Octicons name={metric.icon} size={20} color={primary} />
            </View>
          </>
        ) : (
          <View
            className="flex-1 items-center justify-center"
            style={{ backgroundColor: withAlpha(METRIC_COLORS[metric.key], 0.14) }}
          >
            <Octicons name={metric.icon} size={64} color={METRIC_COLORS[metric.key]} />
          </View>
        )}
      </View>

      <Section title={t("measure.info.what")}>
        <CusText tone="muted">{info.about}</CusText>
      </Section>

      <Section title={t("measure.page.how")}>
        <CusText tone="muted">{info.how}</CusText>
      </Section>

      <CusCard className="gap-1">
        <CusText variant="caption" tone="muted">
          {t("measure.details.normal")}
        </CusText>
        <CusText variant="heading">{metric.normalRange}</CusText>
      </CusCard>

      <Section title={t("measure.info.tips")}>
        <View className="gap-2">
          {info.tips.map((tip) => (
            <View key={tip} className="flex-row gap-2">
              <CusText tone="primary">•</CusText>
              <CusText tone="muted" className="flex-1">
                {tip}
              </CusText>
            </View>
          ))}
        </View>
      </Section>

      <CusText variant="caption" tone="muted">
        {t("measure.info.disclaimer")}
      </CusText>
    </CusBottomSheet>
  );
}
