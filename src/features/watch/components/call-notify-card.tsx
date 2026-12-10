import Octicons from "@expo/vector-icons/Octicons";
import { useEffect, useRef, useState } from "react";
import { Platform, View } from "react-native";

import { CusCard, CusSwitch, CusText } from "@/components/ui";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";

import watchModule, { type WatchEvent } from "../../../../modules/veepoo-watch";

/** Soat javobni 4 s da beradi (native), shundan keyin tugma qayta ochiladi. */
const SET_TIMEOUT_MS = 6_000;

const available = () => Platform.OS === "ios" && typeof watchModule?.setCallNotifications === "function";

// "Soat" sahifasi, faqat iOS: telefonga kelgan qo'ng'iroqni soatda ko'rsatish. Android'dagi CallForwardCard (ilova
// qo'ng'iroqni o'zi soatga uzatadi) iOS'da imkonsiz: qo'ng'iroqni iPhone soatga o'zi (ANCS) uzatadi, ilova esa
// soatdagi "qo'ng'iroq eslatmasi" kalitini yoqadi/o'chiradi (SDK veepooSDKSettingMessageType, VPSettingCall).
// Kalit holati soatdan o'qiladi ("socialSwitch" {phone}).
export function CallNotifyCard({ connected }: { connected: boolean }) {
  const t = useT();
  const primary = useThemeColor("primary", "#1E6FEB");
  const [on, setOn] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  /** Yuborilgan qiymat: javob kelmasa yoki soat rad etsa shundan oldingisiga qaytiladi. */
  const pending = useRef<boolean | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    const watch = watchModule;
    if (!available() || !connected || !watch) return;
    const sub = watch.addListener("event", (e: WatchEvent) => {
      if (e.type !== "socialSwitch" || typeof e.phone !== "string") return;
      const wanted = pending.current;
      pending.current = null;
      clearTimeout(timer.current);
      setBusy(false);
      if (e.phone === "SUPPORT_OPEN" || e.phone === "SUPPORT_CLOSE") {
        setOn(e.phone === "SUPPORT_OPEN");
        setFailed(wanted !== null && wanted !== (e.phone === "SUPPORT_OPEN"));
      } else if (wanted !== null) {
        // Soat javob bermadi yoki xato: kalit avvalgi holatiga qaytadi.
        setOn(!wanted);
        setFailed(true);
      }
    });
    try {
      watch.readNotificationSwitches();
    } catch {
      // eski build: kalit o'qilmaydi, karta o'chiq holatda turadi
    }
    return () => {
      sub.remove();
      clearTimeout(timer.current);
    };
  }, [connected]);

  if (!available()) return null;

  const toggle = (v: boolean) => {
    const watch = watchModule;
    if (!watch) return;
    setFailed(false);
    setBusy(true);
    setOn(v);
    pending.current = v;
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (pending.current === null) return;
      pending.current = null;
      setBusy(false);
      setOn(!v);
      setFailed(true);
    }, SET_TIMEOUT_MS);
    try {
      watch.setCallNotifications(v);
    } catch {
      clearTimeout(timer.current);
      pending.current = null;
      setBusy(false);
      setOn(!v);
      setFailed(true);
    }
  };

  return (
    <CusCard className="gap-3">
      <View className="flex-row items-center gap-3">
        <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary-soft">
          <Octicons name="device-mobile" size={20} color={primary} />
        </View>
        <CusText variant="heading" className="flex-1">
          {t("watchInfo.calls.title")}
        </CusText>
        <CusSwitch value={on} onValueChange={toggle} disabled={busy || !connected} />
      </View>
      <CusText tone="muted">{t("watchInfo.callsIos.desc")}</CusText>

      {!connected ? (
        <CusText variant="caption" tone="warning">
          {t("watchInfo.callsIos.notConnected")}
        </CusText>
      ) : null}
      {failed ? (
        <CusText variant="caption" tone="danger">
          {t("watchInfo.callsIos.failed")}
        </CusText>
      ) : null}

      <CusText variant="caption" tone="muted">
        {t("watchInfo.callsIos.note")}
      </CusText>
    </CusCard>
  );
}
