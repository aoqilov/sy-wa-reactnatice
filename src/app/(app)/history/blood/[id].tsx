import { useLocalSearchParams } from "expo-router";

import { BloodReportPage } from "@/features/history";

// /history/blood/<id> — bitta qon tahlili natijasi. ?person=<userId> — qarindoshniki (Oila).
export default function BloodReportScreen() {
  const { id, person } = useLocalSearchParams<{ id: string; person?: string }>();

  return <BloodReportPage id={id} person={person} />;
}
