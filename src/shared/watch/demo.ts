import { Platform } from "react-native";

import watchModule from "../../../modules/veepoo-watch";

/**
 * Soatsiz dev muhiti (web `localhost:8081` yoki Expo Go): UI ustida ishlash uchun namuna ma'lumotlar ko'rsatiladi
 * (qadam, uyqu, tana tarkibi, Rejam). Web'da modul bor, lekin bo'sh stub (VeepooWatch.web.ts), shuning uchun faqat
 * `!watchModule` yetmaydi. Release build'ga (va web namoyishiga) ta'sir qilmaydi: `__DEV__` false.
 */
export function watchDemo(): boolean {
  return __DEV__ && (Platform.OS === "web" || !watchModule);
}

const DEMO_PLATFORM_KEY = "demo.platform";

/**
 * Qaysi telefonning ko'rinishi: haqiqiy qurilmada — o'zi. Soatsiz dev web'da namuna uchun tanlanadi: manzilga
 * `?platform=android` yoki `?platform=ios` qo'shilsa, tanlov brauzerda eslab qolinadi (standart — iPhone).
 * Faqat platformaga qarab farq qiladigan sahifalar uchun ("Bildirishnomalar").
 */
export function uiPlatform(): "ios" | "android" {
  if (Platform.OS === "android") return "android";
  if (Platform.OS !== "web" || !watchDemo() || typeof window === "undefined") return "ios";
  try {
    const asked = new URLSearchParams(window.location.search).get("platform");
    if (asked === "android" || asked === "ios") window.localStorage.setItem(DEMO_PLATFORM_KEY, asked);
    return window.localStorage.getItem(DEMO_PLATFORM_KEY) === "android" ? "android" : "ios";
  } catch {
    return "ios";
  }
}
