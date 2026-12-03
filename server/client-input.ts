import { text } from "./validation";

export type ClientInput = {
  name: string;
  telegram: string | null;
  phone: string | null;
  about: string | null;
};

export type ClientField = keyof ClientInput;

export const normalizeClientName = (name: string) =>
  name.toLowerCase().replace(/ё/g, "е").replace(/\s+/g, " ");

function normalizeTelegram(value: string) {
  const name = value.replace(/^(?:https?:\/\/)?t\.me\//i, "").replace(/^@/, "");
  return /^[A-Za-z0-9_]{5,32}$/.test(name) ? name : null;
}

function normalizePhone(value: string) {
  if (!/^\+?[0-9\s().-]+$/.test(value)) return null;
  const digits = value.replace(/\D/g, "");
  if (value.startsWith("+"))
    return /^[1-9]\d{7,14}$/.test(digits) ? "+" + digits : null;
  if (digits.length === 10) return "+7" + digits;
  if (/^[78]\d{10}$/.test(digits)) return "+7" + digits.slice(1);
  return null;
}

export function readClient(
  value: unknown,
): { data: ClientInput } | { errors: ClientField[] } {
  const input =
    value && typeof value === "object"
      ? (value as Record<string, unknown>)
      : {};
  const name = text(input.name, 1, 80);
  const optional = (
    field: ClientField,
    max: number,
    parse: (value: string) => string | null,
  ) => {
    const raw = input[field];
    if (
      raw === undefined ||
      raw === null ||
      (typeof raw === "string" && !raw.trim())
    )
      return null;
    const valid = text(raw, 1, max);
    return valid ? (parse(valid) ?? undefined) : undefined;
  };
  const telegram = optional("telegram", 64, normalizeTelegram);
  const phone = optional("phone", 64, normalizePhone);
  const about = optional("about", 2000, (note) => note);
  if (
    !name ||
    telegram === undefined ||
    phone === undefined ||
    about === undefined
  ) {
    const errors: ClientField[] = [];
    if (!name) errors.push("name");
    if (telegram === undefined) errors.push("telegram");
    if (phone === undefined) errors.push("phone");
    if (about === undefined) errors.push("about");
    return { errors };
  }
  return { data: { name, telegram, phone, about } };
}

export function showPhone(phone: string) {
  return phone.replace(/^\+7(\d{3})(\d{3})(\d{2})(\d{2})$/, "+7 $1 $2-$3-$4");
}
