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
