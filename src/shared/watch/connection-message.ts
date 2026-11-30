import type { TranslationKey } from "@/shared/i18n/translations";
import type { Translate } from "@/shared/i18n/use-t";

// Ulanish xatosi native qatlamdan (Android WatchController.kt, iOS WatchController.swift) o'zbekcha matn bo'lib keladi.
// Ekranda joriy tilda ko'rsatish uchun ma'lum xabarlar tarjima kalitiga o'giriladi (yangi APK shart emas). Native
// matn o'zgarsa yoki yangisi qo'shilsa, shu ro'yxatga ham qo'shing; tanilmagan xabar o'zgarishsiz ko'rsatiladi.

/** [native xabar boshi, kalit]. Xabar oxirida kod bo'lishi mumkin: "Ulanib bo'lmadi: 133" → {code} = "133". */
const KNOWN: [prefix: string, key: TranslationKey][] = [
  ["Soat paroli noto'g'ri", "watchConnect.err.password"],
  ["Soat ekranida tasdiqlash vaqti tugadi", "watchConnect.err.confirmTimeout"],
  ["Soat bilan aloqa uzildi", "watchConnect.err.lost"],
  ["Soat bilan aloqa tayyor emas", "watchConnect.err.notReady"],
  ["Soat topilmadi", "watchConnect.err.notFound"],
  ["Telefonda Bluetooth o'chiq", "watchConnect.err.bluetoothOff"],
  ["Bluetooth o'chirildi", "watchConnect.err.bluetoothTurnedOff"],
  ["Ulanish vaqti tugadi", "watchConnect.err.timeout"],
  ["Aloqa kanali ochilmadi", "watchConnect.err.channel"],
  ["Ulanib bo'lmadi", "watchConnect.err.failed"],
];

export function localizeConnectionMessage(message: string, t: Translate): string {
  for (const [prefix, key] of KNOWN) {
    if (!message.startsWith(prefix)) continue;
    const code = message.slice(prefix.length).replace(/^[:\s]+/, "").trim();
    return t(key, { code: code ? ` (${code})` : "" });
  }
  return message;
}
