import { type ReactNode, useState } from "react";
import { Modal, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useT } from "@/shared/i18n/use-t";

/** `icon` (masalan avatar) va `description` (ikkinchi qator) ixtiyoriy: ham tanlangan qiymatda, ham ro'yxatda chiqadi. */
export type CusSelectOption = { label: string; value: string; description?: string; icon?: ReactNode };

type Props = {
  options: CusSelectOption[];
  value?: string;
  onChange: (value: string) => void;
  label?: string;
  placeholder?: string;
  error?: string;
  disabled?: boolean;
  className?: string;
};

export function CusSelect({
  options,
  value,
  onChange,
  label,
  placeholder,
  error,
  disabled = false,
  className = "",
}: Props) {
  const insets = useSafeAreaInsets();
  const t = useT();
  const [open, setOpen] = useState(false);
  const selected = options.find((o) => o.value === value);

  return (
    <View className={`gap-1 ${className}`}>
      {label ? (
        <Text className={`text-sm font-medium ${open && !error ? "text-primary" : "text-foreground"}`}>
          {label}
        </Text>
      ) : null}

      <Pressable
        accessibilityRole="combobox"
        disabled={disabled}
        onPress={() => setOpen(true)}
        className={`min-h-12 flex-row items-center justify-between gap-2 rounded-xl border bg-surface px-3 py-1.5 ${
          error ? "border-danger" : open ? "border-primary" : "border-border"
        } ${disabled ? "opacity-50" : ""}`}
      >
        {selected ? (
          <OptionContent option={selected} />
        ) : (
          <Text className="flex-1 text-base text-subtle">{placeholder ?? t("common.select")}</Text>
        )}
        <Text className="text-muted">▾</Text>
      </Pressable>

      {error ? <Text className="text-xs text-danger">{error}</Text> : null}

      <Modal
        visible={open}
        transparent
        animationType="slide"
        statusBarTranslucent
        navigationBarTranslucent
        onRequestClose={() => setOpen(false)}
      >
        <View style={styles.overlay}>
          {/* Fon: butun ekranni egallaydi, bosilganda yopadi. Sheet bilan bir-birining ichida emas. */}
          <Pressable
            accessibilityLabel={t("common.close")}
            style={styles.backdrop}
            onPress={() => setOpen(false)}
          />

          <View
            className="bg-surface"
            style={[styles.sheet, { paddingBottom: insets.bottom + 8 }]}
          >
            <View className="items-center py-3">
              <View className="h-1.5 w-10 rounded-full bg-border" />
            </View>
            <ScrollView bounces={false}>
              {options.map((o) => {
                const active = o.value === value;
                return (
                  <Pressable
                    key={o.value}
                    onPress={() => {
                      onChange(o.value);
                      setOpen(false);
                    }}
                    className={`flex-row items-center justify-between gap-2 px-4 py-3 ${
                      active ? "bg-primary-soft" : "active:bg-surface-alt"
                    }`}
                  >
                    <OptionContent option={o} active={active} />
                    {active ? <Text className="text-primary">✓</Text> : null}
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        </View>
      </Modal>
    </View>
  );
}

function OptionContent({ option, active = false }: { option: CusSelectOption; active?: boolean }) {
  return (
    <View className="flex-1 flex-row items-center gap-3">
      {option.icon}
      <View className="flex-1">
        <Text
          numberOfLines={1}
          className={`text-base ${active ? "font-semibold text-primary" : "text-foreground"}`}
        >
          {option.label}
        </Text>
        {option.description ? (
          <Text numberOfLines={1} className="text-xs text-muted">
            {option.description}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

// Modalning joylashuvi className ga bog'liq bo'lmasligi uchun oddiy style bilan yozilgan.
const styles = StyleSheet.create({
  overlay: { flex: 1, justifyContent: "flex-end" },
  backdrop: { ...StyleSheet.absoluteFill, backgroundColor: "rgba(0,0,0,0.4)" },
  sheet: { maxHeight: "60%", borderTopLeftRadius: 16, borderTopRightRadius: 16 },
});
