import Octicons from "@expo/vector-icons/Octicons";
import { useRouter } from "expo-router";
import { type ComponentProps, type ReactNode, useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";

import {
  CusAvatar,
  CusBadge,
  CusBottomSheet,
  CusButton,
  CusCard,
  CusDivider,
  CusEmptyState,
  CusListItem,
  CusMenuTabs,
  CusPageHeader,
  CusScrollView,
  CusText,
} from "@/components/ui";
import type { TranslationKey } from "@/shared/i18n/translations";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";
import { useTabBarSpace } from "@/widgets/app-tabs/AppTabs";

import { type LinkStatus, nextIncomingUser, removeLink, selectPerson, simulateIncomingInvite } from "./api/family-store";
import { type FamilyEntry, useFamily } from "./hooks/use-family";
import { formatPhone } from "./lib/phone";

const STATUS: Record<LinkStatus, { label: TranslationKey; tone: "warning" | "success" | "danger" }> = {
  pending: { label: "family.status.pending", tone: "warning" },
  accepted: { label: "family.status.accepted", tone: "success" },
  declined: { label: "family.status.declined", tone: "danger" },
};

type TabKey = "watching" | "sharing";

// Profil → Oila (/profile/family), ikki tab (Rejam kabi CusMenuTabs):
//  1. "Kuzatyapman" (standart) — yangi takliflar (kimdir menga o'z ma'lumotini ulashdi; tab yonida soni), qabul
//     qilinganlar (o'lchovlari History tepasida) va sinov (mock): server yo'qligi uchun kiruvchi taklifni taqlid qilish.
//  2. "Ko'radiganlar" — men ruxsat berganlar (holati bilan) + "Ruxsat berish".
// gender — sinov taklifidagi "Katta o'g'lim"/"Katta qizim" uchun (route profil'dan beradi).
export function FeatureFamily({ gender }: { gender: "male" | "female" }) {
  const t = useT();
  const router = useRouter();
  const tabBarSpace = useTabBarSpace();
  const muted = useThemeColor("muted", "#6B7385");
  const { loaded, invites, watching, sharing } = useFamily();
  const [tab, setTab] = useState<TabKey>("watching");
  const [menu, setMenu] = useState<FamilyEntry | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const openMenu = (entry: FamilyEntry) => {
    setMenu(entry);
    setMenuOpen(true);
  };
  const closeMenu = () => setMenuOpen(false);

  const openHistory = (userId: string) => {
    selectPerson(userId);
    router.navigate("/history");
  };

  const chevron = <Octicons name="chevron-right" size={18} color={muted} />;

  return (
    <View className="flex-1 bg-background">
      <CusPageHeader title={t("family.title")} fallbackHref="/profile" />

      {!loaded ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator />
        </View>
      ) : (
        <>
          <CusMenuTabs
            tabs={[
              {
                label: `${t("family.tab.watching")} (${watching.length})`,
                value: "watching",
                badge: invites.length,
              },
              { label: `${t("family.tab.sharing")} (${sharing.length})`, value: "sharing" },
            ]}
            value={tab}
            onChange={(v) => setTab(v as TabKey)}
          />

          <CusScrollView
            className="flex-1"
            contentContainerClassName="gap-5 p-4"
            contentContainerStyle={{ paddingBottom: tabBarSpace }}
          >
            {tab === "watching" ? (
              <>
                <CusText tone="muted">{t("family.tab.watching.intro")}</CusText>

                {/* Yangi takliflar shu tabda: qabul qilinsa, o'sha odam "Kuzatyapman" ro'yxatiga tushadi */}
                {invites.length > 0 ? (
                  <Section title={t("family.section.invites")} icon="bell">
                    {invites.map((e) => (
                      <CusCard key={e.link.id} className="flex-row items-center gap-3 border-primary">
                        <CusAvatar name={e.name} />
                        <View className="flex-1">
                          <CusText className="font-semibold" numberOfLines={1}>
                            {e.name}
                          </CusText>
                          <CusText variant="caption" tone="muted" numberOfLines={2}>
                            {t("family.invite.calledYou", { label: e.link.theirLabel ?? "" })}
                          </CusText>
                        </View>
                        <CusButton
                          size="sm"
                          title={t("family.invite.open")}
                          onPress={() => router.push({ pathname: "/profile/family/invite/[id]", params: { id: e.link.id } })}
                        />
                      </CusCard>
                    ))}
                  </Section>
                ) : null}

                {watching.length === 0 ? (
                  <CusCard>
                    <CusEmptyState
                      title={t("family.section.watching.empty")}
                      description={t("family.watching.emptyHint")}
                    />
                  </CusCard>
                ) : (
                  <CusCard className="p-0">
                    {watching.map((e, i) => (
                      <View key={e.link.id}>
                        {i > 0 ? <CusDivider /> : null}
                        <CusListItem
                          title={e.link.myLabel}
                          subtitle={e.name}
                          left={<CusAvatar name={e.name} size="sm" />}
                          right={chevron}
                          onPress={() => openMenu(e)}
                        />
                      </View>
                    ))}
                  </CusCard>
                )}

                {/* Kiruvchi taklifni sinash: shu tabga tegishli */}
                <MockCard gender={gender} />
              </>
            ) : (
              <>
                <CusText tone="muted">{t("family.tab.sharing.intro")}</CusText>

                {sharing.length === 0 ? (
                  <CusCard>
                    <CusEmptyState
                      title={t("family.section.sharing.empty")}
                      description={t("family.sharing.emptyHint")}
                    />
                  </CusCard>
                ) : (
                  <CusCard className="p-0">
                    {sharing.map((e, i) => (
                      <View key={e.link.id}>
                        {i > 0 ? <CusDivider /> : null}
                        <CusListItem
                          title={e.link.myLabel}
                          subtitle={e.name}
                          left={<CusAvatar name={e.name} size="sm" />}
                          right={<CusBadge label={t(STATUS[e.link.status].label)} tone={STATUS[e.link.status].tone} />}
                          onPress={() => openMenu(e)}
                        />
                      </View>
                    ))}
                  </CusCard>
                )}
                <CusButton title={t("family.add")} onPress={() => router.push("/profile/family/add")} />
              </>
            )}
          </CusScrollView>
        </>
      )}

      <CusBottomSheet visible={menuOpen} onClose={closeMenu} title={menu?.link.myLabel}>
        {menu ? (
          <EntryMenu
            entry={menu}
            onOpenHistory={() => {
              closeMenu();
              openHistory(menu.user.id);
            }}
            onRemove={() => {
              closeMenu();
              void removeLink(menu.link.id);
            }}
          />
        ) : null}
      </CusBottomSheet>
    </View>
  );
}

function Section({
  title,
  icon,
  children,
}: {
  title: string;
  icon: ComponentProps<typeof Octicons>["name"];
  children: ReactNode;
}) {
  const muted = useThemeColor("muted", "#6B7385");
  return (
    <View className="gap-2">
      <View className="flex-row items-center gap-2 px-1">
        <Octicons name={icon} size={14} color={muted} />
        <CusText variant="caption" tone="muted" className="font-semibold uppercase">
          {title}
        </CusText>
      </View>
      {children}
    </View>
  );
}

/** Bog'lanish bosilganda: kim ekani va amallar (History'da ko'rish, ruxsatni bekor qilish). */
function EntryMenu({
  entry,
  onOpenHistory,
  onRemove,
}: {
  entry: FamilyEntry;
  onOpenHistory: () => void;
  onRemove: () => void;
}) {
  const t = useT();
  const { link } = entry;
  const watching = link.direction === "in";
  const removeLabel: TranslationKey = watching
    ? "family.action.stopWatching"
    : link.status === "declined"
      ? "family.action.remove"
      : "family.action.revoke";

  return (
    <View className="gap-4">
      <View className="flex-row items-center gap-3">
        <CusAvatar name={entry.name} />
        <View className="flex-1">
          <CusText className="font-semibold">{entry.name}</CusText>
          <CusText variant="caption" tone="muted">
            {formatPhone(entry.user.phone)}
          </CusText>
        </View>
        {watching ? null : <CusBadge label={t(STATUS[link.status].label)} tone={STATUS[link.status].tone} />}
      </View>

      {watching ? (
        <CusText variant="caption" tone="muted">
          {t("family.invite.calledYou", { label: link.theirLabel ?? "" })}
        </CusText>
      ) : null}

      {watching ? <CusButton title={t("family.action.openHistory")} onPress={onOpenHistory} /> : null}
      <Pressable
        accessibilityRole="button"
        onPress={onRemove}
        className="h-12 items-center justify-center rounded-xl border border-border active:bg-danger-soft"
      >
        <CusText tone="danger" className="font-semibold">
          {t(removeLabel)}
        </CusText>
      </Pressable>
    </View>
  );
}

/** Server yo'q: kiruvchi taklifni shu tugma bilan sinab ko'riladi (bir necha soniyadan keyin bildirishnoma). */
function MockCard({ gender }: { gender: "male" | "female" }) {
  const t = useT();
  const [sent, setSent] = useState(false);
  const next = nextIncomingUser();

  return (
    <View className="gap-3 rounded-xl border border-dashed border-border p-4">
      <CusText className="font-semibold">{t("family.mock.title")}</CusText>
      <CusText variant="caption" tone="muted">
        {t("family.mock.text")}
      </CusText>
      {sent ? (
        <CusText variant="caption" tone="primary">
          {t("family.mock.simulated")}
        </CusText>
      ) : null}
      <CusButton
        variant="outline"
        title={next ? t("family.mock.simulate") : t("family.mock.noneLeft")}
        disabled={!next}
        onPress={() => {
          void simulateIncomingInvite(gender).then((ok) => {
            setSent(ok);
            if (ok) setTimeout(() => setSent(false), 3_000);
          });
        }}
      />
    </View>
  );
}
