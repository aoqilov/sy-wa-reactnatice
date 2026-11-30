import { View } from "react-native";

import { CusBottomSheet, CusButton, CusText } from "@/components/ui";
import { useT } from "@/shared/i18n/use-t";

import type { Metric } from "../api/get-metrics";
import { GuideAnimation } from "../components/guide-animation";

type Props = {
  metric: Metric;
  visible: boolean;
  /** "Ha, boshlash": o'lchov boshlanadi. */
  onConfirm: () => void;
  /** "Yo'q" yoki yopish: o'lchov boshlanmaydi. */
  onClose: () => void;
};

// O'lchashdan oldin holatni tekshirish (qon bosimi): qo'l va soat holati bo'yicha video (animatsiya) va savol
// "Siz shu holatdamisiz?". Faqat "Ha" bosilganda o'lchov boshlanadi. Tugmalar pastda qotib turadi (scroll'siz).
export function PositionCheckSheet({ metric, visible, onConfirm, onClose }: Props) {
  const t = useT();

  return (
    <CusBottomSheet
      visible={visible}
      onClose={onClose}
      initialSnap="full"
      title={t("measure.position.title", { v: metric.title })}
      footer={
        <>
          <CusButton title={t("measure.position.yes")} onPress={onConfirm} />
          <CusButton variant="outline" title={t("measure.position.no")} onPress={onClose} />
        </>
      }
    >
      <View className="gap-4">
        <GuideAnimation metricKey={metric.key} />
        <View className="gap-1">
          <CusText variant="title" className="text-center">
            {t("measure.position.question")}
          </CusText>
          <CusText tone="muted" className="text-center">
            {t("measure.position.hint")}
          </CusText>
        </View>
      </View>
    </CusBottomSheet>
  );
}
