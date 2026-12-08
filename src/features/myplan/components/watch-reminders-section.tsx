import { ActivityIndicator, Pressable, View } from "react-native";

import { CusButton, CusCard, CusDivider, CusEditButton, CusSwitch, CusText } from "@/components/ui";
import type { TranslationKey } from "@/shared/i18n/translations";
import { type Translate, useT } from "@/shared/i18n/use-t";

import type { HealthRemind, HealthType, HeartWarning, LongSeat, WatchReminderFailure, WatchReminders } from "../api/watch-reminders";
import { hhmm } from "../lib/schedule";

export const HEALTH_LABEL: Record<HealthType, TranslationKey> = {
  SEDENTARY: "wrem.health.SEDENTARY",
  DRINK_WATER: "wrem.health.DRINK_WATER",
  OVERLOOK: "wrem.health.OVERLOOK",
  SPORTS: "wrem.health.SPORTS",
  TAKE_MEDICINE: "wrem.health.TAKE_MEDICINE",
  READING: "wrem.health.READING",
  GOING_OUT: "wrem.health.GOING_OUT",
  WASH: "wrem.health.WASH",
};

const ERROR_TEXT: Record<WatchReminderFailure, TranslationKey> = {
  notReady: "wrem.err.notReady",
  busy: "wrem.err.busy",
  outdated: "wrem.err.outdated",
  failed: "wrem.err.failed",
  noReply: "wrem.err.noReply",
};

export type EditTarget =
  | { kind: "health"; value: HealthRemind }
  | { kind: "longSeat"; value: LongSeat }
  | { kind: "heart"; value: HeartWarning };

type Props = {
  data: WatchReminders | null;
  loading: boolean;
  saving: boolean;
  error: WatchReminderFailure | null;
  saveError: WatchReminderFailure | null;
  connected: boolean;
  onRetry: () => void;
  onEdit: (t: EditTarget) => void;
  onToggle: (t: EditTarget) => void;
};

/** "Har 60 daqiqada · 09:00–18:00" */
const schedule = (t: Translate, minutes: number, start: number, end: number) =>
  t("wrem.schedule", { n: minutes, from: hhmm(start), to: hhmm(end) });

// "Rejam → Soatda": soatning o'zida saqlangan eslatmalar (salomatlik eslatmalari, harakatsizlik, puls ogohlantirishi).
// Kalit — tez yoqish/o'chirish; qatorni bosish — vaqt va oraliqni o'zgartirish. Har bir o'zgarish darhol soatga yoziladi.
export function WatchRemindersSection({ data, loading, saving, error, saveError, connected, onRetry, onEdit, onToggle }: Props) {
  const t = useT();
  const rows: { key: string; title: string; subtitle: string; target: EditTarget; on: boolean }[] = [];
  for (const h of data?.health ?? []) {
    rows.push({ key: h.type, title: t(HEALTH_LABEL[h.type]), subtitle: schedule(t, h.interval, h.start, h.end), target: { kind: "health", value: h }, on: h.on });
  }
  if (data?.longSeat) {
    const l = data.longSeat;
    rows.unshift({
      key: "longSeat",
      title: t(HEALTH_LABEL.SEDENTARY),
      subtitle: t("wrem.longSeat", { n: l.threshold, from: hhmm(l.start), to: hhmm(l.end) }),
      target: { kind: "longSeat", value: l },
      on: l.on,
    });
  }
  const heart = data?.heart ?? null;

  return (
    <View className="gap-3">
      <CusText tone="muted">
        {t("wrem.intro")}
      </CusText>

      {!connected && !data ? (
        <CusCard>
          <CusText tone="muted">{t(ERROR_TEXT.notReady)}</CusText>
        </CusCard>
      ) : loading && !data ? (
        <CusCard className="items-center gap-2 py-6">
          <ActivityIndicator />
          <CusText tone="muted">{t("wrem.reading")}</CusText>
        </CusCard>
      ) : !data ? (
        <CusCard className="gap-3">
          <CusText>{error ? t(ERROR_TEXT[error]) : t("wrem.notRead")}</CusText>
          {connected ? <CusButton title={t("common.reread")} variant="outline" size="sm" onPress={onRetry} /> : null}
        </CusCard>
      ) : (
        <>
          {rows.length > 0 ? (
            <CusCard className="p-0">
              {rows.map((r, i) => (
                <View key={r.key}>
                  {i > 0 ? <CusDivider /> : null}
                  <Row title={r.title} subtitle={r.subtitle} on={r.on} disabled={saving} onPress={() => onEdit(r.target)} onToggle={() => onToggle(r.target)} />
                </View>
              ))}
            </CusCard>
          ) : null}

          {heart ? (
            <CusCard className="p-0">
              <Row
                title={t("wrem.heart")}
                subtitle={t("wrem.heartDesc", { low: heart.low, high: heart.high })}
                on={heart.on}
                disabled={saving}
                onPress={() => onEdit({ kind: "heart", value: heart })}
                onToggle={() => onToggle({ kind: "heart", value: heart })}
              />
            </CusCard>
          ) : null}

          {saveError ? (
            <CusText tone="danger" className="text-center">
              {t(ERROR_TEXT[saveError])}
            </CusText>
          ) : null}

          <CusButton title={loading ? t("wrem.loading") : t("wrem.reread")} variant="ghost" size="sm" disabled={loading || saving || !connected} onPress={onRetry} />
        </>
      )}
    </View>
  );
}

function Row({
  title,
  subtitle,
  on,
  disabled,
  onPress,
  onToggle,
}: {
  title: string;
  subtitle: string;
  on: boolean;
  disabled: boolean;
  onPress: () => void;
  onToggle: () => void;
}) {
  const t = useT();
  // Eslatmalar tabidagidek: yuqorida nomi va kalit, pastda jadval va tahrirlash. Qatorni bosish ham tahrirlashni ochadi.
  // O'chirish yo'q: bular soatning o'z eslatmalari (turlari soatda qat'iy), faqat yoqiladi/o'chiriladi.
  return (
    <Pressable onPress={onPress} disabled={disabled} className="gap-1 px-4 py-3 active:opacity-70">
      <View className="flex-row items-center gap-3">
        <CusText className="flex-1 font-semibold">{title}</CusText>
        <CusSwitch value={on} onValueChange={onToggle} disabled={disabled} />
      </View>
      <View className="flex-row items-center gap-3">
        <CusText variant="caption" tone="muted" className="flex-1">
          {on ? subtitle : t("wrem.off")}
        </CusText>
        <CusEditButton label={title} onPress={onPress} disabled={disabled} />
      </View>
    </Pressable>
  );
}
