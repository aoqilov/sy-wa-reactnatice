import Octicons from "@expo/vector-icons/Octicons";
import { useState } from "react";
import { Pressable, useWindowDimensions, View } from "react-native";

import { CusBottomSheet, CusButton, CusCard, CusChip, CusSwitch, CusText } from "@/components/ui";
import type { Metric, MetricKey } from "@/features/home/api/get-metrics";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";

import {
  BATTERY_WARN_MIN,
  defaultQuiet,
  intervalsFor,
  MIN_INTERVAL,
  type Routine,
  ROUTINE_KEYS,
  routinesOverflow,
} from "../api/routines";
import { Stepper } from "../components/stepper";
import { hasNotice, NOTICE_LEAD_S } from "../lib/routine-notice";
import { hhmm, intervalShort, intervalText, type QuietHours, routineSlots } from "../lib/schedule";

const GAP = 8;
const PADDING = 16; // sheet ichki chetlari (CusBottomSheet: p-4)
const DEFAULT_INTERVAL = 30;
const DAY = 1440;
const QUIET_STEP = 30; // daqiqa

type Props = {
  visible: boolean;
  onClose: () => void;
  metrics: Metric[];
  routines: Routine[];
  editingKey: MetricKey | null; // null = yangi rutina
  onSave: (routine: Routine) => void;
  onDelete: (key: MetricKey) => void;
};

// Rutina qo'shish yoki tahrirlash: 1) o'lchov (ROUTINE_KEYS), 2) necha daqiqada bir marta (MIN_INTERVAL dagi chegaradan
// kam emas), 3) tungi tanaffus (standarti defaultQuiet; foydalanuvchi o'zgartiradi), saqlash. Ochilganda `key`
// o'zgartiriladi (ota komponentda), shuning uchun qoralama har safar yangi boshlanadi.
export function RoutineSheet({ visible, onClose, metrics, routines, editingKey, onSave, onDelete }: Props) {
  const { width } = useWindowDimensions();
  const primary = useThemeColor("primary", "#1E6FEB");
  const muted = useThemeColor("muted", "#6B7385");
  const warning = useThemeColor("warning", "#E58A00");
  const t = useT();

  const editing = editingKey ? routines.find((r) => r.key === editingKey) : undefined;
  const [selectedKey, setSelectedKey] = useState<MetricKey | null>(editingKey);
  const [interval, setIntervalMin] = useState<number>(editing?.intervalMin ?? DEFAULT_INTERVAL);
  const [quiet, setQuiet] = useState<QuietHours>(editing?.quiet ?? defaultQuiet(editingKey ?? "pulse"));

  const itemWidth = (width - PADDING * 2 - GAP) / 2;
  const selectable = metrics.filter((m) => ROUTINE_KEYS.includes(m.key));
  const selected = metrics.find((m) => m.key === selectedKey);
  const minInterval = selectedKey ? (MIN_INTERVAL[selectedKey] ?? 0) : 0;

  // Yangi rutinada o'lchov tanlanganda: tanaffus shu o'lchovning standartiga (bosimda yoqiq), interval esa eng qisqa
  // chegaradan kam bo'lsa, shu chegaraga ko'tariladi.
  const pick = (key: MetricKey) => {
    setSelectedKey(key);
    setQuiet(defaultQuiet(key));
    setIntervalMin((v) => Math.max(v, MIN_INTERVAL[key] ?? 0));
  };

  const routine: Routine | null = selectedKey
    ? { key: selectedKey, intervalMin: interval, enabled: editing?.enabled ?? true, quiet }
    : null;
  // Saqlanganda jadval qanday bo'ladi: ogohlantirishlar shu qoralama bo'yicha (saqlashni to'smaydi).
  const draft: Routine[] = routine ? [...routines.filter((r) => r.key !== routine.key), routine] : routines;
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
                onPress={() => pick(m.key)}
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
      </View>

      {/* 2. Vaqt */}
      <View className="gap-2">
        <CusText variant="heading">{t("plan.sheet.how")}</CusText>
        <View className="flex-row flex-wrap gap-2">
          {intervalsFor(selectedKey).map((p) => (
            <CusChip key={p} label={intervalShort(p, t)} selected={interval === p} onPress={() => setIntervalMin(p)} />
          ))}
        </View>
        {selected && minInterval > 0 ? (
          <CusText variant="caption" tone="muted">
            {t("routine.sheet.minInterval", { title: selected.title, n: minInterval })}
          </CusText>
        ) : null}
        {hasNotice(selectedKey) ? (
          <CusText variant="caption" tone="muted">
            {t("routine.sheet.notice", { n: NOTICE_LEAD_S })}
          </CusText>
        ) : null}
      </View>

      {/* 3. Tungi tanaffus: foydalanuvchi yoqadi/o'chiradi va vaqtini tanlaydi */}
      <View className="gap-3">
        <CusText variant="heading">{t("routine.sheet.quiet")}</CusText>
        <CusSwitch label={t("routine.sheet.quietOn")} value={quiet.on} onValueChange={(on) => setQuiet((q) => ({ ...q, on }))} />
        {quiet.on ? (
          <>
            <Stepper
              label={t("plan.sheet.start")}
              value={quiet.from}
              step={QUIET_STEP}
              min={0}
              max={DAY - QUIET_STEP}
              format={hhmm}
              onChange={(from) => setQuiet((q) => ({ ...q, from }))}
            />
            <Stepper
              label={t("plan.sheet.end")}
              value={quiet.to}
              step={QUIET_STEP}
              min={0}
              max={DAY - QUIET_STEP}
              format={hhmm}
              onChange={(to) => setQuiet((q) => ({ ...q, to }))}
            />
            <CusText variant="caption" tone="muted">
              {t("routine.sheet.quietNote")}
            </CusText>
          </>
        ) : null}
      </View>

      {/* Xulosa */}
      <CusCard className="flex-row items-center gap-2">
        <Octicons name="info" size={16} color={primary} />
        <CusText className="flex-1">
          {selected
            ? t("routine.sheet.summary", {
                title: selected.title,
                every: intervalText(interval, t),
                n: routineSlots(interval, quiet).length,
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
          if (!routine) return;
          onSave(routine);
          onClose();
        }}
      />
      {editing ? (
        <CusButton
          title={t("routine.sheet.delete")}
          variant="danger"
          onPress={() => {
            onDelete(editing.key);
            onClose();
          }}
        />
      ) : null}
    </CusBottomSheet>
  );
}
