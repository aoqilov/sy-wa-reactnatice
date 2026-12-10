import Octicons from "@expo/vector-icons/Octicons";
import { useEffect, useRef, useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { Easing, type SharedValue, useAnimatedStyle, useSharedValue, withTiming } from "react-native-reanimated";

import { CusText } from "@/components/ui";
import type { TranslationKey } from "@/shared/i18n/translations";
import { useT } from "@/shared/i18n/use-t";

import { formatDistance, formatInt } from "../lib/format";
import { STEP_COLOR } from "../lib/colors";
import { StepRing } from "./step-ring";

// Asosiy foydalanuvchilar 45+ yoshda: yozuvlar va halqa kattaroq.
const RING = 120;
const STROKE = 11;
const DONE_COLOR = "#22C55E";
const LESS_COLOR = "#EF4444";
const SAME_COLOR = "#94A3B8";
const KCAL_COLOR = "#EF4444";
const DISTANCE_COLOR = "#0891B2";
/** Maqsad chizig'i shuncha bo'lakdan (har biri 5%). */
const SEGMENTS = 20;
/** Halqa, bo'laklar va sonlar shuncha vaqtda to'ladi (ochilganda 0 dan, yangi qiymat kelganda joriydan). */
const ANIM_MS = 1000;

/**
 * Nima bilan solishtiriladi: `yesterday` — bugun kechagi shu vaqtgacha bo'lgani bilan, `prevDay` — o'tgan kun
 * oldingi kunning jami bilan. `base` — solishtiriladigan qadamlar, yozilmagan bo'lsa null.
 */
export type StepsCompare = { kind: "yesterday" | "prevDay"; base: number | null };

const COMPARE_TEXT: Record<StepsCompare["kind"], Record<"more" | "less" | "same" | "base" | "none", TranslationKey>> = {
  yesterday: {
    more: "activity.vsYesterday.more",
    less: "activity.vsYesterday.less",
    same: "activity.vsYesterday.same",
    base: "activity.vsYesterday.base",
    none: "activity.vsYesterday.none",
  },
  prevDay: {
    more: "activity.vsPrev.more",
    less: "activity.vsPrev.less",
    same: "activity.vsPrev.same",
    base: "activity.vsPrev.base",
    none: "activity.vsPrev.none",
  },
};

type Props = {
  steps: number;
  kcal: number;
  km: number;
  goal: number;
  /** false — kun hali o'qilmagan: sonlar o'rnida "--" va `emptyStatus`. */
  has: boolean;
  emptyStatus?: string;
  /** Maqsad bajarilganda foiz ostidagi yozuv (bugun — "Bugungi maqsad bajarildi!", o'tgan kun — "Maqsad bajarildi"). */
  reachedText: string;
  /** null — solishtirish qatori chiqmaydi. */
  compare: StepsCompare | null;
};

/** Son `target` ga silliq yetib boradi (ease-out). Birinchi chizilishda 0 dan. */
function useCountUp(target: number, duration = ANIM_MS): number {
  const [value, setValue] = useState(0);
  const current = useRef(0);
  useEffect(() => {
    const from = current.current;
    const start = Date.now();
    let frame = 0;
    const tick = () => {
      const k = Math.min(1, (Date.now() - start) / duration);
      const v = from + (target - from) * (1 - (1 - k) ** 3);
      current.current = v;
      setValue(v);
      if (k < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [target, duration]);
  return value;
}

// Kunlik faollik (Home'dagi "Bugungi faollik" slaydi va /history/steps dagi tanlangan kun): chapda maqsad halqasi
// (ichida qadamlar), o'ngda foiz, holat, masofa va kaloriya; ostida 20 bo'lakli maqsad chizig'i (0 — maqsad) va
// solishtirish qatori. Halqa va bo'laklar to'lib boradi, sonlar sanab chiqadi (boshqa kunga o'tilganda joriydan).
// Karta emas: bo'laklari ota-ona ichiga (gap bilan) tushadi.
export function ActivitySummary({ steps, kcal, km, goal, has, emptyStatus, reachedText, compare }: Props) {
  const t = useT();
  const progress = goal > 0 ? steps / goal : 0;
  const pct = Math.round(progress * 100);
  const reached = has && steps >= goal;
  const color = reached ? DONE_COLOR : STEP_COLOR;
  const distUnit = formatDistance(km).unit;
  // Bitta qadam ham bo'lsa kamida bitta bo'lak yonadi.
  const segments = steps > 0 ? Math.min(SEGMENTS, Math.max(1, Math.round(progress * SEGMENTS))) : 0;

  const stepsShown = useCountUp(steps);
  const pctShown = useCountUp(pct);
  const kmShown = useCountUp(km);
  const kcalShown = useCountUp(kcal);

  const fill = useSharedValue(0); // nechta bo'lak yongan (kasr — keyingisi yonib kelmoqda)
  useEffect(() => {
    fill.set(withTiming(segments, { duration: ANIM_MS, easing: Easing.out(Easing.cubic) }));
  }, [segments, fill]);

  const status = !has ? (emptyStatus ?? "") : reached ? `✓ ${reachedText}` : t("activity.goalDone");

  return (
    <>
      <View className="flex-row items-center gap-4">
        <StepRing progress={progress} size={RING} stroke={STROKE} color={color} trackColor={withAlpha(color, 0.18)} durationMs={ANIM_MS}>
          <CusText className="text-3xl font-bold" numberOfLines={1} adjustsFontSizeToFit style={{ maxWidth: RING - 32 }}>
            {has ? formatInt(Math.round(stepsShown)) : "--"}
          </CusText>
          <CusText tone="muted">{t("activity.stepsUnit")}</CusText>
        </StepRing>

        <View className="flex-1 gap-1.5">
          <View>
            {has ? (
              <CusText className="text-3xl font-bold" style={{ color }}>
                {`${Math.round(pctShown)}%`}
              </CusText>
            ) : null}
            <CusText variant="caption" tone={reached ? "success" : "muted"} numberOfLines={2}>
              {status}
            </CusText>
          </View>
          <Stat
            color={DISTANCE_COLOR}
            icon="location"
            value={has ? (distUnit === "m" ? String(Math.round(kmShown * 1000)) : kmShown.toFixed(2)) : "--"}
            unit={distUnit}
          />
          <Stat color={KCAL_COLOR} icon="flame" value={has ? formatInt(Math.round(kcalShown)) : "--"} unit="kcal" />
        </View>
      </View>

      <View className="gap-1.5">
        <View className="flex-row" style={{ gap: 2 }}>
          {Array.from({ length: SEGMENTS }, (_, i) => (
            <Segment key={i} index={i} fill={fill} color={color} track={withAlpha(color, 0.15)} />
          ))}
        </View>
        <View className="flex-row justify-between gap-2">
          <CusText variant="caption" tone="muted">
            {`0 ${t("activity.stepsUnit")}`}
          </CusText>
          <CusText variant="caption" tone="muted">
            {`${formatInt(goal)} ${t("activity.stepsUnit")}`}
          </CusText>
        </View>
      </View>

      {has && compare ? <Compare steps={steps} compare={compare} /> : null}
    </>
  );
}

function withAlpha(hex: string, alpha: number): string {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${alpha})`;
}

/** Maqsad chizig'ining bitta bo'lagi: `fill` shu bo'lak raqamidan o'tgach rangi yonadi (yumshoq). */
function Segment({ index, fill, color, track }: { index: number; fill: SharedValue<number>; color: string; track: string }) {
  const style = useAnimatedStyle(() => ({ opacity: Math.min(1, Math.max(0, fill.get() - index)) }));
  return (
    <View className="h-3.5 flex-1 overflow-hidden rounded-sm" style={{ backgroundColor: track }}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: color }, style]} />
    </View>
  );
}

/** Masofa yoki kaloriya: rangli fonda ikonka, qiymat va birlik (bir qator). */
function Stat({ color, icon, value, unit }: { color: string; icon: "flame" | "location"; value: string; unit: string }) {
  return (
    <View className="flex-row items-center gap-2 rounded-lg px-2.5 py-1" style={{ backgroundColor: withAlpha(color, 0.1) }}>
      <Octicons name={icon} size={14} color={color} />
      <CusText className="text-lg font-bold" numberOfLines={1} style={{ flexShrink: 1 }}>
        {value}
      </CusText>
      <CusText tone="muted" numberOfLines={1}>
        {unit}
      </CusText>
    </View>
  );
}

/** Solishtirish: ko'p — yashil ↑, kam — qizil ↓, teng — kulrang. Solishtiriladigan kun yozilmagan bo'lsa shuni aytadi. */
function Compare({ steps, compare }: { steps: number; compare: StepsCompare }) {
  const t = useT();
  const text = COMPARE_TEXT[compare.kind];

  if (compare.base === null) {
    return (
      <View className="flex-row items-center gap-2.5 rounded-xl bg-surface-alt px-3 py-2">
        <Octicons name="history" size={16} color={SAME_COLOR} />
        <CusText tone="muted" className="flex-1" numberOfLines={1}>
          {t(text.none)}
        </CusText>
      </View>
    );
  }

  const diff = steps - compare.base;
  const same = diff === 0;
  const up = diff > 0;
  const color = same ? SAME_COLOR : up ? DONE_COLOR : LESS_COLOR;
  const pct = compare.base > 0 ? Math.round((Math.abs(diff) / compare.base) * 100) : null;
  const n = formatInt(Math.abs(diff));

  return (
    <View className="flex-row items-center gap-2.5 rounded-xl px-3 py-2" style={{ backgroundColor: withAlpha(color, 0.1) }}>
      <View className="h-8 w-8 items-center justify-center rounded-full" style={{ backgroundColor: withAlpha(color, 0.18) }}>
        <Octicons name={same ? "dash" : up ? "arrow-up" : "arrow-down"} size={16} color={color} />
      </View>
      <View className="flex-1">
        <CusText className="font-semibold" numberOfLines={1}>
          {same ? t(text.same) : t(up ? text.more : text.less, { n })}
        </CusText>
        <CusText variant="caption" tone="muted" numberOfLines={1}>
          {t(text.base, { n: formatInt(compare.base) })}
        </CusText>
      </View>
      {!same && pct !== null ? (
        <CusText className="text-lg font-bold" style={{ color }}>
          {`${up ? "+" : "−"}${pct}%`}
        </CusText>
      ) : null}
    </View>
  );
}
