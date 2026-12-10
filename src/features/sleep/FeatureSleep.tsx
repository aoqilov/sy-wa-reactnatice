import Octicons from "@expo/vector-icons/Octicons";
import { useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, View } from "react-native";

import { CusBadge, CusCard, CusPageHeader, CusScrollView, CusText } from "@/components/ui";
import { useActivityGoals } from "@/features/activity";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";
import { useTabBarSpace } from "@/widgets/app-tabs/AppTabs";

import { dateKey, qualityOf, type SleepNap, type SleepNight, vitalsDuring } from "./api/sleep";
import { Hypnogram } from "./components/hypnogram";
import { StageBars } from "./components/stage-bars";
import { useSleep } from "./hooks/use-sleep";
import { SLEEP_COLOR } from "./lib/colors";
import { clock, formatDuration, shortDate } from "./lib/format";

const QUALITY_TONE = { good: "success", fair: "warning", poor: "danger" } as const;
const DAY_MS = 24 * 60 * 60 * 1000;

// Uyqu sahifasi (/history/sleep): tanlangan kecha (davomiylik, vaqt, gipnogramma, bosqichlar va samaradorlik,
// uyqudagi puls va SpO2). Kechalar strelkalar bilan almashtiriladi. Ma'lumot soatdan (useSleep), telefonda saqlanadi.
export function FeatureSleep() {
  const t = useT();
  const primary = useThemeColor("primary", "#1E6FEB");
  const tabBarSpace = useTabBarSpace();
  const { nights, syncing, error, ready, available, demo, refresh, syncedAt } = useSleep();
  const { goals } = useActivityGoals();
  const [selectedKey, setSelectedKey] = useState<string | null>(null);

  const list = useMemo(() => nights ?? [], [nights]);
  const night = list.find((n) => n.key === selectedKey) ?? list[0] ?? null;
  const index = night ? list.indexOf(night) : -1;

  return (
    <View className="flex-1 bg-background">
      <CusPageHeader title={t("sleep.title")} fallbackHref="/history" />
      <SyncLine
        syncing={syncing}
        error={error}
        ready={ready}
        available={available}
        demo={demo}
        syncedAt={syncedAt}
        onRefresh={refresh}
      />

      {nights === null ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      ) : (
        <CusScrollView
          className="flex-1"
          contentContainerClassName="gap-3 p-4"
          contentContainerStyle={{ paddingBottom: tabBarSpace }}
          refreshControl={
            <RefreshControl
              refreshing={syncing}
              onRefresh={() => {
                if (ready) void refresh();
              }}
              enabled={ready}
              colors={[primary]}
              tintColor={primary}
            />
          }
        >
          {night ? (
            <>
              <NightSwitcher
                night={night}
                hasOlder={index < list.length - 1}
                hasNewer={index > 0}
                onOlder={() => setSelectedKey(list[index + 1].key)}
                onNewer={() => setSelectedKey(list[index - 1].key)}
              />
              <SummaryCard night={night} goalMin={goals.sleepMin} />
              <NapsCard naps={night.naps} />
              <CusCard className="gap-3">
                <CusText variant="heading">{t("sleep.stages")}</CusText>
                <Hypnogram night={night} />
                <StageBars night={night} />
              </CusCard>
              <VitalsCard night={night} />
            </>
          ) : (
            <CusCard className="items-center gap-2 py-6">
              <Octicons name="moon" size={28} color={SLEEP_COLOR} />
              <CusText variant="heading" className="text-center">
                {t("sleep.empty.title")}
              </CusText>
              <CusText tone="muted" className="text-center">
                {t("sleep.empty.text")}
              </CusText>
            </CusCard>
          )}

          <CusText variant="caption" tone="muted" className="px-1">
            {t("sleep.disclaimer")}
          </CusText>
        </CusScrollView>
      )}
    </View>
  );
}

function SyncLine({
  syncing,
  error,
  ready,
  available,
  demo,
  syncedAt,
  onRefresh,
}: {
  demo: boolean;
  syncing: boolean;
  error: string | null;
  ready: boolean;
  available: boolean;
  syncedAt: number | null;
  onRefresh: () => void;
}) {
  const t = useT();
  const primary = useThemeColor("primary", "#1E6FEB");
  const muted = useThemeColor("muted", "#6B7385");
  const text = demo
    ? t("sleep.sync.demo")
    : !available
    ? t("sleep.sync.outdated")
    : syncing
      ? t("sleep.sync.reading")
      : !ready
        ? t("sleep.sync.notReady")
        : error === "noReply"
          ? t("sleep.sync.noReply")
          : syncedAt
            ? t("sleep.sync.at", { time: `${shortDate(dateKey(syncedAt))} ${clock(syncedAt)}` })
            : t("sleep.sync.never");

  return (
    <View className="flex-row items-center gap-2 border-b border-border bg-surface px-4 py-2">
      {syncing ? <ActivityIndicator size="small" color={primary} /> : <Octicons name="sync" size={14} color={muted} />}
      <CusText variant="caption" tone={error === "noReply" ? "warning" : "muted"} className="flex-1" numberOfLines={1}>
        {text}
      </CusText>
      {ready && available && !syncing ? (
        <Pressable accessibilityRole="button" onPress={onRefresh} hitSlop={8}>
          <CusText variant="caption" tone="primary" className="font-semibold">
            {t("sleep.sync.refresh")}
          </CusText>
        </Pressable>
      ) : null}
    </View>
  );
}

function NightSwitcher({
  night,
  hasOlder,
  hasNewer,
  onOlder,
  onNewer,
}: {
  night: SleepNight;
  hasOlder: boolean;
  hasNewer: boolean;
  onOlder: () => void;
  onNewer: () => void;
}) {
  const t = useT();
  const [now] = useState(Date.now);
  const today = dateKey(now);
  const yesterday = dateKey(now - DAY_MS);
  const label =
    night.key === today ? t("sleep.lastNight") : night.key === yesterday ? t("sleep.nightBefore") : shortDate(night.key);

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

function SummaryCard({ night, goalMin }: { night: SleepNight; goalMin: number }) {
  const t = useT();
  const quality = qualityOf(night, goalMin);
  const pct = Math.round((night.totalMin / Math.max(1, goalMin)) * 100);

  return (
    <CusCard className="gap-3">
      <View className="flex-row items-start justify-between gap-2">
        <View className="flex-1">
          <CusText className="text-3xl font-bold" numberOfLines={1} adjustsFontSizeToFit>
            {formatDuration(night.totalMin, t)}
          </CusText>
          <CusText variant="caption" tone="muted">
            {t("sleep.goalPct", { pct, goal: formatDuration(goalMin, t) })}
          </CusText>
        </View>
        <CusBadge label={t(`sleep.quality.${quality}`)} tone={QUALITY_TONE[quality]} />
      </View>
      <View className="h-2 overflow-hidden rounded-full bg-neutral-soft">
        <View className="h-full rounded-full" style={{ width: `${Math.min(100, pct)}%`, backgroundColor: SLEEP_COLOR }} />
      </View>
      <View className="flex-row gap-3">
        <TimeBox icon="moon" label={t("sleep.fellAsleep")} value={clock(night.down)} />
        <TimeBox icon="sun" label={t("sleep.wokeUp")} value={clock(night.up)} />
        <TimeBox icon="eye" label={t("sleep.wakeCount")} value={String(night.wakeCount)} />
      </View>
    </CusCard>
  );
}

function TimeBox({ icon, label, value }: { icon: "moon" | "sun" | "eye"; label: string; value: string }) {
  const muted = useThemeColor("muted", "#6B7385");
  return (
    <View className="flex-1 gap-0.5 rounded-xl border border-border px-3 py-2">
      <View className="flex-row items-center gap-1.5">
        <Octicons name={icon} size={12} color={muted} />
        <CusText variant="caption" tone="muted" numberOfLines={1}>
          {label}
        </CusText>
      </View>
      <CusText className="font-bold" style={{ fontSize: 18 }}>
        {value}
      </CusText>
    </View>
  );
}

/** Shu kuni kechadan tashqari uxlangan vaqtlar: kecha davomiyligiga qo'shilmaydi. */
function NapsCard({ naps }: { naps: SleepNap[] }) {
  const t = useT();
  if (naps.length === 0) return null;
  return (
    <CusCard className="gap-2">
      <CusText variant="heading">{t("sleep.naps")}</CusText>
      {naps.map((n) => (
        <View key={n.down} className="flex-row items-center justify-between">
          <CusText>{`${clock(n.down)} → ${clock(n.up)}`}</CusText>
          <CusText className="font-semibold">{formatDuration(n.totalMin, t)}</CusText>
        </View>
      ))}
      <CusText variant="caption" tone="muted">
        {t("sleep.naps.note")}
      </CusText>
    </CusCard>
  );
}

function VitalsCard({ night }: { night: SleepNight }) {
  const t = useT();
  const [v, setV] = useState<Awaited<ReturnType<typeof vitalsDuring>> | null>(null);
  useEffect(() => {
    let active = true;
    void vitalsDuring(night).then((r) => active && setV(r));
    return () => {
      active = false;
    };
  }, [night]);

  if (!v || (v.hrAvg === undefined && v.spo2Avg === undefined)) return null;
  return (
    <CusCard className="gap-2">
      <CusText variant="heading">{t("sleep.vitals")}</CusText>
      {v.hrAvg !== undefined ? (
        <View className="flex-row items-center justify-between">
          <CusText>{t("sleep.vitals.hr")}</CusText>
          <CusText className="font-semibold">{t("sleep.vitals.hrValue", { avg: v.hrAvg, min: v.hrMin ?? "-" })}</CusText>
        </View>
      ) : null}
      {v.spo2Avg !== undefined ? (
        <View className="flex-row items-center justify-between">
          <CusText>{t("sleep.vitals.spo2")}</CusText>
          <CusText className="font-semibold">{t("sleep.vitals.spo2Value", { avg: v.spo2Avg, min: v.spo2Min ?? "-" })}</CusText>
        </View>
      ) : null}
      <CusText variant="caption" tone="muted">
        {t("sleep.vitals.note")}
      </CusText>
    </CusCard>
  );
}
