import Octicons from "@expo/vector-icons/Octicons";
import { useCallback, useEffect, useRef, useState } from "react";
import { Linking, Platform, View } from "react-native";

import { CusCard, CusSwitch, CusText } from "@/components/ui";
import type { TranslationKey } from "@/shared/i18n/translations";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";

import watchModule, { type WatchEvent } from "../../../../modules/veepoo-watch";

/** Soat javobi odatda 1 s ichida keladi; kelmasa kalit avvalgi holatiga qaytadi. */
const SET_TIMEOUT_MS = 6_000;
/** Holatni o'qishga javob shu vaqtda kelmasa, kartada "o'qilmadi" va "Qayta o'qish" chiqadi. */
const READ_TIMEOUT_MS = 8_000;

type BtStatus = "CONNECTED" | "DISCONNECTED" | "BROADCASTING";
type BtState = { call: boolean; media: boolean; status: BtStatus | null };
type Wanted = { call: boolean; media: boolean };

const STATUS_LABEL: Record<BtStatus, TranslationKey> = {
  CONNECTED: "watchInfo.btAudio.status.connected",
  DISCONNECTED: "watchInfo.btAudio.status.disconnected",
  BROADCASTING: "watchInfo.btAudio.status.waiting",
};

const available = () => typeof watchModule?.readBtInfo === "function" && typeof watchModule.setBtSwitches === "function";

const asStatus = (v: unknown): BtStatus | null =>
  v === "CONNECTED" || v === "DISCONNECTED" || v === "BROADCASTING" ? v : null;

// "Soat" sahifasi: soatning klassik Bluetooth'i — soatdagi "Связь" bo'limidagi kalitlar ilovadan.
// "Qo'ng'iroqda soat orqali gaplashish" = "BT звонок", "Musiqa soat dinamigidan" = "Медиа-аудио", holat = "Подключено".
// Musiqa tanlovi native'da saqlanadi: o'chiq bo'lsa, soat har ulanganda o'chiriladi (2026-12-08: musiqa telefonda).
// Android — SDK (readBTInfo / setBTStatus), iOS — xom 0xBD kadrlar (BtAudioChannel.swift).
export function BtAudioCard({ connected }: { connected: boolean }) {
  const t = useT();
  const primary = useThemeColor("primary", "#1E6FEB");
  const [state, setState] = useState<BtState | null>(null);
  /** Soat "qo'llanmaydi" deb javob berdi (javob kadrida op 0). */
  const [unsupported, setUnsupported] = useState(false);
  /** Holat o'qilmadi: soat xato qaytardi yoki READ_TIMEOUT_MS ichida javob bermadi. */
  const [readFailed, setReadFailed] = useState(false);
  const [wanted, setWanted] = useState<Wanted | null>(null);
  const [failed, setFailed] = useState(false);
  /** Yuborilgan qiymat (hodisa tinglovchisi eskirgan holatni ko'rmasligi uchun ref'da ham). */
  const pending = useRef<Wanted | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const readTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  /** Soatdan holatni so'raydi; javob kelmasa "o'qilmadi" ko'rinadi (karta jimgina bo'sh turmasligi uchun). */
  const requestRead = useCallback(() => {
    clearTimeout(readTimer.current);
    readTimer.current = setTimeout(() => setReadFailed(true), READ_TIMEOUT_MS);
    try {
      watchModule?.readBtInfo?.();
    } catch {
      // javob kelmaydi: taymer "o'qilmadi" ni ko'rsatadi
    }
  }, []);

  useEffect(() => {
    const watch = watchModule;
    if (!available() || !connected || !watch) return;
    const settle = (ok: boolean) => {
      pending.current = null;
      clearTimeout(timer.current);
      setWanted(null);
      setFailed(!ok);
    };
    const sub = watch.addListener("event", (e: WatchEvent) => {
      if (e.type !== "btInfo") return;
      if (e.op === "unsupported") {
        clearTimeout(readTimer.current);
        setUnsupported(true);
        return;
      }
      if (e.op === "readFailed") {
        clearTimeout(readTimer.current);
        setReadFailed(true);
        return;
      }
      if (e.op === "setFailed") {
        if (pending.current) settle(false);
        return;
      }
      if (e.supported !== true) return;
      clearTimeout(readTimer.current);
      setReadFailed(false);
      const next: BtState = { call: e.btOpen === true, media: e.media === true, status: asStatus(e.status) };
      setState(next);
      const sent = pending.current;
      if (e.op === "set" && sent) settle(next.call === sent.call && (!sent.call || next.media === sent.media));
    });
    requestRead();
    return () => {
      sub.remove();
      clearTimeout(timer.current);
      clearTimeout(readTimer.current);
      pending.current = null;
      setWanted(null);
      // Uzilganda eski holat ("Ulangan") ko'rinib qolmasin: qayta ulanganda soatdan yangidan o'qiladi.
      setState(null);
      setUnsupported(false);
      setReadFailed(false);
    };
  }, [connected, requestRead]);

  if (!available()) return null;

  const send = (next: Wanted) => {
    const watch = watchModule;
    if (!watch?.setBtSwitches) return;
    setFailed(false);
    pending.current = next;
    setWanted(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (!pending.current) return;
      pending.current = null;
      setWanted(null);
      setFailed(true);
    }, SET_TIMEOUT_MS);
    try {
      watch.setBtSwitches(next.call, next.media);
    } catch {
      clearTimeout(timer.current);
      pending.current = null;
      setWanted(null);
      setFailed(true);
    }
  };

  // Javob kutilayotganda tanlangan qiymat ko'rinadi, keyin soatdan kelgani.
  const shown = wanted ?? state;
  const canSet = connected && state !== null && wanted === null;
  const call = shown?.call ?? false;
  const media = shown?.media ?? false;

  const statusText = !state
    ? null
    : !state.call
      ? t("watchInfo.btAudio.status.off")
      : state.status
        ? t(STATUS_LABEL[state.status])
        : null;
  const needsPairing = state !== null && state.call && state.status !== null && state.status !== "CONNECTED";

  return (
    <CusCard className="gap-3">
      <View className="flex-row items-center gap-3">
        <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary-soft">
          <Octicons name="unmute" size={20} color={primary} />
        </View>
        <CusText variant="heading" className="flex-1">
          {t("watchInfo.btAudio.title")}
        </CusText>
      </View>

      <View className="flex-row items-center gap-3">
        <View className="flex-1 gap-0.5">
          <CusText className="font-semibold">{t("watchInfo.btAudio.call")}</CusText>
          <CusText variant="caption" tone="muted">
            {t("watchInfo.btAudio.call.desc")}
          </CusText>
        </View>
        <CusSwitch value={call} onValueChange={(v) => send({ call: v, media })} disabled={!canSet} />
      </View>

      <View className="flex-row items-center gap-3">
        <View className="flex-1 gap-0.5">
          <CusText className="font-semibold">{t("watchInfo.btAudio.media")}</CusText>
          <CusText variant="caption" tone="muted">
            {t("watchInfo.btAudio.media.desc")}
          </CusText>
        </View>
        <CusSwitch value={call && media} onValueChange={(v) => send({ call, media: v })} disabled={!canSet || !call} />
      </View>

      {/* Holat hali yo'q: sababini ko'rsatamiz (avval karta bunday paytda butunlay yashirinardi) */}
      {connected && state === null ? (
        unsupported ? (
          <CusText variant="caption" tone="warning">
            {t("watchInfo.btAudio.unsupported")}
          </CusText>
        ) : readFailed ? (
          <View className="gap-1">
            <CusText variant="caption" tone="danger">
              {t("watchInfo.btAudio.readFailed")}
            </CusText>
            <CusText
              variant="caption"
              tone="primary"
              onPress={() => {
                setReadFailed(false);
                requestRead();
              }}
            >
              {t("watchInfo.btAudio.retry")}
            </CusText>
          </View>
        ) : (
          <CusText variant="caption" tone="muted">
            {t("watchInfo.btAudio.loading")}
          </CusText>
        )
      ) : null}

      {statusText ? (
        <View className="flex-row items-center justify-between gap-3">
          <CusText tone="muted" className="shrink">
            {t("watchInfo.btAudio.status")}
          </CusText>
          <CusText className="shrink-0 font-semibold" tone={state?.status === "CONNECTED" && state.call ? "success" : "muted"}>
            {statusText}
          </CusText>
        </View>
      ) : null}

      {needsPairing ? (
        <View className="gap-1">
          <CusText variant="caption" tone="warning">
            {t("watchInfo.btAudio.pairHint")}
          </CusText>
          {Platform.OS === "android" ? (
            <CusText
              variant="caption"
              tone="primary"
              onPress={() => void Linking.sendIntent("android.settings.BLUETOOTH_SETTINGS").catch(() => Linking.openSettings())}
            >
              {t("watchInfo.btAudio.openBluetooth")}
            </CusText>
          ) : null}
        </View>
      ) : null}

      {!connected ? (
        <CusText variant="caption" tone="warning">
          {t("watchInfo.btAudio.notConnected")}
        </CusText>
      ) : null}
      {failed ? (
        <CusText variant="caption" tone="danger">
          {t("watchInfo.btAudio.failed")}
        </CusText>
      ) : null}

      <CusText variant="caption" tone="muted">
        {t("watchInfo.btAudio.note")}
      </CusText>
    </CusCard>
  );
}
