import { balance, TODAY, type Records } from "./model";

export const paymentMethods = {
  transfer: "Перевод",
  cash: "Наличные",
  card: "Карта",
  other: "Другое",
} as const;

export const paymentMonth = TODAY.slice(0, 7);

export function getDebtors(records: Records) {
  return records.clients
    .map((client) => ({ client, balance: balance(records, client.id) }))
    .filter((entry) => entry.balance < 0)
    .sort((a, b) => a.balance - b.balance || a.client.name.localeCompare(b.client.name, "ru"));
}

export function getMonthlyTotals(records: Records, month: string) {
  const payments = records.payments.filter((payment) => payment.date.startsWith(month));
  const methods = new Map<string, number>();
  let received = 0;
  for (const payment of payments) {
    received += payment.amount;
    methods.set(payment.method, (methods.get(payment.method) ?? 0) + payment.amount);
  }
  const accrued =
    records.lessons
      .filter((lesson) => lesson.date.startsWith(month))
      .reduce((sum, lesson) => sum + lesson.charge, 0) +
    records.packages
      .filter((pack) => pack.sold.startsWith(month))
      .reduce((sum, pack) => sum + pack.price, 0);
  return { payments, received, accrued, methods };
}
