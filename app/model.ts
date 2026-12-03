import type { HistoryEntry } from "./client-demo";

export const TODAY = "2026-12-17";
export const WEEK = "2026-12-14";
export const DEMO_TIME = "14:10";
// LAN previews over HTTP can use getRandomValues without a secure context.
export function newRecordId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}
export const money = (n: number) => n.toLocaleString("ru-RU") + " ₽";
export const dateLabel = (
  date: string,
  options: Intl.DateTimeFormatOptions = { day: "numeric", month: "long" },
) =>
  new Intl.DateTimeFormat("ru-RU", { ...options, timeZone: "UTC" }).format(
    new Date(date + "T12:00:00Z"),
  );
export function shift(date: string, days: number) {
  const d = new Date(date + "T12:00:00Z");
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}
export function monday(date: string) {
  return shift(date, -((new Date(date + "T12:00:00Z").getUTCDay() + 6) % 7));
}
export type Client = {
  id: string;
  name: string;
  subject: string;
  price: number;
  about: string;
  tags: string[];
  status: "active" | "paused" | "archived";
  notes: HistoryEntry[];
  reminders: { id: string; body: string }[];
};
export type Outcome = "Прошло" | "Не пришёл" | "Отменено";
export type Lesson = {
  id: string;
  clientId: string;
  date: string;
  time: string;
  duration: number;
  price: number;
  status: Outcome | "Не отмечен" | "Подтвердил" | "Запланирован";
  charge: number;
  packageId?: string;
  reason?: string;
};
export type Payment = {
  id: string;
  clientId: string;
  date: string;
  amount: number;
  method: string;
  payer: string;
  comment: string;
  receipt: boolean;
};
export type Pack = {
  id: string;
  clientId: string;
  count: number;
  left: number;
  price: number;
  sold: string;
  start: string;
  end: string;
};
export type Records = {
  clients: Client[];
  lessons: Lesson[];
  payments: Payment[];
  packages: Pack[];
  seeded: boolean;
};
export type Service = {
  name: string;
  minutes: number;
  price: string;
  group: boolean;
  capacity: number;
};
export type Profile = {
  email: string;
  first: string;
  last: string;
  signed: boolean;
  complete: boolean;
  step: number;
  profession: string;
  other: string;
  services: Service[];
  hours: { active: boolean; from: string; to: string }[];
  zone: string;
  channel: string;
  sentAt: number;
  renewed: boolean;
  acceptedInvite?: boolean;
};
export const initialProfile: Profile = {
  email: "",
  first: "Анна",
  last: "Смирнова",
  signed: false,
  complete: false,
  step: 0,
  profession: "Репетитор",
  other: "",
  services: [
    {
      name: "Английский",
      minutes: 60,
      price: "1500",
      group: false,
      capacity: 2,
    },
    {
      name: "Пробное занятие",
      minutes: 30,
      price: "0",
      group: false,
      capacity: 2,
    },
  ],
  hours: Array.from({ length: 7 }, (_, i) => ({
    active: i < 5,
    from: "10:00",
    to: "20:00",
  })),
  zone: "Москва, UTC+3",
  channel: "",
  sentAt: 0,
  renewed: false,
};
export const emptyRecords: Records = {
  clients: [],
  lessons: [],
  payments: [],
  packages: [],
  seeded: false,
};
export const finalLesson = (l: Lesson) =>
  ["Прошло", "Не пришёл", "Отменено"].includes(l.status);
export function balance(data: Records, id: string) {
  return (
    data.payments
      .filter((p) => p.clientId === id)
      .reduce((a, p) => a + p.amount, 0) -
    data.lessons
      .filter((l) => l.clientId === id)
      .reduce((a, l) => a + l.charge, 0) -
    data.packages
      .filter((p) => p.clientId === id)
      .reduce((a, p) => a + p.price, 0)
  );
}
export function createClient(
  name: string,
  subject = "Английский",
  price = 1500,
  id = newRecordId(),
): Client {
  return {
    id,
    name,
    subject,
    price,
    status: "active",
    about: "",
    tags: [],
    notes: [],
    reminders: [],
  };
}
export function seed(data: Records): Records {
  if (data.seeded) return data;
  const names = [
    "Маша Ковалёва",
    "Илья Петров",
    "Соня Орлова",
    "Дима Ершов",
    "Гоша Лебедев",
    "Аня Пак",
    "Вера Назарова",
    "Кирилл Смирнов",
    "Ульяна Ким",
  ];
  const clients = names.map((name, i) =>
    createClient(
      name,
      ["Английский", "Математика", "Английский", "Подготовка к ОГЭ"][i % 4],
      i === 0 ? 1500 : i % 2 ? 2000 : 1800,
      "demo-" + i,
    ),
  );
  clients[0].tags = ["7 класс", "ОГЭ"];
  clients[0].about =
    "Цель — ОГЭ на 5. Визуал, лучше заходят карточки и схемы. Не любит, когда торопят.";
  clients[0].notes = [
    {
      id: "note-11",
      day: "2026-12-11",
      date: "11 декабря, пятница",
      kind: "note",
      title: "Заметка",
      body: "Мама просит с января сдвинуть четверг на 19:00",
    },
  ];
  clients[0].reminders = [
    { id: "homework", body: "Проверить ДЗ по Present Perfect, принести тест" },
  ];
  clients[1].reminders = [{ id: "exam", body: "Дать пробник ОГЭ, вариант 12" }];
  const lessons: Lesson[] = [];
  function day(
    date: string,
    ids: number[],
    times: string[],
    states: Lesson["status"][],
  ) {
    ids.forEach((index, i) => {
      const client = clients[index],
        status = states[i] ?? "Запланирован";
      lessons.push({
        id: date + "-" + i,
        clientId: client.id,
        date,
        time: times[i],
        duration: index === 3 ? 90 : 60,
        price: client.price,
        status,
        charge: status === "Прошло" ? client.price : 0,
      });
    });
  }
  day(
    "2026-12-14",
    [6, 1, 2, 0],
    ["10:00", "12:30", "16:00", "18:00"],
    Array(4).fill("Прошло"),
  );
  day(
    "2026-12-15",
    [4, 3, 5, 7],
    ["11:00", "15:00", "17:00", "19:00"],
    ["Прошло", "Отменено", "Прошло", "Прошло"],
  );
  day(
    "2026-12-16",
    [0, 8, 4, 1, 5, 2, 6, 3, 7],
    [
      "09:00",
      "10:00",
      "11:00",
      "12:30",
      "14:00",
      "15:00",
      "16:30",
      "17:30",
      "19:00",
    ],
    ["Прошло", "Прошло", ...Array(7).fill("Не отмечен")],
  );
  day(
    TODAY,
    [0, 1, 2, 3],
    ["10:00", "12:30", "15:00", "17:30"],
    ["Прошло", "Не отмечен", "Подтвердил", "Запланирован"],
  );
  day(
    "2026-12-18",
    [4, 5, 7],
    ["11:00", "16:00", "18:00"],
    ["Подтвердил", "Запланирован", "Запланирован"],
  );
  day("2026-12-19", [6, 1], ["10:00", "12:00"], []);
  day("2026-12-21", [0], ["18:00"], ["Подтвердил"]);
  day("2026-12-24", [0], ["18:00"], ["Запланирован"]);
  const packages = [0, 2].map((i): Pack => ({
    id: "pack-" + i,
    clientId: clients[i].id,
    count: 8,
    left: i === 0 ? 3 : 1,
    price: 12000,
    sold: "2026-12-10",
    start: "2026-12-10",
    end: "2026-12-30",
  }));
  const covered = lessons.find(
    (l) => l.date === TODAY && l.clientId === clients[0].id,
  )!;
  covered.charge = 0;
  covered.packageId = packages[0].id;
  const payments = packages.map((p): Payment => ({
    id: "paid-" + p.id,
    clientId: p.clientId,
    date: "2026-12-12",
    amount: p.price,
    method: "Перевод",
    payer: p.clientId === clients[0].id ? "Ольга · мама" : "Клиент",
    receipt: true,
    comment: "Оплата пакета",
  }));
  return {
    seeded: true,
    clients: [...data.clients, ...clients],
    lessons: [...data.lessons, ...lessons],
    payments: [...data.payments, ...payments],
    packages: [...data.packages, ...packages],
  };
}
export type Mark = {
  id: string;
  outcome: Outcome;
  paid: boolean;
  billable?: boolean;
  reason?: string;
};
export function settle(data: Records, marks: Mark[]): Records {
  const packages = data.packages.map((p) => ({ ...p })),
    payments = [...data.payments];
  const lessons = data.lessons.map((l) => {
    const mark = marks.find((m) => m.id === l.id);
    if (!mark || finalLesson(l)) return l;
    const billed = mark.billable ?? mark.outcome !== "Отменено";
    const pack = billed
      ? packages
          .filter(
            (p) =>
              p.clientId === l.clientId &&
              p.left > 0 &&
              p.start <= l.date &&
              p.end >= l.date,
          )
          .sort(
            (a, b) =>
              a.end.localeCompare(b.end) || a.sold.localeCompare(b.sold),
          )[0]
      : undefined;
    if (pack) pack.left--;
    const charge = billed && !pack ? l.price : 0;
    if (charge && mark.paid)
      payments.push({
        id: "pay-" + l.id,
        clientId: l.clientId,
        date: l.date,
        amount: charge,
        method: "Перевод",
        payer: "Клиент",
        comment: "За занятие",
        receipt: false,
      });
    return {
      ...l,
      status: mark.outcome,
      charge,
      packageId: pack?.id,
      reason: mark.reason,
    };
  });
  return { ...data, lessons, payments, packages };
}
export function clientHistory(data: Records, client: Client): HistoryEntry[] {
  const events = [
    ...data.lessons
      .filter((l) => l.clientId === client.id && finalLesson(l))
      .map((l) => ({
        id: l.id,
        date: l.date,
        kind: "lesson" as const,
        title: "Занятие · " + client.subject + ", " + l.duration + " мин",
        body: l.reason || l.time,
        status: l.status,
        detail: l.packageId ? "из пакета" : money(l.charge),
      })),
    ...data.payments
      .filter((p) => p.clientId === client.id)
      .map((p) => ({
        id: p.id,
        date: p.date,
        kind: "payment" as const,
        title: "Оплата · " + money(p.amount),
        body: [p.method, p.payer, p.comment, p.receipt ? "чек выбит" : ""]
          .filter(Boolean)
          .join(" · "),
        amount: "+" + money(p.amount),
      })),
    ...data.packages
      .filter((p) => p.clientId === client.id)
      .map((p) => ({
        id: p.id,
        date: p.sold,
        kind: "package" as const,
        title: "Продан пакет «" + p.count + " занятий»",
        body: "до " + dateLabel(p.end),
        amount: "−" + money(p.price),
      })),
  ];
  return events
    .sort((a, b) => b.date.localeCompare(a.date))
    .map((e) => ({
      ...e,
      day: e.date,
      date: dateLabel(e.date, {
        day: "numeric",
        month: "long",
        weekday: "long",
      }),
    }));
}
