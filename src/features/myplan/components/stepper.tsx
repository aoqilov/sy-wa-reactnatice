import Octicons from "@expo/vector-icons/Octicons";
import { Pressable, View } from "react-native";

import { CusText } from "@/components/ui";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";

type Props = {
  label: string;
  value: number;
  step: number;
  min: number;
  max: number;
  format: (v: number) => string;
  onChange: (v: number) => void;
};

// Qiymatni −/+ bilan o'zgartirish (vaqt, puls chegarasi): chapda nomi, o'ngda tugmalar va qiymat. `min`..`max` dan
// chiqmaydi, chegaradagi tugma o'chadi. Rejam oynalarida (soatdagi eslatmalar, rutinaning tungi tanaffusi).
export function Stepper({ label, value, step, min, max, format, onChange }: Props) {
  const primary = useThemeColor("primary", "#1E6FEB");
  const border = useThemeColor("border", "#E5E8EE");
  const t = useT();
  const btn = (dir: 1 | -1) => {
    const next = Math.max(min, Math.min(max, value + dir * step));
    const enabled = next !== value;
    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t(dir > 0 ? "wrem.sheet.inc" : "wrem.sheet.dec", { v: label })}
        disabled={!enabled}
        onPress={() => onChange(next)}
        className="h-11 w-11 items-center justify-center rounded-full border border-border bg-surface active:bg-primary-soft"
      >
        <Octicons name={dir > 0 ? "plus" : "dash"} size={18} color={enabled ? primary : border} />
      </Pressable>
    );
  };
  return (
    <View className="flex-row items-center justify-between gap-3">
      <CusText className="flex-1">{label}</CusText>
      <View className="flex-row items-center gap-3">
        {btn(-1)}
        <CusText className="text-xl font-bold" style={{ minWidth: 64, textAlign: "center" }}>
          {format(value)}
        </CusText>
        {btn(1)}
      </View>
    </View>
  );
}
