"use client";
import { useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import {
  ArrowDownLeft,
  ArrowUpRight,
  CalendarDays,
  CalendarCheck,
  ChevronLeft,
  ChevronRight,
  Clock3,
  Layers3,
  UsersRound,
  Wallet,
} from "lucide-react";
import {
  balance,
  dateLabel,
  finalLesson,
  monday,
  money,
  seed,
  shift,
  TODAY,
  DEMO_TIME,
  WEEK,
} from "./model";
import { useDemo } from "./store";
import { Choice } from "./ui";
import { CloseDay, LessonPanel } from "./lesson-panels";

const seven = Array.from({ length: 7 }, (_, i) => i);
const dayName = (d: string) => dateLabel(d, { weekday: "short" });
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
  return <span className={"pill " + tone(value)}>{value}</span>;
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
  const panelTrigger = useRef<HTMLButtonElement>(null);
  function openPanel(
    trigger: HTMLButtonElement,
    key: "lesson" | "close",
    value: string,
  ) {
    panelTrigger.current = trigger;
    patch({ [key]: value });
  }
  return { search, patch, date, panelTrigger, openPanel };
}

export function Dashboard() {
  const { profile, records, change } = useDemo(),
    { date, patch, search, panelTrigger, openPanel } = useScheduleQuery(),
    [notice, announce] = useState("");
  const start = monday(date),
    week = seven.map((i) => shift(start, i)),
    today = records.lessons.filter((l) => l.date === date);
  const lesson = records.lessons.find((l) => l.id === search.get("lesson")),
    closeDate = search.get("close");
  const debtors = records.clients
    .map((c) => ({ c, sum: balance(records, c.id) }))
    .filter((d) => d.sum < 0)
    .sort((a, b) => a.sum - b.sum);
  const monthTotal = (month: string) =>
    records.payments
      .filter((payment) => payment.date.startsWith(month))
      .reduce((sum, payment) => sum + payment.amount, 0);
  const received = monthTotal("2026-12"),
    weekLessons = records.lessons.filter(
      (l) => monday(l.date) === WEEK && l.status !== "Отменено",
    ),
    active = records.clients.filter(
      (c) =>
        c.status !== "archived" &&
        records.lessons.some(
          (l) => l.clientId === c.id && l.date >= shift(TODAY, -30),
        ),
    ).length;
  const overdue = records.lessons.filter(
      (l) =>
        !finalLesson(l) &&
        (l.date < TODAY || (l.date === TODAY && l.time < DEMO_TIME)),
    ),
    low = records.packages.filter(
      (p) =>
        p.left > 0 &&
        p.start <= TODAY &&
        p.end >= TODAY &&
        (p.left === 1 || p.end <= shift(TODAY, 3)),
    );
  function loadData() {
    change(seed);
    announce(
      records.seeded ? "Демоданные уже добавлены" : "Демоданные добавлены",
    );
  }
  const stats = [
    {
      label: "Получено в декабре",
      value: money(received),
      caption: "В ноябре · " + money(monthTotal("2026-11")),
      icon: ArrowDownLeft,
    },
    {
      label: "Должны",
      value: money(-debtors.reduce((n, d) => n + d.sum, 0)),
      caption: "Клиентов с долгом · " + debtors.length,
      icon: Wallet,
    },
    {
      label: "Уроки на неделе",
      value:
        weekLessons.filter((l) => l.status === "Прошло").length +
        " из " +
        weekLessons.length,
      caption: "14–20 декабря",
      icon: CalendarDays,
    },
    {
      label: "Активные клиенты",
      value: active,
      caption: "С занятиями за 30 дней",
      icon: UsersRound,
    },
  ];
  return (
    <>
      <header className="page-head">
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
        <div className="head-actions">
          <button className="secondary" onClick={loadData}>
            Добавить демоданные
          </button>
        </div>
      </header>
      {notice && (
        <p className="feedback" role="status">
          {notice}
        </p>
      )}
      {!records.lessons.length ? (
        <>
          <section className="welcome box">
            <div className="row-between">
              <small>Настройка кабинета</small>
              <span className="pill">0 из 3</span>
            </div>
            <h2>Три шага — и кабинет заработает</h2>
            <p>Около пяти минут. Можно делать в любом порядке.</p>
            <ol>
              {[
                [
                  "Добавьте первого ученика",
                  "Открыть список клиентов",
                  "/clients",
                ],
                ["Поставьте расписание", "Открыть календарь", "/calendar"],
                [
                  "Отправьте приглашение в Telegram",
                  "Доступно в полной версии",
                  "",
                ],
              ].map(([title, label, href], i) => (
                <li key={title}>
                  <span className="tick">{i + 1}</span>
                  <b>{title}</b>
                  {href ? (
                    <Link href={href}>{label} →</Link>
                  ) : (
                    <small>{label}</small>
                  )}
                </li>
              ))}
            </ol>
          </section>
          <div className="empty-columns">
            <section className="box">
              <h2>Сегодня</h2>
              <div className="week-strip">
                {week.map((d) => (
                  <span key={d} className={d === TODAY ? "active-day" : ""}>
                    {dayName(d)} {Number(d.slice(-2))}
                  </span>
                ))}
              </div>
              <b>Занятий пока нет</b>
              <p>
                Как только появится ученик с расписанием, здесь будет ваш день.
              </p>
            </section>
            <section className="box">
              <h2>Требует внимания</h2>
              <p>Всё в порядке.</p>
            </section>
          </div>
        </>
      ) : (
        <>
          <section className="overview home-stats">
            {stats.map(({ label, value, caption, icon: Icon }, i) => (
              <article className="metric panel" key={label}>
                <h2>
                  <Icon size={16} />
                  {label}
                </h2>
                <p className={"metric-value " + (i === 1 ? "negative" : "")}>
                  {value}
                </p>
                {i === 0 && (
                  <div
                    className="mini-chart"
                    aria-label="Оплаты по неделям декабря"
                  >
                    {[0, 1, 2, 3].map((n) => {
                      const sum = records.payments
                        .filter(
                          (p) =>
                            p.date.slice(0, 7) === TODAY.slice(0, 7) &&
                            Math.min(
                              3,
                              Math.floor((Number(p.date.slice(-2)) - 1) / 7),
                            ) === n,
                        )
                        .reduce((a, p) => a + p.amount, 0);
                      return (
                        <i
                          key={n}
                          title={money(sum)}
                          style={{
                            height: Math.max(
                              3,
                              (24 * sum) / Math.max(1, received),
                            ),
                          }}
                        />
                      );
                    })}
                  </div>
                )}
                {i === 1 && (
                  <div className="mini-avatars">
                    {debtors.slice(0, 3).map(({ c }) => (
                      <span key={c.id}>
                        {c.name
                          .split(" ")
                          .map((n) => n[0])
                          .join("")}
                      </span>
                    ))}
                  </div>
                )}
                {i === 2 && (
                  <progress
                    value={
                      weekLessons.filter((l) => l.status === "Прошло").length
                    }
                    max={weekLessons.length || 1}
                  />
                )}
                <p className="metric-caption">{caption}</p>
              </article>
            ))}
          </section>
          <section className="box agenda">
            <header className="row-between">
              <div>
                <small>
                  {dateLabel(date, { day: "numeric", month: "long" })}
                </small>
                <h2>
                  {date === TODAY
                    ? "Сегодня"
                    : dateLabel(date, { weekday: "long" })}
                </h2>
              </div>
              <div className="head-actions">
                <Link className="secondary" href={"/calendar?date=" + date}>
                  Открыть календарь
                </Link>
                {today.some((l) => !finalLesson(l)) && (
                  <button
                    className="primary"
                    onClick={(e) => openPanel(e.currentTarget, "close", date)}
                  >
                    <CalendarCheck size={16} />
                    Закрыть день
                  </button>
                )}
              </div>
            </header>
            <div className="week-tools">
              <DateArrows
                prev={() => patch({ date: shift(date, -7) })}
                next={() => patch({ date: shift(date, 7) })}
              />
            </div>
            <div className="week-strip">
              {week.map((d) => (
                <button
                  key={d}
                  aria-pressed={d === date}
                  aria-label={dateLabel(d)}
                  onClick={() => patch({ date: d })}
                >
                  <small>{dayName(d)}</small>
                  <b>{Number(d.slice(-2))}</b>
                  <span>
                    {records.lessons.filter((l) => l.date === d).length}
                  </span>
                </button>
              ))}
            </div>
            {today.length ? (
              today.map((l) => {
                const c = records.clients.find((c) => c.id === l.clientId)!;
                return (
                  <button
                    key={l.id}
                    className="agenda-row"
                    onClick={(e) => openPanel(e.currentTarget, "lesson", l.id)}
                  >
                    <time>{l.time}</time>
                    <div>
                      <b>{c.name}</b>
                      <small>
                        {c.subject} · {l.duration} мин
                      </small>
                    </div>
                    <State value={l.status} />
                    <span className="muted">
                      {l.packageId
                        ? "Из пакета"
                        : l.status === "Отменено" && !l.charge
                          ? "Без списания"
                          : money(l.price)}
                    </span>
                    <ChevronRight size={15} />
                  </button>
                );
              })
            ) : (
              <p>На этот день занятий нет.</p>
            )}
          </section>
          <section className="box attention">
            <h2>Требует внимания</h2>
            {!overdue.length && !debtors.length && !low.length && (
              <p>Всё в порядке.</p>
            )}
            <div className="attention-groups">
              {overdue.length > 0 && (
                <div>
                  <h3>
                    <Clock3 size={15} />
                    Уроки без отметки
                  </h3>
                  {[...new Set(overdue.map((l) => l.date))]
                    .slice(-5)
                    .reverse()
                    .map((d) => (
                      <button
                        key={d}
                        onClick={(e) => openPanel(e.currentTarget, "close", d)}
                      >
                        {dateLabel(d)}
                        <b>{overdue.filter((l) => l.date === d).length}</b>
                      </button>
                    ))}
                </div>
              )}
              {debtors.length > 0 && (
                <div>
                  <h3>
                    <Wallet size={15} />
                    Клиенты с долгом
                  </h3>
                  {debtors.slice(0, 5).map(({ c, sum }) => (
                    <Link key={c.id} href={"/clients/" + c.id}>
                      {c.name}
                      <b>{money(-sum)}</b>
                    </Link>
                  ))}
                </div>
              )}
              {low.length > 0 && (
                <div>
                  <h3>
                    <Layers3 size={15} />
                    Пакеты заканчиваются
                  </h3>
                  {low.slice(0, 5).map((p) => (
                    <Link key={p.id} href={"/clients/" + p.clientId}>
                      {records.clients.find((c) => c.id === p.clientId)?.name}
                      <b>
                        {p.left === 1 ? "Осталось 1" : "До " + dateLabel(p.end)}
                      </b>
                    </Link>
                  ))}
                </div>
              )}
            </div>
          </section>
        </>
      )}
      {lesson && (
        <LessonPanel
          key={lesson.id}
          lesson={lesson}
          trigger={panelTrigger}
          close={() => patch({ lesson: null }, true)}
        />
      )}
      {!lesson &&
        closeDate &&
        records.lessons.some((l) => l.date === closeDate) && (
          <CloseDay
            key={closeDate}
            date={closeDate}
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
const minutes = (t: string) =>
  Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
export function Calendar() {
  const { records, profile } = useDemo(),
    { search, patch, date, panelTrigger, openPanel } = useScheduleQuery(),
    small = useSyncExternalStore(subscribeWidth, isNarrow, () => false);
  const view = search.get("view") ?? (small ? "day" : "week"),
    week = view === "week",
    dates = week ? seven.map((i) => shift(monday(date), i)) : [date],
    showCancelled = search.get("cancelled") === "1";
  const all = records.lessons.filter(
      (l) =>
        dates.includes(l.date) && (showCancelled || l.status !== "Отменено"),
    ),
    selected = records.lessons.find((l) => l.id === search.get("lesson"));
  const begin = Math.min(
      9,
      ...all.map((l) => Math.floor(minutes(l.time) / 60)),
      ...profile.hours
        .filter((h) => h.active)
        .map((h) => Math.floor(minutes(h.from) / 60)),
    ),
    end = Math.max(
      20,
      ...all.map((l) => Math.ceil((minutes(l.time) + l.duration) / 60)),
      ...profile.hours
        .filter((h) => h.active)
        .map((h) => Math.ceil(minutes(h.to) / 60)),
    );
  const hours = Array.from({ length: end - begin }, (_, i) => begin + i),
    delta = week ? 7 : 1;
  return (
    <>
      <header className="page-head">
        <div>
          <small>Календарь</small>
          <h1>
            {dateLabel(dates[0], {
              day: "numeric",
              ...(week ? {} : { month: "long" }),
            })}
            {week ? "–" + dateLabel(dates[6]) : ""}
          </h1>
        </div>
        <Choice
          label="Вид календаря"
          options={["Неделя", "День"]}
          value={week ? "Неделя" : "День"}
          onChange={(v) => patch({ view: v === "Неделя" ? "week" : "day" })}
        />
      </header>
      <section className="box calendar">
        <div className="calendar-tools">
          <h2>Расписание</h2>
          <DateArrows
            prev={() => patch({ date: shift(date, -delta) })}
            next={() => patch({ date: shift(date, delta) })}
          />
          <button className="secondary" onClick={() => patch({ date: TODAY })}>
            Сегодня
          </button>
          <label className="check">
            <input
              type="checkbox"
              checked={showCancelled}
              onChange={(e) =>
                patch({ cancelled: e.target.checked ? "1" : null })
              }
            />
            Показать отменённые
          </label>
        </div>
        {all.some((l) => l.status === "Не отмечен") && (
          <div className="cal-alert">
            <Clock3 size={16} />
            <span>
              Не отмечены прошедшие занятия ·{" "}
              {all.filter((l) => l.status === "Не отмечен").length}
            </span>
            <button
              onClick={(e) =>
                openPanel(
                  e.currentTarget,
                  "lesson",
                  all.find((l) => l.status === "Не отмечен")!.id,
                )
              }
            >
              Отметить
            </button>
          </div>
        )}
        <div className="legend">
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
        </div>
        {!all.length && <p className="feedback">На этот период занятий нет.</p>}
        <div
          className="calendar-scroll"
          tabIndex={0}
          role="region"
          aria-label="Сетка расписания"
        >
          <div
            className={"calendar-grid " + (week ? "week" : "day")}
            style={{
              gridTemplateColumns:
                "48px repeat(" + dates.length + ", minmax(0, 1fr))",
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
                  className={d === TODAY ? "is-today" : ""}
                  onClick={() => patch({ date: d, view: "day" })}
                >
                  {dayName(d)} <b>{Number(d.slice(-2))}</b>
                </button>
              ))}
            </div>
            <div className="axis">
              {hours.map((h) => (
                <small key={h}>{h}:00</small>
              ))}
            </div>
            {dates.map((d) => {
              const h =
                profile.hours[(new Date(d + "T12:00Z").getUTCDay() + 6) % 7];
              return (
                <div
                  className="cal-column"
                  key={d}
                  style={{ height: hours.length * 64 }}
                >
                  {hours.map((hour) => (
                    <div
                      key={hour}
                      className={
                        "hour-cell " +
                        (!h.active ||
                        hour < minutes(h.from) / 60 ||
                        hour >= minutes(h.to) / 60
                          ? "off-hours"
                          : "")
                      }
                    />
                  ))}
                  {all
                    .filter((l) => l.date === d)
                    .map((l) => (
                      <button
                        key={l.id}
                        className={"event " + tone(l.status)}
                        aria-label={
                          (week ? dateLabel(l.date) + ", " : "") +
                          l.time +
                          " " +
                          records.clients.find((c) => c.id === l.clientId)
                            ?.name +
                          " · " +
                          l.status
                        }
                        style={{
                          top: (minutes(l.time) / 60 - begin) * 64,
                          height: (l.duration / 60) * 64 - 3,
                        }}
                        onClick={(e) =>
                          openPanel(e.currentTarget, "lesson", l.id)
                        }
                      >
                        <small>{l.time}</small>
                        <b>
                          {
                            records.clients.find((c) => c.id === l.clientId)
                              ?.name
                          }
                        </b>
                        <span>{l.status}</span>
                      </button>
                    ))}
                  {d === TODAY && (
                    <i
                      className="now-line"
                      style={{ top: (minutes(DEMO_TIME) / 60 - begin) * 64 }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </section>
      <Link className="text-button" href="/home">
        На главную <ArrowUpRight size={14} />
      </Link>
      {selected && (
        <LessonPanel
          key={selected.id}
          lesson={selected}
          trigger={panelTrigger}
          close={() => patch({ lesson: null }, true)}
        />
      )}
    </>
  );
}
