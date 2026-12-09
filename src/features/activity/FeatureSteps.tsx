import Octicons from "@expo/vector-icons/Octicons";
import { useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";

import { CusCard, CusPageHeader, CusScrollView, CusText } from "@/components/ui";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";
import { stepDayKey } from "@/shared/watch/step-history";
import { useTabBarSpace } from "@/widgets/app-tabs/AppTabs";

import type { TodayActivity } from "./api/activity";
import type { StepDay } from "./api/step-history";
import { ActivitySummary } from "./components/activity-summary";
import { useActivityGoals, useTodayActivity } from "./hooks/use-activity";
import { useStepHistory, useYesterdaySteps } from "./hooks/use-step-history";
import { STEP_COLOR } from "./lib/colors";

const DAY_MS = 24 * 60 * 60 * 1000;

// Qadamlar tarixi (/history/steps): tanlangan kun (qadamlar, maqsad, masofa, kkal, oldingi kun bilan solishtirish).
// Kunlar strelkalar bilan almashtiriladi. Kunlar History sinxronida soatdan yig'iladi, bugun — jonli qiymat.
export function FeatureSteps() {
  const t = useT();
  const tabBarSpace = useTabBarSpace();
  const activity = useTodayActivity();
  const days = useStepHistory(activity.today);
  const { goals } = useActivityGoals();
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const list = (days ?? []).filter((d) => d.steps > 0);
  const day = list.find((d) => d.key === selectedKey) ?? list[0] ?? null;
  const index = day ? list.indexOf(day) : -1;

  return (
    <View className="flex-1 bg-background">
      <CusPageHeader title={t("activity.steps")} fallbackHref="/history" />
      {days === null ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      ) : (
        <CusScrollView className="flex-1" contentContainerClassName="gap-3 p-4" contentContainerStyle={{ paddingBottom: tabBarSpace }}>
          {day ? (
            <>
              <DaySwitcher
                day={day}
                hasOlder={index < list.length - 1}
                hasNewer={index > 0}
                onOlder={() => setSelectedKey(list[index + 1].key)}
                onNewer={() => setSelectedKey(list[index - 1].key)}
              />
              <SummaryCard day={day} days={days} goal={goals.steps} today={activity.today} />
            </>
          ) : (
            <CusCard className="items-center gap-2 py-6">
              <Octicons name="goal" size={28} color={STEP_COLOR} />
              <CusText variant="heading" className="text-center">
                {t("steps.empty.title")}
              </CusText>
              <CusText tone="muted" className="text-center">
                {t("steps.empty.text")}
              </CusText>
            </CusCard>
          )}

          <CusText variant="caption" tone="muted" className="px-1">
            {t("steps.note")}
          </CusText>
        </CusScrollView>
      )}
    </View>
  );
}

function DaySwitcher({
  day,
  hasOlder,
  hasNewer,
  onOlder,
  onNewer,
}: {
  day: StepDay;
  hasOlder: boolean;
  hasNewer: boolean;
  onOlder: () => void;
  onNewer: () => void;
}) {
  const t = useT();
  const [now] = useState(Date.now);
  const [, m, d] = day.key.split("-");
  const label =
    day.key === stepDayKey(now) ? t("steps.today") : day.key === stepDayKey(now - DAY_MS) ? t("steps.yesterday") : `${d}.${m}`;
  return (
    <View className="flex-row items-center justify-between">
      <Arrow dir="left" enabled={hasOlder} onPress={onOlder} />
      <CusText variant="heading">{label}</CusText>
      <Arrow dir="right" enabled={hasNewer} onPress={onNewer} />
    </View>
  );
}

function Arrow({ dir, enabled, onPress }: { dir: "left" | "right"; enabled: boolean; onPress: () => void }) {
  const primary = useThemeColor("primary", "#1E6FEB");
  const border = useThemeColor("border", "#E5E8EE");
  return (
    <Pressable
      accessibilityRole="button"
      disabled={!enabled}
      onPress={onPress}
      hitSlop={8}
      className="h-10 w-10 items-center justify-center rounded-full active:bg-surface-alt"
    >
      <Octicons name={dir === "left" ? "chevron-left" : "chevron-right"} size={20} color={enabled ? primary : border} />
    </Pressable>
  );
}

/**
 * Tanlangan kun: Home'dagi "Bugungi faollik" kabi (ActivitySummary). Bugun — kechagi shu vaqtgacha bilan,
 * o'tgan kun — oldingi kunning jami bilan solishtiriladi.
 */
function SummaryCard({ day, days, goal, today }: { day: StepDay; days: StepDay[]; goal: number; today: TodayActivity | null }) {
  const t = useT();
  const [now] = useState(Date.now);
  const isToday = day.key === stepDayKey(now);
  const yesterday = useYesterdaySteps(isToday ? (today?.at ?? null) : null);
  const [y, m, d] = day.key.split("-").map(Number);
  const prevKey = stepDayKey(new Date(y, m - 1, d - 1).getTime());
  const prev = days.find((x) => x.key === prevKey && x.steps > 0) ?? null;
  return (
    <CusCard className="gap-3">
      <ActivitySummary
        steps={day.steps}
        kcal={day.kcal}
        km={day.km}
        goal={goal}
        has
        reachedText={isToday ? t("activity.reached") : t("steps.reached")}
        compare={
          isToday ? { kind: "yesterday", base: yesterday?.soFar ?? null } : { kind: "prevDay", base: prev?.steps ?? null }
        }
      />
    </CusCard>
  );
}
