import Octicons from "@expo/vector-icons/Octicons";
import { router } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";

import { CusButton, CusPageHeader, CusScrollView, CusText } from "@/components/ui";
import { EcgLiveStrip } from "@/features/ecg";
import { WatchRequiredCard } from "@/features/watch";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";
import { CONNECT_SUPPORTED, openWatchConnect } from "@/shared/watch/connect-prompt";
import { useWatchConnection } from "@/shared/watch/watch-connection";
import { useTabBarSpace } from "@/widgets/app-tabs/AppTabs";

import type { Metric, MetricKey, MetricStatus } from "./api/get-metrics";
import { BloodNormCard } from "./components/blood-norm-card";
import { LowBatteryOverlay } from "./components/low-battery-overlay";
import { MeasureCircle } from "./components/measure-circle";
import { METRIC_COLORS } from "./constants/metric-colors";
import { useMeasurement } from "./hooks/use-measurement";
import { useMetrics } from "./hooks/use-metrics";
import { localizeLabel } from "./lib/labels";
import type { StoredReading } from "./lib/readings";
import { MetricGuideSheet } from "./modals/metric-guide-sheet";
import { NotWornDialog } from "./modals/not-worn-dialog";
import { PositionCheckSheet } from "./modals/position-check-sheet";

const STATUS_TONE: Record<MetricStatus, "success" | "warning" | "danger"> = {
  normal: "success",
  warning: "warning",
  danger: "danger",
};

const pad = (n: number) => String(n).padStart(2, "0");
const hhmm = (at: number) => {
  const d = new Date(at);
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
};
// Ko'p quvvat oladigan o'lchovlar (nasos, EKG elektrodi, tana tarkibi): batareya shundan past bo'lsa boshlanmaydi.
const LOW_BATTERY_METRICS: readonly MetricKey[] = ["pressurePump", "ecg", "bodyComp"];
const MIN_BATTERY = 25;
// Natija qo'l holatiga kuchli bog'liq o'lchovlar: "Boshlash" bosilganda avval holat videosi va "Siz shu holatdamisiz?"
// so'raladi, o'lchov faqat "Ha" dan keyin boshlanadi.
const POSITION_CHECK_METRICS: readonly MetricKey[] = ["pressurePump", "ecg"];

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
};

/** Shu o'lchovning to'liq tarixi qayerda: tana tarkibi o'z sahifasida, qolganlari /history/[metric] da. */
function openHistory(key: MetricKey) {
  if (key === "bodyComp") router.push("/history/body", { withAnchor: true });
  else router.push({ pathname: "/history/[metric]", params: { metric: key } }, { withAnchor: true });
}

// /measure/[metric]: Home'dagi o'lchov kartasi bosilganda ochiladigan sahifa: doira ("Boshlash") va ostida bugungi
// natijalar. (Qadamlar va uyqu Home slayderida, ularning ichki sahifasi yo'q.)
export function FeatureMeasure({ metric }: { metric: string }) {
  return <MetricPage metricKey={metric} />;
}

function MetricPage({ metricKey }: { metricKey: string }) {
  const { metrics, loading } = useMetrics();
  const known = metrics.find((m) => m.key === metricKey);
  const t = useT();

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator />
      </View>
    );
  }
  if (!known) {
    return (
      <View className="flex-1 bg-background">
        <CusPageHeader title={t("measure.page.title")} fallbackHref="/" />
        <CusText tone="muted" className="p-6 text-center">
          {t("measure.page.unknown")}
        </CusText>
      </View>
    );
  }
  return <MetricMeasure metrics={metrics} metricKey={known.key} />;
}

function MetricMeasure({ metrics, metricKey }: { metrics: Metric[]; metricKey: MetricKey }) {
  const { readings, current, measuring, progress, display, hint, error, notWorn, dismissError, start, cancel } = useMeasurement(
    metrics,
    metricKey,
  );
  const t = useT();
  const primary = useThemeColor("primary", "#1E6FEB");
  const tabBarSpace = useTabBarSpace();
  const { battery, status } = useWatchConnection();
  // Soat ulanmagan: "Boshlash" o'lchash o'rniga "Soatni ulang" oynasini ochadi (tepada karta ham turadi).
  const needWatch = CONNECT_SUPPORTED && status !== "ready";
  // Batareya hali o'qilmagan bo'lsa (null) bloklamaymiz: ulangan zahoti sahifa bekorga yopilmasin. Uzilgan soatning
  // eski qiymati bo'yicha ham bloklamaymiz.
  const lowBattery =
    !needWatch && LOW_BATTERY_METRICS.includes(metricKey) && battery !== null && battery < MIN_BATTERY;
  const [guideOpen, setGuideOpen] = useState(false);
  const [positionOpen, setPositionOpen] = useState(false);
  const needsPositionCheck = POSITION_CHECK_METRICS.includes(metricKey);
  // "Bugun" chegarasi sahifa ochilganda bir marta olinadi (render paytida Date.now() chaqirilmasin).
  const [todayFrom] = useState(startOfToday);

  const today = readings.filter((r) => r.key === metricKey && r.at >= todayFrom);

  return (
    <View className="flex-1 bg-background">
      <CusPageHeader
        fallbackHref="/"
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t("measure.page.how")}
            onPress={() => setGuideOpen(true)}
            hitSlop={8}
            className="h-11 w-11 items-center justify-center rounded-full active:bg-surface-alt"
          >
            <Octicons name="question" size={24} color={primary} />
          </Pressable>
        }
      />

      <CusScrollView className="flex-1" contentContainerStyle={{ paddingBottom: tabBarSpace }}>
        {/* O'lchov nomi va me'yori: doira tepasida, katta (asosiy foydalanuvchilar 45+) */}
        <View className="items-center gap-1 px-6 pt-1">
          <CusText className="text-center text-2xl font-bold">{current.title}</CusText>
          {/* Qon tahlilida beshta ko'rsatkich: me'yorlari doira ostidagi kartada, har biri alohida qatorda */}
          {metricKey === "blood" ? null : (
            <CusText tone="muted" className="text-center">
              {t("measure.page.norm", { v: current.normalRange })}
            </CusText>
          )}
        </View>

        <WatchRequiredCard description="watch.needed.measure" className="mx-4 mt-4" />

        <View className="items-center gap-4 pb-6 pt-5">
          <MeasureCircle
            metric={current}
            measuring={measuring}
            progress={progress}
            display={display}
            onStart={
              needWatch
                ? openWatchConnect
                : lowBattery
                  ? () => {}
                  : needsPositionCheck
                    ? () => setPositionOpen(true)
                    : start
            }
            onCancel={cancel}
          />

          {/* EKG: o'lchash paytida jonli to'lqin */}
          {metricKey === "ecg" && measuring ? <EcgLiveStrip /> : null}

          {/* O'lchash davomida soat ogohlantirsa (qo'l yurak balandligida emas, qimirladi): xato emas, o'lchov davom etadi */}
          {measuring && hint ? (
            <CusText variant="caption" tone="warning" className="px-6 text-center">
              {hint}
            </CusText>
          ) : null}

          {/* Soat o'lchovni yakunlay olmasa (band, aloqa uzilgan ...) sababi shu yerda. Taqilmagan — alohida oynada. */}
          {error ? (
            <CusText variant="caption" tone="danger" className="px-6 text-center">
              {error}
            </CusText>
          ) : null}
        </View>

        {metricKey === "blood" ? <BloodNormCard rows={current.blood} /> : null}

        <TodayList metric={current} today={today} />

        <View className="items-center px-4 pt-2">
          <CusButton
            title={metricKey === "ecg" ? t("ecg.records") : t("measure.page.allHistory")}
            variant="ghost"
            size="sm"
            onPress={() => openHistory(metricKey)}
          />
        </View>
      </CusScrollView>

      {lowBattery ? <LowBatteryOverlay battery={battery} min={MIN_BATTERY} /> : null}

      <MetricGuideSheet metric={current} visible={guideOpen} onClose={() => setGuideOpen(false)} />

      <NotWornDialog visible={notWorn} onClose={dismissError} />

      {needsPositionCheck ? (
        <PositionCheckSheet
          metric={current}
          visible={positionOpen}
          onConfirm={() => {
            setPositionOpen(false);
            start();
          }}
          onClose={() => setPositionOpen(false)}
        />
      ) : null}
    </View>
  );
}

// Bugungi natijalar: xulosa (min · o'rtacha · maks) va har bir o'lchov (vaqt, qiymat, holat), yangisi tepada.
function TodayList({ metric, today }: { metric: Metric; today: StoredReading[] }) {
  const color = METRIC_COLORS[metric.key];
  const showSummary = today.length >= 2 && metric.key !== "blood";
  const t = useT();

  return (
    <View className="gap-3 px-4">
      <View className="flex-row items-center justify-between">
        <CusText variant="heading">{t("measure.today")}</CusText>
        <CusText variant="caption" tone="muted">
          {today.length > 0 ? t("measure.today.count", { n: today.length }) : ""}
        </CusText>
      </View>

      {showSummary ? (
        <View className="flex-row gap-2">
          <Stat label={t("stat.min")} value={metric.summary.min} />
          <Stat label={t("stat.avg")} value={metric.summary.avg} />
          <Stat label={t("stat.max")} value={metric.summary.max} />
        </View>
      ) : null}

      {today.length === 0 ? (
        <View className="items-center gap-1 rounded-2xl border border-border bg-surface px-4 py-6">
          <Octicons name="history" size={20} color={color} />
          <CusText tone="muted" className="text-center">
            {t("measure.today.empty")}
          </CusText>
          <CusText variant="caption" tone="muted" className="text-center">
            {t("measure.today.emptyHint")}
          </CusText>
        </View>
      ) : (
        <View className="overflow-hidden rounded-2xl border border-border bg-surface">
          {today.map((r, i) => (
            <View
              key={`${r.at}-${i}`}
              className={`flex-row items-center gap-3 px-4 py-3 ${i > 0 ? "border-t border-border" : ""}`}
            >
              <View className="h-2 w-2 rounded-full" style={{ backgroundColor: color }} />
              <CusText tone="muted" className="w-12">
                {hhmm(r.at)}
              </CusText>
              <View className="flex-1 flex-row items-baseline gap-1">
                <CusText className="text-lg font-bold" numberOfLines={1}>
                  {r.value}
                </CusText>
                <CusText variant="caption" tone="muted" numberOfLines={1} style={{ flexShrink: 1 }}>
                  {metric.unit}
                </CusText>
              </View>
              <CusText variant="caption" tone={STATUS_TONE[r.status]} className="font-semibold" numberOfLines={1}>
                {localizeLabel(r.statusLabel.split(" · ")[0], t)}
              </CusText>
            </View>
          ))}
        </View>
      )}
    </View>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-1 items-center rounded-xl border border-border bg-surface py-2">
      <CusText variant="caption" tone="muted">
        {label}
      </CusText>
      <CusText className="text-lg font-bold">{value}</CusText>
    </View>
  );
}
