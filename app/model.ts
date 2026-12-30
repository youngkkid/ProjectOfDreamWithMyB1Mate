import type { TemplateKey } from "./message-templates";
import type { HistoryEntry } from "./client-demo";

export const TODAY = "2026-12-17";
export const WEEK = "2026-12-14";
export const DEMO_TIME = "14:10";
export const minutes = (time: string) =>
  Number(time.slice(0, 2)) * 60 + Number(time.slice(3, 5));
export function demoLessonEnded(lesson: Lesson, time = DEMO_TIME) {
  return (
    lesson.date < TODAY ||
    (lesson.date === TODAY &&
      minutes(lesson.time) + lesson.duration <= minutes(time))
  );
}
// LAN previews over HTTP can use getRandomValues without a secure context.
export function newRecordId() {
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, "0")).join(
    "",
  );
}
export const money = (n: number) => n.toLocaleString("ru-RU") + "\u00a0₽";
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
export type ClientContact = {
  phone?: string;
  telegram?: string;
};
export type ClientContactDetails = ClientContact & {
  person?: ClientContact & {
    name: string;
    relation: string;
    pays: boolean;
    receivesReminders: boolean;
  };
};
export type TelegramTarget = "client" | "person";
export type Client = {
  id: string;
  name: string;
  subject: string;
  individualPrice?: boolean;
  contact?: string;
  contactDetails?: ClientContactDetails;
  telegramInvites?: Partial<Record<TelegramTarget, { token: string; expires: number }>>;
  telegramConnections?: Partial<Record<TelegramTarget, boolean>>;
  createdOn?: string;
  price: number;
  about: string;
  tags: string[];
  status: "active" | "paused" | "archived";
  notes: HistoryEntry[];
  reminders: { id: string; body: string }[];
};
export type Outcome = "Прошло" | "Не пришёл" | "Отменено";
export type Lesson = {
  seriesId?: string;
  detached?: boolean;
  breakId?: string;
  id: string;
  clientId: string;
  subject?: string;
  date: string;
  time: string;
  duration: number;
  price: number;
  status: Outcome | "Не отмечен" | "Подтвердил" | "Запланирован";
  charge: number;
  packageId?: string;
  location?: string;
  reschedules?: { id: string; day: string; from: string; to: string }[];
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
  lessonId?: string;
};
export type Pack = {
  subject?: string;
  id: string;
  name?: string;
  clientId: string;
  count: number;
  left: number;
  price: number;
  sold: string;
  start: string;
  end: string | null;
};
export type Records = {
  clients: Client[];
  lessons: Lesson[];
  payments: Payment[];
  packages: Pack[];
  seeded: boolean;
  demoInvitePrepared?: boolean;
  lastPaymentMethod?: string;
  demoBetaConfirmationEmail?: string;
  demoBetaRequests?: {
    email: string;
    profession: string;
    volume: string;
    telegram: string;
    submittedAt: number;
    status: "new" | "invited" | "rejected";
  }[];
};
export type PackageOffer = { id: string; name: string; count: number; price: number; days: number | null; archived?: boolean };
export type Service = {
  location?: string;
  name: string;
  minutes: number;
  price: string;
  group: boolean;
  capacity: number;
  edited?: boolean;
  archived?: boolean;
  offers?: PackageOffer[];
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
  digestTime?: string;
  demoTelegramConnected?: boolean;
  lateHours?: number;
  chargeLate?: boolean;
  chargeAbsent?: boolean;
  quietHours?: boolean;
  templates?: Partial<Record<TemplateKey, string>>;
  sentAt: number;
  renewed: boolean;
  acceptedInvite?: boolean;
};
export function servicePresets(profession: string): Service[] {
  switch (profession) {
    case "Тренер":
      return [
        {
          name: "Персональная тренировка",
          minutes: 60,
          price: "",
          group: false,
          capacity: 2,
        },
        {
          name: "Групповая тренировка",
          minutes: 60,
          price: "",
          group: true,
          capacity: 10,
        },
      ];
    case "Ментор":
      return [
        {
          name: "Консультация",
          minutes: 60,
          price: "",
          group: false,
          capacity: 2,
        },
        {
          name: "Вводный звонок",
          minutes: 30,
          price: "",
          group: false,
          capacity: 2,
        },
      ];
    case "Другое":
      return [{ name: "", minutes: 60, price: "", group: false, capacity: 2 }];
    default:
      return [
        { name: "Занятие", minutes: 60, price: "", group: false, capacity: 2 },
        {
          name: "Пробное занятие",
          minutes: 30,
          price: "",
          group: false,
          capacity: 2,
        },
      ];
  }
}
export const initialProfile: Profile = {
  email: "",
  first: "Анна",
  last: "Смирнова",
  signed: false,
  complete: false,
  step: 0,
  profession: "Репетитор",
  other: "",
  services: servicePresets("Репетитор"),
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
export function withDemoLessonStatus(lesson: Lesson, time = DEMO_TIME): Lesson {
  return !finalLesson(lesson) && lesson.status !== "Не отмечен" && demoLessonEnded(lesson, time)
    ? { ...lesson, status: "Не отмечен" }
    : lesson;
}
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
export function newClientForServices(name: string, services: Service[], selected?: Service) {
  const available = services.filter(s => !s.archived && !s.group && s.price.trim() !== "");
  const service = available.find(s => s === selected) ?? available[0];
  return { ...createClient(name, service?.name ?? "", Number(service?.price ?? 0)), individualPrice: false, createdOn: TODAY };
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
  clients[1].tags = ["9 класс", "ОГЭ"];
  clients[1].contactDetails = { telegram: "ilya_petrov" };
  clients[2].tags = ["Английский"];
  clients[3].contactDetails = { phone: "+79115550127" };
  clients[5].tags = ["7 класс"];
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
        ...(index === 1 ? { seriesId: "demo-series-ilya" } : {}),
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
  payment?: Payment;
  billable?: boolean;
  reason?: string;
};
export function lessonPrice(service: Service, client?: Client) {
  return client && client.subject === service.name && client.individualPrice !== false
    ? String(client.price) : service.price;
}

export function validCapacity(n: number) {
  return Number.isInteger(n) && n >= 2 && n <= 50;
}

export function noticeIsLate(lesson: Lesson, now: string, threshold = 24) {
  const days = (Date.parse(lesson.date) - Date.parse(TODAY)) / 86400000;
  return days * 1440 + minutes(lesson.time) - minutes(now) < threshold * 60;
}

export function affectedLessons(items: Lesson[], anchor: Lesson, following: boolean) {
  return items.filter(item => !finalLesson(item) && (item.id === anchor.id ||
    (following && anchor.seriesId && !anchor.detached && item.seriesId === anchor.seriesId &&
      !item.detached && item.date + item.time >= anchor.date + anchor.time)));
}

export function projectedSlot(item: Lesson, anchor: Lesson, day: string, time: string, move: boolean) {
  if (!move) return { date: item.date, time: item.time };
  const offset = (Date.parse(day) - Date.parse(anchor.date)) / 86400000;
  return { date: shift(item.date, offset), time };
}

export function lessonConflicts(items: Lesson[], slots: {date:string; time:string}[], duration: number, excluded: Set<string>) {
  const hits = new Map<string, Lesson>();
  for (const slot of slots) {
    for (const item of items) {
      if (item.date !== slot.date || excluded.has(item.id) || item.status === "Отменено") continue;
      if (minutes(item.time) < minutes(slot.time) + duration && minutes(slot.time) < minutes(item.time) + item.duration)
        hits.set(item.id, item);
    }
  }
  return [...hits.values()].sort((a,b) => (a.date+a.time).localeCompare(b.date+b.time));
}

export function packageOrder(a: Pack, b: Pack) {
  return (a.end ?? "9999-12-31").localeCompare(b.end ?? "9999-12-31") || a.sold.localeCompare(b.sold);
}

export function eligiblePackage(data: Records, lesson: Lesson, packs = data.packages) {
  const subject = data.clients.find((client) => client.id === lesson.clientId)?.subject;
  return packs.filter((pack) =>
    pack.clientId === lesson.clientId && pack.left > 0 &&
    (pack.subject ?? subject) === (lesson.subject ?? subject) &&
    pack.start <= lesson.date && (!pack.end || pack.end >= lesson.date),
  ).sort(packageOrder)[0];
}

export function settle(data: Records, marks: Mark[]): Records {
  const packages = data.packages.map((p) => ({ ...p })),
    payments = [...data.payments];
  const replacements = new Map<string, Lesson>();
  let lastPaymentMethod = data.lastPaymentMethod;
  const ordered = [...data.lessons].sort((a, b) =>
    (a.date + a.time).localeCompare(b.date + b.time),
  );
  for (const l of ordered) {
    const mark = marks.find((m) => m.id === l.id);
    if (!mark || finalLesson(l)) continue;
    const billed = mark.billable ?? mark.outcome !== "Отменено";
    const pack = billed ? eligiblePackage(data, l, packages) : undefined;
    if (pack) pack.left--;
    const charge = billed && !pack ? l.price : 0;
    if (
      charge &&
      mark.payment &&
      !payments.some((p) => p.id === mark.payment?.id)
    ) {
      lastPaymentMethod = mark.payment.method;
      payments.push({ ...mark.payment, clientId: l.clientId, lessonId: l.id });
    }
    replacements.set(l.id, {
      ...l,
      status: mark.outcome,
      charge,
      packageId: pack?.id,
      reason: mark.reason,
    });
  }
  return {
    ...data,
    ...(lastPaymentMethod ? { lastPaymentMethod } : {}),
    lessons: data.lessons.map((l) => replacements.get(l.id) ?? l),
    payments,
    packages,
  };
}

// Recorded lesson payments cover their own charge first. Remaining credit
// covers each client's outstanding lessons oldest first, after package sales.
export function dailySettlement(data: Records, date: string) {
  const charged = data.lessons.filter((l) => l.charge > 0);
  const result = new Map<
    string,
    { price: number; paid: number; direct: number }
  >();
  for (const client of data.clients) {
    const lessons = charged
      .filter((l) => l.clientId === client.id)
      .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
    const payments = data.payments.filter((p) => p.clientId === client.id);
    const packages = data.packages.filter((p) => p.clientId === client.id);
    let credit =
      payments.reduce((sum, p) => sum + p.amount, 0) -
      packages.reduce((sum, p) => sum + p.price, 0);
    const direct = new Map<string, number>();
    for (const lesson of lessons) {
      const assigned = Math.min(
        lesson.charge,
        payments
          .filter(
            (p) =>
              p.lessonId === lesson.id ||
              (!p.lessonId && p.id === "pay-" + lesson.id),
          )
          .reduce((sum, p) => sum + p.amount, 0),
      );
      direct.set(lesson.id, assigned);
      credit -= assigned;
    }
    for (const lesson of lessons) {
      const assigned = direct.get(lesson.id) ?? 0;
      const advance = Math.min(lesson.charge - assigned, Math.max(0, credit));
      credit -= advance;
      if (lesson.date === date)
        result.set(lesson.id, {
          price: lesson.charge,
          paid: assigned + advance,
          direct: assigned,
        });
    }
  }
  for (const lesson of data.lessons) {
    if (lesson.date === date && lesson.packageId)
      result.set(lesson.id, {
        price: lesson.price,
        paid: lesson.price,
        direct: 0,
      });
  }
  return result;
}
export function clientHistory(data: Records, client: Client): HistoryEntry[] {
  const events = [
    ...(client.createdOn
      ? [{
          id: "created-" + client.id,
          date: client.createdOn,
          kind: "client" as const,
          title: "Карточка создана",
          body: "",
        }]
      : []),
    ...data.lessons
      .filter((l) => l.clientId === client.id && finalLesson(l))
      .map((l) => ({
        id: l.id,
        date: l.date,
        kind: "lesson" as const,
        title:
          "Занятие · " +
          (l.subject ?? client.subject) +
          ", " +
          l.duration +
          " мин",
        body: l.reason || l.time,
        status: l.status,
        detail: l.packageId ? "из пакета" : money(l.charge),
      })),
    ...data.lessons
      .filter((l) => l.clientId === client.id)
      .flatMap((l) =>
        (l.reschedules ?? []).map((change) => ({
          id: change.id,
          date: change.day,
          kind: "lesson" as const,
          title: "Занятие перенесено",
          body: change.from + " → " + change.to,
        })),
      ),
    ...data.payments
      .filter((p) => p.clientId === client.id)
      .map((p) => ({
        id: p.id,
        date: p.date,
        kind: "payment" as const,
        title: (p.amount < 0 ? "Возврат" : "Оплата") + " · " + money(Math.abs(p.amount)),
        body: [p.method, p.payer, p.comment, p.receipt ? "чек выбит" : ""]
          .filter(Boolean)
          .join(" · "),
        amount: (p.amount < 0 ? "−" : "+") + money(Math.abs(p.amount)),
      })),
    ...data.packages
      .filter((p) => p.clientId === client.id)
      .map((p) => ({
        id: p.id,
        date: p.sold,
        kind: "package" as const,
        title: "Продан пакет «" + (p.name ?? p.count + " занятий") + "»",
        body: p.end ? "до " + dateLabel(p.end) : "Без срока",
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
