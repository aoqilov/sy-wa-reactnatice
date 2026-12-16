import { useState } from "react";
import { View } from "react-native";

import { CusChip, CusText } from "@/components/ui";
import type { TranslationKey } from "@/shared/i18n/translations";
import { useT } from "@/shared/i18n/use-t";
import { watchDemo } from "@/shared/watch/demo";

type CallRing = "vibrate" | "vibrateRing" | "silent";

/** Soatdagi sozlamalar → "Входящий звонок" ro'yxati, o'sha tartibda ("faqat ovoz" rejimi soatda yo'q). */
const OPTIONS: readonly { value: CallRing; label: TranslationKey }[] = [
  { value: "vibrate", label: "watchNotify.ring.vibrate" },
  { value: "vibrateRing", label: "watchNotify.ring.vibrateRing" },
  { value: "silent", label: "watchNotify.ring.silent" },
];

/**
 * Qo'ng'iroq kelganda soat qanday bildiradi.
 *
 * HOZIRCHA FAQAT KO'RINISH: Veepoo SDK'da bu rejimning komandasi yo'q (2026-12-16 da Android 2.3.95 va 2.4.01, iOS 2.2.120
 * tekshirildi; yaqini — setMotorLevel, lekin u tebranish kuchi). Shuning uchun faqat soatsiz demoda chiqadi: haqiqiy telefonda
 * soatni o'zgartirmaydigan tugma ko'rinmasin. Komanda sinov panelidagi solishtirish bilan qidiriladi (raw-probe.ts) va
 * topilsa, shu yerga ulanadi.
 */
export function CallRingChoice() {
  const t = useT();
  const [value, setValue] = useState<CallRing>("vibrateRing");

  if (!watchDemo()) return null;

  return (
    <View className="gap-2 pb-3 pl-11">
      <CusText variant="caption" tone="muted">
        {t("watchNotify.ring.title")}
      </CusText>
      <View className="flex-row flex-wrap gap-2">
        {OPTIONS.map((o) => (
          <CusChip key={o.value} label={t(o.label)} selected={value === o.value} onPress={() => setValue(o.value)} />
        ))}
      </View>
    </View>
  );
}
