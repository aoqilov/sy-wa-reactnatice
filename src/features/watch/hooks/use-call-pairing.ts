import { useEffect, useState } from "react";

import { watchDemo } from "@/shared/watch/demo";

import watchModule, { type WatchEvent } from "../../../../modules/veepoo-watch";

/** Kalit yoqilgach telefon soatga audio orqali o'zi ulanib olishi uchun vaqt: shundan keyin ham ulanmasa maslahat chiqadi. */
const PAIR_WAIT_MS = 10_000;

/**
 * "Qo'ng'iroqlar" yoqiq (`active`), lekin soat telefonga audio (klassik Bluetooth) orqali ulanmagan: qo'ng'iroqda soat orqali
 * gaplashib bo'lmaydi, foydalanuvchi soatni telefonning Bluetooth sozlamalarida ulashi kerak.
 */
export function useCallPairingNeeded(active: boolean): boolean {
  const [needed, setNeeded] = useState(false);

  useEffect(() => {
    const watch = watchModule;
    if (!active || watchDemo() || typeof watch?.readBtInfo !== "function") return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const sub = watch.addListener("event", (e: WatchEvent) => {
      if (e.type !== "btInfo" || e.supported !== true) return;
      const waiting = e.btOpen === true && (e.status === "DISCONNECTED" || e.status === "BROADCASTING");
      if (waiting) {
        timer ??= setTimeout(() => setNeeded(true), PAIR_WAIT_MS);
      } else {
        clearTimeout(timer);
        timer = undefined;
        setNeeded(false);
      }
    });
    try {
      watch.readBtInfo();
    } catch {
      // holat noma'lum: maslahat chiqmaydi
    }
    return () => {
      sub.remove();
      clearTimeout(timer);
      setNeeded(false);
    };
  }, [active]);

  return needed;
}
