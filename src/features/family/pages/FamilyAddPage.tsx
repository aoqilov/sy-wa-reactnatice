import Octicons from "@expo/vector-icons/Octicons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { View } from "react-native";

import {
  CusAvatar,
  CusButton,
  CusCard,
  CusChip,
  CusInput,
  CusKeyboardScrollView,
  CusPageHeader,
  CusText,
} from "@/components/ui";
import type { TranslationKey } from "@/shared/i18n/translations";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";
import { useTabBarSpace } from "@/widgets/app-tabs/AppTabs";

import { findUserByPhone, isSharedWith, sendInvite } from "../api/family-store";
import { fullName, MOCK_USERS, type MockUser } from "../api/mock-users";
import { LabelPicker } from "../components/label-picker";
import { VIEWER_RELATIONS } from "../constants/relations";
import { formatPhone, normalizePhone } from "../lib/phone";

// Ruxsat berish (/profile/family/add): 1) raqam bo'yicha odamni topish, 2) uni nima deb saqlash ("Katta o'g'lim"),
// 3) nimalarni ko'ra olishi haqida ogohlantirish va yuborish. Ikkinchi tomonga taklif boradi (mock: o'zi qabul qiladi).
export function FamilyAddPage() {
  const t = useT();
  const router = useRouter();
  const tabBarSpace = useTabBarSpace();
  const primary = useThemeColor("primary", "#1E6FEB");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<TranslationKey | null>(null);
  const [searching, setSearching] = useState(false);
  const [found, setFound] = useState<MockUser | null>(null);
  const [label, setLabel] = useState("");
  const [sending, setSending] = useState(false);

  const search = async (raw: string) => {
    const normalized = normalizePhone(raw);
    if (!normalized) {
      setError("family.add.invalid");
      return;
    }
    setError(null);
    setSearching(true);
    const user = await findUserByPhone(normalized);
    setSearching(false);
    if (!user) setError("family.add.notFound");
    else if (isSharedWith(user.id)) setError("family.add.already");
    else setFound(user);
  };

  const reset = () => {
    setFound(null);
    setLabel("");
    setError(null);
  };

  const submit = async () => {
    if (!found || !label.trim()) return;
    setSending(true);
    await sendInvite(found.id, label);
    if (router.canGoBack()) router.back();
    else router.replace("/profile/family");
  };

  return (
    <View className="flex-1 bg-background">
      <CusPageHeader title={t("family.add.title")} fallbackHref="/profile/family" />

      <CusKeyboardScrollView
        containerClassName="flex-1"
        contentContainerClassName="gap-5 p-4"
        contentContainerStyle={{ paddingBottom: tabBarSpace }}
        keyboardShouldPersistTaps="handled"
      >
        {!found ? (
          <>
            <CusText tone="muted">{t("family.add.phoneHint")}</CusText>
            <CusInput
              label={t("family.add.phone")}
              placeholder="+998 90 123 45 67"
              value={phone}
              onChangeText={(v) => {
                setPhone(v);
                setError(null);
              }}
              keyboardType="phone-pad"
              autoComplete="tel"
              returnKeyType="search"
              onSubmitEditing={() => void search(phone)}
              error={error ? t(error) : undefined}
            />
            <CusButton
              title={t("family.add.search")}
              loading={searching}
              disabled={!phone.trim()}
              onPress={() => void search(phone)}
            />

            {/* MOCK: ro'yxatdan o'tgan sinov raqamlari (server ulanganda olib tashlanadi) */}
            <View className="gap-2">
              <CusText variant="caption" tone="muted">
                {t("family.mock.numbers")}
              </CusText>
              <View className="flex-row flex-wrap gap-2">
                {MOCK_USERS.map((u) => (
                  <CusChip
                    key={u.id}
                    label={formatPhone(u.phone)}
                    onPress={() => {
                      setPhone(formatPhone(u.phone));
                      void search(u.phone);
                    }}
                  />
                ))}
              </View>
            </View>
          </>
        ) : (
          <>
            <CusCard className="flex-row items-center gap-3">
              <CusAvatar name={fullName(found)} />
              <View className="flex-1">
                <CusText className="font-semibold">{fullName(found)}</CusText>
                <CusText variant="caption" tone="muted">
                  {formatPhone(found.phone)}
                </CusText>
              </View>
              <CusButton size="sm" variant="ghost" title={t("family.add.change")} onPress={reset} />
            </CusCard>

            <LabelPicker
              label={t("family.add.labelTitle")}
              placeholder={t("family.add.labelPlaceholder")}
              value={label}
              onChange={setLabel}
              suggestions={VIEWER_RELATIONS}
            />

            <View className="flex-row gap-3 rounded-xl bg-primary-soft p-4">
              <Octicons name="shield-check" size={18} color={primary} />
              <CusText variant="caption" className="flex-1">
                {t("family.add.consent", { label: label.trim() || fullName(found) })}
              </CusText>
            </View>

            <CusButton
              title={t("family.add.submit")}
              loading={sending}
              disabled={!label.trim()}
              onPress={() => void submit()}
            />
          </>
        )}
      </CusKeyboardScrollView>
    </View>
  );
}
