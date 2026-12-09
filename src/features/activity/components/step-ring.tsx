import { useEffect } from "react";
import { View } from "react-native";
import Animated, { Easing, useAnimatedProps, useSharedValue, withTiming } from "react-native-reanimated";
import Svg, { Circle } from "react-native-svg";

import { useThemeColor } from "@/shared/theme/use-theme-color";

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

type Props = {
  /** 0..1 (1 dan oshsa ham to'liq halqa). */
  progress: number;
  size: number;
  stroke?: number;
  color: string;
  /** Iz rangi; berilmasa mavzudagi chegara rangi. */
  trackColor?: string;
  /** Yoy to'lish animatsiyasi, ms (ochilganda 0 dan, keyin qiymat o'zgarganda joriydan). */
  durationMs?: number;
  children?: React.ReactNode;
};

/** Maqsad halqasi: iz ustida rangli yoy, tepadan soat mili bo'yicha to'lib boradi. Ichiga matn qo'yiladi. */
export function StepRing({ progress, size, stroke = 10, color, trackColor, durationMs = 1000, children }: Props) {
  const border = useThemeColor("border", "#E5E8EE");
  const track = trackColor ?? border;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const p = Math.max(0, Math.min(1, progress));

  const fill = useSharedValue(0);
  useEffect(() => {
    fill.set(withTiming(p, { duration: durationMs, easing: Easing.out(Easing.cubic) }));
  }, [p, durationMs, fill]);

  const arcProps = useAnimatedProps(() => ({
    strokeDashoffset: c * (1 - fill.get()),
    // 0 da yumaloq uch nuqta bo'lib ko'rinmasin
    strokeOpacity: fill.get() > 0.001 ? 1 : 0,
  }));

  return (
    <View style={{ width: size, height: size }} className="items-center justify-center">
      <Svg width={size} height={size} style={{ position: "absolute", transform: [{ rotate: "-90deg" }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={track} strokeWidth={stroke} fill="none" />
        <AnimatedCircle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeLinecap="round"
          strokeDasharray={`${c} ${c}`}
          animatedProps={arcProps}
        />
      </Svg>
      {children}
    </View>
  );
}
