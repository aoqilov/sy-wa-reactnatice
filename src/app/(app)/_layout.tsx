import { useEffect } from "react";
import { View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useWatchPersonSync } from "@/features/activity";
import { useRoutineNoticeTexts } from "@/features/myplan/hooks/use-routine-notice-texts";
import { startRoutineRunner } from "@/features/myplan/lib/routine-runner";
import { useWatchNotifyDefaults } from "@/features/watch/hooks/use-notify-defaults";
import { useWatchBackgroundTexts } from "@/shared/watch/use-background-texts";
import { AppHeader } from "@/widgets/app-header/AppHeader";
import { AppTabs } from "@/widgets/app-tabs/AppTabs";
import { InAppNotice } from "@/widgets/in-app-notice/InAppNotice";
import { WatchGate } from "@/widgets/watch-gate/WatchGate";

// Asosiy ilova (header + tab bar). Faqat profil to'ldirilgandan keyin ochiladi — root layout himoyalaydi.
// Soatsiz ham ishlaydi (2026-12-09): ro'yxatdan o'tgach Bosh sahifa ochiladi. "Soatni ulang" (WatchGate) faqat
// so'ralganda ochiladi: header'dagi "Soat ulanmagan" yoki bo'limlardagi "Soatni ulash" tugmasi.
export default function AppLayout() {
  const insets = useSafeAreaInsets();

  // Rejam → Rutinalar: jadval bo'yicha o'lchashni so'rab turadi (ilova ochiq va soat ulangan bo'lganda).
  useEffect(() => startRoutineRunner(), []);
  // Bo'y, vazn, yosh, jins va qadam/uyqu maqsadi soatga: ulanganda va o'zgarganda (soat kkal/masofani shundan hisoblaydi).
  useWatchPersonSync();
  // Android: soat fonda ulanib turadi; servis bildirishnomasi joriy tilda.
  useWatchBackgroundTexts();
  // Android: servis bildirishnomasida rutinalar ("Soat har 5 daqiqada puls o'lchaydi") joriy tilda.
  useRoutineNoticeTexts();
  // iPhone: birinchi ulanishda soatda ilovalar bildirishnomalari o'chiriladi, rutina bo'lsa "Boshqa ilovalar" yoqiladi.
  useWatchNotifyDefaults();

  return (
    <View className="flex-1 bg-background">
      <AppHeader />
      <AppTabs />

      {/* Pastki safe area: tepadagi header kabi `surface` rangda (tab bar bu chiziq ustida suzib turadi) */}
      <View
        pointerEvents="none"
        className="absolute inset-x-0 bottom-0 bg-surface"
        style={{ height: insets.bottom }}
      />

      {/* Ochilganda hamma narsa (header, tab bar, pastki chiziq) ustida turadi */}
      <WatchGate />

      {/* Ilova ichidagi bildirishnoma (oila takliflari): hammasidan ustun */}
      <InAppNotice />
    </View>
  );
}
