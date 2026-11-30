// O'zbekiston raqamlari: bazada "998901234567" ko'rinishida (faqat raqamlar) saqlanadi.

/** "+998 90 123-45-67", "998901234567", "901234567" → "998901234567". Noto'g'ri bo'lsa null. */
export function normalizePhone(input: string): string | null {
  const digits = input.replace(/\D/g, "");
  if (digits.length === 9) return `998${digits}`;
  if (digits.length === 12 && digits.startsWith("998")) return digits;
  return null;
}

/** "998901234567" → "+998 90 123 45 67". */
export function formatPhone(phone: string): string {
  return `+${phone.slice(0, 3)} ${phone.slice(3, 5)} ${phone.slice(5, 8)} ${phone.slice(8, 10)} ${phone.slice(10, 12)}`;
}
