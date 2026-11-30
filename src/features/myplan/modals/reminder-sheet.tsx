import Octicons from "@expo/vector-icons/Octicons";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { CusBottomSheet, CusButton, CusCard, CusChip, CusText } from "@/components/ui";
import type { Metric, MetricKey } from "@/features/home/api/get-metrics";
import { type Translate, useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";

import { hhmm } from "../lib/schedule";

const STEP = 15; // daqiqa
const DAY = 1440;

/** Eslatma matni soat ekranida chiqadi: qisqa bo'lsin. */
export const reminderText = (metric: Metric, t: Translate) => t("rem.text", { v: metric.title });

/** EKG birinchi: u avtomatik o'lchanmaydi, eslatma asosan shu uchun. */
const ORDER: MetricKey[] = ["ecg", "pressurePump", "sugar", "blood", "pulse", "oxygen", "temperature"];

type Props = {
  visible: boolean;
  onClose: () => void;
  metrics: Metric[];
  busy: boolean;
  onAdd: (hour: number, minute: number, content: string) => Promise<boolean>;
};

// Soatga eslatma qo'shish: qaysi o'lchov va qaysi vaqtda (har kuni). Soat shu vaqtda matnni ko'rsatib tebranadi.
export function ReminderSheet({ visible, onClose, metrics, busy, onAdd }: Props) {
  const primary = useThemeColor("primary", "#1E6FEB");
  const muted = useThemeColor("muted", "#6B7385");
  const t = useT();
  const [key, setKey] = useState<MetricKey>("ecg");
  const [time, setTime] = useState(9 * 60); // 09:00

  const ordered = ORDER.map((k) => metrics.find((m) => m.key === k)).filter((m): m is Metric => !!m);
  const metric = ordered.find((m) => m.key === key) ?? ordered[0];
  const move = (dir: 1 | -1) => setTime((v) => (v + dir * STEP + DAY) % DAY);

  return (
    <CusBottomSheet visible={visible} onClose={onClose} initialSnap="full" title={t("rem.sheet.title")}>
      <View className="gap-2">
        <CusText variant="heading">{t("rem.sheet.what")}</CusText>
        <View className="flex-row flex-wrap gap-2">
          {ordered.map((m) => (
            <CusChip key={m.key} label={m.title} selected={m.key === metric?.key} onPress={() => setKey(m.key)} />
          ))}
        </View>
      </View>

      <View className="gap-3">
        <CusText variant="heading">{t("rem.sheet.when")}</CusText>
        <View className="flex-row flex-wrap gap-2">
          {[8 * 60, 9 * 60, 13 * 60, 20 * 60].map((v) => (
            <CusChip key={v} label={hhmm(v)} selected={time === v} onPress={() => setTime(v)} />
          ))}
        </View>
        <View className="flex-row items-center justify-center gap-6">
          <Pressable
            accessibilityLabel={t("rem.sheet.earlier")}
            onPress={() => move(-1)}
            className="h-12 w-12 items-center justify-center rounded-full border border-border bg-surface active:bg-primary-soft"
          >
            <Octicons name="dash" size={20} color={primary} />
          </Pressable>
          <CusText className="text-3xl font-bold" style={{ minWidth: 96, textAlign: "center" }}>
            {hhmm(time)}
          </CusText>
          <Pressable
            accessibilityLabel={t("rem.sheet.later")}
            onPress={() => move(1)}
            className="h-12 w-12 items-center justify-center rounded-full border border-border bg-surface active:bg-primary-soft"
          >
            <Octicons name="plus" size={20} color={primary} />
          </Pressable>
        </View>
      </View>

      <CusCard className="flex-row items-center gap-2">
        <Octicons name="bell" size={16} color={muted} />
        <CusText className="flex-1">
          {metric ? t("rem.sheet.summary", { time: hhmm(time), text: reminderText(metric, t) }) : t("rem.sheet.pick")}
        </CusText>
      </CusCard>

      <CusButton
        title={t("rem.sheet.add")}
        loading={busy}
        disabled={!metric}
        onPress={async () => {
          if (!metric) return;
          const ok = await onAdd(Math.floor(time / 60), time % 60, reminderText(metric, t));
          if (ok) onClose();
        }}
      />
    </CusBottomSheet>
  );
}
