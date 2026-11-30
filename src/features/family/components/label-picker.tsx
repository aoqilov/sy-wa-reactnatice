import { View } from "react-native";

import { CusChip, CusInput } from "@/components/ui";
import type { TranslationKey } from "@/shared/i18n/translations";
import { useT } from "@/shared/i18n/use-t";

import { LABEL_MAX } from "../constants/relations";

type Props = {
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
  suggestions: TranslationKey[];
};

// Qarindoshni nima deb saqlash: o'zi yozadi yoki tayyor variantni ("Otam", "Katta o'g'lim") tanlaydi.
export function LabelPicker({ label, placeholder, value, onChange, suggestions }: Props) {
  const t = useT();
  const current = value.trim();

  return (
    <View className="gap-3">
      <CusInput
        label={label}
        placeholder={placeholder}
        value={value}
        onChangeText={onChange}
        maxLength={LABEL_MAX}
        autoCapitalize="sentences"
        returnKeyType="done"
      />
      <View className="flex-row flex-wrap gap-2">
        {suggestions.map((key) => {
          const text = t(key);
          return <CusChip key={key} label={text} selected={current === text} onPress={() => onChange(text)} />;
        })}
      </View>
    </View>
  );
}
