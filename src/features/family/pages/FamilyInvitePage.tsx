import Octicons from "@expo/vector-icons/Octicons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { ActivityIndicator, View } from "react-native";

import { CusAvatar, CusButton, CusKeyboardScrollView, CusPageHeader, CusText } from "@/components/ui";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";
import { useTabBarSpace } from "@/widgets/app-tabs/AppTabs";

import { acceptInvite, declineInvite } from "../api/family-store";
import { LabelPicker } from "../components/label-picker";
import { OWNER_RELATIONS } from "../constants/relations";
import { useFamily } from "../hooks/use-family";
import { formatPhone } from "../lib/phone";

// Kiruvchi taklif (/profile/family/invite/[id]): bildirishnoma yoki Oila sahifasidan ochiladi. Qabul qiluvchi
// qarindoshni o'zi uchun nomlaydi ("Otam"). Qabul qilingach History ochiladi: tepada shu odam tanlangan bo'ladi.
export function FamilyInvitePage({ id }: { id: string }) {
  const t = useT();
  const router = useRouter();
  const tabBarSpace = useTabBarSpace();
  const primary = useThemeColor("primary", "#1E6FEB");
  const { loaded, invites } = useFamily();
  const [label, setLabel] = useState("");
  const [busy, setBusy] = useState<"accept" | "decline" | null>(null);
  const entry = invites.find((e) => e.link.id === id);

  const leave = () => {
    if (router.canGoBack()) router.back();
    else router.replace("/profile/family");
  };

  const accept = async () => {
    if (!label.trim()) return;
    setBusy("accept");
    await acceptInvite(id, label);
    leave();
    router.navigate("/history");
  };

  const decline = async () => {
    setBusy("decline");
    await declineInvite(id);
    leave();
  };

  return (
    <View className="flex-1 bg-background">
      <CusPageHeader title={t("family.invite.title")} fallbackHref="/profile/family" />

      {!loaded || (busy && !entry) ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      ) : !entry ? (
        <View className="flex-1 items-center justify-center gap-4 p-6">
          <CusText tone="muted" className="text-center">
            {t("family.invite.gone")}
          </CusText>
          <CusButton variant="outline" title={t("family.invite.back")} onPress={() => router.replace("/profile/family")} />
        </View>
      ) : (
        <CusKeyboardScrollView
          containerClassName="flex-1"
          contentContainerClassName="gap-5 p-4"
          contentContainerStyle={{ paddingBottom: tabBarSpace }}
          keyboardShouldPersistTaps="handled"
        >
          <View className="items-center gap-2 pt-2">
            <CusAvatar name={entry.name} size="lg" />
            <CusText variant="heading" className="text-center">
              {entry.name}
            </CusText>
            <CusText variant="caption" tone="muted">
              {formatPhone(entry.user.phone)}
            </CusText>
          </View>

          <View className="gap-2 rounded-xl bg-primary-soft p-4">
            <View className="flex-row gap-3">
              <Octicons name="people" size={18} color={primary} />
              <CusText className="flex-1 font-semibold">{t("family.invite.text", { name: entry.name })}</CusText>
            </View>
            <CusText variant="caption" tone="muted" className="pl-8">
              {t("family.invite.calledYou", { label: entry.link.theirLabel ?? "" })}
            </CusText>
          </View>

          <LabelPicker
            label={t("family.invite.labelTitle")}
            placeholder={t("family.invite.labelPlaceholder")}
            value={label}
            onChange={setLabel}
            suggestions={OWNER_RELATIONS}
          />

          <CusText variant="caption" tone="muted">
            {t("family.invite.hint", { label: label.trim() || entry.name })}
          </CusText>

          <View className="gap-3">
            <CusButton
              title={t("family.invite.accept")}
              loading={busy === "accept"}
              disabled={!label.trim() || busy !== null}
              onPress={() => void accept()}
            />
            <CusButton
              variant="outline"
              title={t("family.invite.decline")}
              loading={busy === "decline"}
              disabled={busy !== null}
              onPress={() => void decline()}
            />
          </View>
        </CusKeyboardScrollView>
      )}
    </View>
  );
}
