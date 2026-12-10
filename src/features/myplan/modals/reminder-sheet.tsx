import Octicons from "@expo/vector-icons/Octicons";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { CusBottomSheet, CusButton, CusCard, CusChip, CusText } from "@/components/ui";
import type { Metric, MetricKey } from "@/features/home/api/get-metrics";
import { type Translate, useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";

import type { Reminder } from "../api/reminders";
import { hhmm } from "../lib/schedule";

const STEP = 15; // daqiqa
const DAY = 1440;

/** Eslatma matni soat ekranida chiqadi: qisqa bo'lsin. */
export const reminderText = (metric: Metric, t: Translate) => t("rem.text", { v: metric.title });

/**
 * Bosim birinchi: u rutinada yo'q, eslatma shu uchun. EKG yo'q (2026-12-08, foydalanuvchi qarori). Soatda avval qo'yilgan
 * EKG eslatmasi tahrirlashda "o'z matni" tanlovi bo'lib ko'rinadi: vaqtini o'zgartirish yoki o'chirish mumkin.
 */
const ORDER: MetricKey[] = ["pressurePump", "sugar", "blood", "pulse", "oxygen", "temperature"];

type Props = {
  visible: boolean;
  onClose: () => void;
  metrics: Metric[];
  busy: boolean;
  /** Tahrirlanayotgan eslatma; null — yangi eslatma. */
  editing: Reminder | null;
  onSave: (hour: number, minute: number, content: string) => Promise<boolean>;
  /** Faqat tahrirlashda (oyna pastidagi tugma): soatdan o'chiradi. */
  onDelete: (id: number) => Promise<boolean>;
};

// Soatga eslatma qo'shish yoki o'zgartirish: qaysi o'lchov va qaysi vaqtda (har kuni). Soat shu vaqtda matnni ko'rsatib
// tebranadi. Tahrirlanayotgan eslatmaning matni hech bir o'lchovniki bo'lmasa (boshqa tilda yoki boshqa ilovadan
// qo'yilgan), u alohida tanlov bo'lib turadi: faqat vaqtni o'zgartirsa, matn o'zgarmaydi.
export function ReminderSheet({ visible, onClose, metrics, busy, editing, onSave, onDelete }: Props) {
  const primary = useThemeColor("primary", "#1E6FEB");
  const muted = useThemeColor("muted", "#6B7385");
  const t = useT();
  const ordered = ORDER.map((k) => metrics.find((m) => m.key === k)).filter((m): m is Metric => !!m);
  const matched = editing ? (ordered.find((m) => reminderText(m, t) === editing.content)?.key ?? null) : null;
  const customText = editing && !matched ? editing.content : null;

  const [key, setKey] = useState<MetricKey | null>(editing ? matched : (ordered[0]?.key ?? null));
  const [time, setTime] = useState(editing ? editing.hour * 60 + editing.minute : 9 * 60); // yangisi 09:00

  const metric = key ? (ordered.find((m) => m.key === key) ?? ordered[0]) : null;
  /** Soatda chiqadigan matn: tanlangan o'lchovniki yoki eslatmaning o'z matni. null — hali tanlanmagan. */
  const content = metric ? reminderText(metric, t) : customText;
  const move = (dir: 1 | -1) => setTime((v) => (v + dir * STEP + DAY) % DAY);

  const save = async () => {
    if (content === null) return;
    const hour = Math.floor(time / 60);
    const minute = time % 60;
    // O'zgarish yo'q: soatga buyruq yubormaymiz.
    if (editing && editing.hour === hour && editing.minute === minute && editing.content === content) return onClose();
    if (await onSave(hour, minute, content)) onClose();
  };

  return (
    <CusBottomSheet
      visible={visible}
      onClose={onClose}
      initialSnap="full"
      title={editing ? t("rem.sheet.editTitle") : t("rem.sheet.title")}
    >
      <View className="gap-2">
        <CusText variant="heading">{t("rem.sheet.what")}</CusText>
        <View className="flex-row flex-wrap gap-2">
          {customText !== null ? (
            <CusChip label={customText || t("rem.alarm")} selected={key === null} onPress={() => setKey(null)} />
          ) : null}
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
          {content !== null
            ? t("rem.sheet.summary", { time: hhmm(time), text: content || t("rem.alarm") })
            : t("rem.sheet.pick")}
        </CusText>
      </CusCard>

      <CusButton
        title={editing ? t("common.save") : t("rem.sheet.add")}
        loading={busy}
        disabled={content === null}
        onPress={() => void save()}
      />
      {editing ? (
        <CusButton
          title={t("rem.delete")}
          variant="danger"
          disabled={busy}
          onPress={async () => {
            if (await onDelete(editing.id)) onClose();
          }}
        />
      ) : null}
    </CusBottomSheet>
  );
}
