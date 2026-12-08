import Octicons from "@expo/vector-icons/Octicons";
import { useState } from "react";
import { Pressable, View } from "react-native";

import { CusBottomSheet, CusButton, CusCard, CusInput, CusText } from "@/components/ui";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";

import { useProfile } from "../hooks/use-profile";
import { bmiCategoryKey, calcBmi, profileToForm, validateProfileForm } from "../lib/profile-utils";

export type BodyField = "height" | "weight";

const FIELD = {
  height: { key: "heightCm", step: 1, title: "profile.editHeight", label: "form.height", keyboard: "number-pad", max: 3 },
  weight: { key: "weightKg", step: 0.5, title: "profile.editWeight", label: "form.weight", keyboard: "decimal-pad", max: 6 },
} as const;

type Props = {
  field: BodyField;
  visible: boolean;
  onClose: () => void;
};

/** Kiritilgan matn → son ("72,5" ham). Bo'sh yoki noto'g'ri bo'lsa NaN. */
const parse = (text: string) => (text.trim() ? Number(text.trim().replace(",", ".")) : NaN);
/** 72 → "72", 72.5 → "72.5" (0.5 qadamdan keyin 72.4999… chiqmasin). */
const show = (n: number) => String(Math.round(n * 10) / 10);

// Profil → "Tana ko'rsatkichlari": bo'y yoki vaznni tez o'zgartirish, butun profil formasini ochmasdan. Qiymat yoziladi
// yoki −/+ bilan o'zgartiriladi, tana massasi indeksi yangi qiymat bilan darhol ko'rinadi. Tekshiruv profil formasidagi
// bilan bir xil. Saqlangach soatga ham yuboriladi (useWatchPersonSync). Oyna to'liq ochiladi: maydon tepada, klaviatura
// uni yopmaydi.
export function BodyValueSheet({ field, visible, onClose }: Props) {
  const t = useT();
  const primary = useThemeColor("primary", "#1E6FEB");
  const { profile, save } = useProfile();
  const f = FIELD[field];
  const [text, setText] = useState(() => (profile ? show(profile[f.key]) : ""));
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  if (!profile) return null;

  const form = profileToForm(profile);
  const result = validateProfileForm(field === "height" ? { ...form, heightCm: text } : { ...form, weightKg: text });
  const value = parse(text);
  const bmi = result.profile ? calcBmi(result.profile.heightCm, result.profile.weightKg) : null;

  const change = (next: string) => {
    setText(field === "height" ? next.replace(/\D/g, "") : next.replace(/[^0-9.,]/g, ""));
    setError(null);
  };
  const stepBy = (dir: 1 | -1) => change(show(Math.max(0, (Number.isFinite(value) ? value : profile[f.key]) + dir * f.step)));

  const submit = async () => {
    if (!result.profile) {
      const e = result.errors[f.key];
      setError(e ? t(e.key, e.params) : t("form.saveError"));
      return;
    }
    if (result.profile[f.key] === profile[f.key]) return onClose(); // o'zgarmadi
    setSaving(true);
    try {
      await save(result.profile);
      onClose();
    } catch {
      setError(t("form.saveError"));
    } finally {
      setSaving(false);
    }
  };

  const stepButton = (dir: 1 | -1) => (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t(dir > 0 ? "common.increase" : "common.decrease")}
      onPress={() => stepBy(dir)}
      className="h-12 w-12 items-center justify-center rounded-full border border-border bg-surface active:bg-primary-soft"
    >
      <Octicons name={dir > 0 ? "plus" : "dash"} size={20} color={primary} />
    </Pressable>
  );

  return (
    <CusBottomSheet visible={visible} onClose={onClose} initialSnap="full" title={t(f.title)}>
      <View className="gap-2">
        <CusText className="text-sm font-medium">{t(f.label)}</CusText>
        <View className="flex-row items-start gap-3">
          {stepButton(-1)}
          <CusInput
            className="flex-1"
            accessibilityLabel={t(f.label)}
            value={text}
            onChangeText={change}
            error={error ?? undefined}
            keyboardType={f.keyboard}
            maxLength={f.max}
            selectTextOnFocus
            returnKeyType="done"
            onSubmitEditing={() => void submit()}
            style={{ textAlign: "center", fontSize: 22, fontWeight: "700" }}
          />
          {stepButton(1)}
        </View>
      </View>

      <CusCard className="flex-row items-center gap-2">
        <CusText tone="muted" className="flex-1">
          {t("profile.bmi")}
        </CusText>
        <CusText className="font-semibold">{bmi !== null ? `${bmi} · ${t(bmiCategoryKey(bmi))}` : "—"}</CusText>
      </CusCard>

      <CusButton title={t("form.save")} loading={saving} onPress={() => void submit()} />
    </CusBottomSheet>
  );
}
