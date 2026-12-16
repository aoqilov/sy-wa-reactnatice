import { useCallback, useEffect, useRef, useState } from "react";
import { Platform } from "react-native";

import { watchDemo } from "@/shared/watch/demo";

import watchModule, { type WatchEvent } from "../../../../modules/veepoo-watch";

// Soatdagi Settings → Health monitor kalitlari (2026-12-16 qarori: shu oltitasi; HR Alert, BP va BO Monitor kerak emas).
// Hammasi bitta sozlamada: Android — readCustomSetting / changeCustomSetting, iOS — veepooSDKSettingBaseFunctionType.
// Soat yoqilgan ko'rsatkichni o'zi o'lchaydi (oralig'ini ham o'zi belgilaydi), natijalar Tarix sinxronida o'qiladi.

export const HEALTH_KEYS = [
  "heartRate",
  "temperature",
  "scientificSleep",
  "bloodGlucose",
  "stress",
  "bloodComponent",
] as const;
export type HealthKey = (typeof HEALTH_KEYS)[number];
/** Soat qo'llamaydigan (yoki holati noma'lum) kalit ro'yxatda bo'lmaydi. */
export type HealthValues = Partial<Record<HealthKey, boolean>>;

/** iOS kalitlarni ketma-ket o'qiydi (javobsizida READ_WAIT keladi va kutish boshidan boshlanadi), Android — bitta javobda. */
const READ_TIMEOUT_MS = Platform.OS === "ios" ? 40_000 : 8_000;
/** Yozishga javob shuncha vaqtda kelmasa ham, haqiqiy holatni qayta o'qib ko'ramiz. */
const SET_REPLY_MS = Platform.OS === "ios" ? 9_000 : 5_000;

const DEMO_VALUES: HealthValues = {
  heartRate: true,
  temperature: true,
  scientificSleep: true,
  bloodGlucose: false,
  stress: false,
  bloodComponent: true,
};
const DEMO_DELAY_MS = 700;

const valueOf = (name: unknown): boolean | undefined =>
  name === "SUPPORT_OPEN" ? true : name === "SUPPORT_CLOSE" ? false : undefined;

/** Native modulda kalitlar bormi (web va eski build'da yo'q). */
export const healthSwitchesSupported = () =>
  watchDemo() ||
  (Platform.OS !== "web" &&
    typeof watchModule?.readAutoSwitches === "function" &&
    typeof watchModule.setAutoSwitch === "function");

type Change = { key: HealthKey; on: boolean };

/**
 * Faqat soat ulangan paytda ishlatiladi (komponent har ulanishda yangidan ochiladi). Ekrandagi holat doim soatdan
 * o'qilgani: yozishdan keyin Android'da qayta o'qiladi — SDK keyingi buyruqni oxirgi o'qilgan holatdan quradi, aks holda
 * ikkinchi o'zgarish birinchisini qaytarib qo'yadi.
 */
export function useHealthSwitches() {
  /** null — hali o'qilmagan. */
  const [values, setValues] = useState<HealthValues | null>(null);
  const [readFailed, setReadFailed] = useState(false);
  /** Yuborilgan, soat tasdig'i kutilayotgan o'zgarish. */
  const [change, setChange] = useState<Change | null>(null);
  const [failed, setFailed] = useState(false);
  /** `change` ning nusxasi: hodisa tinglovchisi eskirgan holatni ko'rmasligi uchun. */
  const pending = useRef<Change | null>(null);
  const setTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const readTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  const settle = useCallback((ok: boolean) => {
    clearTimeout(setTimer.current);
    pending.current = null;
    setChange(null);
    setFailed(!ok);
  }, []);

  const readEnded = useCallback(() => {
    clearTimeout(readTimer.current);
    if (pending.current) settle(false);
    else setReadFailed(true);
  }, [settle]);

  const waitRead = useCallback(() => {
    clearTimeout(readTimer.current);
    readTimer.current = setTimeout(readEnded, READ_TIMEOUT_MS);
  }, [readEnded]);

  const requestRead = useCallback(() => {
    waitRead();
    if (watchDemo()) return;
    try {
      watchModule?.readAutoSwitches();
    } catch {
      // javob kelmaydi: taymer "o'qilmadi" ni ko'rsatadi
    }
  }, [waitRead]);

  useEffect(() => {
    if (!healthSwitchesSupported()) return;
    if (watchDemo()) {
      const timer = setTimeout(() => setValues(DEMO_VALUES), DEMO_DELAY_MS);
      return () => {
        clearTimeout(timer);
        clearTimeout(setTimer.current);
      };
    }
    const sub = watchModule?.addListener("event", (e: WatchEvent) => {
      const p = pending.current;
      if (e.type === "error" && e.op === "setAutoSwitch") {
        if (p) settle(false);
        return;
      }
      if (e.type !== "autoSwitches") return;
      if (e.status === "READ_SUCCESS") {
        clearTimeout(readTimer.current);
        const next: HealthValues = {};
        for (const key of HEALTH_KEYS) {
          const v = valueOf(e[key]);
          if (v !== undefined) next[key] = v;
        }
        setValues(next);
        setReadFailed(false);
        if (p) settle(next[p.key] === p.on);
        return;
      }
      if (Platform.OS === "ios" && e.status === "READ_WAIT") {
        // Soat kunlik ma'lumotni uzatyapti (2 daqiqagacha), kalitlar shundan keyin o'qiladi.
        waitRead();
        return;
      }
      if (Platform.OS === "ios" && e.status === "READ_FAIL") {
        readEnded();
        return;
      }
      if (!p) return;
      if (Platform.OS === "ios") {
        // iOS yozilgan kalitning yangi holatini o'zi qaytaradi.
        const v = valueOf(e[p.key]);
        if (v !== undefined) setValues((old) => ({ ...old, [p.key]: v }));
        settle(v === p.on);
      } else {
        clearTimeout(setTimer.current);
        requestRead();
      }
    });
    requestRead();
    return () => {
      sub?.remove();
      clearTimeout(readTimer.current);
      clearTimeout(setTimer.current);
    };
  }, [readEnded, requestRead, settle, waitRead]);

  const toggle = (key: HealthKey, on: boolean) => {
    if (pending.current) return;
    const next = { key, on };
    pending.current = next;
    setChange(next);
    setFailed(false);
    clearTimeout(setTimer.current);
    if (watchDemo()) {
      setTimer.current = setTimeout(() => {
        setValues((old) => ({ ...old, [key]: on }));
        settle(true);
      }, DEMO_DELAY_MS);
      return;
    }
    setTimer.current = setTimeout(requestRead, SET_REPLY_MS);
    try {
      watchModule?.setAutoSwitch(key, on);
    } catch {
      settle(false);
    }
  };

  const retry = () => {
    setReadFailed(false);
    requestRead();
  };

  return { values, readFailed, change, failed, toggle, retry };
}
