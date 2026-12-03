export const professions = ["tutor", "trainer", "mentor", "other"] as const;
export type Profession = (typeof professions)[number];
export type Step = "profession" | "services" | "hours" | "telegram" | "done";

export function text(value: unknown, min: number, max: number) {
  if (typeof value !== "string") return null;
  const clean = value.trim();
  const length = Array.from(clean).length;
  return length >= min && length <= max && !/\u0000/.test(clean) ? clean : null;
}

export function email(value: unknown) {
  const clean = text(value, 3, 254)?.toLowerCase();
  return clean &&
    /^[^\s@<>(),;:"\\]+@[^\s@<>(),;:"\\]+\.[^\s@<>(),;:"\\]+$/.test(clean)
    ? clean
    : null;
}

export function timezone(value: unknown) {
  const zone = text(value, 1, 100);
  if (zone) {
    try {
      return new Intl.DateTimeFormat("en", { timeZone: zone }).resolvedOptions()
        .timeZone;
    } catch {
      return null;
    }
  }
  return null;
}

export function uuid(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/i.test(value)
  );
}

export type ServiceInput = {
  id?: string;
  name: string;
  minutes: number;
  price: string;
  group: boolean;
  capacity: number;
};

export function readService(value: unknown) {
  if (!value || typeof value !== "object") return null;
  const { id, name, minutes, price, group, capacity } =
    value as Partial<ServiceInput>;
  const cleanName = text(name, 1, 80);
  if (
    !cleanName ||
    (id !== undefined && !uuid(id)) ||
    typeof minutes !== "number" ||
    !Number.isInteger(minutes) ||
    minutes < 5 ||
    minutes > 480 ||
    typeof price !== "string" ||
    !/^\d{1,14}$/.test(price) ||
    !Number.isSafeInteger(Number(price) * 100) ||
    typeof group !== "boolean" ||
    (group &&
      (typeof capacity !== "number" ||
        !Number.isInteger(capacity) ||
        capacity < 2 ||
        capacity > 50))
  )
    return null;
  return {
    id,
    name: cleanName,
    minutes,
    priceKopecks: Number(price) * 100,
    format: group ? "group" : "individual",
    capacity: group ? capacity : null,
  };
}

export function readDraft(value: unknown): ServiceInput | null {
  if (!value || typeof value !== "object") return null;
  const { id, name, minutes, price, group, capacity } =
    value as Partial<ServiceInput>;
  if (
    (id !== undefined && !uuid(id)) ||
    typeof name !== "string" ||
    name.length > 160 ||
    /\u0000/.test(name) ||
    typeof price !== "string" ||
    price.length > 32 ||
    /\u0000/.test(price) ||
    typeof minutes !== "number" ||
    !Number.isSafeInteger(minutes) ||
    typeof group !== "boolean" ||
    typeof capacity !== "number" ||
    !Number.isSafeInteger(capacity)
  )
    return null;
  return { id, name, minutes, price, group, capacity };
}

export function stepPath(step: Step) {
  if (step === "done") return "/home";
  return "/onboarding/" + step;
}

export type WorkingDay = { active: boolean; from: string; to: string };

export const defaultWorkingHours = Array.from({ length: 7 }, (_, day) => ({
  active: day < 5,
  from: "10:00",
  to: "20:00",
}));

const time = /^(?:[01][0-9]|2[0-3]):[0-5][0-9]$/;

export function validWorkingDay(day: WorkingDay) {
  return (
    !day.active ||
    (time.test(day.from) && time.test(day.to) && day.from < day.to)
  );
}

export function readWorkingHours(value: unknown) {
  if (typeof value !== "object" || !value) return null;
  const input = value as { action?: unknown; zone?: unknown; days?: unknown };
  const zone = timezone(input.zone);
  if (!zone || /^[+-]/.test(zone)) return null;
  if (input.action === "skip") return { zone, days: null };
  if (
    input.action !== "save" ||
    !Array.isArray(input.days) ||
    input.days.length !== 7
  )
    return null;
  const days: WorkingDay[] = [];
  for (const day of input.days) {
    if (
      !day ||
      typeof day.active !== "boolean" ||
      typeof day.from !== "string" ||
      typeof day.to !== "string" ||
      !validWorkingDay(day)
    )
      return null;
    days.push({ active: day.active, from: day.from, to: day.to });
  }
  return { zone, days };
}
