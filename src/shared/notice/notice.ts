import type Octicons from "@expo/vector-icons/Octicons";
import type { ComponentProps } from "react";
import { useSyncExternalStore } from "react";

// Ilova ichidagi bildirishnoma (tepadan tushadigan banner). Hozircha push server yo'q (mock), shuning uchun "oila"
// takliflari shu banner orqali ko'rsatiladi. Navbat: bir vaqtda bittasi ko'rinadi, keyingisi undan keyin chiqadi.

export type Notice = {
  id: number;
  title: string;
  body?: string;
  icon?: ComponentProps<typeof Octicons>["name"];
  /** Bosilganda ochiladigan sahifa. */
  href?: string;
};

let queue: Notice[] = [];
let nextId = 1;
const listeners = new Set<() => void>();

function commit(next: Notice[]) {
  queue = next;
  listeners.forEach((l) => l());
}

export function showNotice(notice: Omit<Notice, "id">) {
  commit([...queue, { ...notice, id: nextId++ }]);
}

export function dismissNotice(id: number) {
  commit(queue.filter((n) => n.id !== id));
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

/** Hozir ko'rsatiladigan bildirishnoma (navbatdagi birinchisi) yoki null. */
export function useCurrentNotice(): Notice | null {
  return useSyncExternalStore(
    subscribe,
    () => queue[0] ?? null,
    () => queue[0] ?? null,
  );
}
