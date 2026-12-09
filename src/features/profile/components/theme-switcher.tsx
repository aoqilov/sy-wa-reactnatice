import Octicons from "@expo/vector-icons/Octicons";
import type { ComponentProps } from "react";
import { Pressable, Text, View } from "react-native";

import type { TranslationKey } from "@/shared/i18n/translations";
import { useT } from "@/shared/i18n/use-t";
import { setThemeMode, THEME_MODES, ThemeMode, useThemeMode } from "@/shared/settings/settings";
import { useThemeColor } from "@/shared/theme/use-theme-color";

const LABEL_KEY: Record<ThemeMode, TranslationKey> = {
  system: "theme.system",
  light: "theme.light",
  dark: "theme.dark",
};

const ICON: Record<ThemeMode, ComponentProps<typeof Octicons>["name"]> = {
  system: "device-mobile", // telefon sozlamasiga ergashadi
  light: "sun",
  dark: "moon",
};

// Mavzu: tizim / yorug' / qorong'u. "Interfeys kattaligi" bilan bir xil plitkalar: tepada ikonka, ostida nomi.
export function ThemeSwitcher() {
  const t = useT();
  const mode = useThemeMode();
  const primary = useThemeColor("primary", "#1E6FEB");
  // Tanlanmagan ikonka ostidagi yozuv kabi `muted`: web'da useThemeColor o'zgaruvchini o'qiy olmaydi va zaxira rang
  // qaytadi, `muted` ning zaxirasi esa yorug' va qorong'u fonda ham ko'rinadi (`foreground` niki qorong'uda ko'rinmasdi).
  const muted = useThemeColor("muted", "#6B7385");

  return (
    <View className="flex-row gap-2">
      {THEME_MODES.map((m) => {
        const selected = mode === m;
        return (
          <Pressable
            key={m}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => setThemeMode(m)}
            className={`flex-1 items-center justify-end gap-1 rounded-xl border px-1 py-2 ${
              selected ? "border-primary bg-primary-soft" : "border-border bg-surface"
            }`}
          >
            <Octicons name={ICON[m]} size={20} color={selected ? primary : muted} />
            <Text className={`text-center text-xs ${selected ? "text-primary" : "text-muted"}`}>
              {t(LABEL_KEY[m])}
            </Text>
          </Pressable>
        );
      })}
    </View>
  );
}
