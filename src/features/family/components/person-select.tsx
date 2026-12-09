import Octicons from "@expo/vector-icons/Octicons";
import { useEffect } from "react";
import { View } from "react-native";

import { CusAvatar, CusSelect } from "@/components/ui";
import type { CusSelectOption } from "@/components/ui/CusSelect";
import { useT } from "@/shared/i18n/use-t";
import { useThemeColor } from "@/shared/theme/use-theme-color";
import { loadLastWatch } from "@/shared/watch/last-watch";

import { getFamilyState, selectPerson } from "../api/family-store";
import { useFamily } from "../hooks/use-family";

/** "Men" qiymati (foydalanuvchi id'lari bilan to'qnashmaydi). */
const ME = "__me__";

// Ilova har ishga tushganda bir marta tekshiriladi (pastda).
let defaultChecked = false;

// History tepasi: kimning ma'lumoti ko'rinadi — "Men" yoki ma'lumotini menga ulashgan qarindosh ("Otam").
// Select: qarindosh ko'p bo'lsa ham bir qatorda turadi, ro'yxatda nomi bilan birga to'liq ismi ham chiqadi (ikkita
// "Otam" ajraladi). Kiruvchi taklif qabul qilinganda shu yerga qo'shiladi. Hech kim bo'lmasa qator umuman chiqmaydi.
export function PersonSelect() {
  const t = useT();
  const primary = useThemeColor("primary", "#1E6FEB");
  const { loaded, watching, selected } = useFamily();

  // Soati yo'q (telefonga hech qachon soat ulanmagan) odamning o'z ma'lumoti yo'q, u qarindoshini kuzatadi: Tarix
  // ochilganda birinchi qarindosh tanlanadi. Ilova har ishga tushganda bir marta: keyin "Men" ni tanlasa, o'zgarmaydi.
  useEffect(() => {
    if (defaultChecked || !loaded || watching.length === 0) return;
    defaultChecked = true;
    if (selected !== null) return;
    const first = watching[0].user.id;
    void loadLastWatch().then((last) => {
      if (!last && getFamilyState().selected === null) selectPerson(first);
    });
  }, [loaded, watching, selected]);

  if (watching.length === 0) return null;

  const options: CusSelectOption[] = [
    {
      value: ME,
      label: t("family.me"),
      icon: (
        <View className="h-8 w-8 items-center justify-center rounded-full bg-primary-soft">
          <Octicons name="person" size={16} color={primary} />
        </View>
      ),
    },
    ...watching.map((e) => ({
      value: e.user.id,
      label: e.link.myLabel || e.name,
      description: e.link.myLabel ? e.name : undefined,
      icon: <CusAvatar name={e.name} size="sm" />,
    })),
  ];
  // Tanlangan qarindosh ro'yxatdan chiqib ketgan bo'lsa, History "Men" ni ko'rsatadi (useHistoryPerson): select ham.
  const value = selected && watching.some((e) => e.user.id === selected) ? selected : ME;

  return (
    <View className="border-b border-border bg-surface px-4 py-2">
      <CusSelect options={options} value={value} onChange={(v) => selectPerson(v === ME ? null : v)} />
    </View>
  );
}
