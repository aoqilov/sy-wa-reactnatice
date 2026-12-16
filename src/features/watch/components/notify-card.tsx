import FontAwesome6 from "@expo/vector-icons/FontAwesome6";
import Octicons from "@expo/vector-icons/Octicons";
import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Linking, Platform, View } from "react-native";

import { CusButton, CusCard, CusSwitch, CusText } from "@/components/ui";
import type { TranslationKey } from "@/shared/i18n/translations";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";
import { setCallForwarding, useCallForward } from "@/shared/watch/call-forward";
import { uiPlatform, watchDemo } from "@/shared/watch/demo";
import {
  type NotifyKey,
  type NotifyState,
  notifySwitchesSupported,
  openNotifyAccessSettings,
  readNotifySwitches,
  setNotifySwitch,
  useNotifyAccess,
  useNotifySwitches,
} from "@/shared/watch/notify-switches";

import { useCallPairingNeeded } from "../hooks/use-call-pairing";
import { CallRingChoice } from "./call-ring-choice";

type Row = { icon: string; brand?: boolean; color: string } & ({ name: string } | { title: TranslationKey });

/** Qo'ng'iroqlar va uchta ilova (foydalanuvchi qarori, 2026-12-16). Ilova nomlari tarjima qilinmaydi. */
const ROWS = {
  call: { icon: "phone", color: "#1DB954", title: "watchNotify.app.call" },
  telegram: { icon: "telegram", brand: true, color: "#229ED9", name: "Telegram" },
  whatsapp: { icon: "whatsapp", brand: true, color: "#25D366", name: "WhatsApp" },
  instagram: { icon: "instagram", brand: true, color: "#E1306C", name: "Instagram" },
} satisfies Partial<Record<NotifyKey, Row>>;

type CardKey = keyof typeof ROWS;
const CARD_KEYS: readonly CardKey[] = Object.keys(ROWS) as CardKey[];

function AppIcon({ row, muted }: { row: Row; muted: boolean }) {
  return (
    <View
      className={`h-8 w-8 items-center justify-center rounded-full ${muted ? "opacity-40" : ""}`}
      style={{ backgroundColor: row.color }}
    >
      <FontAwesome6 name={row.icon} size={15} color="#FFFFFF" {...(row.brand ? { brand: true } : { solid: true })} />
    </View>
  );
}

/**
 * "Qo'ng'iroqlar" qatori. iPhone qo'ng'iroqni soatga o'zi uzatadi: oddiy kalit. Android'da uzatishni ilova bajaradi: avval
 * telefon ruxsati so'raladi va uzatish yoqiladi (native'da saqlanadi), keyin soatdagi "Phone" kaliti yoziladi. Soat orqali
 * gaplashish (audio aloqa) ikkalasida ham shu kalitga ergashadi: uni native moslaydi, musiqa doim telefonda.
 */
function useCallRow(watchState: NotifyState | undefined) {
  const t = useT();
  const { status, refresh, available } = useCallForward();
  const [busy, setBusy] = useState(false);
  const onWatch = watchState === "on" || watchState === "off";

  if (!available) {
    return {
      shown: onWatch,
      value: watchState === "on",
      busy: false,
      notes: [] as string[],
      limited: false,
      toggle: (on: boolean) => void setNotifySwitch("call", on),
    };
  }

  const toggle = async (on: boolean) => {
    setBusy(true);
    const result = await setCallForwarding(on);
    if (result.ok && onWatch) await setNotifySwitch("call", on);
    setBusy(false);
    refresh();
    if (result.ok) return;
    if (result.reason === "blocked") {
      Alert.alert(t("watchInfo.calls.title"), t("watchInfo.calls.blocked"), [
        { text: t("watchConnect.cancel"), style: "cancel" },
        { text: t("watchInfo.calls.openSettings"), onPress: () => void Linking.openSettings() },
      ]);
    } else if (result.reason === "denied") {
      Alert.alert(t("watchInfo.calls.title"), t("watchInfo.calls.denied"));
    }
  };

  // Yoqiq, lekin ba'zi ixtiyoriy ruxsatlar yo'q: nimasi ishlamasligini aytamiz.
  const value = status.enabled && watchState !== "off";
  const limits: string[] = [];
  if (value) {
    if (!status.phoneState) limits.push(t("watchInfo.calls.limit.phoneState"));
    if (!status.callLog) limits.push(t("watchInfo.calls.limit.callLog"));
    if (!status.contacts) limits.push(t("watchInfo.calls.limit.contacts"));
    if (!status.answerCalls) limits.push(t("watchInfo.calls.limit.answer"));
  }
  return {
    shown: true,
    value,
    busy,
    notes: limits.length > 0 ? limits : value ? [t("watchInfo.calls.note")] : [],
    limited: limits.length > 0,
    toggle: (on: boolean) => void toggle(on),
  };
}

function Rows({ connected }: { connected: boolean }) {
  const t = useT();
  const { states, pending, failed } = useNotifySwitches();
  const call = useCallRow(states.call);
  const pairing = useCallPairingNeeded(connected && call.value);
  const [readFailed, setReadFailed] = useState(false);
  const known = CARD_KEYS.some((key) => states[key] === "on" || states[key] === "off");
  // iOS kalitlarni birma-bir o'qiydi: qatorlar kelishi bilan ko'rinadi, "Soat qo'llamaydi" esa faqat o'qish tugagach.
  const [readDone, setReadDone] = useState(false);

  // Sahifa har ochilganda (va soat har ulanganda) qayta o'qiladi: kalit soatning o'zida o'zgartirilgan bo'lishi mumkin.
  useEffect(() => {
    if (!connected || readFailed) return;
    let active = true;
    void readNotifySwitches(CARD_KEYS).then((ok) => {
      if (!active) return;
      if (ok) setReadDone(true);
      else setReadFailed(true);
    });
    return () => {
      active = false;
    };
  }, [connected, readFailed]);

  if (connected && !known) {
    if (readFailed) {
      return (
        <View className="gap-1">
          <CusText variant="caption" tone="danger">
            {t("watchHealth.readFailed")}
          </CusText>
          <CusText variant="caption" tone="primary" accessibilityRole="button" onPress={() => setReadFailed(false)}>
            {t("watchHealth.retry")}
          </CusText>
        </View>
      );
    }
    if (!readDone) return <ActivityIndicator />;
    return (
      <CusText variant="caption" tone="warning">
        {t("watchHealth.none")}
      </CusText>
    );
  }

  // Soat qo'llamaydigan (yoki javob bermagan) ilovalar ko'rsatilmaydi.
  const shown = connected
    ? CARD_KEYS.filter((key) => (key === "call" ? call.shown : states[key] === "on" || states[key] === "off"))
    : CARD_KEYS;

  return (
    <View>
      {shown.map((key, i) => {
        const row: Row = ROWS[key];
        const isCall = key === "call";
        const busy = pending[key] !== undefined || (isCall && call.busy);
        const value = pending[key] ?? (isCall ? call.value : states[key] === "on");
        return (
          <View key={key} className={i > 0 ? "border-t border-border" : ""}>
            <View className="min-h-14 flex-row items-center gap-3 py-2">
              <AppIcon row={row} muted={!connected} />
              <View className="flex-1 gap-0.5">
                <CusText className="font-semibold">{"title" in row ? t(row.title) : row.name}</CusText>
                {isCall ? (
                  <CusText variant="caption" tone="muted">
                    {t("watchNotify.app.call.desc")}
                  </CusText>
                ) : null}
                {failed[key] ? (
                  <CusText variant="caption" tone="danger">
                    {t("watchNotify.failed")}
                  </CusText>
                ) : null}
              </View>
              {busy ? <ActivityIndicator /> : null}
              <CusSwitch
                value={value}
                onValueChange={(on) => (isCall ? call.toggle(on) : void setNotifySwitch(key, on))}
                disabled={!connected || busy}
              />
            </View>
            {isCall && connected && value ? <CallRingChoice /> : null}
            {isCall && pairing ? (
              <View className="gap-1 pb-3 pl-11">
                <CusText variant="caption" tone="warning">
                  {t("watchInfo.btAudio.pairHint")}
                </CusText>
                {Platform.OS === "android" ? (
                  <CusText
                    variant="caption"
                    tone="primary"
                    accessibilityRole="button"
                    onPress={() =>
                      void Linking.sendIntent("android.settings.BLUETOOTH_SETTINGS").catch(() => Linking.openSettings())
                    }
                  >
                    {t("watchInfo.btAudio.openBluetooth")}
                  </CusText>
                ) : null}
              </View>
            ) : null}
            {isCall && connected && call.notes.length > 0 ? (
              <View className="gap-1 pb-3 pl-11">
                {call.notes.map((line) => (
                  <CusText key={line} variant="caption" tone={call.limited ? "warning" : "muted"}>
                    {line}
                  </CusText>
                ))}
                {call.limited ? (
                  <CusText
                    variant="caption"
                    tone="primary"
                    accessibilityRole="button"
                    onPress={() => void Linking.openSettings()}
                  >
                    {t("watchInfo.calls.openSettings")}
                  </CusText>
                ) : null}
              </View>
            ) : null}
          </View>
        );
      })}
    </View>
  );
}

// "Soat" sahifasi: qo'ng'iroq, Telegram, WhatsApp va Instagram xabarlari soatda ko'rinsinmi, Android va iPhone'da bir xil.
// Xabarni soatga iPhone'da telefonning o'zi, Android'da ilova uzatadi (notify-switches.ts): buning uchun Android'da bir marta
// ruxsat so'raladi.
export function NotifyCard({ connected }: { connected: boolean }) {
  const t = useT();
  const primary = useThemeColor("primary", "#1E6FEB");
  const access = useNotifyAccess();

  if (!notifySwitchesSupported()) return null;
  const on = connected || watchDemo();

  return (
    <CusCard className="gap-3">
      <View className="flex-row items-center gap-3">
        <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary-soft">
          <Octicons name="bell" size={20} color={primary} />
        </View>
        <CusText variant="heading" className="flex-1">
          {t("watchNotify.title")}
        </CusText>
      </View>
      <CusText tone="muted">{t("watchNotify.desc")}</CusText>
      {access ? null : (
        <View className="gap-3 rounded-xl bg-warning-soft p-3">
          <CusText tone="warning">{t("watchNotify.access.desc")}</CusText>
          <CusButton title={t("watchNotify.access.action")} size="sm" onPress={openNotifyAccessSettings} />
          <CusText variant="caption" tone="muted">
            {t("watchNotify.access.restricted")}
          </CusText>
        </View>
      )}
      {on ? null : (
        <CusText variant="caption" tone="warning">
          {t("watchHealth.notConnected")}
        </CusText>
      )}
      {/* key: har ulanishda yangidan ochiladi va o'qiladi */}
      <Rows key={on ? "connected" : "idle"} connected={on} />
      <CusText variant="caption" tone="muted">
        {t(uiPlatform() === "ios" ? "watchNotify.iphoneNote" : "watchNotify.androidNote")}
      </CusText>
    </CusCard>
  );
}
