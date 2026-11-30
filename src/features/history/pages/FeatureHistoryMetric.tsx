import { useState } from "react";
import { ActivityIndicator, View } from "react-native";

import { CusPageHeader, CusScrollView, CusText } from "@/components/ui";
import { EcgRecordsPage } from "@/features/ecg";
import type { MetricKey } from "@/features/home/api/get-metrics";
import { useT } from "@/shared/i18n/use-t";
import { useTabBarSpace } from "@/widgets/app-tabs/AppTabs";

import { HistoryDetails } from "../components/history-details";
import { PeriodTabs } from "../components/period-tabs";
import { useHistory } from "../hooks/use-history";
import { PERIODS, type Period } from "../lib/summarize";
import { BloodRecordsPage } from "./BloodRecordsPage";

type Props = { metric: string; period?: string };

const isPeriod = (v: string | undefined): v is Period => PERIODS.some((p) => p.value === v);

// Bitta o'lchov turining tarixi — alohida sahifa (/history/[metric]). Davr ro'yxat sahifasidan keladi va shu yerda
// ham almashtirsa bo'ladi. Xulosa va kunlar bo'yicha har bir o'lchov (EKG va qon tahlili — yozuvlar ro'yxati).
// Ma'lumot telefonda saqlanganidan (sinxronni ro'yxat sahifasi qiladi).
export function FeatureHistoryMetric({ metric, period }: Props) {
  // EKG: davr xulosasi o'rniga saqlangan yozuvlar ro'yxati (har biri o'z hisoboti bilan, /history/ecg/[id]).
  if (metric === "ecg") return <EcgRecordsPage />;
  // Qon tahlili ham EKG kabi: yozuvlar ro'yxati, har biri o'z sahifasida matn ko'rinishida (/history/blood/[id]).
  if (metric === "blood") return <BloodRecordsPage />;
  return <MetricHistory metric={metric} period={period} />;
}

function MetricHistory({ metric, period: initial }: Props) {
  const [period, setPeriod] = useState<Period>(isPeriod(initial) ? initial : "7d");
  const { summaries, loading, now } = useHistory(period, { sync: false });
  const tabBarSpace = useTabBarSpace();
  const summary = summaries.find((s) => s.meta.key === (metric as MetricKey));
  const t = useT();

  return (
    <View className="flex-1 bg-background">
      <CusPageHeader title={summary?.meta.title ?? t("history.title")} subtitle={summary?.meta.unit} fallbackHref="/history" />
      <PeriodTabs value={period} onChange={setPeriod} />

      {loading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      ) : !summary ? (
        <CusText tone="muted" className="p-6 text-center">
          {t("measure.page.unknown")}
        </CusText>
      ) : (
        <CusScrollView
          className="flex-1"
          contentContainerClassName="gap-3 p-4"
          contentContainerStyle={{ paddingBottom: tabBarSpace }}
        >
          <HistoryDetails summary={summary} now={now} />
        </CusScrollView>
      )}
    </View>
  );
}
