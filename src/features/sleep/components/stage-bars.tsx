import { useEffect } from "react";
import { View } from "react-native";
import Animated, { Easing, type SharedValue, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { CusText } from "@/components/ui";
import type { TranslationKey } from "@/shared/i18n/translations";
import { useT } from "@/shared/i18n/use-t";

import type { SleepNight, SleepStage } from "../api/sleep";
import { STAGE_COLORS } from "../lib/colors";

const STAGES: SleepStage[] = ["deep", "light", "rem", "awake"];
const STAGE_LABEL: Record<SleepStage, TranslationKey> = {
  deep: "sleep.stageFull.deep",
  light: "sleep.stageFull.light",
  rem: "sleep.stageFull.rem",
  awake: "sleep.stageFull.awake",
};
/** Chiziqlar shuncha vaqtda to'ladi ("Bugungi faollik" dagi kabi). */
const ANIM_MS = 1000;

const hm = (min: number) => `${Math.floor(min / 60)}:${String(min % 60).padStart(2, "0")}`;

const minutesOf = (night: SleepNight, s: SleepStage) =>
  s === "deep" ? night.deepMin : s === "light" ? night.lightMin : s === "rem" ? night.remMin : night.awakeMin;

// Kechaning bosqichlari (chuqur, yengil, REM, uyg'oqlik): har biri to'shakdagi butun vaqtdan ulushi chizig'i,
// foizi va davomiyligi bilan, pastda uyqu samaradorligi (uxlagan vaqt / to'shakdagi vaqt). Home'dagi Uyqu slaydi va
// /history/sleep da bir xil. Boshqa kecha tanlanganda chiziqlar qaytadan to'lib boradi.
// REM faqat soat "aniq uyqu" rejimida o'lchagan kechada bor; oddiy rejimda u qator chiqmaydi (har doim 0 bo'lardi).
// Karta emas: bo'laklari ota-ona ichiga (gap bilan) tushadi.
export function StageBars({ night }: { night: SleepNight }) {
  const t = useT();
  const stages = night.precise ? STAGES : STAGES.filter((s) => s !== "rem");
  // To'shakdagi butun vaqt: barcha bosqichlar. Chiziqlar shundan ulush (foizlar yig'indisi 100%).
  const total = stages.reduce((sum, s) => sum + minutesOf(night, s), 0);
  const asleep = total - night.awakeMin;
  // Pastga yaxlitlanadi: ozgina uyg'oqlik bo'lsa ham 100% chiqmasin.
  const efficiency = total > 0 ? Math.floor((asleep / total) * 100) : 0;

  const fill = useSharedValue(0); // 0..1: chiziqlar shu ulushgacha to'lgan
  useEffect(() => {
    fill.set(0);
    fill.set(withTiming(1, { duration: ANIM_MS, easing: Easing.out(Easing.cubic) }));
  }, [night.key, fill]);

  return (
    <>
      <View className="gap-2">
        {stages.map((s) => (
          <StageBar
            key={s}
            label={t(STAGE_LABEL[s])}
            color={STAGE_COLORS[s]}
            minutes={minutesOf(night, s)}
            share={total > 0 ? minutesOf(night, s) / total : 0}
            fill={fill}
          />
        ))}
      </View>
      <View className="flex-row items-center justify-between gap-3 border-t border-border pt-2">
        <CusText tone="muted" style={{ flexShrink: 1 }}>
          {t("sleep.slide.efficiency")}
        </CusText>
        <CusText className="text-lg font-bold">{total > 0 ? `${efficiency}%` : "--"}</CusText>
      </View>
    </>
  );
}

/** Bitta bosqich: nomi (rangli nuqta bilan), foizi va davomiyligi, ostida umumiy vaqtdan ulushi chizig'i. */
function StageBar({
  label,
  color,
  minutes,
  share,
  fill,
}: {
  label: string;
  color: string;
  minutes: number;
  /** 0..1 — to'shakdagi butun vaqtdan ulushi. */
  share: number;
  fill: SharedValue<number>;
}) {
  const barStyle = useAnimatedStyle(() => ({ width: `${share * 100 * fill.get()}%` }));

  return (
    <View className="gap-1">
      <View className="flex-row items-center gap-2">
        <View className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: color }} />
        <CusText numberOfLines={1} style={{ flexShrink: 1 }} className="flex-1 text-sm">
          {label}
        </CusText>
        <CusText tone="muted" className="text-sm">
          {share > 0 && share < 0.005 ? "<1%" : `${Math.round(share * 100)}%`}
        </CusText>
        <CusText className="font-bold" style={{ minWidth: 40, textAlign: "right" }}>
          {hm(minutes)}
        </CusText>
      </View>
      <View className="h-2 overflow-hidden rounded-full bg-border">
        <Animated.View style={[{ height: "100%", borderRadius: 999, backgroundColor: color }, barStyle]} />
      </View>
    </View>
  );
}
