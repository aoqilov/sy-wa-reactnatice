import Octicons from "@expo/vector-icons/Octicons";
import { useEffect, useState } from "react";
import { ActivityIndicator, Linking, Platform, Pressable, ScrollView, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { CusButton, CusCard, CusImage, CusListItem, CusText } from "@/components/ui";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";
import { localizeConnectionMessage } from "@/shared/watch/connection-message";
import { type LastWatch, loadLastWatch } from "@/shared/watch/last-watch";
import {
  type DisconnectAllResult,
  disconnectAllWatches,
  rememberWatchName,
  useWatchConnection,
} from "@/shared/watch/watch-connection";
import { useWatchLog } from "@/shared/watch/watch-log";
import { type ScanProblem, useWatchScanner } from "@/shared/watch/use-watch-scanner";

const APP_ICON = require("../../../assets/images/icon.png");
const LOG_SHOWN = 60; // ulanish ekranida jurnalning oxirgi qatorlari (to'liq jurnal `/watch` panelida)

const PROBLEM_TEXT = {
  permission: "watchConnect.problem.permission",
  permissionBlocked: "watchConnect.problem.permissionBlocked",
  bluetoothOff: "watchConnect.problem.bluetoothOff",
  error: "watchConnect.problem.error",
} as const satisfies Record<ScanProblem, string>;

/** Telefonning Bluetooth sozlamalari (Android); iOS'da ilova sozlamalari (Bluetooth sahifasiga to'g'ridan-to'g'ri yo'l yo'q). */
function openBluetoothSettings() {
  if (Platform.OS === "android") {
    Linking.sendIntent("android.settings.BLUETOOTH_SETTINGS").catch(() => Linking.openSettings());
  } else {
    Linking.openSettings().catch(() => {});
  }
}

// "Soatni ulang" — to'liq ekranli oyna (widgets/watch-gate): soatni Bluetooth orqali topib ulaydi. Ilovani to'smaydi:
// `onClose` (tepadagi X) bilan yopiladi, soat ulangach o'zi yopiladi.
export function WatchConnectScreen({ onClose }: { onClose: () => void }) {
  const t = useT();
  const insets = useSafeAreaInsets();
  const { status, message, reason } = useWatchConnection();
  const scanner = useWatchScanner();
  const log = useWatchLog();
  const [showLog, setShowLog] = useState(false);
  const [last, setLast] = useState<LastWatch | null>(null);
  // "Hamma soatlarni uzish": jarayon va natija (sahifa tepasida ko'rinadi).
  const [unpairing, setUnpairing] = useState(false);
  const [unpairResult, setUnpairResult] = useState<DisconnectAllResult | null>(null);
  const muted = useThemeColor("muted", "#6B7385");

  useEffect(() => {
    loadLastWatch().then(setLast);
  }, []);

  const connecting = status === "connecting";
  const unavailable = status === "unavailable";
  // Bluetooth o'chiq/o'chirilgan — xato emas: qizil o'rniga oddiy matn va "Bluetooth'ni yoqish" tugmasi.
  const bluetoothOff = reason === "bluetoothOff" || scanner.problem === "bluetoothOff";

  const disconnectAll = () => {
    if (unpairing) return;
    scanner.retry(); // skan to'xtaydi, topilganlar ro'yxati tozalanadi
    setUnpairResult(null);
    setUnpairing(true);
    disconnectAllWatches()
      .then(setUnpairResult)
      .finally(() => setUnpairing(false));
  };

  return (
    <ScrollView
      className="flex-1 bg-background"
      contentContainerClassName="items-center gap-3 px-6"
      contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: insets.bottom + 32 }}
      keyboardShouldPersistTaps="handled"
    >
      <View className="w-full flex-row justify-end">
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={t("common.close")}
          onPress={onClose}
          hitSlop={8}
          className="h-11 w-11 items-center justify-center rounded-full active:bg-surface-alt"
        >
          <Octicons name="x" size={24} color={muted} />
        </Pressable>
      </View>

      {/* Sahifa boshida: telefonga ulangan hamma soatlarni uzish (soat boshqa telefon/ilovaga ulanib qolganda) */}
      {!unavailable ? (
        <View className="mb-4 w-full gap-2 rounded-2xl border border-border bg-surface p-3">
          <CusButton
            title={unpairing ? t("watchConnect.disconnectAll.working") : t("watchConnect.disconnectAll")}
            variant="outline"
            loading={unpairing}
            disabled={unpairing}
            onPress={disconnectAll}
          />
          {unpairResult === null ? (
            <CusText variant="caption" tone="muted" className="text-center">
              {t("watchConnect.disconnectAll.hint")}
            </CusText>
          ) : !unpairResult.ok ? (
            <CusText tone="warning" className="text-center">
              {t("watchConnect.disconnectAll.outdated")}
            </CusText>
          ) : unpairResult.left.length > 0 ? (
            <View className="gap-2">
              <CusText tone="warning" className="text-center">
                {t("watchConnect.disconnectAll.left", { names: unpairResult.left.join(", ") })}
              </CusText>
              <CusButton
                title={t("watchConnect.openBluetooth")}
                variant="ghost"
                size="sm"
                onPress={openBluetoothSettings}
              />
            </View>
          ) : (
            <CusText tone="success" className="text-center">
              {t("watchConnect.disconnectAll.done")}
            </CusText>
          )}
        </View>
      ) : null}

      {/* Ilova ikonkasi; ulanayotganda ustida spinner */}
      <View className="h-24 w-24 items-center justify-center">
        <CusImage source={APP_ICON} contentFit="contain" className="h-24 w-24 rounded-3xl" />
        {connecting ? (
          <View className="absolute inset-0 items-center justify-center rounded-3xl bg-black/25">
            <ActivityIndicator color="#FFFFFF" />
          </View>
        ) : null}
      </View>

      <CusText variant="title" className="text-center">
        {t("watchConnect.title")}
      </CusText>
      <CusText tone="muted" className="text-center">
        {t("watchConnect.subtitle")}
      </CusText>

      {unavailable ? (
        <View className="mt-4 w-full gap-3">
          <CusText tone="danger" className="text-center">
            {t("watchConnect.unavailable")}
          </CusText>
        </View>
      ) : connecting ? (
        <View className="mt-4 w-full gap-3">
          <CusText className="text-center font-semibold">{t("watchConnect.connecting")}</CusText>
          <CusText tone="muted" className="text-center">
            {t("watchConnect.confirmOnWatch")}
          </CusText>
          <CusButton title={t("watchConnect.cancel")} variant="outline" onPress={scanner.cancelConnect} />
        </View>
      ) : (
        <View className="mt-2 w-full gap-3">
          <CusText variant="caption" tone="muted" className="text-center">
            {t("watchConnect.hint")}
          </CusText>

          {bluetoothOff ? (
            <View className="gap-2">
              <CusText tone="muted" className="text-center">
                {reason === "bluetoothOff" && scanner.problem !== "bluetoothOff"
                  ? t("watchConnect.bluetoothTurnedOff")
                  : t("watchConnect.problem.bluetoothOff")}
              </CusText>
              <CusButton
                title={t("watchConnect.enableBluetooth")}
                variant="outline"
                size="sm"
                onPress={scanner.enableBluetooth}
              />
            </View>
          ) : message ? (
            // Oxirgi ulanish xato bilan tugagan (masalan parol noto'g'ri): sababi native qatlamdan, joriy tilga o'girilgan
            <CusText tone="danger" className="text-center">
              {localizeConnectionMessage(message, t)}
            </CusText>
          ) : null}

          {scanner.problem && scanner.problem !== "bluetoothOff" ? (
            <View className="gap-2">
              <CusText tone="danger" className="text-center">
                {t(PROBLEM_TEXT[scanner.problem])}
              </CusText>
              {scanner.problem === "permissionBlocked" ? (
                <CusButton
                  title={t("watchConnect.openSettings")}
                  variant="outline"
                  size="sm"
                  onPress={() => Linking.openSettings()}
                />
              ) : null}
            </View>
          ) : null}

          {last ? (
            <CusButton
              title={t("watchConnect.reconnect", { name: last.name ?? t("watch.fallbackName") })}
              variant="outline"
              onPress={() => {
                rememberWatchName(last.id, last.name); // skan qilmaganimiz uchun nomini o'zimiz beramiz
                scanner.connect(last.id);
              }}
            />
          ) : null}

          <CusButton
            title={scanner.scanning ? t("watchConnect.scanning") : t("watchConnect.scan")}
            loading={scanner.scanning}
            onPress={scanner.start}
          />
          {scanner.scanning ? (
            <CusButton title={t("watchConnect.stop")} variant="ghost" size="sm" onPress={scanner.stop} />
          ) : null}

          {/* Ulanish chiqmasa: Bluetooth aloqasini uzib, boshidan boshlash */}
          <CusButton title={t("watchConnect.retry")} variant="ghost" size="sm" onPress={scanner.retry} />

          {scanner.devices.length > 0 ? (
            <View className="mt-2 gap-2">
              <CusText variant="heading">{t("watchConnect.found")}</CusText>
              <CusCard className="p-0">
                {scanner.devices.map((device, index) => (
                  <View key={device.id} className={index > 0 ? "border-t border-border" : ""}>
                    <CusListItem
                      title={device.name}
                      subtitle={`${device.id} · ${device.rssi} dBm`}
                      left={<Octicons name="clock" size={18} color={muted} />}
                      right={<Octicons name="chevron-right" size={18} color={muted} />}
                      onPress={() => scanner.connect(device.id)}
                    />
                  </View>
                ))}
              </CusCard>
            </View>
          ) : scanner.searched && !scanner.scanning && !scanner.problem ? (
            <CusText tone="muted" className="text-center">
              {t("watchConnect.nothingFound")}
            </CusText>
          ) : null}
        </View>
      )}

      {/* Diagnostika: ulanish jurnali shu yerda ham (to'liq jurnal `/watch` sahifasida) */}
      <View className="mt-4 w-full gap-1">
        <CusButton
          title={showLog ? t("watchConnect.hideLog") : t("watchConnect.showLog")}
          variant="ghost"
          size="sm"
          onPress={() => setShowLog((v) => !v)}
        />
        {showLog
          ? log.slice(0, LOG_SHOWN).map((line, i) => (
              <CusText key={`${i}-${line.slice(0, 12)}`} variant="caption" tone="muted" selectable>
                {line}
              </CusText>
            ))
          : null}
      </View>
    </ScrollView>
  );
}
