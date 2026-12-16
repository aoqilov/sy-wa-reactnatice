import watchModule, { type WatchEvent } from "../../../modules/veepoo-watch";

// SDK'da yo'q sozlamaning komandasini topish (Android, sinov paneli). Soatdagi sozlama har holatga qo'yilib, ma'lum
// sozlamalar o'qiladi va xom javoblar solishtiriladi: faqat shu sozlamaga bog'liq bayt farq qiladi. Soat o'zgarishni o'zi
// xabar qilsa, u kadrlar ham yig'iladi. Faqat o'qiladi: soatga hech narsa yozilmaydi.

type Step = { op: string; title: string; read: () => void };

/** So'rovlar SDK'niki bilan bir xil (AAR'dan). op — javobning birinchi bayti. */
const STEPS: readonly Step[] = [
  { op: "b8", title: "umumiy kalitlar", read: () => watchModule?.readAutoSwitches() },
  { op: "ad", title: "bildirishnoma kalitlari", read: () => watchModule?.readNotificationSwitches() },
  { op: "bd", title: "klassik Bluetooth", read: () => watchModule?.readBtInfo?.() },
  { op: "ce", title: "tebranish kuchi", read: () => watchModule?.sendRaw?.("ce030001a00401000000") },
  { op: "03", title: "kam quvvat", read: () => watchModule?.sendRaw?.("030202".padEnd(40, "0")) },
];
const REPLY_MS = 1_500;
const MAX_REPORTS = 40;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** op → soat javoblari (hex, takrorsiz, tartiblangan). */
type Snapshot = Record<string, string[]>;

export const rawProbeSupported = () => typeof watchModule?.setRawLog === "function";

/** Bitta solishtirish seansi: `take` har holatda bir marta, `stop` oxirida. */
export function createRawProbe() {
  const snapshots = new Map<string, Snapshot>();
  const reports: string[] = [];
  let current: Snapshot | null = null;

  const sub = watchModule?.addListener("event", (e: WatchEvent) => {
    if (e.type !== "raw" || typeof e.hex !== "string") return;
    const op = e.hex.slice(0, 2);
    if (!current) {
      reports.push(e.hex);
      if (reports.length > MAX_REPORTS) reports.shift();
    } else if (STEPS.some((s) => s.op === op)) {
      const seen = (current[op] ??= []);
      if (!seen.includes(e.hex)) seen.push(e.hex);
    }
  });
  watchModule?.setRawLog?.(true);

  return {
    /** Soat `label` holatida turganda sozlamalarni o'qiydi. Birorta javob kelmasa — false. */
    async take(label: string): Promise<boolean> {
      const snapshot: Snapshot = {};
      current = snapshot;
      for (const step of STEPS) {
        step.read();
        await sleep(REPLY_MS);
      }
      current = null;
      for (const frames of Object.values(snapshot)) frames.sort();
      if (Object.keys(snapshot).length === 0) return false;
      snapshots.set(label, snapshot);
      return true;
    },
    report: () => compare(snapshots, reports),
    stop() {
      sub?.remove();
      watchModule?.setRawLog?.(false);
    },
  };
}

function compare(snapshots: ReadonlyMap<string, Snapshot>, reports: readonly string[]): string {
  const labels = [...snapshots.keys()];
  const lines: string[] = [];
  for (const { op, title } of STEPS) {
    const rows = labels.map((label) => (snapshots.get(label)?.[op] ?? []).join(" ") || "javob yo'q");
    const same = new Set(rows).size <= 1;
    lines.push(`${op} ${title}: ${same ? "bir xil" : "FARQ BOR"}`);
    if (same) lines.push(`  ${rows[0] ?? ""}`);
    else rows.forEach((row, i) => lines.push(`  [${labels[i]}] ${row}`));
  }
  lines.push("", "Soat o'zi yuborgan kadrlar:", ...(reports.length > 0 ? reports.map((r) => `  ${r}`) : ["  yo'q"]));
  return lines.join("\n");
}
