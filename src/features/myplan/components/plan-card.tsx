import Octicons from "@expo/vector-icons/Octicons";
import { View } from "react-native";

import { CusCard, CusSwitch, CusText } from "@/components/ui";
import type { Metric } from "@/features/home/api/get-metrics";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";

import { Plan } from "../api/plans";
import { capitalize, intervalText, nextRun, perDay, windowText } from "../lib/schedule";

type Props = {
  plan: Plan;
  metric: Metric;
  now: Date;
  onEdit: () => void;
  onToggle: () => void;
};

// Bitta reja: o'lchov nomi, interval va vaqt oynasi, kuniga nechta o'lchov va keyingi o'lchov vaqti.
export function PlanCard({ plan, metric, now, onEdit, onToggle }: Props) {
  const primary = useThemeColor("primary", "#1E6FEB");
  const t = useT();

  return (
    <CusCard onPress={onEdit} className={`gap-2 ${plan.enabled ? "" : "opacity-60"}`}>
      <View className="flex-row items-center gap-3">
        <View className="h-9 w-9 items-center justify-center rounded-lg bg-primary-soft">
          <Octicons name={metric.icon} size={18} color={primary} />
        </View>
        <CusText variant="heading" className="flex-1" numberOfLines={1}>
          {metric.title}
        </CusText>
        <CusSwitch value={plan.enabled} onValueChange={onToggle} />
      </View>

      <CusText className="font-semibold">
        {capitalize(intervalText(plan.intervalMin, t))} · {windowText(plan.startMin, plan.endMin, t)}
      </CusText>
      <CusText variant="caption" tone="muted">
        {t("plan.perDay", { n: perDay(plan.intervalMin, plan.startMin, plan.endMin) })}
        {" · "}
        {plan.enabled
          ? t("plan.next", { v: nextRun(now, t, plan.intervalMin, plan.startMin, plan.endMin) })
          : t("plan.paused")}
      </CusText>
    </CusCard>
  );
}
