import { useState } from "react";
import { ActivityIndicator, View } from "react-native";

import { CusButton, CusCard, CusEmptyState, CusMenuTabs, CusScrollView, CusText } from "@/components/ui";
import type { MetricKey } from "@/features/home/api/get-metrics";
import { useMetrics } from "@/features/home/hooks/use-metrics";
import { WatchRequiredOverlay } from "@/features/watch";
import type { TranslationKey } from "@/shared/i18n/translations";
import { useT } from "@/shared/i18n/use-t";
import { useTabBarSpace } from "@/widgets/app-tabs/AppTabs";

import { myplanDemo } from "./api/myplan-demo";
import { PLAN_EXCLUDED, type SendFailure } from "./api/plans";
import type { Reminder } from "./api/reminders";
import { PlanCard } from "./components/plan-card";
import { RemindersSection } from "./components/reminders-section";
import { RoutinesSection } from "./components/routines-section";
import { SyncStatus } from "./components/sync-status";
import { type EditTarget, WatchRemindersSection } from "./components/watch-reminders-section";
import { useNow } from "./hooks/use-now";
import { usePlans } from "./hooks/use-plans";
import { useReminders } from "./hooks/use-reminders";
import { useRoutines } from "./hooks/use-routines";
import { useWatchReminders } from "./hooks/use-watch-reminders";
import { PlanSheet } from "./modals/plan-sheet";
import { ReminderSheet } from "./modals/reminder-sheet";
import { RoutineSheet } from "./modals/routine-sheet";
import { WatchReminderSheet } from "./modals/watch-reminder-sheet";

const SEND_ERROR: Record<SendFailure, TranslationKey> = {
  notReady: "plan.err.notReady",
  busy: "plan.err.busy",
  notRead: "plan.err.notRead",
  rejected: "plan.err.rejected",
};

type TabKey = "notify" | "routines" | "watch";

// Eslatmalar — oddiy bildirishnomalar: soat belgilangan vaqtda matn ko'rsatib tebranadi.
// Rutinalar — muntazam o'lchash: "o'lchov + necha daqiqada bir marta". Soat intervalni o'zi saqlay olsa (SDK
// `isSupportAutoMeasure`), jadval soatning o'ziga yoziladi; aks holda (S105/E500) jadvalni ilova yuritadi.
const TABS: { label: TranslationKey; value: TabKey }[] = [
  { label: "plan.tab.notify", value: "notify" },
  { label: "plan.tab.routines", value: "routines" },
  { label: "plan.tab.watch", value: "watch" },
];

// "Rejam": uch tab. "Eslatmalar" — soatdagi matnli eslatmalar, "Rutinalar" — muntazam o'lchash jadvali, "Soatda" —
// soatning o'z eslatmalari (harakatsizlik, suv, dori..., puls ogohlantirishi), ilovadan boshqariladi.
export function FeatureMyPlan() {
  const { metrics, loading } = useMetrics();
  const t = useT();
  const [tab, setTab] = useState<TabKey>("notify");
  // Soatning o'z jadvali (faqat intervalni qo'llaydigan soatda; Rutinalar tabi ochiqligida soatdan o'qiladi).
  const p = usePlans(tab === "routines");
  // Ilova yuritadigan rutinalar (telefonda saqlanadi).
  const routines = useRoutines();
  const [routineSheet, setRoutineSheet] = useState<{ open: boolean; editingKey: MetricKey | null; nonce: number }>({
    open: false,
    editingKey: null,
    nonce: 0,
  });
  const openRoutineSheet = (editingKey: MetricKey | null) =>
    setRoutineSheet((s) => ({ open: true, editingKey, nonce: s.nonce + 1 }));
  const reminders = useReminders();
  // `editing` — tahrirlanayotgan eslatma, null — yangisi.
  const [reminderSheet, setReminderSheet] = useState<{ open: boolean; editing: Reminder | null; nonce: number }>({
    open: false,
    editing: null,
    nonce: 0,
  });
  const openReminderSheet = (editing: Reminder | null) =>
    setReminderSheet((s) => ({ open: true, editing, nonce: s.nonce + 1 }));
  const now = useNow();
  // Soatning o'z eslatmalari ("Soatda" tabi ochiq bo'lganda o'qiladi).
  const watchRem = useWatchReminders(tab === "watch");
  const [watchSheet, setWatchSheet] = useState<{ open: boolean; target: EditTarget | null; nonce: number }>({
    open: false,
    target: null,
    nonce: 0,
  });
  const saveWatchReminder = (x: EditTarget) =>
    x.kind === "health" ? watchRem.setHealth(x.value) : x.kind === "longSeat" ? watchRem.setLongSeat(x.value) : watchRem.setHeart(x.value);
  const tabBarSpace = useTabBarSpace();

  // Sheet: ochiq-yopiqligi, qaysi reja tahrirlanayotgani va `nonce`.
  // nonce har ochilganda o'zgaradi, shunda sheet qoralamasi yangidan boshlanadi.
  const [sheet, setSheet] = useState<{ open: boolean; editingKey: MetricKey | null; nonce: number }>({
    open: false,
    editingKey: null,
    nonce: 0,
  });
  const openSheet = (editingKey: MetricKey | null) => setSheet((s) => ({ open: true, editingKey, nonce: s.nonce + 1 }));

  if (loading) {
    return (
      <View className="flex-1 items-center justify-center bg-background">
        <ActivityIndicator />
      </View>
    );
  }

  const planned = (key: MetricKey) => p.plans.some((x) => x.key === key);
  const canAdd = p.caps.some((c) => !planned(c.key) && !PLAN_EXCLUDED.includes(c.key));
  const failedTitles = p.error?.keys
    .map((k) => metrics.find((m) => m.key === k)?.title)
    .filter(Boolean)
    .join(", ");

  return (
    <View className="flex-1 bg-background">
      <View className="px-4 pb-3 pt-4">
        <CusText variant="title">{t("tabs.myplan")}</CusText>
        {myplanDemo() ? (
          <CusText variant="caption" tone="muted">
            {t("plan.demo")}
          </CusText>
        ) : null}
      </View>
      <CusMenuTabs tabs={TABS.map((x) => ({ label: t(x.label), value: x.value }))} value={tab} onChange={(v) => setTab(v as TabKey)} />

      <CusScrollView
        className="flex-1"
        contentContainerClassName="gap-4 p-4"
        contentContainerStyle={{ paddingBottom: tabBarSpace }}
        keyboardShouldPersistTaps="handled"
      >
        {tab === "watch" ? (
          <WatchRemindersSection
            data={watchRem.data}
            loading={watchRem.loading}
            saving={watchRem.saving}
            error={watchRem.error}
            saveError={watchRem.saveError}
            connected={watchRem.connected}
            onRetry={() => void watchRem.read()}
            onEdit={(target) => setWatchSheet((s) => ({ open: true, target, nonce: s.nonce + 1 }))}
            onToggle={(x) => void saveWatchReminder({ ...x, value: { ...x.value, on: !x.value.on } } as EditTarget)}
          />
        ) : tab === "notify" ? (
          <RemindersSection
            list={reminders.list}
            busy={reminders.busy}
            error={reminders.error}
            supported={reminders.supported}
            onAdd={() => openReminderSheet(null)}
            onEdit={openReminderSheet}
            onToggle={(id, open) => void reminders.setOpen(id, open)}
            onRetry={() => void reminders.read()}
          />
        ) : !p.supported ? (
          // Soat intervalli jadvalni qo'llamaydi (S105/E500): soatdan so'ramaymiz (SDK "This feature is not supported"
          // Toast'ini ko'rsatib, javob bermaydi). Jadvalni ilova yuritadi (lib/routine-runner.ts).
          <RoutinesSection
            routines={routines.routines}
            metrics={metrics}
            now={now}
            onAdd={() => openRoutineSheet(null)}
            onEdit={openRoutineSheet}
            onToggle={routines.toggle}
          />
        ) : (
          <>
            <CusText tone="muted">
              {t("plan.watchIntro")}
            </CusText>

            <SyncStatus
              connected={p.connected}
              reading={p.reading}
              loaded={p.loaded}
              changes={p.changes}
              activeCount={p.activeCount}
              onRefresh={p.read}
            />

            {!p.loaded ? (
              p.reading ? (
                <CusCard className="items-center gap-2 py-6">
                  <ActivityIndicator />
                  <CusText tone="muted">{t("plan.readingSchedule")}</CusText>
                </CusCard>
              ) : (
                <CusCard className="gap-2">
                  <CusText className="font-semibold">{t("plan.notReadTitle")}</CusText>
                  <CusText variant="caption" tone="muted">
                    {p.connected
                      ? t("plan.notReadConnected")
                      : t("plan.notReadOffline")}
                  </CusText>
                  {p.connected ? <CusButton title={t("common.reread")} variant="outline" size="sm" onPress={p.read} /> : null}
                </CusCard>
              )
            ) : p.caps.length === 0 ? (
              <CusCard>
                <CusEmptyState
                  title={t("plan.noAuto.title")}
                  description={t("plan.noAuto.desc")}
                />
              </CusCard>
            ) : p.plans.length === 0 ? (
              <CusCard>
                <CusEmptyState
                  title={t("plan.empty.title")}
                  description={t("plan.empty.desc")}
                  actionLabel={t("plan.empty.action")}
                  onAction={() => openSheet(null)}
                />
              </CusCard>
            ) : (
              <>
                {p.plans.map((plan) => {
                  const metric = metrics.find((m) => m.key === plan.key);
                  if (!metric) return null;
                  return (
                    <PlanCard
                      key={plan.key}
                      plan={plan}
                      metric={metric}
                      now={now}
                      onEdit={() => openSheet(plan.key)}
                      onToggle={() => p.toggle(plan.key)}
                    />
                  );
                })}
                {canAdd ? <CusButton title={t("plan.add")} variant="outline" onPress={() => openSheet(null)} /> : null}
              </>
            )}

            {p.error ? (
              <CusText tone="danger" className="text-center">
                {t(SEND_ERROR[p.error.reason])}
                {p.error.reason === "rejected" && failedTitles ? `: ${failedTitles}` : ""}
              </CusText>
            ) : null}

            {/* Soatga yuborish: faqat o'zgarish bo'lganda */}
            {p.changes > 0 ? (
              <View className="gap-2">
                <CusButton
                  title={t("plan.send", { n: p.changes })}
                  loading={p.sending}
                  disabled={!p.connected}
                  onPress={p.send}
                />
                <CusButton title={t("common.cancel")} variant="ghost" size="sm" disabled={p.sending} onPress={p.discard} />
              </View>
            ) : null}
          </>
        )}
      </CusScrollView>

      {/* Soat ulanmagan bo'lsa butun sahifa (tablar ham) ustida xira fon va "Soat ulanmagan" (header va tab bar ochiq) */}
      <WatchRequiredOverlay description="watch.needed.myplan" />

      <PlanSheet
        key={sheet.nonce}
        visible={sheet.open}
        onClose={() => setSheet((s) => ({ ...s, open: false }))}
        metrics={metrics}
        plans={p.plans}
        caps={p.caps}
        editingKey={sheet.editingKey}
        onSave={p.upsert}
        onDelete={p.remove}
      />

      <RoutineSheet
        key={`routine-${routineSheet.nonce}`}
        visible={routineSheet.open}
        onClose={() => setRoutineSheet((s) => ({ ...s, open: false }))}
        metrics={metrics}
        routines={routines.routines}
        editingKey={routineSheet.editingKey}
        onSave={routines.upsert}
        onDelete={routines.remove}
      />

      <WatchReminderSheet
        key={`watch-${watchSheet.nonce}`}
        target={watchSheet.target}
        visible={watchSheet.open}
        saving={watchRem.saving}
        onClose={() => setWatchSheet((s) => ({ ...s, open: false }))}
        onSave={saveWatchReminder}
      />

      <ReminderSheet
        key={`reminder-${reminderSheet.nonce}`}
        visible={reminderSheet.open}
        onClose={() => setReminderSheet((s) => ({ ...s, open: false }))}
        metrics={metrics}
        busy={reminders.busy}
        editing={reminderSheet.editing}
        onSave={(hour, minute, content) => {
          const editing = reminderSheet.editing;
          return editing ? reminders.edit(editing, hour, minute, content) : reminders.add(hour, minute, content);
        }}
        onDelete={reminders.remove}
      />
    </View>
  );
}
