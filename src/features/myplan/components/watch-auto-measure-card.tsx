import Octicons from "@expo/vector-icons/Octicons";
import { useEffect, useRef, useState } from "react";
import { ActivityIndicator, Platform, View } from "react-native";

import { CusCard, CusSwitch, CusText } from "@/components/ui";
import type { MetricKey } from "@/features/home/api/get-metrics";
import type { TranslationKey } from "@/shared/i18n/translations";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";
import { useWatchConnection } from "@/shared/watch/watch-connection";

import watchModule, { type WatchEvent } from "../../../../modules/veepoo-watch";

/**
 * Soatning o'z avto-o'lchash kalitlari. `spo2Night` alohida buyruq (readSpo2Night / setSpo2Night), qolganlari
 * readAutoSwitches / setAutoSwitch. Bosim yo'q: soatning avto bosimi optik, ilovadagi bosim esa nasosli (rutinalardan ham
 * olib tashlangan). HRV ilovada ko'rsatilmaydi.
 */
const ITEMS: { key: string; metric: MetricKey; label?: TranslationKey }[] = [
  { key: "heartRate", metric: "pulse" },
  { key: "spo2Night", metric: "oxygen", label: "routine.auto.spo2Night" },
  { key: "temperature", metric: "temperature" },
  { key: "bloodGlucose", metric: "sugar" },
  { key: "bloodComponent", metric: "blood" },
];
const SET_TIMEOUT_MS = 8_000;
/** iOS kalitlarni ketma-ket o'qiydi (har biri 4 s gacha): javob kelmasa ham aylanib qolmasin. */
const READ_TIMEOUT_MS = 35_000;

type Value = "on" | "off";

const valueOf = (name: unknown): Value | null =>
  name === "SUPPORT_OPEN" ? "on" : name === "SUPPORT_CLOSE" ? "off" : null;

const available = () => Platform.OS === "ios" && typeof watchModule?.setAutoSwitch === "function";

// Rejam → Rutinalar (iOS): "Soat o'zi o'lchaydi". iOS ilovani belgilangan vaqtda uyg'otmaydi, shuning uchun ilova yopiq
// bo'lganda rutinalar o'lchanmaydi. Soat esa yoqilgan ko'rsatkichlarni o'zi (o'z oralig'ida) o'lchab xotirasida saqlaydi,
// ilova ochilganda ular Tarix sinxronida o'qiladi. Soat qo'llamaydigan kalitlar ko'rsatilmaydi.
export function WatchAutoMeasureCard() {
  const t = useT();
  const primary = useThemeColor("primary", "#1E6FEB");
  const { status } = useWatchConnection();
  const ready = status === "ready";
  const [values, setValues] = useState<Record<string, Value>>({});
  const [loaded, setLoaded] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const pending = useRef<{ key: string; want: Value } | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  useEffect(() => {
    const watch = watchModule;
    if (!available() || !ready || !watch) return;
    const settle = (key: string, value: Value | null) => {
      const p = pending.current;
      if (p && p.key === key) {
        pending.current = null;
        clearTimeout(timer.current);
        setBusy(null);
        setFailed(value !== p.want);
      }
      setValues((v) => {
        const next = { ...v };
        if (value) next[key] = value;
        else if (!p || p.key !== key) delete next[key];
        return next;
      });
    };
    const sub = watch.addListener("event", (e: WatchEvent) => {
      if (e.type === "autoSwitches") {
        if (e.status === "READ_SUCCESS") {
          const next: Record<string, Value> = {};
          for (const it of ITEMS) {
            const v = valueOf(e[it.key]);
            if (it.key !== "spo2Night" && v) next[it.key] = v;
          }
          setValues((old) => ({ ...next, ...(old.spo2Night ? { spo2Night: old.spo2Night } : {}) }));
          // SDK buyruqlarni ketma-ket bajaradi: tungi SpO2 kalitlar o'qilgandan keyin.
          try {
            watch.readSpo2Night();
          } catch {
            setLoaded(true);
          }
          return;
        }
        const key = ITEMS.find((it) => it.key !== "spo2Night" && e[it.key] !== undefined)?.key;
        if (key) settle(key, valueOf(e[key]));
        else if (pending.current && pending.current.key !== "spo2Night") settle(pending.current.key, null);
        return;
      }
      if (e.type === "spo2Night") {
        const ok = e.result === "READ_SUCCESS" || e.result === "SETTING_SUCCESS";
        if (e.result === "READ_SUCCESS" || e.result === "READ_FAIL") setLoaded(true);
        settle("spo2Night", ok ? (e.open === true ? "on" : "off") : null);
      }
    });
    let giveUp = setTimeout(() => setLoaded(true), READ_TIMEOUT_MS);
    try {
      watch.readAutoSwitches();
    } catch {
      // Eski build: kalitlar o'qilmaydi — "qo'llamaydi" darhol ko'rinadi.
      clearTimeout(giveUp);
      giveUp = setTimeout(() => setLoaded(true), 0);
    }
    return () => {
      sub.remove();
      clearTimeout(giveUp);
      clearTimeout(timer.current);
    };
  }, [ready]);

  if (!available()) return null;

  const toggle = (key: string, on: boolean) => {
    const watch = watchModule;
    if (!watch || busy) return;
    const want: Value = on ? "on" : "off";
    pending.current = { key, want };
    setBusy(key);
    setFailed(false);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      if (!pending.current) return;
      pending.current = null;
      setBusy(null);
      setFailed(true);
    }, SET_TIMEOUT_MS);
    try {
      if (key === "spo2Night") watch.setSpo2Night(on, 0, 420);
      else watch.setAutoSwitch(key, on);
    } catch {
      clearTimeout(timer.current);
      pending.current = null;
      setBusy(null);
      setFailed(true);
    }
  };

  const shown = ITEMS.filter((it) => values[it.key] !== undefined);

  return (
    <CusCard className="gap-3">
      <View className="flex-row items-center gap-3">
        <View className="h-10 w-10 items-center justify-center rounded-xl bg-primary-soft">
          <Octicons name="clock" size={20} color={primary} />
        </View>
        <CusText variant="heading" className="flex-1">
          {t("routine.auto.title")}
        </CusText>
      </View>
      <CusText tone="muted">{t("routine.auto.desc")}</CusText>

      {!ready ? (
        <CusText variant="caption" tone="warning">
          {t("routine.auto.notConnected")}
        </CusText>
      ) : !loaded && shown.length === 0 ? (
        <ActivityIndicator />
      ) : shown.length === 0 ? (
        <CusText variant="caption" tone="muted">
          {t("routine.auto.none")}
        </CusText>
      ) : (
        <View className="gap-1">
          {shown.map((it) => (
            <View key={it.key} className="min-h-12 flex-row items-center justify-between gap-3">
              <CusText className="flex-1">{t(it.label ?? (`metric.${it.metric}.title` as TranslationKey))}</CusText>
              {busy === it.key ? <ActivityIndicator /> : null}
              <CusSwitch
                value={values[it.key] === "on"}
                onValueChange={(v) => toggle(it.key, v)}
                disabled={busy !== null}
              />
            </View>
          ))}
        </View>
      )}

      {failed ? (
        <CusText variant="caption" tone="danger">
          {t("routine.auto.failed")}
        </CusText>
      ) : null}
    </CusCard>
  );
}
