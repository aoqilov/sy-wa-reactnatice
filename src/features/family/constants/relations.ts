import type { TranslationKey } from "@/shared/i18n/translations";

// Nom yozishda tayyor variantlar (chip). Tanlangani matn sifatida saqlanadi: foydalanuvchi uni o'zgartirishi ham,
// o'zi yozishi ham mumkin.

/** Ma'lumotimni ko'radigan odam men uchun kim ("Katta o'g'lim"). */
export const VIEWER_RELATIONS: TranslationKey[] = [
  "family.rel.eldestSon",
  "family.rel.son",
  "family.rel.eldestDaughter",
  "family.rel.daughter",
  "family.rel.spouse",
  "family.rel.grandchild",
  "family.rel.youngerBrother",
  "family.rel.youngerSister",
  "family.rel.olderBrother",
  "family.rel.olderSister",
];

/** Ma'lumotini menga ulashgan odam men uchun kim ("Otam"). */
export const OWNER_RELATIONS: TranslationKey[] = [
  "family.rel.father",
  "family.rel.mother",
  "family.rel.spouse",
  "family.rel.grandfather",
  "family.rel.grandmother",
  "family.rel.olderBrother",
  "family.rel.olderSister",
  "family.rel.youngerBrother",
  "family.rel.youngerSister",
  "family.rel.son",
  "family.rel.daughter",
];

export const LABEL_MAX = 30;
