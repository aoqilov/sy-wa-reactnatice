import { Text, TextProps } from "react-native";

type Variant = "title" | "heading" | "body" | "caption";
type Tone = "default" | "muted" | "primary" | "danger" | "success" | "warning";

type Props = TextProps & {
  variant?: Variant;
  tone?: Tone;
  className?: string;
};

const variantStyles: Record<Variant, string> = {
  title: "text-2xl font-bold",
  heading: "text-lg font-semibold",
  body: "text-base",
  caption: "text-xs",
};

const toneStyles: Record<Tone, string> = {
  default: "text-foreground",
  muted: "text-muted",
  primary: "text-primary",
  danger: "text-danger",
  success: "text-success",
  warning: "text-warning",
};

/** Shrift o'lchami klassi (rang emas): text-xs … text-9xl, text-[18px]. */
const SIZE_CLASS = /^text-(xs|sm|base|lg|xl|[2-9]xl|\[.+\])$/;

// `className` da o'lcham berilsa, variantning o'lchami qo'shilmaydi. Aks holda ikkalasi ham turadi va qaysi biri
// yutishi CSS tartibiga bog'liq: Tailwind text-2xl/3xl ni text-base dan OLDIN yozadi, shuning uchun
// `className="text-3xl"` variant "body" (text-base) ostida 16px bo'lib qolardi.
export function CusText({ variant = "body", tone = "default", className = "", ...rest }: Props) {
  const ownSize = className.split(/\s+/).some((c) => SIZE_CLASS.test(c));
  const base = ownSize
    ? variantStyles[variant]
        .split(" ")
        .filter((c) => !SIZE_CLASS.test(c))
        .join(" ")
    : variantStyles[variant];
  return <Text className={`${base} ${toneStyles[tone]} ${className}`} {...rest} />;
}
