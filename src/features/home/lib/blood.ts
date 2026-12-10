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

/** Me'yor: shundan past, shundan yuqori yoki oraliq (ko'rsatish uchun matn ko'rinishida: "5.2", "1.0"). */
type Norm = { below: string } | { above: string } | { from: string; to: string };

type Def = { key: BloodPartKey; unit: string; decimals: number; norm: Norm; grade: (v: number) => Grade };

/** Tartib — soatning rasmiy ilovasidagi kabi. */
const DEFS: Def[] = [
  {
    key: "uricAcid",
    unit: "µmol/l",
    decimals: 1,
    norm: { from: "150", to: "420" },
    grade: (v) =>
      v < 150 ? { status: "warning", label: "grade.low" } : v <= 420 ? OK : v <= 480 ? { status: "warning", label: "grade.slightlyHigh" } : { status: "danger", label: "grade.high" },
  },
  {
    key: "tcho",
    unit: "mmol/l",
    decimals: 2,
    norm: { below: "5.2" },
    grade: (v) => (v < 5.2 ? OK : v < 6.2 ? { status: "warning", label: "grade.borderline" } : { status: "danger", label: "grade.high" }),
  },
  {
    key: "tag",
    unit: "mmol/l",
    decimals: 2,
    norm: { below: "1.7" },
    grade: (v) => (v < 1.7 ? OK : v < 2.3 ? { status: "warning", label: "grade.borderline" } : { status: "danger", label: "grade.high" }),
  },
  {
    key: "hdl",
    unit: "mmol/l",
    decimals: 2,
    norm: { above: "1.0" },
    grade: (v) => (v >= 1.0 ? OK : { status: "warning", label: "grade.low" }),
  },
  {
    key: "ldl",
    unit: "mmol/l",
    decimals: 2,
    norm: { below: "3.4" },
    grade: (v) => (v < 3.4 ? OK : v < 4.1 ? { status: "warning", label: "grade.borderline" } : { status: "danger", label: "grade.high" }),
  },
];

export const BLOOD_PART_COUNT = DEFS.length;

/** Qisqa, belgi bilan (natija jadvali): "< 5.2", "> 1.0", "150–420". */
function normSign(n: Norm): string {
  if ("below" in n) return `< ${n.below}`;
  if ("above" in n) return `> ${n.above}`;
  return `${n.from}–${n.to}`;
}

/** So'z bilan, birligi bilan (o'lchov sahifasi): "5.2 mmol/l dan past". Belgilar (<, >) hammaga ham tushunarli emas. */
function normWords(n: Norm, unit: string, t: Translate): string {
  if ("below" in n) return t("blood.norm.below", { v: `${n.below} ${unit}` });
  if ("above" in n) return t("blood.norm.above", { v: `${n.above} ${unit}` });
  return t("blood.norm.range", { v: `${n.from}–${n.to} ${unit}` });
}

export type BloodNorm = { key: BloodPartKey; label: string; text: string };

/** Beshta ko'rsatkichning me'yori so'z bilan (natija bo'lmasa ham). */
export function bloodNorms(t: Translate): BloodNorm[] {
  return DEFS.map((d) => ({ key: d.key, label: t(`blood.part.${d.key}`), text: normWords(d.norm, d.unit, t) }));
}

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
      normal: normSign(d.norm),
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
