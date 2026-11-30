import { type TranslationKey, translations } from "@/shared/i18n/translations";
import { type Translate, translator } from "@/shared/i18n/use-t";

// O'lchov holati yorlig'i ("Normal · soat: past xavf · taxminiy") telefon xotirasida o'zbekcha saqlanadi (eski yozuvlar
// ham shunday). Ekranga chiqarishda har bir qismi joriy tilga o'giriladi; tanilmagan qism (BMI 22, HRV 45 ms) o'zgarmaydi.

/** Saqlanadigan (kanonik) til. */
export const STORED = translator("uz");

const EXACT_KEYS: TranslationKey[] = [
  "grade.normal", "grade.veryLow", "grade.low", "grade.slightlyHigh", "grade.high", "grade.relaxed", "grade.medium",
  "grade.borderline", "grade.estimate", "grade.estimateLower", "risk.LOW", "risk.MIDDLE", "risk.HIGH", "blood.allOk",
];
const EXACT = new Map(EXACT_KEYS.map((k) => [translations.uz[k], k]));

/** Sonli qismlar: o'zbekcha shablondagi {n}/{v} o'rnida nima bo'lsa, tarjimaga o'tkaziladi. */
const PATTERN_KEYS: TranslationKey[] = ["blood.off", "label.muscle", "label.water", "label.pulse"];
const PATTERNS = PATTERN_KEYS.map((key) => {
  const names: string[] = [];
  const source = translations.uz[key]
    .split(/(\{\w+\})/)
    .map((part) => {
      const m = part.match(/^\{(\w+)\}$/);
      if (!m) return part.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      names.push(m[1]);
      return "(.+?)";
    })
    .join("");
  return { key, names, re: new RegExp(`^${source}$`) };
});

function part(text: string, t: Translate): string {
  const exact = EXACT.get(text);
  if (exact) return t(exact);
  for (const p of PATTERNS) {
    const m = text.match(p.re);
    if (m) return t(p.key, Object.fromEntries(p.names.map((n, i) => [n, m[i + 1]])));
  }
  return text;
}

/** Saqlangan o'zbekcha yorliqni joriy tilga o'giradi. */
export function localizeLabel(label: string, t: Translate): string {
  return label
    .split(" · ")
    .map((x) => part(x, t))
    .join(" · ");
}
