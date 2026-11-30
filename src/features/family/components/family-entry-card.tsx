import Octicons from "@expo/vector-icons/Octicons";
import { router } from "expo-router";
import { Pressable, Text, View } from "react-native";

import { CusBadge } from "@/components/ui";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";

import { useFamily } from "../hooks/use-family";

// Profil sahifasidagi "Oila" qatori (accordion'lar bilan bir xil ko'rinishda): kimlar bog'langan va yangi takliflar.
export function FamilyEntryCard() {
  const t = useT();
  const primary = useThemeColor("primary", "#1E6FEB");
  const muted = useThemeColor("muted", "#6B7385");
  const { watching, sharing, invites } = useFamily();

  const names = [
    ...watching.map((e) => e.link.myLabel),
    ...sharing.filter((e) => e.link.status !== "declined").map((e) => e.link.myLabel),
  ];

  return (
    <Pressable
      accessibilityRole="button"
      onPress={() => router.push("/profile/family")}
      className="flex-row items-center gap-3 rounded-xl border border-border bg-surface px-4 py-3 active:bg-surface-alt"
    >
      <View className="h-9 w-9 items-center justify-center rounded-lg bg-primary-soft">
        <Octicons name="people" size={18} color={primary} />
      </View>
      <View className="flex-1">
        <Text className="text-base font-semibold text-foreground">{t("family.title")}</Text>
        <Text className="text-xs text-muted" numberOfLines={1}>
          {names.length ? names.join(", ") : t("family.entry.empty")}
        </Text>
      </View>
      {invites.length > 0 ? <CusBadge label={t("family.newBadge", { n: invites.length })} tone="danger" /> : null}
      <Octicons name="chevron-right" size={18} color={muted} />
    </Pressable>
  );
}
