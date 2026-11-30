import type { Language } from "@/shared/settings/settings";

// O'zbek lotin yozuvidan kirill yozuviga o'girish. Uzun matnli kontent (o'lchov qo'llanmalari va h.k.) faqat lotinda
// yoziladi, "uz-Cyrl" uchun shu yerda o'giriladi: lotin matn o'zgarsa, kirillchasi ham o'zi yangilanadi.
// Qisqa UI matnlari translations.ts da qo'lda yozilgan.

// Qoidaga bo'ysunmaydigan so'zlar (asosan ruschadan kirgan: "ts" → "ц" va h.k.). Kichik harfda, so'z boshi bo'yicha.
const EXCEPTIONS: [string, string][] = [
  ["triglitserid", "триглицерид"],
  ["pulsatsiya", "пульсация"],
  ["fotopletizmografiya", "фотоплетизмография"],
  ["kalibrlash", "калибрлаш"],
  ["kardiostimulyator", "кардиостимулятор"],
  ["stimulyator", "стимулятор"],
  ["millisekund", "миллисекунд"],
  ["sekund", "секунд"],
  ["glyukometr", "глюкометр"],
  ["glyukoza", "глюкоза"],
  ["sentabr", "сентябр"],
  ["oktabr", "октябр"],
  ["mmol", "ммоль"],
  ["µmol", "мкмоль"],
];

// O'zgarmay qoladigan qisqartmalar va birliklar (lotinda yoziladi).
const KEEP = /^(?:[A-Z]{2,}[A-Za-z0-9₂]*|[A-Z][a-z]?[A-Z][A-Za-z0-9₂]*|SpO2|SpO₂|mmHg|mV|ms|mock|Veepoo|H|Band|L)$/;
const ACRONYMS: Record<string, string> = { EKG: "ЭКГ", TG: "TG" };

const APOS = "'ʻ’`ʼ";
const VOWELS = "aeiouаеёиоуэюяў";

const SINGLE: Record<string, string> = {
  a: "а", b: "б", c: "ц", d: "д", e: "е", f: "ф", g: "г", h: "ҳ", i: "и", j: "ж", k: "к", l: "л", m: "м",
  n: "н", o: "о", p: "п", q: "қ", r: "р", s: "с", t: "т", u: "у", v: "в", w: "в", x: "х", y: "й", z: "з",
};

function matchCase(src: string, out: string): string {
  if (src.length > 1 && src === src.toUpperCase() && src !== src.toLowerCase()) return out.toUpperCase();
  if (src[0] !== src[0].toLowerCase()) return out[0].toUpperCase() + out.slice(1);
  return out;
}

function word(w: string): string {
  if (ACRONYMS[w]) return ACRONYMS[w];
  if (KEEP.test(w)) return w;
  const lower = w.toLowerCase();
  for (const [from, to] of EXCEPTIONS) {
    if (lower.startsWith(from)) return matchCase(w, to) + word(w.slice(from.length)).replace(/^./, (c) => c.toLowerCase());
  }

  let out = "";
  let i = 0;
  const at = (k: number) => lower[k] ?? "";
  while (i < w.length) {
    const c = at(i);
    const next = at(i + 1);
    const src = w[i];
    let piece: string;
    let len = 1;
    if ((c === "o" || c === "g") && next !== "" && APOS.includes(next)) {
      piece = c === "o" ? "ў" : "ғ";
      len = 2;
    } else if (c === "s" && next === "h") {
      piece = "ш";
      len = 2;
    } else if (c === "c" && next === "h") {
      piece = "ч";
      len = 2;
    } else if (c === "y" && "oaue".includes(next) && next !== "" && !(next === "o" && at(i + 2) !== "" && APOS.includes(at(i + 2)))) {
      piece = { o: "ё", a: "я", u: "ю", e: "е" }[next]!;
      len = 2;
    } else if (c === "e") {
      // So'z boshida va unlidan keyin "э"
      piece = i === 0 || VOWELS.includes(out[out.length - 1]?.toLowerCase() ?? "") ? "э" : "е";
    } else if (APOS.includes(c)) {
      piece = "ъ"; // tutuq belgisi: ta'sir → таъсир
    } else if (SINGLE[c]) {
      piece = SINGLE[c];
    } else {
      piece = src;
    }
    out += matchCase(w.slice(i, i + len), piece);
    i += len;
  }
  return out;
}

/** Lotin yozuvidagi o'zbekcha matnni kirillga o'giradi. Raqamlar, belgilar va qisqartmalar (HRV, mmHg) o'zgarmaydi. */
export function toCyrillic(text: string): string {
  // So'z: harflar, tutuq belgisi va so'z ichidagi raqamlar (SpO2). Qolgani o'zgarishsiz.
  return text.replace(/[A-Za-zµ][A-Za-zµ0-9₂'ʻ’ʼ]*/g, word);
}

/** Obyektdagi hamma matnlarni o'giradi (kalitlar va matn bo'lmagan qiymatlar o'zgarmaydi). */
export function cyrillicDeep<T>(value: T, skip: readonly string[] = []): T {
  if (typeof value === "string") return toCyrillic(value) as T;
  if (Array.isArray(value)) return value.map((v) => cyrillicDeep(v, skip)) as T;
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, skip.includes(k) ? v : cyrillicDeep(v, skip)]),
    ) as T;
  }
  return value;
}

/** Kontent uch tilda: o'zbekcha (lotin), ruscha va lotindan o'girilgan kirill. `skip`: o'girilmaydigan maydonlar. */
export function localized<T>(uz: T, ru: T, skip: readonly string[] = []): Record<Language, T> {
  return { uz, ru, "uz-Cyrl": cyrillicDeep(uz, skip) };
}
