import Octicons from "@expo/vector-icons/Octicons";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { CusText } from "@/components/ui";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";

import { dateKey, qualityOf, type SleepNight } from "../api/sleep";
import { SLEEP_COLOR, STAGE_COLORS, withAlpha } from "../lib/colors";
import { clock, formatDuration } from "../lib/format";
import { SleepHowSheet } from "../modals/sleep-how-sheet";
import { StageBars } from "./stage-bars";

type Props = {
  night: SleepNight | null;
  goalMin: number;
  ready: boolean;
  syncing: boolean;
  width: number;
  /** Bosilganda: uyqu tarixi (/history/sleep). */
  onPress: () => void;
};

const QUALITY_TONE = {
  good: "success",
  fair: "warning",
  poor: "danger",
} as const;
/** Yolg'iz turganda eng kam balandlik. Qadamlar bilan birga bo'lsa slayder qatori eng balandiga tenglashadi. */
const MIN_HEIGHT = 152;

// Home slayderidagi "Uyqu" (ixcham, "Bugungi faollik" bilan bir balandlikda): tepada oxirgi kechaning davomiyligi,
// yotish → turish vaqti va uyg'onishlar soni, ostida to'rtta bosqich va uyqu samaradorligi (StageBars, /history/sleep bilan bir xil).
// "?" — soat uyquni qanday hisoblashi. Ichki sahifa yo'q: bosilsa uyqu tarixi ochiladi.
export function SleepSlide({
  night,
  goalMin,
  ready,
  syncing,
  width,
  onPress,
}: Props) {
  const t = useT();
  const muted = useThemeColor("muted", "#6B7385");
  const [howOpen, setHowOpen] = useState(false);
  // Faqat yaqin kecha (bugun yoki kecha uyg'onilgan) "oxirgi uyqu" sifatida.
  const [now] = useState(Date.now);
  const recent =
    night && night.key >= dateKey(now - 24 * 60 * 60 * 1000) ? night : null;
  const quality = recent ? qualityOf(recent, goalMin) : null;

  // "?" tugmasi va oyna slayd tugmasidan tashqarida (ustida, absolute): web'da <button> ichida <button> bo'lishi
  // mumkin emas. Sarlavha qatorida uning o'rni bo'sh qoldiriladi.
  return (
    <View style={{ width, minHeight: MIN_HEIGHT }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("sleep.title")}
        onPress={onPress}
        className="grow gap-3 rounded-2xl border border-border bg-surface p-4 active:bg-surface-alt"
      >
        <View className="flex-row items-center gap-2">
          <Octicons name="moon" size={20} color={SLEEP_COLOR} />
          <CusText className="flex-1 text-xl font-bold" numberOfLines={1}>
            {t("sleep.title")}
          </CusText>
          {quality ? (
            <View
              className="rounded-full px-2.5 py-0.5"
              style={{ backgroundColor: withAlpha(SLEEP_COLOR, 0.12) }}
            >
              <CusText tone={QUALITY_TONE[quality]} className="font-semibold">
                {t(`sleep.quality.${quality}`)}
              </CusText>
            </View>
          ) : null}
          <View className="h-9 w-9" />
        </View>

        {recent ? (
          <>
            <View className="flex-row items-end gap-3">
              <View className="flex-1">
                <CusText
                  className="text-2xl font-bold"
                  numberOfLines={1}
                  adjustsFontSizeToFit
                  style={{ flexShrink: 1 }}
                >
                  {formatDuration(recent.totalMin, t)}
                </CusText>
                <CusText variant="caption" tone="muted" numberOfLines={1}>
                  {t("sleep.slide.duration")}
                </CusText>
              </View>
              <View className="items-end">
                <View className="flex-row items-center gap-1.5">
                  <CusText className="font-semibold" style={{ color: STAGE_COLORS.light }}>
                    {clock(recent.down)}
                  </CusText>
                  <Octicons name="arrow-right" size={12} color={muted} />
                  <CusText className="font-semibold" style={{ color: STAGE_COLORS.light }}>
                    {clock(recent.up)}
                  </CusText>
                </View>
                <CusText variant="caption" tone="muted" numberOfLines={1}>
                  {t("sleep.slide.wakes", { n: recent.wakeCount })}
                </CusText>
              </View>
            </View>

            <StageBars night={recent} />
          </>
        ) : (
          <View className="flex-1 justify-center">
            <CusText className="text-lg" tone="muted">
              {syncing
                ? t("sleep.sync.reading")
                : ready
                  ? t("sleep.hero.empty")
                  : t("sleep.hero.notConnected")}
            </CusText>
          </View>
        )}
      </Pressable>

      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t("sleep.how.title")}
        onPress={() => setHowOpen(true)}
        hitSlop={10}
        className="absolute h-9 w-9 items-center justify-center rounded-full bg-surface-alt"
        style={{ top: 16, right: 16 }}
      >
        <Octicons name="question" size={16} color={muted} />
      </Pressable>

      <SleepHowSheet visible={howOpen} onClose={() => setHowOpen(false)} />
    </View>
  );
}
