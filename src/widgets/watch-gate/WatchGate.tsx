import { useEffect } from "react";
import { BackHandler, View } from "react-native";

import { WatchConnectScreen } from "@/features/watch";
import {
  closeWatchConnect,
  CONNECT_SUPPORTED,
  useWatchConnectOpen,
} from "@/shared/watch/connect-prompt";
import { useWatchConnection } from "@/shared/watch/watch-connection";

// "Soatni ulang" oynasi: butun ilova (header, tablar) ustida to'liq ekran. Ilovani to'smaydi: faqat so'ralganda ochiladi
// (shared/watch/connect-prompt.ts), yopish tugmasi yoki Android "orqaga" bilan yopiladi, soat ulangach o'zi yopiladi.
// Asosiy ilova ostida mountda qoladi (holati yo'qolmaydi).
export function WatchGate() {
  const open = useWatchConnectOpen();
  const { status } = useWatchConnection();
  const ready = status === "ready";
  const visible = CONNECT_SUPPORTED && open && !ready;

  useEffect(() => {
    if (ready) closeWatchConnect();
  }, [ready]);

  useEffect(() => {
    if (!visible) return;
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      closeWatchConnect();
      return true;
    });
    return () => sub.remove();
  }, [visible]);

  if (!visible) return null;

  return (
    // zIndex/elevation: Android'da tab bar (elevation) ustida turishi uchun
    <View className="absolute inset-0 bg-background" style={{ zIndex: 100, elevation: 100 }}>
      <WatchConnectScreen onClose={closeWatchConnect} />
    </View>
  );
}
