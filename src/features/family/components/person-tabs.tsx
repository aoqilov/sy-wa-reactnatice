import Octicons from "@expo/vector-icons/Octicons";
import type { ReactNode } from "react";
import { Pressable, ScrollView, Text, View } from "react-native";

import { CusAvatar } from "@/components/ui";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";

import { selectPerson } from "../api/family-store";
import { useFamily } from "../hooks/use-family";

// History tepasi: kimning ma'lumoti ko'rinadi — "Men" yoki ma'lumotini menga ulashgan qarindosh ("Otam").
// Kiruvchi taklif qabul qilinganda shu yerga qo'shiladi. Hech kim bo'lmasa qator umuman chiqmaydi.
export function PersonTabs() {
  const t = useT();
  const primary = useThemeColor("primary", "#1E6FEB");
  const { watching, selected } = useFamily();

  if (watching.length === 0) return null;

  return (
    <View className="border-b border-border bg-surface">
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2 px-4 py-2">
        <PersonChip
          label={t("family.me")}
          active={selected === null}
          onPress={() => selectPerson(null)}
          avatar={
            <View className="h-8 w-8 items-center justify-center rounded-full bg-primary-soft">
              <Octicons name="person" size={16} color={primary} />
            </View>
          }
        />
        {watching.map((e) => (
          <PersonChip
            key={e.user.id}
            label={e.link.myLabel}
            active={selected === e.user.id}
            onPress={() => selectPerson(e.user.id)}
            avatar={<CusAvatar name={e.name} size="sm" />}
          />
        ))}
      </ScrollView>
    </View>
  );
}

function PersonChip({
  label,
  active,
  onPress,
  avatar,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
  avatar: ReactNode;
}) {
  return (
    <Pressable
      accessibilityRole="tab"
      accessibilityState={{ selected: active }}
      onPress={onPress}
      className={`flex-row items-center gap-2 rounded-full border py-1 pl-1 pr-4 ${
        active ? "border-primary bg-primary-soft" : "border-border bg-surface active:bg-surface-alt"
      }`}
    >
      {avatar}
      <Text className={`text-sm ${active ? "font-semibold text-primary" : "font-medium text-foreground"}`} numberOfLines={1}>
        {label}
      </Text>
    </Pressable>
  );
}
