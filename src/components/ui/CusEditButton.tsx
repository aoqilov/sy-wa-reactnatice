import Octicons from "@expo/vector-icons/Octicons";
import { Pressable } from "react-native";

import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";

type Props = {
  /** Nima tahrirlanadi (ekran o'quvchi uchun): "Tahrirlash: Puls". */
  label: string;
  onPress: () => void;
  disabled?: boolean;
};

// Tahrirlash tugmasi (qalam): kartalar va qatorlarda (Rejam, Profil). Kartani yoki qatorni bosish ham tahrirlashni
// ochishi mumkin, lekin buni bilish qiyin: tugma ko'rinib tursin. Uslub — Qadamlar slaydidagi maqsad tugmasi.
export function CusEditButton({ label, onPress, disabled }: Props) {
  const muted = useThemeColor("muted", "#6B7385");
  const t = useT();

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${t("common.edit")}: ${label}`}
      onPress={onPress}
      disabled={disabled}
      hitSlop={8}
      className={`h-9 w-9 items-center justify-center rounded-full bg-surface-alt active:opacity-70 ${disabled ? "opacity-50" : ""}`}
    >
      <Octicons name="pencil" size={16} color={muted} />
    </Pressable>
  );
}
