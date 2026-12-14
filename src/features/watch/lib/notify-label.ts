import type { Translate } from "@/shared/i18n/use-t";
import { APP_NAME, type NotifyKey } from "@/shared/watch/notify-switches";

/** Kalit nomi: qo'ng'iroq, SMS va "Boshqa ilovalar" tarjima qilinadi, ilova nomlari o'zgarmaydi. */
export function notifyLabel(key: NotifyKey, t: Translate): string {
  switch (key) {
    case "call":
      return t("watchNotify.call");
    case "sms":
      return t("watchNotify.sms");
    case "other":
      return t("watchNotify.other");
    default:
      return APP_NAME[key];
  }
}
