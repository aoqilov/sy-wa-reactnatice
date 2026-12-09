import { CusSelect } from "@/components/ui";
import type { CusSelectOption } from "@/components/ui/CusSelect";
import { LANGUAGE_NAME } from "@/shared/i18n/translations";
import { type Language, LANGUAGES, setLanguage, useLanguage } from "@/shared/settings/settings";

import { Flag, type FlagCountry } from "./flag";

const FLAG: Record<Language, FlagCountry> = { uz: "uz", ru: "ru", "uz-Cyrl": "uz" };

// Ikkala o'zbekcha bir xil bayroqli: yozuvi bilan ajraladi. Har biri o'z tilida (tarjima qilinmaydi).
const SCRIPT: Partial<Record<Language, string>> = { uz: "Lotin yozuvi", "uz-Cyrl": "Кирилл ёзуви" };

// Tizim tili: o'zbekcha (lotin), русский, ўзбекча (kirill). Select (Tarixdagi odam tanlash kabi): bayroq, til nomi
// o'z tilida va o'zbekchada yozuvi.
export function LanguagePicker() {
  const language = useLanguage();

  const options: CusSelectOption[] = LANGUAGES.map((l) => ({
    value: l,
    label: LANGUAGE_NAME[l],
    description: SCRIPT[l],
    icon: <Flag country={FLAG[l]} />,
  }));

  return (
    <CusSelect
      options={options}
      value={language}
      onChange={(v) => {
        const next = LANGUAGES.find((l) => l === v);
        if (next) setLanguage(next);
      }}
    />
  );
}
