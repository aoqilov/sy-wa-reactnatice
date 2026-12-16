import { useEffect } from "react";

import {
  enableAllNotifications,
  notifySwitchesSupported,
  OTHER_KEY,
  setNotifySwitch,
} from "@/shared/watch/notify-switches";
import { getWatchConnection, useWatchConnection } from "@/shared/watch/watch-connection";
import { logWatch } from "@/shared/watch/watch-log";

/** Ulangandan keyin SDK o'z buyruqlarini, ilova esa batareya va dinamik kalitlarini (3 s) tugatib olsin. */
const SETTLE_MS = 5_000;

async function enableAll(alive: () => boolean) {
  if (!alive() || (await enableAllNotifications())) return;
  logWatch("[bildirishnoma] soatdagi ilovalar kalitlari yoqilmadi");
  // Keyingi ulanishda qayta urinamiz. Hozircha eng muhimi: soat tanimaydigan ilovalar va rutina eslatmalari (iPhone).
  if (alive() && !(await setNotifySwitch(OTHER_KEY, true))) {
    logWatch("[bildirishnoma] soat \"Boshqa ilovalar\"ni yoqmadi");
  }
}

// iPhone: soat har ulanganda undagi hamma bildirishnoma turlari yoqiladi (AppLayout) — telefonda chiqqan har qanday
// bildirishnoma soatda ham ko'rinsin (2026-12-15 qarori, src/shared/watch/notify-switches.ts). Android'da soatdagi
// bildirishnoma kalitlariga tegilmaydi: ular foydalanuvchi soatda qo'ygan holatda qoladi (2026-12-16 qarori).
export function useWatchNotifyDefaults() {
  const { status, info } = useWatchConnection();
  const id = status === "ready" ? info.address : null;

  useEffect(() => {
    if (!id || !notifySwitchesSupported()) return;
    let active = true;
    const timer = setTimeout(
      () => void enableAll(() => active && getWatchConnection().status === "ready"),
      SETTLE_MS,
    );
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [id]);
}
