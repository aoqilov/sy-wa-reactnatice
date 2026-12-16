import { useEffect, useRef, useState } from "react";
import { Share, View } from "react-native";

import { CusButton, CusText } from "@/components/ui";
import { createRawProbe, rawProbeSupported } from "@/shared/watch/raw-probe";

const MODES = ["Только вибрация", "Вибрация + звонок", "Без звука"] as const;

/**
 * Sinov paneli: soatdagi "Входящий звонок" rejimining komandasini topish (raw-probe.ts). VAQTINCHALIK: komanda topilib,
 * call-ring-choice.tsx ga ulangach o'chiriladi. Sinov panelining qolgani kabi matnlar i18n'siz.
 */
export function CallRingProbe({ ready }: { ready: boolean }) {
  const probe = useRef<ReturnType<typeof createRawProbe> | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [done, setDone] = useState<readonly string[]>([]);
  const [failed, setFailed] = useState(false);
  const [report, setReport] = useState("");

  useEffect(() => () => probe.current?.stop(), []);

  if (!rawProbeSupported()) return null;

  const take = async (mode: string) => {
    setBusy(mode);
    const session = (probe.current ??= createRawProbe());
    const ok = await session.take(mode);
    setBusy(null);
    setFailed(!ok);
    if (!ok) return;
    setDone((prev) => [...prev.filter((m) => m !== mode), mode]);
    setReport(session.report());
  };

  return (
    <View className="gap-2">
      <CusText variant="heading" className="mt-2">
        {"Qo'ng'iroq rejimini aniqlash"}
      </CusText>
      <CusText variant="caption" tone="muted">
        {
          "1. Soatda “Входящий звонок” ichida rejimni tanlang. 2. Shu nomli tugmani bosing va ✓ chiqishini kuting (8 soniya). 3. Uchala rejim uchun takrorlang va natijani ulashing. Soat faqat o'qiladi, sozlamalari o'zgarmaydi."
        }
      </CusText>
      <View className="flex-row flex-wrap gap-2">
        {MODES.map((mode) => (
          <CusButton
            key={mode}
            title={busy === mode ? "O'qilmoqda..." : `${done.includes(mode) ? "✓ " : ""}${mode}`}
            size="sm"
            variant={done.includes(mode) ? "outline" : undefined}
            disabled={!ready || busy !== null}
            onPress={() => void take(mode)}
          />
        ))}
      </View>
      {failed ? (
        <CusText variant="caption" tone="danger">
          {"Soat javob bermadi. Qayta bosing."}
        </CusText>
      ) : null}
      {done.length >= 2 ? (
        <>
          <CusButton
            title="Natijani ulashish"
            size="sm"
            disabled={busy !== null}
            onPress={() => void Share.share({ message: report }).catch(() => {})}
          />
          <CusText variant="caption" tone="muted" selectable>
            {report}
          </CusText>
        </>
      ) : null}
    </View>
  );
}
