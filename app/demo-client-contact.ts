import type { Client, ClientContact, ClientContactDetails } from "./model";

export const normalizeClientText = (text: string) =>
  text.trim().toLocaleLowerCase("ru").replaceAll("ё", "е").replace(/\s+/g, " ");

export function normalizeTelegram(text: string) {
  const name = text.trim().replace(/^(?:https?:\/\/)?t\.me\//i, "").replace(/^@/, "");
  return /^[A-Za-z0-9_]{5,32}$/.test(name) ? name : undefined;
}

export function normalizePhone(text: string) {
  const value = text.trim();
  if (!/^\+?[0-9\s().-]+$/.test(value)) return;
  const digits = value.replace(/\D/g, "");
  if (value.startsWith("+"))
    return /^[1-9]\d{7,14}$/.test(digits) ? "+" + digits : undefined;
  if (digits.length === 10) return "+7" + digits;
  if (/^[78]\d{10}$/.test(digits)) return "+7" + digits.slice(1);
}

export function clientContacts(client: Client): ClientContactDetails {
  if (client.contactDetails) return client.contactDetails;
  if (client.id === "demo-0" && !client.contact) {
    return {
      telegram: "masha_k",
      phone: "+79001234567",
      person: {
        name: "Ольга Ковалёва",
        relation: "Мама",
        telegram: "olga_k",
        phone: "+79117654321",
        pays: true,
        receivesReminders: true,
      },
    };
  }
  const legacy = client.contact ?? "";
  return {
    phone: normalizePhone(legacy),
    telegram: normalizeTelegram(legacy),
  };
}

export function printedContacts(contact: ClientContact) {
  return [
    contact.telegram && "@" + contact.telegram,
    contact.phone?.replace(/^\+7(\d{3})(\d{3})(\d{2})(\d{2})$/, "+7 $1 $2-$3-$4"),
  ].filter(Boolean).join(" · ");
}

export function primaryContactLabel(client: Client) {
  const contact = clientContacts(client);
  return (
    printedContacts(contact) ||
    (contact.person && "через " + contact.person.name) ||
    client.contact ||
    ""
  );
}

export function contactMatches(a: ClientContact, b: ClientContact) {
  return Boolean(
    (a.phone && a.phone === b.phone) ||
    (a.telegram && a.telegram.toLowerCase() === b.telegram?.toLowerCase()),
  );
}
