import { useLocalSearchParams } from "expo-router";

import { FeatureHistoryMetric } from "@/features/history";

// /history/pulse?period=7d — bitta o'lchov turining tarixi. /history/ecg — EKG yozuvlari ro'yxati.
// &person=<userId> — qarindoshning (Oila) o'lchovlari.
export default function HistoryMetricScreen() {
  const { metric, period, person } = useLocalSearchParams<{ metric: string; period?: string; person?: string }>();

  return <FeatureHistoryMetric metric={metric} period={period} person={person} />;
}
