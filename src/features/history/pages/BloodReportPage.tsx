import { useEffect, useState } from "react";
import { ActivityIndicator, View } from "react-native";

import { CusCard, CusPageHeader, CusScrollView, CusText } from "@/components/ui";
import { bloodRows, bloodSummary } from "@/features/home/lib/blood";
import { useTabBarSpace } from "@/widgets/app-tabs/AppTabs";
import { useT } from "@/shared/i18n/use-t";

import { getHistory, type HistoryReading, SOURCE_LABEL } from "../api/get-history";
import { formatDateTime } from "../lib/format-date";

// Bitta qon tahlili natijasi (/history/blood/[id]), EKG hisoboti kabi oddiy matn: sana, manba, xulosa va har bir
// ko'rsatkichning qiymati, me'yori va holati.
// person — qarindoshning userId si (Oila).
export function BloodReportPage({ id, person }: { id: string; person?: string }) {
  const t = useT();
  const tabBarSpace = useTabBarSpace();
  // undefined — o'qilmoqda, null — topilmadi.
  const [record, setRecord] = useState<HistoryReading | null | undefined>(undefined);

  useEffect(() => {
    let alive = true;
    void getHistory(person).then(({ readings }) => {
      if (alive) setRecord(readings.find((r) => r.id === id && r.blood) ?? null);
    });
    return () => {
      alive = false;
    };
  }, [id, person]);

  return (
    <View className="flex-1 bg-background">
      <CusPageHeader
        title={t("blood.resultTitle")}
        subtitle={record ? formatDateTime(record.at) : undefined}
        fallbackHref="/history/blood"
      />

      {record === undefined ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      ) : record === null || !record.blood ? (
        <CusText tone="danger" className="p-6 text-center">
          {t("blood.notFound")}
        </CusText>
      ) : (
        <CusScrollView className="flex-1" contentContainerClassName="gap-3 p-4" contentContainerStyle={{ paddingBottom: tabBarSpace }}>
          <CusCard>
            <Line label={t("blood.date")} value={formatDateTime(record.at)} />
            <Line label={t("blood.source")} value={t(SOURCE_LABEL[record.source])} />
            <Line label={t("blood.summary")} value={bloodSummary(record.blood, t).label} />
          </CusCard>

          <CusCard>
            <CusText variant="heading" className="pb-1">
              {t("blood.parts")}
            </CusText>
            {bloodRows(record.blood, t).map((r, i) => (
              <View key={r.key} className={`gap-0.5 py-2.5 ${i > 0 ? "border-t border-border" : ""}`}>
                <CusText className="font-semibold">{r.label}</CusText>
                <CusText>
                  {r.value} {r.unit}
                </CusText>
                <CusText variant="caption" tone="muted">
                  {t("measure.page.norm", { v: `${r.normal} ${r.unit}` })} · {r.statusLabel}
                </CusText>
              </View>
            ))}
          </CusCard>

          <CusText variant="caption" tone="muted" className="px-1">
            {t("blood.disclaimer")}
          </CusText>
        </CusScrollView>
      )}
    </View>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between gap-3 py-1.5">
      <CusText tone="muted">{label}</CusText>
      <CusText className="shrink text-right font-semibold">{value}</CusText>
    </View>
  );
}
