import { useEffect, useMemo, useState } from "react";

import { loadStepDays, stepDayKey, subscribeStepHistory } from "@/shared/watch/step-history";

import { loadCachedToday, type TodayActivity } from "../api/activity";
import { loadStepHistory, type StepDay, withToday } from "../api/step-history";

/**
 * Kunlar bo'yicha qadamlar (yangisi birinchi). Saqlangani History sinxronidan keladi (soatning 5 daqiqalik ma'lumoti),
 * bugungi kun `today` (jonli `readSportStep`) yoki berilmasa keshdagi bugungi qiymat bilan to'ldiriladi.
 * Soatdan o'zi o'qimaydi: jonli qiymatni chaqiruvchi beradi (Home va qadam sahifasi `useTodayActivity` bilan).
 */
export function useStepHistory(today?: TodayActivity | null) {
  const [days, setDays] = useState<StepDay[] | null>(null);
  const [cached, setCached] = useState<TodayActivity | null>(null);

  useEffect(() => {
    let active = true;
    void loadStepHistory().then((d) => active && setDays(d));
    void loadCachedToday().then((c) => active && setCached(c));
    const off = subscribeStepHistory(() => {
      void loadStepDays().then((d) => active && setDays([...d]));
    });
    return () => {
      active = false;
      off();
    };
  }, []);

  const live = today ?? cached;
  return useMemo(() => (days ? withToday(days, live) : null), [days, live]);
}

export type YesterdaySteps = {
  /** Kecha shu vaqtgacha (bugungi qiymat o'qilgan soat-daqiqagacha). */
  soFar: number;
  /** Kecha kun bo'yi. */
  total: number;
};

/**
 * Kechagi qadamlar `at` vaqtigacha: bugungi qisman kun kechagi butun kun bilan emas, shu soatgacha bo'lgani bilan
 * solishtiriladi (aks holda ertalab har doim "kam" chiqadi). 30 daqiqalik bo'laklardan, joriy bo'lak ulushi bilan.
 * Kecha yozilmagan yoki bo'laklari yo'q (faqat jami saqlangan) bo'lsa — null.
 */
export function useYesterdaySteps(at: number | null): YesterdaySteps | null {
  const days = useStepHistory();
  return useMemo(() => {
    if (!days || at === null) return null;
    const now = new Date(at);
    const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1).getTime();
    const day = days.find((d) => d.key === stepDayKey(yesterday));
    if (!day || day.slots.every((v) => v <= 0)) return null;
    const minutes = now.getHours() * 60 + now.getMinutes();
    const slot = Math.floor(minutes / 30);
    const before = day.slots.slice(0, slot).reduce((a, b) => a + b, 0);
    const current = (day.slots[slot] ?? 0) * ((minutes % 30) / 30);
    return { soFar: Math.round(before + current), total: day.steps };
  }, [days, at]);
}
