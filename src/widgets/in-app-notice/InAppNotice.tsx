import Octicons from "@expo/vector-icons/Octicons";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { Animated, Pressable, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CusText } from "@/components/ui";
import { dismissNotice, type Notice, useCurrentNotice } from "@/shared/notice/notice";
import { useThemeColor } from "@/shared/theme/use-theme-color";

/** Banner shuncha vaqt turadi, keyin o'zi yopiladi. */
const VISIBLE_MS = 6_000;

// Ilova ichidagi bildirishnoma: tepadan tushadi, bosilsa tegishli sahifa ochiladi, "×" bosilsa yoki vaqti tugasa
// yopiladi. Push server yo'q (mock) — "oila" takliflari shu orqali keladi. Ilova ichidagi Modal'lar (bottom sheet,
// formSheet) va "Soatni ulang" ekrani ostida qoladi: o'tkazib yuborilgan taklif Profil → Oila'da turadi.
export function InAppNotice() {
  const notice = useCurrentNotice();
  return notice ? <Banner key={notice.id} notice={notice} /> : null;
}

function Banner({ notice }: { notice: Notice }) {
  const insets = useSafeAreaInsets();
  const primary = useThemeColor("primary", "#1E6FEB");
  const muted = useThemeColor("muted", "#6B7385");
  const [anim] = useState(() => new Animated.Value(0));
  const closing = useRef(false);

  const close = (then?: () => void) => {
    if (closing.current) return;
    closing.current = true;
    Animated.timing(anim, { toValue: 0, duration: 180, useNativeDriver: true }).start(() => {
      dismissNotice(notice.id);
      then?.();
    });
  };

  useEffect(() => {
    Animated.spring(anim, { toValue: 1, useNativeDriver: true, friction: 8 }).start();
    const timer = setTimeout(() => close(), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const translateY = anim.interpolate({ inputRange: [0, 1], outputRange: [-160, 0] });

  return (
    // Joylashuv `style` orqali: RN `Animated.View` da NativeWind `className` qo'llanmaydi.
    <Animated.View
      pointerEvents="box-none"
      style={{
        position: "absolute",
        left: 0,
        right: 0,
        top: 0,
        paddingHorizontal: 12,
        paddingTop: insets.top + 8,
        zIndex: 200,
        opacity: anim,
        transform: [{ translateY }],
      }}
    >
      <Pressable
        accessibilityRole="button"
        accessibilityLiveRegion="polite"
        onPress={() => close(notice.href ? () => router.push(notice.href as never) : undefined)}
        className="flex-row items-start gap-3 rounded-2xl border border-border bg-surface p-4 shadow-lg active:bg-surface-alt"
        style={{ elevation: 8 }}
      >
        <View className="h-9 w-9 items-center justify-center rounded-full bg-primary-soft">
          <Octicons name={notice.icon ?? "bell"} size={18} color={primary} />
        </View>
        <View className="flex-1 gap-0.5">
          <CusText className="font-semibold">{notice.title}</CusText>
          {notice.body ? (
            <CusText variant="caption" tone="muted">
              {notice.body}
            </CusText>
          ) : null}
        </View>
        <Pressable accessibilityRole="button" hitSlop={10} onPress={() => close()}>
          <Octicons name="x" size={16} color={muted} />
        </Pressable>
      </Pressable>
    </Animated.View>
  );
}
