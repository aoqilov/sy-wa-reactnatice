import { View } from "react-native";

import { CusAccordion, CusDivider, CusText } from "@/components/ui";
import { useT } from "@/shared/i18n/use-t";

import type { MetricStatus } from "../api/get-metrics";
import { BLOOD_PART_COUNT, type BloodRow, bloodNorms } from "../lib/blood";

const STATUS_TONE: Record<MetricStatus, "success" | "warning" | "danger"> = {
  normal: "success",
  warning: "warning",
  danger: "danger",
};

type Props = {
  /** Oxirgi natija (bo'lsa): har bir ko'rsatkich yonida qiymati va holati. */
  rows?: BloodRow[];
};

// Qon tahlili sahifasi (/measure/blood): "Ko'rsatkichlar me'yori" accordion'i (standart yopiq, "Boshlash" ostida joy
// egallamasin). Yopiqda — xulosa ("Oxirgi natija · Hammasi me'yorda"), ochilganda beshta ko'rsatkich: nomi, me'yori
// so'z bilan ("5.2 mmol/l dan past") va oxirgi natija (qiymat + holat, rangda).
export function BloodNormCard({ rows }: Props) {
  const t = useT();
  const off = rows ? rows.filter((r) => r.status !== "normal").length : 0;
  const subtitle = rows
    ? `${t("blood.lastResult")} · ${off === 0 ? t("blood.allOk") : t("blood.off", { n: off })}`
    : t("blood.partsCount", { n: BLOOD_PART_COUNT });

  return (
    <View className="px-4 pb-6">
      <CusAccordion title={t("blood.normsTitle")} subtitle={subtitle} icon="beaker">
        {bloodNorms(t).map((n, i) => {
          const r = rows?.find((x) => x.key === n.key);
          return (
            <View key={n.key}>
              {i > 0 ? <CusDivider /> : null}
              <View className="gap-0.5 py-2.5">
                <View className="flex-row items-baseline gap-3">
                  <CusText className="flex-1 font-semibold">{n.label}</CusText>
                  {r ? (
                    <View className="flex-row items-baseline gap-1">
                      <CusText className="text-lg font-bold" tone={STATUS_TONE[r.status]}>
                        {r.value}
                      </CusText>
                      <CusText variant="caption" tone="muted">
                        {r.unit}
                      </CusText>
                    </View>
                  ) : null}
                </View>
                <View className="flex-row items-center gap-3">
                  <CusText variant="caption" tone="muted" className="flex-1">
                    {t("measure.page.norm", { v: n.text })}
                  </CusText>
                  {r ? (
                    <CusText variant="caption" tone={STATUS_TONE[r.status]} className="font-semibold">
                      {r.statusLabel}
                    </CusText>
                  ) : null}
                </View>
              </View>
            </View>
          );
        })}
        <CusText variant="caption" tone="muted" className="pt-2">
          {t("blood.disclaimer")}
        </CusText>
      </CusAccordion>
    </View>
  );
}
