import * as Linking from "expo-linking";
import { useEffect } from "react";
import { Platform } from "react-native";

import type { TranslationKey } from "@/shared/i18n/translations";
import { useT } from "@/shared/i18n/use-t";

import watchModule from "../../../../modules/veepoo-watch";
import { ROUTINE_KEYS } from "../api/routines";

/**
 * Android: servis bildirishnomasi rutinalarni ko'rsatadi ("Soat har 5 daqiqada puls o'lchaydi"; native RoutineNotice.kt).
 * Ilova yopiq bo'lganda ham shu matnlar ishlatiladi, shuning uchun shablonlar, o'lchov nomlari va birliklar joriy tilda
 * native'ga oldindan yuboriladi (u saqlab qo'yadi) va til almashganda yangilanadi. Interval, vaqt va qiymatni native
 * qo'yadi: `{every}`, `{n}`, `{time}` kabi o'rinlar shu yerda to'ldirilmaydi.
 */
export function useRoutineNoticeTexts() {
  const t = useT();

  useEffect(() => {
    if (Platform.OS !== "android" || typeof watchModule?.setBackgroundTexts !== "function") return;
    const texts: Record<string, string> = {
      routineOne: t("watchBg.routineOne"),
      routineMany: t("watchBg.routineMany"),
      routineLine: t("watchBg.routineLine"),
      routineNext: t("watchBg.routineNext"),
      routineLast: t("watchBg.routineLast"),
      routinePausedReconnecting: t("watchBg.routinePausedReconnecting"),
      routinePausedBluetooth: t("watchBg.routinePausedBluetooth"),
      "every.min": t("schedule.everyMin"),
      "every.hour": t("schedule.everyHour"),
      // Bildirishnoma bosilganda "Rejam" sahifasi ochiladi.
      openUrl: Linking.createURL("/myplan"),
    };
    for (const key of ROUTINE_KEYS) {
      texts[`name.${key}`] = t(`metric.${key}.title` as TranslationKey);
      texts[`metric.${key}`] = t(`watchBg.metric.${key}` as TranslationKey);
      texts[`unit.${key}`] = t(`metric.${key}.unit` as TranslationKey);
    }
    try {
      watchModule.setBackgroundTexts(texts);
    } catch {
      // Eski build: native standart (o'zbekcha) matnlar qoladi.
    }
  }, [t]);
}
