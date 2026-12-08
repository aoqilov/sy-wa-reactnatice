import { useState } from "react";
import { View } from "react-native";

import { CusBottomSheet, CusButton, CusChip, CusSwitch, CusText } from "@/components/ui";
import { useT } from "@/shared/i18n/use-t";

import { Stepper } from "../components/stepper";
import { type EditTarget, HEALTH_LABEL } from "../components/watch-reminders-section";
import { hhmm } from "../lib/schedule";

const DAY = 1440;
const TIME_STEP = 30;
const INTERVALS = [30, 45, 60, 90, 120];

type Props = {
  target: EditTarget | null;
  visible: boolean;
  saving: boolean;
  onClose: () => void;
  onSave: (target: EditTarget) => Promise<boolean>;
};

// Soatdagi bitta eslatmani tahrirlash: yoqish/o'chirish, vaqt oralig'i va necha daqiqada bir (puls ogohlantirishida —
// past va yuqori chegara). "Saqlash" soatga yozadi; saqlanmasa oyna ochiq qoladi.
export function WatchReminderSheet({ target, visible, saving, onClose, onSave }: Props) {
  const t = useT();
  const [draft, setDraft] = useState<EditTarget | null>(target);
  if (!draft) return null;

  const title =
    draft.kind === "heart"
      ? t("wrem.heart")
      : t(draft.kind === "longSeat" ? HEALTH_LABEL.SEDENTARY : HEALTH_LABEL[draft.value.type]);
  const on = draft.value.on;
  const setOn = (v: boolean) => setDraft({ ...draft, value: { ...draft.value, on: v } } as EditTarget);

  return (
    <CusBottomSheet visible={visible} onClose={onClose} initialSnap="full" title={title}>
      <CusSwitch label={t("wrem.sheet.enabled")} value={on} onValueChange={setOn} />

      {draft.kind === "heart" ? (
        <>
          <Stepper
            label={t("wrem.sheet.low")}
            value={draft.value.low}
            step={5}
            min={30}
            max={Math.min(100, draft.value.high - 10)}
            format={String}
            onChange={(low) => setDraft({ kind: "heart", value: { ...draft.value, low } })}
          />
          <Stepper
            label={t("wrem.sheet.high")}
            value={draft.value.high}
            step={5}
            min={Math.max(80, draft.value.low + 10)}
            max={220}
            format={String}
            onChange={(high) => setDraft({ kind: "heart", value: { ...draft.value, high } })}
          />
          <CusText variant="caption" tone="muted">
            {t("wrem.sheet.heartNote")}
          </CusText>
        </>
      ) : (
        <>
          <View className="gap-2">
            <CusText variant="heading">{draft.kind === "longSeat" ? t("wrem.sheet.afterIdle") : t("wrem.sheet.every")}</CusText>
            <View className="flex-row flex-wrap gap-2">
              {INTERVALS.map((m) => {
                const current = draft.kind === "longSeat" ? draft.value.threshold : draft.value.interval;
                return (
                  <CusChip
                    key={m}
                    label={t("schedule.minutes", { n: m })}
                    selected={current === m}
                    onPress={() =>
                      setDraft(
                        draft.kind === "longSeat"
                          ? { kind: "longSeat", value: { ...draft.value, threshold: m } }
                          : { kind: "health", value: { ...draft.value, interval: m } },
                      )
                    }
                  />
                );
              })}
            </View>
          </View>
          <Stepper
            label={t("plan.sheet.start")}
            value={draft.value.start}
            step={TIME_STEP}
            min={0}
            max={draft.value.end - TIME_STEP}
            format={hhmm}
            onChange={(start) => setDraft({ ...draft, value: { ...draft.value, start } } as EditTarget)}
          />
          <Stepper
            label={t("plan.sheet.end")}
            value={draft.value.end}
            step={TIME_STEP}
            min={draft.value.start + TIME_STEP}
            max={DAY - 1}
            format={hhmm}
            onChange={(end) => setDraft({ ...draft, value: { ...draft.value, end } } as EditTarget)}
          />
          <CusText variant="caption" tone="muted">
            {t("wrem.sheet.windowNote")}
          </CusText>
        </>
      )}

      <CusButton
        title={t("wrem.sheet.save")}
        loading={saving}
        onPress={async () => {
          if (await onSave(draft)) onClose();
        }}
      />
    </CusBottomSheet>
  );
}
