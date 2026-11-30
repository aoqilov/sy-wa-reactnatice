import type { ComponentProps } from "react";

import type Octicons from "@expo/vector-icons/Octicons";

import type { TranslationKey } from "@/shared/i18n/translations";
import { currentT } from "@/shared/i18n/use-t";

import type { BloodRow } from "../lib/blood";

export type MetricStatus = "normal" | "warning" | "danger";

export type MetricKey =
  | "pulse"
  | "pressurePump"
  | "oxygen"
  | "temperature"
  | "ecg"
  | "blood"
  | "sugar"
  | "hrv"
  | "stress"
  | "bodyComp";

export type Metric = {
  key: MetricKey;
  title: string;
  icon: ComponentProps<typeof Octicons>["name"];
  value: string; // "72", "120/80"
  unit: string; // "zarb/daq", "mmHg"
  status: MetricStatus;
  statusLabel: string; // "Normal", "Yuqori"
  updatedAt: string; // "2 daqiqa oldin"
  normalRange: string;
  summary: { min: string; avg: string; max: string }; // bugungi
  history: { time: string; value: string }[]; // oxirgi o'lchovlar
  /** Qon tahlili: oxirgi natijaning beshta ko'rsatkichi (Home'da bitta kartada). */
  blood?: BloodRow[];
};

// O'lchanmagan o'lchovning qiymati o'rnida ko'rinadi.
export const EMPTY_VALUE = "--";

type MetricInfo = Pick<Metric, "key" | "icon">;

// Faqat o'zgarmas ma'lumot. Nomi, birligi va me'yori tarjimada: metric.<key>.title / .unit / .norm.
// Qiymatlar, holat va tarix soatda o'lchangach to'ldiriladi (features/home/hooks/use-measurement.ts va lib/readings.ts).
// HRV alohida o'lchov sifatida olib tashlangan (2026-11-16); EKG hisobotidagi HRV qiymati qoladi.
const METRICS: MetricInfo[] = [
  { key: "pulse", icon: "pulse" },
  { key: "pressurePump", icon: "meter" },
  { key: "oxygen", icon: "heart" },
  { key: "temperature", icon: "flame" },
  // Qiymat — EKG o'lchovidagi puls; HRV va QTc tafsilotlarda (lib/readings.ts).
  { key: "ecg", icon: "graph" },
  // Soat 5 ta ko'rsatkich beradi (lipidlar va siydik kislotasi); qiymat o'rnida — nechtasi me'yorda.
  { key: "blood", icon: "beaker" },
  { key: "sugar", icon: "sparkle" },
  // Soatning stress indeksi (0..100), optik datchik bo'yicha.
  { key: "stress", icon: "smiley" },
  // Tana tarkibi elektrod orqali (bioimpedans), taxminiy. Qiymat — yog' ulushi; qolganlari natija qatorida.
  { key: "bodyComp", icon: "person" },
];

function blank(info: MetricInfo): Metric {
  const k = (part: "title" | "unit" | "norm") => currentT(`metric.${info.key}.${part}` as TranslationKey);
  return {
    ...info,
    title: k("title"),
    unit: k("unit"),
    normalRange: k("norm"),
    value: EMPTY_VALUE,
    status: "normal",
    statusLabel: "—",
    updatedAt: currentT("measure.notMeasured"),
    summary: { min: EMPTY_VALUE, avg: EMPTY_VALUE, max: EMPTY_VALUE },
    history: [],
  };
}

/** Joriy tilda. Til almashsa qayta chaqiriladi (useMetrics). */
export async function getMetrics(): Promise<Metric[]> {
  return METRICS.map(blank);
}
