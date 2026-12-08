import { View } from "react-native";

import { CusButton, CusCard, CusEmptyState, CusText } from "@/components/ui";
import type { Metric, MetricKey } from "@/features/home/api/get-metrics";
import { useT } from "@/shared/i18n/use-t";

import type { Plan } from "../api/plans";
import { type Routine, ROUTINE_KEYS } from "../api/routines";
import { DAY_END, hhmm, routineNext, routineSlots } from "../lib/schedule";
import { PlanCard } from "./plan-card";

type Props = {
  routines: Routine[];
  metrics: Metric[];
  now: Date;
  onAdd: () => void;
  onEdit: (key: MetricKey) => void;
  onToggle: (key: MetricKey) => void;
};

// "Rutinalar": bo'sh boshlanadi; "Qo'shish" → o'lchov → interval → saqlash. Rutina kartasi: o'lchov, interval, kuniga
// nechta o'lchov va keyingi o'lchov vaqti. Jadvalni ilova yuritadi (lib/routine-runner.ts).
export function RoutinesSection({ routines, metrics, now, onAdd, onEdit, onToggle }: Props) {
  const t = useT();
  const canAdd = ROUTINE_KEYS.some((k) => !routines.some((r) => r.key === k));

  return (
    <View className="gap-4">
      <CusText tone="muted">{t("routine.intro")}</CusText>

      {routines.length === 0 ? (
        <CusCard>
          <CusEmptyState
            title={t("routine.empty.title")}
            description={t("routine.empty.desc")}
            actionLabel={t("routine.empty.action")}
            onAction={onAdd}
          />
        </CusCard>
      ) : (
        <>
          {routines.map((r) => {
            const metric = metrics.find((m) => m.key === r.key);
            if (!metric) return null;
            // Rutina kun bo'yi ishlaydi (tungi tanaffusdan tashqari): PlanCard shu ko'rinishdagi `Plan` bilan chiziladi,
            // jadval esa rutina to'ri bo'yicha (lib/schedule.ts → routineSlots).
            const plan: Plan = { key: r.key, intervalMin: r.intervalMin, enabled: r.enabled, startMin: 0, endMin: DAY_END };
            const quiet = r.quiet.on && r.quiet.from !== r.quiet.to;
            return (
              <PlanCard
                key={r.key}
                plan={plan}
                metric={metric}
                now={now}
                schedule={{
                  window: quiet
                    ? t("routine.quietWindow", { from: hhmm(r.quiet.from), to: hhmm(r.quiet.to) })
                    : t("schedule.allDay"),
                  perDay: routineSlots(r.intervalMin, r.quiet).length,
                  next: routineNext(now, t, r.intervalMin, r.quiet),
                }}
                onEdit={() => onEdit(r.key)}
                onToggle={() => onToggle(r.key)}
              />
            );
          })}
          {canAdd ? <CusButton title={t("routine.add")} variant="outline" onPress={onAdd} /> : null}
        </>
      )}

      <CusText variant="caption" tone="muted">
        {t("routine.note")}
      </CusText>
    </View>
  );
}
