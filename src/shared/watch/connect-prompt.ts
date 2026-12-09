import { useSyncExternalStore } from "react";
import { Platform } from "react-native";

// "Soatni ulang" oynasi (widgets/watch-gate) ochiqmi. Ilova soatsiz ham ishlaydi (2026-12-09, foydalanuvchi qarori:
// soati yo'q odam ham qarindoshini kuzatadi), shuning uchun oyna o'zi chiqmaydi: header'dagi "Soat ulanmagan" belgisi
// va "Soatni ulash" tugmalari (features/watch: WatchRequiredOverlay, WatchRequiredCard) ochadi. Soat ulangach o'zi
// yopiladi.

/** Ulash oynasi bor platformalar. Web namoyishida soat moduli yo'q: u yerda oyna ham, "soatni ulang" kartalari ham yo'q. */
export const CONNECT_SUPPORTED = Platform.OS !== "web";

let open = false;
const listeners = new Set<() => void>();

function setOpen(next: boolean) {
  if (open === next) return;
  open = next;
  listeners.forEach((l) => l());
}

export const openWatchConnect = () => setOpen(true);
export const closeWatchConnect = () => setOpen(false);

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getOpen = () => open;

export function useWatchConnectOpen(): boolean {
  return useSyncExternalStore(subscribe, getOpen, getOpen);
}
