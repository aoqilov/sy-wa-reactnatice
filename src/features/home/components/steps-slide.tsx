import Octicons from "@expo/vector-icons/Octicons";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { CusText } from "@/components/ui";
import {
  type ActivityGoals,
  ActivitySummary,
  GoalSheet,
  type TodayActivity,
  type YesterdaySteps,
} from "@/features/activity";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";

type Props = {
  today: TodayActivity | null;
  /** Kecha shu vaqtgacha (solishtirish uchun); kecha yozilmagan bo'lsa null. */
  yesterday: YesterdaySteps | null;
  goals: ActivityGoals;
  ready: boolean;
  width: number;
  onSaveGoals: (goals: ActivityGoals) => void;
  /** Bosilganda: qadamlar tarixi (/history/steps). */
  onPress: () => void;
};

// Home slayderidagi "Bugungi faollik" (ixcham, Uyqu slaydi bilan bir balandlikda): sarlavha va ActivitySummary
// (halqa, foiz, masofa, kaloriya, 20 bo'lakli maqsad chizig'i, kecha shu vaqtgacha bilan solishtirish).
// ✎ — kunlik maqsadni o'zgartirish (GoalSheet). Ichki sahifa yo'q: bosilsa qadamlar tarixi ochiladi.
export function StepsSlide({ today, yesterday, goals, ready, width, onSaveGoals, onPress }: Props) {
  const t = useT();
  const muted = useThemeColor("muted", "#6B7385");
  const [goalOpen, setGoalOpen] = useState(false);

  // ✎ tugmasi va maqsad oynasi slayd tugmasidan tashqarida (ustida, absolute): web'da <button> ichida <button>
  // bo'lishi mumkin emas. Sarlavha qatorida uning o'rni bo'sh qoldiriladi.
  return (
    <View style={{ width }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("activity.today")}
        onPress={onPress}
        className="grow gap-3 rounded-2xl border border-border bg-surface p-4 active:bg-surface-alt"
      >
        <View className="flex-row items-center gap-2">
          <CusText className="flex-1 text-xl font-bold" numberOfLines={1}>
            {t("activity.today")}
          </CusText>
          <View className="h-9 w-9" />
        </View>

        <ActivitySummary
          steps={today?.steps ?? 0}
          kcal={today?.kcal ?? 0}
          km={today?.km ?? 0}
          goal={goals.steps}
          has={today !== null}
          emptyStatus={ready ? t("activity.loading") : t("activity.notConnected")}
          reachedText={t("activity.reached")}
          compare={{ kind: "yesterday", base: yesterday?.soFar ?? null }}
        />
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("activity.goal")}
        onPress={() => setGoalOpen(true)}
        hitSlop={10}
        className="absolute h-9 w-9 items-center justify-center rounded-full bg-surface-alt"
        style={{ top: 16, right: 16 }}
      >
        <Octicons name="pencil" size={16} color={muted} />
      </Pressable>

      <GoalSheet
        key={`${goals.steps}-${goals.sleepMin}-${goalOpen}`}
        visible={goalOpen}
        goals={goals}
        onClose={() => setGoalOpen(false)}
        onSave={onSaveGoals}
      />
    </View>
  );
}
