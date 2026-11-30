import type { TranslationKey } from "@/shared/i18n/translations";
import type { Translate } from "@/shared/i18n/use-t";
import type { BloodParts } from "@/shared/watch/measure";

import type { MetricStatus } from "../api/get-metrics";

// Qon tahlili (soat, optik, taxminiy): beshta ko'rsatkich, ularning nomi, birligi va kattalar uchun umumiy me'yori.
// Bu tashxis emas: holat yorlig'i laboratoriya me'yorlari bo'yicha umumiy yo'naltirish.

export type BloodPartKey = keyof BloodParts;

/** Natija kartasidagi bitta qator. */
export type BloodRow = {
  key: BloodPartKey;
  label: string;
  value: string;
  unit: string;
  /** Me'yor matni: "< 5.2". */
  normal: string;
  status: MetricStatus;
  statusLabel: string;
};

type Grade = { status: MetricStatus; label: TranslationKey };
const OK: Grade = { status: "normal", label: "grade.normal" };

type Def = { key: BloodPartKey; unit: string; decimals: number; normal: string; grade: (v: number) => Grade };

/** Tartib — soatning rasmiy ilovasidagi kabi. */
const DEFS: Def[] = [
  {
    key: "uricAcid",
    unit: "µmol/l",
    decimals: 1,
    normal: "150–420",
    grade: (v) =>
      v < 150 ? { status: "warning", label: "grade.low" } : v <= 420 ? OK : v <= 480 ? { status: "warning", label: "grade.slightlyHigh" } : { status: "danger", label: "grade.high" },
  },
  {
    key: "tcho",
    unit: "mmol/l",
    decimals: 2,
    normal: "< 5.2",
    grade: (v) => (v < 5.2 ? OK : v < 6.2 ? { status: "warning", label: "grade.borderline" } : { status: "danger", label: "grade.high" }),
  },
  {
    key: "tag",
    unit: "mmol/l",
    decimals: 2,
    normal: "< 1.7",
    grade: (v) => (v < 1.7 ? OK : v < 2.3 ? { status: "warning", label: "grade.borderline" } : { status: "danger", label: "grade.high" }),
  },
  {
    key: "hdl",
    unit: "mmol/l",
    decimals: 2,
    normal: "> 1.0",
    grade: (v) => (v >= 1.0 ? OK : { status: "warning", label: "grade.low" }),
  },
  {
    key: "ldl",
    unit: "mmol/l",
    decimals: 2,
    normal: "< 3.4",
    grade: (v) => (v < 3.4 ? OK : v < 4.1 ? { status: "warning", label: "grade.borderline" } : { status: "danger", label: "grade.high" }),
  },
];

export const BLOOD_PART_COUNT = DEFS.length;

/** Bitta ko'rsatkich qiymati, natija kartasidagi aniqlikda ("256.5", "3.35"). */
export function formatBlood(key: BloodPartKey, v: number): string {
  const d = DEFS.find((x) => x.key === key);
  return v.toFixed(d ? d.decimals : 2);
}

/** `t`: ko'rsatish tili (saqlash uchun labels.ts dagi STORED). */
export function bloodRows(parts: BloodParts, t: Translate): BloodRow[] {
  return DEFS.map((d) => {
    const v = parts[d.key];
    const g = d.grade(v);
    return {
      key: d.key,
      label: t(`blood.part.${d.key}`),
      value: v.toFixed(d.decimals),
      unit: d.unit,
      normal: d.normal,
      status: g.status,
      statusLabel: t(g.label),
    };
  });
}

/** Umumiy holat: eng yomoni; qiymat o'rnida "me'yordagi ko'rsatkichlar soni / 5". */
export function bloodSummary(parts: BloodParts, t: Translate): { value: string; status: MetricStatus; label: string } {
  const rows = bloodRows(parts, t);
  const normal = rows.filter((r) => r.status === "normal").length;
  const status: MetricStatus = rows.some((r) => r.status === "danger")
    ? "danger"
    : rows.some((r) => r.status === "warning")
      ? "warning"
      : "normal";
  const off = rows.length - normal;
  const label = off === 0 ? t("blood.allOk") : t("blood.off", { n: off });
  return { value: `${normal}/${rows.length}`, status, label };
}
