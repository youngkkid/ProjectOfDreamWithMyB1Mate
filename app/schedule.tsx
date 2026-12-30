"use client";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  CalendarDays,
  Plus,
  Check,
  CircleSlash,
  X,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Ellipsis,
} from "lucide-react";
import {
  dateLabel,
  dailySettlement,
  finalLesson,
  monday,
  money,
  seed,
  settle,
  type Lesson,
  type Outcome,
  shift,
  TODAY,
  DEMO_TIME,
  demoLessonEnded,
  withDemoLessonStatus,
  minutes,
  WEEK,
} from "./model";
import { getDebtors, getMonthlyTotals } from "./payments-data";
import { useDemo } from "./store";
import { Choice } from "./ui";
import { DemoClientEditor } from "./demo-client-editor";
import { DemoLessonEditor } from "./demo-lesson-editor";
import { CloseDay, LessonPanel } from "./lesson-panels";

const seven = Array.from({ length: 7 }, (_, i) => i);
const dayName = (d: string) => dateLabel(d, { weekday: "short" });
const plural = new Intl.PluralRules("ru");
const lessonWords: Partial<Record<Intl.LDMLPluralRule, string>> = { one: "урок", few: "урока" };
const lessonCount = (count: number) =>
  count + " " + (lessonWords[plural.select(count)] ?? "уроков");

function DateArrows({ prev, next }: { prev: () => void; next: () => void }) {
  return (
    <div className="arrows">
      <button aria-label="Предыдущий период" onClick={prev}>
        <ChevronLeft size={17} />
      </button>
      <button aria-label="Следующий период" onClick={next}>
        <ChevronRight size={17} />
      </button>
    </div>
  );
}
function tone(status: string) {
  return status === "Прошло"
    ? "green"
    : status === "Не отмечен"
      ? "amber"
      : status === "Подтвердил"
        ? "blue"
        : status === "Отменено"
          ? "red"
          : "neutral";
}
function State({ value }: { value: string }) {
  const variant = { green: "success", amber: "warning", blue: "info", red: "danger", neutral: "neutral" }[tone(value)];
  return <span className={"mc-badge mc-badge-" + variant}>{value}</span>;
}
function useScheduleQuery() {
  const search = useSearchParams(),
    router = useRouter(),
    path = usePathname();
  function patch(values: Record<string, string | null>, replace = false) {
    const q = new URLSearchParams(search);
    Object.entries(values).forEach(([k, v]) => (v ? q.set(k, v) : q.delete(k)));
    const href = path + (q.size ? "?" + q : "");
    if (replace) router.replace(href, { scroll: false });
    else router.push(href, { scroll: false });
  }
  const input = search.get("date"),
    date =
      input &&
      /^\d{4}-\d{2}-\d{2}$/.test(input) &&
      Number.isFinite(Date.parse(input + "T12:00Z"))
        ? input
        : TODAY;
  const [panelAction, setPanelAction] = useState<{
    id: string;
    action: string;
  } | null>(null);
  const panelTrigger = useRef<HTMLElement>(null);
  function openPanel(
    trigger: HTMLElement,
    key: "lesson" | "close",
    value: string,
    action?: string,
  ) {
    panelTrigger.current =
      trigger.closest("details")?.querySelector("summary") ?? trigger;
    setPanelAction(action ? { id: value, action } : null);
    patch({ [key]: value, action: null, new: null, start: null, client: null });
  }
  const time = search.get("time");
  const now = time && /^([01]\d|2[0-3]):[0-5]\d$/.test(time) ? time : DEMO_TIME;
  const lessonAction =
    panelAction?.id === search.get("lesson") ? panelAction?.action : undefined;
  return { search, patch, date, now, panelTrigger, openPanel, lessonAction };
}

export function Dashboard() {
  const { profile, records, change } = useDemo(),
    { date, now, patch, search, panelTrigger, openPanel, lessonAction } =
      useScheduleQuery(),
    [notice, announce] = useState("");
  const demoMenu = useRef<HTMLDetailsElement>(null);
  const [creation, setCreation] = useState<"client" | "lesson" | null>(null);
  const [recentMark, setRecentMark] = useState<{
    lesson: Lesson;
    outcome: Outcome;
  } | null>(null);
  useEffect(() => {
    if (!recentMark) return;
    const timer = window.setTimeout(() => setRecentMark(null), 5000);
    return () => window.clearTimeout(timer);
  }, [recentMark]);
  useEffect(() => {
    const menu = demoMenu.current;
    if (!menu) return;
    function dismissOutside(event: PointerEvent) {
      if (event.target instanceof Node && !menu?.contains(event.target)) menu?.removeAttribute("open");
    }
    function dismissEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || !menu?.open || document.querySelector("dialog[open]")) return;
      menu.open = false;
      if (menu.contains(document.activeElement)) menu.querySelector("summary")?.focus();
    }
    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("keydown", dismissEscape);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("keydown", dismissEscape);
    };
  }, []);
  function quickMark(lesson: Lesson, outcome: Outcome) {
    change((previous) =>
      settle(previous, [
        { id: lesson.id, outcome, billable: outcome === "Прошло" || (outcome === "Не пришёл" && !!profile.chargeAbsent) },
      ]),
    );
    setRecentMark({ lesson, outcome });
  }
  function undoMark() {
    if (!recentMark) return;
    const { lesson, outcome } = recentMark;
    change((previous) => {
      const current = previous.lessons.find((item) => item.id === lesson.id);
      if (!current || current.status !== outcome) return previous;
      return {
        ...previous,
        lessons: previous.lessons.map((item) =>
          item.id === lesson.id ? lesson : item,
        ),
        packages: previous.packages.map((pack) =>
          pack.id === current.packageId
            ? { ...pack, left: pack.left + 1 }
            : pack,
        ),
      };
    });
    setRecentMark(null);
  }
  const start = monday(date),
    week = seven.map((i) => shift(start, i)),
    today = records.lessons
      .filter((l) => l.date === date)
      .map((lesson) => withDemoLessonStatus(lesson, now))
      .sort((a, b) => a.time.localeCompare(b.time));
  const lesson = records.lessons.find((l) => l.id === search.get("lesson")),
    closeDate = search.get("close");
  const debtors = getDebtors(records).map(({ client, balance }) => ({
    c: client,
    sum: balance,
  }));
  const monthTotal = (month: string) => getMonthlyTotals(records, month).received;
  const received = monthTotal("2026-12"),
    weekLessons = records.lessons.filter(
      (l) => monday(l.date) === WEEK && l.status !== "Отменено",
    ),
    active = records.clients.filter(
      (c) =>
        c.status !== "archived" &&
        records.lessons.some(
          (l) => l.clientId === c.id && l.date >= shift(TODAY, -30) && l.status !== "Отменено",
        ),
    ).length;
  const newClients = records.clients.filter((client) =>
    client.status !== "archived" && client.createdOn?.startsWith(TODAY.slice(0, 7)),
  ).length;
  const settlement = dailySettlement(records, date);
  const overdue = records.lessons.filter(
      (l) => !finalLesson(l) && demoLessonEnded(l, now),
    ),
    low = records.packages.filter(
      (p) =>
        p.left > 0 &&
        p.start <= TODAY &&
        (!p.end || p.end >= TODAY) &&
        (p.left === 1 || (p.end && p.end <= shift(TODAY, 3))),
    );
  function loadData() {
    change(seed);
    announce(
      records.seeded ? "Демоданные уже добавлены" : "Демоданные добавлены",
    );
  }
  const eligibleToday = today.some(
    (l) => !finalLesson(l) && demoLessonEnded(l, now),
  );
  const canClose =
    eligibleToday &&
    today.every((l) => l.status === "Отменено" || demoLessonEnded(l, now));
  const receivedBefore = monthTotal("2026-11");
  const setup = [
    records.clients.length > 0,
    records.lessons.length > 0,
    !!records.demoInvitePrepared,
  ];
  const nextSetup = setup.indexOf(false);
  const setupComplete = records.seeded || nextSetup < 0;
  const weekPayments = [0, 1, 2, 3].map((n) => records.payments
    .filter((p) => p.date.slice(0, 7) === TODAY.slice(0, 7) && Math.min(3, Math.floor((Number(p.date.slice(-2)) - 1) / 7)) === n)
    .reduce((a,p) => a + p.amount, 0));
  const chartMax = Math.max(1, ...weekPayments);
  const stats = [
    {
      label: "Получено в декабре",
      value: money(received),
      caption: receivedBefore
        ? new Intl.NumberFormat("ru", {
            style: "percent",
            signDisplay: "exceptZero",
            maximumFractionDigits: 0,
          }).format((received - receivedBefore) / receivedBefore).replace(/\s+%$/, "%")
        : received
          ? "За прошлый месяц: " + money(0)
          : "Появится после первой оплаты",
    },
    {
      label: "Должны",
      value: money(debtors.reduce((n, d) => n - d.sum, 0)),
      caption: debtors.length
        ? "Клиентов с долгом (" + debtors.length + ")"
        : "Никто не должен",
    },
    {
      label: "Уроки на неделе",
      value: String(weekLessons.filter((l) => l.status === "Прошло").length),
      caption: "14–20 декабря",
    },
    {
      label: "Активные клиенты",
      value: active,
      caption: newClients ? "+" + newClients + " новых в декабре" : active ? "С занятиями за 30 дней" : "Пока никого",
    },
  ];
  return (
    <>
      <header className="page-head mc-home-heading">
        <div>
          <h1>
            {records.seeded ? "Главная" : "Добрый день, " + profile.first}
          </h1>
          <small>
            {dateLabel(TODAY, {
              weekday: "long",
              day: "numeric",
              month: "long",
            })}
          </small>
        </div>
        <div className="head-actions dashboard-actions">
          {setupComplete && (
            <>
              <button className="mc-btn mc-btn-secondary mc-home-new-client" onClick={() => setCreation("client")}>
                <Plus size={16} /> Клиент
              </button>
              <button
                className="mc-btn mc-btn-primary"
                onClick={() => setCreation("lesson")}
              >
                <Plus size={16} /> Урок
              </button>
            </>
          )}
        </div>
      </header>
      {notice && (
        <p className="feedback" role="status">
          {notice}
        </p>
      )}
      {recentMark && (
        <p className="mc-toast" role="status">
          Отметка сохранена
          <button className="text-button" onClick={undoMark}>
            Отменить отметку
          </button>
        </p>
      )}
      {!setupComplete && (
        <div className="first-run">
          <section className="welcome box">
            <div className="row-between">
              <small>Настройка кабинета</small>
              <div className="setup-progress">
                {setup.map((done, i) => (
                  <i key={i} data-done={done} />
                ))}
                <b>{setup.filter(Boolean).length} из 3</b>
              </div>
            </div>
            <h2>Три шага — и кабинет заработает</h2>
            <p>Около пяти минут. Можно делать в любом порядке.</p>
            <ol>
              {[
                {
                  title: "Добавьте первого ученика",
                  description: setup[0]
                    ? records.clients[0].name + " добавлен(а)"
                    : "Имя и контакт — остальное можно заполнить потом",
                  label: setup[0] ? "Открыть список" : "Добавить ученика",
                  href: "/clients",
                },
                {
                  title: "Поставьте расписание",
                  description: setup[1]
                    ? "Первое занятие добавлено"
                    : "Добавьте первое занятие в календарь",
                  label: setup[1]
                    ? "Открыть календарь"
                    : "Поставить расписание",
                  href: "/calendar",
                },
                {
                  title: "Отправьте приглашение в Telegram",
                  description: setup[2]
                    ? "Шаблон приглашения готов"
                    : "Ученик или родитель смогут подтвердить занятие",
                  label: "Посмотреть шаблон",
                  href: "/clients?template=1",
                },
              ].map(({ title, description, label, href }, i) => (
                <li key={title}>
                  <span
                    className="tick"
                    data-done={setup[i]}
                    data-next={nextSetup === i}
                  >
                    {setup[i] ? "✓" : i + 1}
                  </span>
                  <div>
                    <b>{title}</b>
                    <p>{description}</p>
                  </div>
                  {i === 2 || setup[i] ? (
                    <Link className="mc-btn mc-btn-secondary" href={href}>{label}</Link>
                  ) : (
                    <button
                      className={"mc-btn " + (nextSetup === i ? "mc-btn-primary" : "mc-btn-secondary")}
                      onClick={() => setCreation(i === 0 ? "client" : "lesson")}
                    >
                      {label}
                    </button>
                  )}
                </li>
              ))}
            </ol>
          </section>
          <section className="box first-run-today">
            <small>Сегодня</small>
            <div className="week-strip">
              {week.map((d) => (
                <span key={d} className={d === TODAY ? "active-day" : ""}>
                  {dayName(d)} <b>{Number(d.slice(-2))}</b>
                </span>
              ))}
            </div>
            {today.length ? (
              <div className="today-empty">
                <b>Сегодня {lessonCount(today.length)}</b>
                <Link href={"/calendar?date=" + date + "&time=" + now}>
                  Открыть календарь
                </Link>
              </div>
            ) : (
              <div className="today-empty">
                <b>Занятий пока нет</b>
                <p>
                  Как только появится ученик с расписанием, здесь будет ваш
                  день.
                </p>
              </div>
            )}
            {profile.channel !== "Telegram" && (
              <Link href="/settings/notifications">
                Получать сводку дня в Telegram →
              </Link>
            )}
          </section>
        </div>
      )}
      {!setupComplete && <h2 className="mc-home-stats-label">Статистика</h2>}
      <section className={"overview home-stats " + (!setupComplete ? "mc-home-empty-stats" : "")}>
        {stats.map(({ label, value, caption }, i) => (
          <article className={"metric panel" + (i === 0 ? " mc-home-revenue" : "")} key={label}>
            <div className="mc-home-metric-copy">
              <h2><Link href={["/payments/summary","/payments/debtors","/calendar","/clients"][i]}>{label}</Link></h2>
              <p className={"metric-value " + (i === 1 && debtors.length ? "negative" : "")}>
                {value}{i === 2 && <small> из {weekLessons.length}</small>}
              </p>
              {i === 0 && <p className={"metric-caption " + (receivedBefore > 0 ? "mc-home-trend" : "")}>
                {caption}
                {receivedBefore > 0 && <>
                  <span className="trend-full"> к прошлому месяцу</span>
                  <span className="trend-short"> к ноябрю</span>
                </>}
              </p>}
              {i === 1 && <div className="mc-home-debt-meta">
                {!!debtors.length && <div className="mini-avatars" aria-hidden="true">
                  {debtors.slice(0, 3).map(({c}) => <span key={c.id}>{c.name.split(" ").map(n => n[0]).join("")}</span>)}
                  {debtors.length > 3 && <span className="mc-overflow-avatar">+{debtors.length - 3}</span>}
                </div>}
                <p className="metric-caption">{debtors.length ? debtors.length + " " + (plural.select(debtors.length) === "one" ? "клиент" : plural.select(debtors.length) === "few" ? "клиента" : "клиентов") : caption}</p>
              </div>}
              {i === 2 && <div className="mc-home-week-chart" aria-label="Занятия по дням недели">
                {seven.map(n => { const d = shift(WEEK,n); const lessons = weekLessons.filter(l=>l.date===d); const completed = lessons.filter(l=>l.status==="Прошло").length; return <span key={d} title={dayName(d)+" · "+lessonCount(lessons.length)} style={{height: Math.max(4, Math.min(32, lessons.length * 8))}}><i style={{height: lessons.length ? completed / lessons.length * 100 + "%" : "0%"}}/></span>; })}
              </div>}
              {i === 3 && <p className={"metric-caption " + (newClients ? "mc-home-new-badge" : "")}>{caption}</p>}
            </div>
            {i === 0 && <div className="mc-home-revenue-chart" aria-label="Оплаты по неделям декабря">
              {weekPayments.map((sum,n) => <div key={n}><i data-empty={sum<=0} style={{height:Math.max(6,Math.round(60 * Math.max(0,sum)/chartMax))}} title={money(sum)}/><small>{["1–7","8–14","15–21","22–31"][n]}</small></div>)}
            </div>}
          </article>
        ))}
      </section>
      {records.lessons.length > 0 && (
        <>
          <section className="box agenda">
            <header className="row-between">
              <div>
                <h2>
                  {date === TODAY ? "Сегодня" : dateLabel(date, { weekday: "long" })}
                  <span className="mc-home-agenda-count">{" (" + lessonCount(today.filter((lesson) => lesson.status !== "Отменено").length) + ")"}</span>
                </h2>
              </div>
              <div className="head-actions">
                <Link
                  className="mc-btn mc-btn-ghost mc-btn-sm mc-home-open-calendar"
                  href={"/calendar?date=" + date + "&time=" + now}
                >
                  Открыть календарь
                </Link>
                {canClose && (
                  <button
                    className="mc-btn mc-btn-dark mc-btn-sm"
                    onClick={(e) => openPanel(e.currentTarget, "close", date)}
                  >
                    <Check size={16} />
                    Закрыть день
                  </button>
                )}
                {eligibleToday && !canClose && (
                  <details className="agenda-more">
                    <summary
                      className="mc-btn mc-btn-secondary"
                      aria-label="Действия на сегодня"
                    >
                      ···
                    </summary>
                    <button
                      className="mc-btn mc-btn-secondary"
                      onClick={(e) => openPanel(e.currentTarget, "close", date)}
                    >
                      Отметить прошедшие
                    </button>
                  </details>
                )}
              </div>
            </header>
            <div className="mc-home-week">
              <button className="mc-btn mc-btn-ghost" aria-label="Предыдущая неделя" onClick={() => patch({ date: shift(date, -7) })}><ChevronLeft size={16} /></button>
              <div className="week-strip">
              {week.map((d) => (
                <button
                  key={d}
                  aria-pressed={d === date}
                  data-empty={!records.lessons.some(l => l.date === d && l.status !== "Отменено")}
                  aria-label={dateLabel(d) + " · " + lessonCount(records.lessons.filter((l) => l.date === d && l.status !== "Отменено").length)}
                  onClick={() => patch({ date: d })}
                >
                  <span className="mc-home-day-caption"><small>{dayName(d)}</small> <b>{Number(d.slice(-2))}</b></span>
                  <span className="mc-home-day-total">{(() => {const count = records.lessons.filter(l => l.date === d && l.status !== "Отменено").length; return count ? lessonCount(count) : "нет уроков";})()}</span>
                </button>
              ))}
              </div>
              <button className="mc-btn mc-btn-ghost" aria-label="Следующая неделя" onClick={() => patch({ date: shift(date, 7) })}><ChevronRight size={16} /></button>
            </div>
            {today.length ? (
              today.map((l) => {
                const c = records.clients.find((c) => c.id === l.clientId)!;
                const started =
                  l.date < TODAY || (l.date === TODAY && l.time <= now);
                const row = settlement.get(l.id);
                const paymentStatus = l.packageId
                  ? "Из пакета"
                  : l.status === "Отменено" && !l.charge
                    ? "Без списания"
                    : row && row.paid >= row.price
                      ? "Оплачено"
                      : row ? "К оплате " + money(row.price - row.paid) : "";
                return (
                  <div
                    key={l.id}
                    className={
                      "agenda-entry" +
                      (l.status === "Не отмечен" ? " agenda-unmarked" : "")
                    }
                  >
                    <button
                      className="agenda-row"
                      onClick={(e) =>
                        openPanel(e.currentTarget, "lesson", l.id)
                      }
                    >
                      <span className="mc-agenda-time"><time>{l.time}</time><small>{l.duration} мин</small></span>
                      <span>
                        <b>{c.name}</b>
                        <small>{l.subject ?? c.subject}{paymentStatus && <span className="agenda-payment-note">{paymentStatus}</span>}</small>
                      </span>
                      <State value={l.status} />
                    </button>
                    {!finalLesson(l) && (
                      <details className="context-menu">
                        <summary
                          className="icon-action"
                          aria-label={"Действия: " + c.name}
                        >
                          <Ellipsis size={17} />
                        </summary>
                        <div
                          className="menu-popover"
                          onClick={(e) =>
                            e.currentTarget
                              .closest("details")
                              ?.removeAttribute("open")
                          }
                        >
                          {started && (
                            <>
                              <button onClick={() => quickMark(l, "Прошло")}>
                                <Check size={16} /> Прошло
                              </button>
                              <button onClick={() => quickMark(l, "Не пришёл")}>
                                <CircleSlash size={16} /> {profile.chargeAbsent ? "Неявка со списанием" : "Неявка"}
                              </button>
                            </>
                          )}
                          <button
                            onClick={(e) =>
                              openPanel(
                                e.currentTarget,
                                "lesson",
                                l.id,
                                "reschedule",
                              )
                            }
                          >
                            <CalendarDays size={16} /> Перенести
                          </button>
                          <button
                            onClick={(e) =>
                              openPanel(
                                e.currentTarget,
                                "lesson",
                                l.id,
                                "cancel",
                              )
                            }
                          >
                            <X size={16} /> Отменить урок
                          </button>
                        </div>
                      </details>
                    )}
                  </div>
                );
              })
            ) : (
              <div className="today-empty">
                <b>На этот день занятий нет</b>
                <button className="mc-btn mc-btn-secondary" onClick={() => setCreation("lesson")}>Поставить занятие</button>
              </div>
            )}
          </section>
          <section className="mc-home-attention">
            <h2>Требует внимания</h2>
            {!overdue.length && !debtors.length && !low.length && <p className="mc-home-attention-empty">Всё в порядке.</p>}
            <div className="mc-home-attention-mobile">
              {!!overdue.length && <button onClick={e=>openPanel(e.currentTarget,"close",[...overdue].sort((a,b)=>a.date.localeCompare(b.date))[0].date)}>Уроки без отметки <b>{overdue.length}</b></button>}
              {!!debtors.length && <Link href="/payments/debtors">Ученики с долгом <b className="negative">{money(debtors.reduce((n,d)=>n-d.sum,0))}</b></Link>}
              {!!low.length && <Link href={"/clients/"+low[0].clientId}>Пакеты заканчиваются <b>{low.length}</b></Link>}
            </div>
            <div className="mc-home-attention-grid">
              {!!overdue.length && <article className="mc-home-attention-card">
                <header><h3>Уроки<br/>без отметки</h3><strong>{overdue.length} <small>{lessonCount(overdue.length).split(" ")[1]}</small></strong></header>
                <div className="mc-home-attention-rows">{[...overdue].sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)).slice(0,3).map(l=>{
                  const c=records.clients.find(c=>c.id===l.clientId);
                  return <button key={l.id} onClick={e=>openPanel(e.currentTarget,"lesson",l.id)}><span><b>{c?.name}</b><small>{l.subject ?? c?.subject}</small></span><small>{dateLabel(l.date,{weekday:"short",day:"numeric"})}, {l.time}</small></button>;
                })}</div>
                <footer><button className="mc-btn mc-btn-secondary mc-btn-sm" onClick={e=>openPanel(e.currentTarget,"close",[...overdue].sort((a,b)=>a.date.localeCompare(b.date))[0].date)}>Отметить прошлые дни</button></footer>
              </article>}
              {!!debtors.length && <article className="mc-home-attention-card">
                <header><h3>Клиенты<br/>с долгом</h3><strong className="negative">{money(debtors.reduce((n,d)=>n-d.sum,0))}</strong></header>
                <div className="mc-home-attention-rows">{debtors.slice(0,3).map(({c,sum})=>{
                  const last=records.lessons.filter(l=>l.clientId===c.id && l.date<=TODAY && l.status==="Прошло").sort((a,b)=>b.date.localeCompare(a.date))[0];
                  return <Link key={c.id} href={"/clients/"+c.id}><span><b>{c.name}</b>{last && <small>последний урок {dateLabel(last.date)}</small>}</span><b>{money(-sum)}</b></Link>;
                })}</div>
                <footer><Link className="mc-btn mc-btn-secondary mc-btn-sm" href="/payments/debtors">Все должники ({debtors.length})</Link></footer>
              </article>}
              {!!low.length && <article className="mc-home-attention-card">
                <header><h3>Пакеты<br/>заканчиваются</h3><strong>{low.length} <small>{plural.select(low.length)==="one"?"пакет":plural.select(low.length)==="few"?"пакета":"пакетов"}</small></strong></header>
                <div className="mc-home-attention-rows">{low.slice(0,3).map(p=><Link key={p.id} href={"/clients/"+p.clientId}><span><b>{records.clients.find(c=>c.id===p.clientId)?.name}</b><small>{p.name ?? p.count+" занятий"}</small></span><small>{p.left===1||!p.end?"осталось 1":"до "+dateLabel(p.end)}</small></Link>)}</div>
                <footer><Link className="mc-btn mc-btn-secondary mc-btn-sm" href={"/clients/"+low[0].clientId}>Открыть пакеты</Link></footer>
              </article>}
            </div>
          </section>
        </>
      )}
      <div className="mc-home-demo-tools">          <details className="demo-menu mc-home-demo" ref={demoMenu}>
            <summary className="mc-btn mc-btn-secondary">Демо</summary>
            <div className="demo-menu-body">
              <Link className="mc-btn mc-btn-secondary" href="/demo/states">Состояния интерфейса</Link>
              <Link className="mc-btn mc-btn-secondary" href="/demo/admin/testers">Демо бета-доступа</Link>
              <button className="mc-btn mc-btn-secondary" onClick={loadData}>
                Добавить демоданные
              </button>
              <label>
                Время в демо
                <select
                  className="mc-input"
                  value={now === "19:00" ? "19:00" : DEMO_TIME}
                  onChange={(e) => patch({ time: e.target.value, close: null })}
                >
                  <option value={DEMO_TIME}>{DEMO_TIME} до конца дня</option>
                  <option value="19:00">
                    19:00 после последнего занятия
                  </option>
                </select>
              </label>
            </div>
          </details>
      </div>
      {creation === "client" && (
        <DemoClientEditor close={() => setCreation(null)} onSaved={() => announce("Ученик добавлен")} />
      )}
      {creation === "lesson" && (
        <DemoLessonEditor date={date} close={() => setCreation(null)} saved={() => {
          setCreation(null);
          announce("Занятие создано");
        }} />
      )}
      {lesson && (
        <LessonPanel
          key={lesson.id + (lessonAction ?? "")}
          lesson={withDemoLessonStatus(lesson, now)}
          now={now}
          trigger={panelTrigger}
          initialAction={lessonAction}
          moved={(day) => patch({ date: day, action: null }, true)}
          close={() => patch({ lesson: null, action: null, new: null }, true)}
        />
      )}
      {!lesson &&
        closeDate &&
        records.lessons.some(
          (l) =>
            l.date === closeDate && !finalLesson(l) && demoLessonEnded(l, now),
        ) && (
          <CloseDay
            key={closeDate}
            date={closeDate}
            now={now}
            trigger={panelTrigger}
            close={() => patch({ close: null }, true)}
          />
        )}
    </>
  );
}
function subscribeWidth(notify: () => void) {
  const m = window.matchMedia("(max-width:767px)");
  m.addEventListener("change", notify);
  return () => m.removeEventListener("change", notify);
}
const isNarrow = () => window.matchMedia("(max-width:767px)").matches;
function positionLessons(lessons: Lesson[]) {
  const positioned: { lesson: Lesson; lane: number; lanes: number }[] = [];
  let ends: number[] = [];
  let groupStart = 0;
  function finishGroup() {
    for (const item of positioned.slice(groupStart)) item.lanes = ends.length;
    groupStart = positioned.length;
    ends = [];
  }
  for (const lesson of lessons.sort((a, b) => a.time.localeCompare(b.time))) {
    const start = minutes(lesson.time);
    if (ends.length && ends.every((end) => end <= start)) finishGroup();
    const free = ends.findIndex((end) => end <= start);
    const lane = free < 0 ? ends.length : free;
    ends[lane] = start + lesson.duration;
    positioned.push({ lesson, lane, lanes: 1 });
  }
  finishGroup();
  return positioned;
}
export function Calendar() {
  const { records, profile } = useDemo(),
    [notice, announce] = useState(""),
    { search, patch, date, now, panelTrigger, openPanel, lessonAction } =
      useScheduleQuery(),
    small = useSyncExternalStore(subscribeWidth, isNarrow, () => false);
  const view = search.get("view") ?? (small ? "day" : "week"),
    week = view === "week",
    dates = week ? seven.map((i) => shift(monday(date), i)) : [date],
    showCancelled = search.get("cancelled") === "1";
  const selectedHeader = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!week) return;
    const header = selectedHeader.current;
    const scroll = header?.closest(".calendar-scroll");
    if (!header || !scroll) return;
    const rect = header.getBoundingClientRect();
    const bounds = scroll.getBoundingClientRect();
    if (rect.left < bounds.left || rect.right > bounds.right) {
      scroll.scrollLeft += rect.left - bounds.left - (scroll.clientWidth - rect.width) / 2;
    }
  }, [week, date, small]);
  const cancelledCount = records.lessons.filter(
    (lesson) => dates.includes(lesson.date) && lesson.status === "Отменено",
  ).length;
  const all = records.lessons.filter(
      (l) =>
        dates.includes(l.date) && (showCancelled || l.status !== "Отменено"),
    ).map((lesson) => withDemoLessonStatus(lesson, now)),
    selected = records.lessons.find((l) => l.id === search.get("lesson"));
  const begin = Math.min(
      small ? 9 : 10,
      ...all.map((l) => Math.floor(minutes(l.time) / 60)),
      ...profile.hours
        .filter((h) => h.active)
        .map((h) => Math.floor(minutes(h.from) / 60)),
    ),
    end = Math.max(
      Math.max(20, Math.ceil(minutes(now) / 60)),
      ...all.map((l) => Math.ceil((minutes(l.time) + l.duration) / 60)),
      ...profile.hours
        .filter((h) => h.active)
        .map((h) => Math.ceil(minutes(h.to) / 60)),
    );
  const hours = Array.from({ length: end - begin }, (_, i) => begin + i),
    delta = week ? 7 : 1;
  const hourHeight = small ? 64 : 48;
  const collisions = new Set<string>();
  const occupied = all.filter(l => l.status !== "Отменено");
  for (const lesson of occupied) {
    if (occupied.some(other => other.id !== lesson.id && other.date === lesson.date &&
      minutes(other.time) < minutes(lesson.time) + lesson.duration &&
      minutes(lesson.time) < minutes(other.time) + other.duration)) collisions.add(lesson.id);
  }
  const unmarked = all.filter((l) => l.status === "Не отмечен")
    .sort((a, b) => a.date.localeCompare(b.date) || minutes(a.time) - minutes(b.time));
  const unmarkedDescription = unmarked.slice(0, 2).map((lesson, index) => {
    const slot = dayName(lesson.date).toLowerCase() + " " + lesson.time;
    if (index && lesson.clientId === unmarked[0].clientId) return " и " + slot;
    const name = records.clients.find((client) => client.id === lesson.clientId)?.name;
    return (index ? ", " : "") + (name ? name + ", " : "") + slot;
  }).join("");
  const nowOffset = (minutes(now) / 60 - begin) * hourHeight;
  const showNow =
    dates.includes(TODAY) && nowOffset >= 0 && nowOffset < hours.length * hourHeight;
  const nextHour = String(Math.min(23, Math.floor(minutes(now) / 60) + 1)).padStart(2, "0");
  function openNewLesson(day: string, start: string | null = null) {
    announce("");
    patch({ new: "1", date: day, start, client: null, lesson: null, action: null });
  }
  function closeNewLesson(day: string) {
    patch({ new: null, start: null, client: null, date: day }, true);
  }
  const [legendOpen, setLegendOpen] = useState(false);
  const cancelledToggle = (
    <label className="check">
            <input
              type="checkbox"
              role="switch"
              aria-label="Показать отменённые"
              className="mc-switch"
              checked={showCancelled}
              onChange={(e) =>
                patch({ cancelled: e.target.checked ? "1" : null })
              }
            />
            <span>{small ? "Отменённые" : "Показать отменённые"} ({cancelledCount})</span>
          </label>
  );
  const statuses = (
        <>
          {[
            "Запланирован",
            "Подтвердил",
            "Прошло",
            "Не отмечен",
            "Отменено",
          ].map((v) => (
            <span key={v}>
              <i className={tone(v)} />
              {v}
            </span>
          ))}
          <span className="mc-calendar-now">Сейчас</span>
        </>
  );
  const controls = (
        <div className="legend mc-calendar-legend">
          {small ? statuses : <div className="calendar-statuses">{statuses}</div>}
          {!small && <span className="calendar-event-count">
            {lessonCount(all.length)}, {unmarked.length} {unmarked.length === 1 ? "не отмечено" : "не отмечены"}
          </span>}
          {!small && cancelledToggle}
        </div>
  );
  return (
    <>
      <header className="page-head mc-calendar-heading">
        <div>
          <h1>
            {dateLabel(dates[0], {
              day: "numeric",
              ...(week ? {} : { month: "long" }),
            })}
            {week ? "–" + dateLabel(dates[6], {day:"numeric", month:small ? "short" : "long"}) : ""}
          </h1>
          {small && <small>{!week && dayName(date) + ", "}{lessonCount(all.length)}</small>}
        </div>
        {!small && (<div className="calendar-tools">
          <DateArrows
            prev={() => patch({ date: shift(date, -delta) })}
            next={() => patch({ date: shift(date, delta) })}
          />
          <button className="secondary" onClick={() => patch({ date: TODAY })}>
            Сегодня
          </button>
        </div>)}
        <div className="head-actions">
          <Choice
            label="Вид календаря"
            options={["День", "Неделя"]}
            value={week ? "Неделя" : "День"}
            onChange={(v) => patch({ view: v === "Неделя" ? "week" : "day" })}
          />
          <button
            className="mc-btn mc-btn-primary calendar-add"
            onClick={() => openNewLesson(date)}
          >
            <Plus size={16} aria-hidden="true" /> Занятие
          </button>
        </div>
      </header>
      {notice && <p className="feedback" role="status">{notice}</p>}
      {small && (
        <div className="calendar-mobile-tools">
          <div className="calendar-period">
            <button aria-label="Предыдущий период" onClick={() => patch({ date: shift(date, -delta) })}><ChevronLeft size={17} /></button>
            <button onClick={() => patch({ date: TODAY })}>Сегодня</button>
            <button aria-label="Следующий период" onClick={() => patch({ date: shift(date, delta) })}><ChevronRight size={17} /></button>
          </div>
          {unmarked.length > 0 && (
            <button className="calendar-pending" aria-label={"Отметить занятия без отметки · " + unmarked.length}
              onClick={(e) => openPanel(e.currentTarget, "lesson", unmarked[0].id)}>
              Без отметки <b>{unmarked.length}</b>
            </button>
          )}
          <div className="calendar-options">
            <button aria-expanded={legendOpen} onClick={() => setLegendOpen(!legendOpen)}>
              Легенда <ChevronDown size={15} aria-hidden="true" />
            </button>
            {cancelledToggle}
          </div>
          {legendOpen && controls}
        </div>
      )}
      {!week && (
        <div className="week-strip calendar-day-strip" aria-label="Дни недели">
          {seven
            .map((index) => shift(monday(date), index))
            .map((day) => (
              <button
                key={day}
                aria-pressed={date === day}
                aria-label={dateLabel(day)}
                onClick={() => patch({ date: day })}
              >
                <small>{dayName(day)}</small>
                <b>{day.slice(-2)}</b>
              </button>
            ))}
        </div>
      )}
      {!small && unmarked.length > 0 && (
        <div className="cal-alert mc-calendar-alert">
          <span className="mc-badge mc-badge-warning">{unmarked.length}</span>
          <div className="mc-alert-copy">
            <strong>{unmarked.length === 1 ? "Не отмечено прошедшее занятие" : "Не отмечены прошедшие занятия"}</strong>
            {!small && <span>{unmarkedDescription}{unmarked.length > 2 ? " и ещё " + (unmarked.length - 2) : ""}</span>}
          </div>
          <button className="mc-btn mc-btn-ghost mc-btn-sm" onClick={(e) => openPanel(e.currentTarget, "lesson", unmarked[0].id)}>
            Отметить
          </button>
        </div>
      )}
      <section className="box calendar mc-calendar-workspace" style={{ "--calendar-hour": hourHeight + "px" } as React.CSSProperties}>
        {!small && controls}
        {!all.length && !small && <p className="feedback">На этот период занятий нет.</p>}
        <div
          className="calendar-scroll"
          tabIndex={0}
          role="region"
          aria-label="Сетка расписания"
        >
          <div
            className={
              "calendar-grid " +
              (week ? "week" : "day") +
              (selected ? " has-selection" : "")
            }
            style={{
              gridTemplateColumns:
                (small ? "48px repeat(" : "40px repeat(") + dates.length + ", minmax(0, 1fr))",
            }}
          >
            <div />
            <div
              className="cal-days"
              style={{
                gridColumn: "span " + dates.length,
                gridTemplateColumns: "repeat(" + dates.length + ",1fr)",
              }}
            >
              {dates.map((d) => (
                <button
                  key={d}
                  aria-current={d === TODAY ? "date" : undefined}
                  data-selected={d === date}
                  ref={d === date ? selectedHeader : undefined}
                  aria-pressed={d === date}
                  onClick={() => { if (d !== date) patch({ date: d }, true); }}
                >
                  <span>{dayName(d)}</span><b>{Number(d.slice(-2))}</b>
                </button>
              ))}
            </div>
            <div className="axis">
              {hours.map((h) => (
                <small key={h} data-near-now={showNow && Math.abs(h * 60 - minutes(now)) < 15}>{h}:00</small>
              ))}
              {showNow && (
                <span className="cal-time-label" style={{ top: nowOffset }}>
                  {now}
                </span>
              )}
            </div>
            {dates.map((d) => {
              const h =
                profile.hours[(new Date(d + "T12:00Z").getUTCDay() + 6) % 7];
              return (
                <div
                  className="cal-column"
                  key={d}
                  data-selected={d === date}
                  style={{ height: hours.length * hourHeight }}
                >
                  {hours.map((hour) => {
                    const start = String(hour).padStart(2, "0") + ":00";
                    return (
                      <button
                        key={hour}
                        type="button"
                        className={
                          "hour-cell " +
                          (!h.active ||
                          hour < minutes(h.from) / 60 ||
                          hour >= minutes(h.to) / 60
                            ? "off-hours"
                            : "")
                        }
                        data-time={start}
                        aria-label={"Добавить занятие: " + dateLabel(d) + ", " + start}
                        tabIndex={d === date ? 0 : -1}
                        onClick={() => openNewLesson(d, start)}
                      />
                    );
                  })}
                  {positionLessons(all.filter((l) => l.date === d)).map(
                    ({ lesson: l, lane, lanes }) => (
                      <button
                        key={l.id}
                        ref={selected?.id === l.id
                          ? (button) => {
                              // A move can replace the selected button with one in a different date column.
                              if (button) panelTrigger.current = button;
                            }
                          : undefined}
                        className={"event " + tone(l.status)}
                        data-conflict={collisions.has(l.id)}
                        data-compact={l.duration / 60 * hourHeight < 42}
                        title={records.clients.find((c) => c.id === l.clientId)?.name + ", " + l.time + ", " + (l.subject ?? "")}
                        aria-pressed={selected?.id === l.id}
                        aria-label={
                          (week ? dateLabel(l.date) + ", " : "") +
                          l.time +
                          " " +
                          records.clients.find((c) => c.id === l.clientId)
                            ?.name +
                          " · " +
                          l.status + (collisions.has(l.id) ? " · Пересечение" : "") + (l.seriesId && !l.detached ? " · Повторяющееся занятие" : "")
                        }
                        style={{
                          top: (minutes(l.time) / 60 - begin) * hourHeight,
                          height: Math.max(4, (l.duration / 60) * hourHeight - 1),
                          left: "calc(" + (lane / lanes) * 100 + "% + var(--event-inset, 2px))",
                          right:
                            "calc(" +
                            ((lanes - lane - 1) / lanes) * 100 +
                            "% + var(--event-inset, 2px))",
                        }}
                        onClick={(e) =>
                          openPanel(e.currentTarget, "lesson", l.id)
                        }
                      >
                        <b>
                          {records.clients.find((c) => c.id === l.clientId)?.name}
                        </b>
                        <span>
                          {l.time}{small && "–" + String(Math.floor((minutes(l.time) + l.duration) / 60)).padStart(2, "0") + ":" + String((minutes(l.time) + l.duration) % 60).padStart(2, "0")}{" "}
                          {l.status === "Отменено" ? "отменено" : l.subject ??
                            records.clients.find((c) => c.id === l.clientId)
                              ?.subject}
                        </span>
                      </button>
                    ),
                  )}
                  {!h.active && !all.some((lesson) => lesson.date === d) && <span className="day-off-label">Выходной</span>}
                  {showNow && (
                    <i
                      className={
                        "now-line" + (d === TODAY ? "" : " now-line-other")
                      }
                      style={{ top: nowOffset }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
        {!all.length && small && <p className="feedback">На этот период занятий нет.</p>}
      </section>
      {!selected && search.get("new") === "1" && (
        <DemoLessonEditor
          date={date}
          initialClient={search.get("client")}
          initialTime={search.get("start") ?? nextHour + ":00"}
          close={() => closeNewLesson(date)}
          saved={(day) => {
            announce("Занятие создано");
            closeNewLesson(day);
          }}
        />
      )}
      {selected && (
        <LessonPanel
          key={selected.id + (lessonAction ?? "")}
          lesson={withDemoLessonStatus(selected, now)}
          now={now}
          trigger={panelTrigger}
          initialAction={lessonAction}
          moved={(day) => patch({ date: day, action: null }, true)}
          close={() => patch({ lesson: null, action: null, new: null }, true)}
        />
      )}
    </>
  );
}
