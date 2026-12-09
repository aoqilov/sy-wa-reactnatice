import { View } from "react-native";
import Svg, { Circle, Path, Rect } from "react-native-svg";

export type FlagCountry = "uz" | "ru";

/** Besh qirrali yulduz (markazi cx, cy; tashqi radius r) — SVG path. */
function star(cx: number, cy: number, r: number): string {
  const points = Array.from({ length: 10 }, (_, i) => {
    const radius = i % 2 === 0 ? r : r * 0.4;
    const angle = -Math.PI / 2 + (i * Math.PI) / 5;
    return `${(cx + radius * Math.cos(angle)).toFixed(2)},${(cy + radius * Math.sin(angle)).toFixed(2)}`;
  });
  return `M${points.join("L")}Z`;
}

// O'zbekiston bayrog'idagi 12 yulduz: yuqoridan 3, 4, 5 ta, o'ng tomonga tekislangan (viewBox 500×250).
const UZ_STARS = [
  ...[182, 206, 230].map((x) => star(x, 18, 8)),
  ...[158, 182, 206, 230].map((x) => star(x, 42, 8)),
  ...[134, 158, 182, 206, 230].map((x) => star(x, 66, 8)),
].join("");

function Uzbekistan() {
  return (
    // 2:1 bayroq 7:5 qutiga: chap tomoni (oy va yulduzlar) ko'rinib turadi
    <Svg width="100%" height="100%" viewBox="0 0 500 250" preserveAspectRatio="xMinYMid slice">
      <Rect width={500} height={250} fill="#1EB53A" />
      <Rect width={500} height={125} fill="#0099B5" />
      <Rect y={80} width={500} height={90} fill="#CE1126" />
      <Rect y={85} width={500} height={80} fill="#FFFFFF" />
      <Circle cx={70} cy={40} r={30} fill="#FFFFFF" />
      <Circle cx={80} cy={40} r={30} fill="#0099B5" />
      <Path d={UZ_STARS} fill="#FFFFFF" />
    </Svg>
  );
}

function Russia() {
  return (
    <Svg width="100%" height="100%" viewBox="0 0 9 6" preserveAspectRatio="none">
      <Rect width={9} height={2} fill="#FFFFFF" />
      <Rect y={2} width={9} height={2} fill="#0039A6" />
      <Rect y={4} width={9} height={2} fill="#D52B1E" />
    </Svg>
  );
}

// Kichik bayroq (til tanlashda): oq chiziq fon bilan qo'shilib ketmasligi uchun ingichka chegara bilan.
export function Flag({ country, width = 28 }: { country: FlagCountry; width?: number }) {
  return (
    <View
      className="overflow-hidden rounded border border-border"
      style={{ width, height: Math.round((width * 5) / 7) }}
    >
      {country === "uz" ? <Uzbekistan /> : <Russia />}
    </View>
  );
}
