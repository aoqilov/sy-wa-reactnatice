import Octicons from "@expo/vector-icons/Octicons";
import { useState } from "react";
import { Pressable, useWindowDimensions, View } from "react-native";

import { CusBottomSheet, CusButton, CusCard, CusChip, CusText } from "@/components/ui";
import type { Metric, MetricKey } from "@/features/home/api/get-metrics";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";

import { BATTERY_WARN_MIN, INTERVALS, type Routine, ROUTINE_KEYS, routinesOverflow } from "../api/routines";
import { DAY_END, intervalShort, intervalText, perDay } from "../lib/schedule";

const GAP = 8;
const PADDING = 16; // sheet ichki chetlari (CusBottomSheet: p-4)
const DEFAULT_INTERVAL = 30;

type Props = {
  visible: boolean;
  onClose: () => void;
  metrics: Metric[];
  routines: Routine[];
  editingKey: MetricKey | null; // null = yangi rutina
  onSave: (routine: Routine) => void;
  onDelete: (key: MetricKey) => void;
};

// Rutina qo'shish yoki tahrirlash: 1) o'lchov, 2) necha daqiqada bir marta, 3) saqlash. Ochilganda `key` o'zgartiriladi
// (ota komponentda), shuning uchun qoralama har safar yangi boshlanadi.
export function RoutineSheet({ visible, onClose, metrics, routines, editingKey, onSave, onDelete }: Props) {
  const { width } = useWindowDimensions();
  const primary = useThemeColor("primary", "#1E6FEB");
  const muted = useThemeColor("muted", "#6B7385");
  const warning = useThemeColor("warning", "#E58A00");
  const t = useT();

  const editing = editingKey ? routines.find((r) => r.key === editingKey) : undefined;
  const [selectedKey, setSelectedKey] = useState<MetricKey | null>(editingKey);
  const [interval, setIntervalMin] = useState<number>(editing?.intervalMin ?? DEFAULT_INTERVAL);

  const itemWidth = (width - PADDING * 2 - GAP) / 2;
  const selectable = metrics.filter((m) => ROUTINE_KEYS.includes(m.key));
  const selected = metrics.find((m) => m.key === selectedKey);

  // Saqlanganda jadval qanday bo'ladi: ogohlantirishlar shu qoralama bo'yicha (saqlashni to'smaydi).
  const draft: Routine[] = selectedKey
    ? [
        ...routines.filter((r) => r.key !== selectedKey),
        { key: selectedKey, intervalMin: interval, enabled: editing?.enabled ?? true },
      ]
    : routines;
  const warnings = selected
    ? [
        interval <= BATTERY_WARN_MIN ? t("routine.sheet.battery") : null,
        routinesOverflow(draft) ? t("routine.sheet.overflow") : null,
      ].filter((w): w is string => w !== null)
    : [];

  return (
    <CusBottomSheet visible={visible} onClose={onClose} initialSnap="full" title={editing ? t("routine.sheet.edit") : t("routine.sheet.new")}>
      {/* 1. Nimani o'lchaymiz */}
      <View className="gap-2">
        <CusText variant="heading">{t("plan.sheet.what")}</CusText>
        <View className="flex-row flex-wrap" style={{ gap: GAP }}>
          {selectable.map((m) => {
            const taken = routines.some((r) => r.key === m.key) && m.key !== editingKey;
            // Tahrirlashda o'lchov o'zgarmaydi; yangi rutinada rutinasi bor o'lchovlar tanlanmaydi
            const disabled = editingKey ? m.key !== editingKey : taken;
            const active = m.key === selectedKey;
            return (
              <Pressable
                key={m.key}
                disabled={disabled}
                onPress={() => setSelectedKey(m.key)}
                style={{ width: itemWidth, opacity: disabled ? 0.4 : 1 }}
                className={`flex-row items-center gap-2 rounded-xl border px-3 py-3 ${
                  active ? "border-primary bg-primary-soft" : "border-border bg-surface"
                }`}
              >
                <Octicons name={m.icon} size={16} color={active ? primary : muted} />
                <CusText variant="caption" tone={active ? "primary" : "default"} className="flex-1 font-semibold" numberOfLines={1}>
                  {m.title}
                </CusText>
                {active ? <Octicons name="check" size={14} color={primary} /> : null}
                {taken && !editingKey ? (
                  <CusText variant="caption" tone="muted">
                    {t("plan.sheet.taken")}
                  </CusText>
                ) : null}
              </Pressable>
            );
          })}
        </View>
        <CusText variant="caption" tone="muted">
          {t("routine.sheet.note")}
        </CusText>
      </View>

      {/* 2. Vaqt */}
      <View className="gap-2">
        <CusText variant="heading">{t("plan.sheet.how")}</CusText>
        <View className="flex-row flex-wrap gap-2">
          {INTERVALS.map((p) => (
            <CusChip key={p} label={intervalShort(p, t)} selected={interval === p} onPress={() => setIntervalMin(p)} />
          ))}
        </View>
      </View>

      {/* Xulosa */}
      <CusCard className="flex-row items-center gap-2">
        <Octicons name="info" size={16} color={primary} />
        <CusText className="flex-1">
          {selected
            ? t("routine.sheet.summary", {
                title: selected.title,
                every: intervalText(interval, t),
                n: perDay(interval, 0, DAY_END),
              })
            : t("plan.sheet.pickFirst")}
        </CusText>
      </CusCard>
      {warnings.map((w) => (
        <View key={w} className="flex-row items-start gap-2">
          <Octicons name="alert" size={14} color={warning} style={{ marginTop: 2 }} />
          <CusText variant="caption" tone="warning" className="flex-1">
            {w}
          </CusText>
        </View>
      ))}

      {/* 3. Saqlash */}
      <CusButton
        title={t("common.save")}
        disabled={!selected}
        onPress={() => {
          if (!selectedKey) return;
          onSave({ key: selectedKey, intervalMin: interval, enabled: editing?.enabled ?? true });
          onClose();
        }}
      />
      {editing ? (
        <CusButton
          title={t("routine.sheet.delete")}
          variant="outline"
          onPress={() => {
            onDelete(editing.key);
            onClose();
          }}
        />
      ) : null}
    </CusBottomSheet>
  );
}
