import { Fragment, type ReactNode, useEffect, useSyncExternalStore } from "react";
import { ActivityIndicator, View } from "react-native";

import { CusButton, CusCard, CusDivider, CusPageHeader, CusScrollView, CusSwitch, CusText } from "@/components/ui";
import { getRoutines, subscribeRoutines } from "@/features/myplan/api/routines";
import { useT } from "@/shared/i18n/use-t";
import { uiPlatform, watchDemo } from "@/shared/watch/demo";
import {
  APP_KEYS,
  ensureNotifySwitchesRead,
  notifyAccessNeeded,
  type NotifyKey,
  type NotifySwitches,
  openNotifyAccessSettings,
  OTHER_KEY,
  PHONE_KEYS,
  readNotifySwitches,
  setNotifySwitch,
  useNotifyAccess,
  useNotifySwitches,
} from "@/shared/watch/notify-switches";
import { useWatchConnection } from "@/shared/watch/watch-connection";
import { useTabBarSpace } from "@/widgets/app-tabs/AppTabs";

import { notifyLabel } from "./lib/notify-label";

// "Soat" → "Bildirishnomalar": soatdagi bildirishnoma kalitlari. Ro'yxatda faqat soat qo'llaydigan turlar chiqadi (soatdan
// o'qiladi). Ilovalardan faqat Telegram va Instagram tanlanadi (birinchi ulanishda o'chiq); qolganlari soatda doim o'chiq va
// bu yerda ko'rinmaydi (hooks/use-notify-defaults.ts).
//  - iPhone: bildirishnomalarni soatga iPhone o'zi uzatadi, soat esa faqat yoqiq turlarni ko'rsatadi. Qo'ng'iroq, SMS,
//    ilovalar va "Boshqa ilovalar".
//  - Android: telefon hech narsa uzatmaydi — Telegram va Instagram'nikini ilova o'zi yuboradi ("Bildirishnomalarga kirish"
//    ruxsati bilan, WatchNotifyListener.kt). Shuning uchun faqat shu ikki ilova va ruxsat kartasi.
export function FeatureWatchNotifications() {
  const t = useT();
  const { status } = useWatchConnection();
  // Soatsiz dev (web): namuna ma'lumot bilan (notify-switches.ts → DEMO_STATES).
  const connected = status === "ready" || watchDemo();
  const s = useNotifySwitches();
  const access = useNotifyAccess();
  const tabBarSpace = useTabBarSpace();
  // Soatsiz dev web'da `?platform=android` bilan Android ko'rinishi (demo.ts).
  const android = uiPlatform() === "android";
  const routines = useSyncExternalStore(subscribeRoutines, getRoutines, getRoutines);
  const routinesOn = routines.some((r) => r.enabled);

  useEffect(() => {
    if (connected) ensureNotifySwitchesRead();
  }, [connected]);

  const shown = (k: NotifyKey) => s.states[k] !== undefined && s.states[k] !== "unsupported";
  const phone = PHONE_KEYS.filter(shown);
  const apps = APP_KEYS.filter(shown);
  const other = shown(OTHER_KEY);
  const nothing = s.read && phone.length === 0 && apps.length === 0 && !other;

  // Android: ruxsatsiz ilova yoqilsa, ruxsat oynasi ham ochiladi (busiz bildirishnoma soatga bormaydi).
  const toggle = (key: NotifyKey, on: boolean) => {
    void setNotifySwitch(key, on);
    if (on && !access && (APP_KEYS as readonly string[]).includes(key)) openNotifyAccessSettings();
  };

  const row = (key: NotifyKey, desc?: string) => (
    <SwitchRow key={key} name={notifyLabel(key, t)} desc={desc} item={key} s={s} connected={connected} onToggle={toggle} />
  );

  return (
    <View className="flex-1 bg-background">
      <CusPageHeader title={t("watchNotify.title")} fallbackHref="/watch" />

      <CusScrollView contentContainerClassName="gap-4 p-4" contentContainerStyle={{ paddingBottom: tabBarSpace }}>
        <CusText tone="muted">{t(android ? "watchNotify.introAndroid" : "watchNotify.intro")}</CusText>

        {/* Android: Telegram va Instagram'ni soatga uzatish uchun telefon ruxsati */}
        {notifyAccessNeeded() && !access ? (
          <CusCard className="gap-3">
            <CusText variant="heading">{t("watchNotify.access.title")}</CusText>
            <CusText tone="muted">{t("watchNotify.access.desc")}</CusText>
            <CusButton title={t("watchNotify.access.action")} onPress={() => openNotifyAccessSettings()} />
            <CusText variant="caption" tone="muted">
              {t("watchNotify.access.restricted")}
            </CusText>
          </CusCard>
        ) : null}

        {!connected ? (
          <CusCard>
            <CusText tone="muted">{t("watchNotify.notConnected")}</CusText>
          </CusCard>
        ) : (
          <>
            {s.reading ? (
              <View className="flex-row items-center gap-2">
                <ActivityIndicator />
                <CusText tone="muted">{t("watchNotify.reading")}</CusText>
              </View>
            ) : s.readFailed || nothing ? (
              <CusCard className="gap-3">
                <CusText>{t(nothing ? "watchNotify.empty" : "watchNotify.readFailed")}</CusText>
                <CusButton
                  title={t("common.reread")}
                  variant="outline"
                  size="sm"
                  onPress={() => void readNotifySwitches()}
                />
              </CusCard>
            ) : null}

            {phone.length > 0 ? <Section title={t("watchNotify.section.phone")}>{phone.map((k) => row(k))}</Section> : null}

            {apps.length > 0 ? (
              <Section title={t("watchNotify.section.apps")} desc={t("watchNotify.section.apps.desc")}>
                {apps.map((k) => row(k))}
              </Section>
            ) : null}

            {other ? (
              <Section
                title={t("watchNotify.section.other")}
                footer={routinesOn ? t("watchNotify.other.routines") : undefined}
              >
                {[row(OTHER_KEY, t("watchNotify.other.desc"))]}
              </Section>
            ) : null}
          </>
        )}

        <CusText variant="caption" tone="muted">
          {t(android ? "watchNotify.androidNote" : "watchNotify.iphoneNote")}
        </CusText>
      </CusScrollView>
    </View>
  );
}

type SectionProps = { title: string; desc?: string; footer?: string; children: ReactNode[] };

/** Sarlavha, kartadagi qatorlar (orasida chiziq) va ostida ogohlantirish. */
function Section({ title, desc, footer, children }: SectionProps) {
  return (
    <View className="gap-2">
      <CusText variant="caption" tone="muted" className="font-semibold uppercase">
        {title}
      </CusText>
      {desc ? (
        <CusText variant="caption" tone="muted">
          {desc}
        </CusText>
      ) : null}
      <CusCard className="py-1">
        {children.map((child, i) => (
          <Fragment key={i}>
            {i > 0 ? <CusDivider /> : null}
            {child}
          </Fragment>
        ))}
      </CusCard>
      {footer ? (
        <CusText variant="caption" tone="warning">
          {footer}
        </CusText>
      ) : null}
    </View>
  );
}

type RowProps = {
  name: string;
  desc?: string;
  item: NotifyKey;
  s: NotifySwitches;
  connected: boolean;
  onToggle: (key: NotifyKey, on: boolean) => void;
};

function SwitchRow({ name, desc, item, s, connected, onToggle }: RowProps) {
  const t = useT();
  const pending = s.pending[item];
  // Javob kutilayotganda tanlangan qiymat, keyin soatdagisi.
  const value = pending ?? s.states[item] === "on";
  return (
    <View className="gap-1 py-2">
      <View className="flex-row items-center gap-3">
        <View className="flex-1 gap-0.5">
          <CusText className="font-semibold">{name}</CusText>
          {desc ? (
            <CusText variant="caption" tone="muted">
              {desc}
            </CusText>
          ) : null}
        </View>
        <CusSwitch
          value={value}
          onValueChange={(v) => onToggle(item, v)}
          disabled={!connected || pending !== undefined}
        />
      </View>
      {s.failed[item] ? (
        <CusText variant="caption" tone="danger">
          {t("watchNotify.failed")}
        </CusText>
      ) : s.states[item] === "unknown" && pending === undefined ? (
        <CusText variant="caption" tone="muted">
          {t("watchNotify.unknown")}
        </CusText>
      ) : null}
    </View>
  );
}
