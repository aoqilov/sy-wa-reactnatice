import { useEffect } from "react";
import { Platform } from "react-native";

import { useT } from "@/shared/i18n/use-t";

import watchModule from "../../../modules/veepoo-watch";

/**
 * Android: soat fonda ulanib turadi (foreground servis, docs/watch-integration-plan.md 7.6). Servisning doimiy
 * bildirishnomasi ilova yopiq bo'lganda ham ko'rinadi, shuning uchun matnlari joriy tilda native'ga oldindan
 * yuboriladi (native ularni saqlab qo'yadi) va til almashganda yangilanadi.
 */
export function useWatchBackgroundTexts() {
  const t = useT();

  useEffect(() => {
    if (Platform.OS !== "android" || typeof watchModule?.setBackgroundTexts !== "function") return;
    try {
      watchModule.setBackgroundTexts({
        channel: t("watchBg.channel"),
        connected: t("watchBg.connected"),
        reconnecting: t("watchBg.reconnecting"),
        bluetoothOff: t("watchBg.bluetoothOff"),
        disconnect: t("watchBg.disconnect"),
      });
    } catch {
      // Eski build: native standart (o'zbekcha) matnlar qoladi.
    }
  }, [t]);
}
