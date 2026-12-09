import Octicons from "@expo/vector-icons/Octicons";
import { Modal, StyleSheet, View } from "react-native";

import { CusButton, CusCard, CusText } from "@/components/ui";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";

type Props = {
  visible: boolean;
  onClose: () => void;
};

// O'lchov soat taqilmagani uchun to'xtaganda (`notWorn`): ekran o'rtasida sabab va "Yopish". Natija saqlanmagan.
// Faqat "Yopish" (yoki Android'dagi "Orqaga") yopadi: fonga tegish yopmaydi, xabar tasodifan o'tib ketmasin.
export function NotWornDialog({ visible, onClose }: Props) {
  const t = useT();
  const danger = useThemeColor("danger", "#E0342F");

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent navigationBarTranslucent onRequestClose={onClose}>
      <View accessibilityViewIsModal style={styles.backdrop} className="items-center justify-center px-6">
        <CusCard className="w-full max-w-sm items-center gap-3 py-6">
          <View className="h-14 w-14 items-center justify-center rounded-full bg-danger-soft">
            <Octicons name="alert" size={28} color={danger} />
          </View>
          <CusText variant="heading" className="text-center">
            {t("measure.notWorn.title")}
          </CusText>
          <CusText tone="muted" className="text-center">
            {t("measure.notWorn.text")}
          </CusText>
          <CusButton title={t("common.close")} className="mt-2 self-stretch" onPress={onClose} />
        </CusCard>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.55)" },
});
