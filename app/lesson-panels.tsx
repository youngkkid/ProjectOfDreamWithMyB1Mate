"use client";
import { useState, type RefObject } from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarCheck, Flag } from "lucide-react";
import { useDemo } from "./store";
import {
  balance,
  dateLabel,
  finalLesson,
  money,
  newRecordId,
  settle,
  TODAY,
  DEMO_TIME,
  type Lesson,
  type Mark,
  type Outcome,
} from "./model";
import { Panel, Choice } from "./ui";

const outcomes: Outcome[] = ["Прошло", "Не пришёл", "Отменено"];
export function CloseDay({
  date,
  close,
  trigger,
}: {
  date: string;
  close: () => void;
  trigger: RefObject<HTMLButtonElement | null>;
}) {
  const { records, change } = useDemo(),
    all = records.lessons.filter((l) => l.date === date),
    done = all.filter(finalLesson),
    pending = all.filter((l) => !finalLesson(l));
  const [marks, setMarks] = useState<Mark[]>(() =>
    pending.map((l) => ({
      id: l.id,
      outcome: "Прошло",
      paid: false,
    })),
  );
  function update(id: string, patch: Partial<Mark>) {
    setMarks((ms) => ms.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  }
  const preview = settle(records, marks),
    day = preview.lessons.filter((l) => l.date === date),
    sum = day.reduce((n, l) => n + l.charge, 0),
    paid = preview.payments
      .filter((p) => day.some((l) => p.id === "pay-" + l.id))
      .reduce((n, p) => n + p.amount, 0);
  return (
    <Panel centered opener={trigger} title="Закрыть день" close={close}>
      <div className="drawer-body">
        <div className="panel-intro">
          <CalendarCheck />
          <div>
            <b>
              {dateLabel(date, {
                weekday: "long",
                day: "numeric",
                month: "long",
              })}
            </b>
            <p>
              {all.length}{" "}
              {all.length === 1
                ? "занятие"
                : all.length < 5
                  ? "занятия"
                  : "занятий"}{" "}
              · {done.length} уже отмечено
            </p>
          </div>
        </div>
        {done.length > 0 && (
          <details className="box settled">
            <summary>Уже отмечено · {done.length}</summary>
            {done.map((l) => (
              <p key={l.id}>
                {l.time} ·{" "}
                {records.clients.find((c) => c.id === l.clientId)?.name} ·{" "}
                {l.status}
              </p>
            ))}
          </details>
        )}
        {pending.map((l) => {
          const c = records.clients.find((c) => c.id === l.clientId)!,
            m = marks.find((m) => m.id === l.id)!,
            result = day.find((v) => v.id === l.id)!;
          return (
            <section className="mark-card" key={l.id}>
              <div className="row-between">
                <h3>{c.name}</h3>
                <time>{l.time}</time>
              </div>
              <p>
                {c.subject} · {l.duration} мин · {money(l.price)}
              </p>
              <Choice
                label={"Отметка для " + c.name}
                options={outcomes}
                value={m.outcome}
                onChange={(v) =>
                  update(l.id, {
                    outcome: v as Outcome,
                    billable: v === "Прошло",
                    paid: v === "Прошло" && m.paid,
                    reason: v === "Отменено" ? "Я" : undefined,
                  })
                }
              />
              {m.outcome === "Отменено" && (
                <label>
                  Кто отменил
                  <select
                    value={m.reason ?? "Я"}
                    onChange={(e) =>
                      update(l.id, {
                        reason: e.target.value,
                        billable: false,
                        paid: false,
                      })
                    }
                  >
                    {["Я", "Клиент заранее", "Клиент поздно"].map((v) => (
                      <option key={v}>{v}</option>
                    ))}
                  </select>
                </label>
              )}
              {(m.outcome === "Не пришёл" || m.reason === "Клиент поздно") && (
                <label className="check">
                  <input
                    type="checkbox"
                    checked={!!m.billable}
                    onChange={(e) =>
                      update(l.id, { billable: e.target.checked })
                    }
                  />
                  Списать как проведённое
                </label>
              )}
              {result.packageId ? (
                <small className="pill">Из пакета · 1 занятие</small>
              ) : result.charge > 0 ? (
                <label className="check">
                  <input
                    type="checkbox"
                    checked={m.paid}
                    onChange={(e) => update(l.id, { paid: e.target.checked })}
                  />
                  Оплачено · {money(result.charge)}
                </label>
              ) : (
                <small>Без списания</small>
              )}
            </section>
          );
        })}
      </div>
      <footer className="drawer-footer block-footer">
        <div className="totals">
          {[
            ["За день", sum],
            ["Оплачено", paid],
            ["Ждём оплату", sum - paid],
          ].map(([k, v]) => (
            <div key={k}>
              <small>{k}</small>
              <b>{money(Number(v))}</b>
            </div>
          ))}
        </div>
        <small>
          Неоплаченное станет долгом клиента. Внести оплату можно и позже.
        </small>
        <div className="row-between">
          <button onClick={close}>Позже</button>
          <button
            className="primary"
            disabled={!pending.length}
            onClick={() => {
              change((d) => settle(d, marks));
              close();
            }}
          >
            Закрыть день
          </button>
        </div>
      </footer>
    </Panel>
  );
}
export function LessonPanel({
  lesson: l,
  close,
  trigger,
}: {
  lesson: Lesson;
  trigger: RefObject<HTMLButtonElement | null>;
  close: () => void;
}) {
  const { records, change } = useDemo(),
    client = records.clients.find((c) => c.id === l.clientId)!;
  const [cancel, setCancel] = useState(false),
    [who, setWho] = useState("Клиент"),
    [when, setWhen] = useState("Заранее"),
    [bill, setBill] = useState(false),
    [why, setWhy] = useState(""),
    [note, setNote] = useState("");
  const pack = records.packages.find(
    (p) =>
      p.clientId === client.id &&
      p.left &&
      p.start <= l.date &&
      p.end >= l.date,
  );
  const started = l.date < TODAY || (l.date === TODAY && l.time <= DEMO_TIME);
  function mark(outcome: Outcome, billable: boolean, reason?: string) {
    change((d) =>
      settle(d, [{ id: l.id, outcome, billable, reason, paid: false }]),
    );
    setCancel(false);
  }
  function saveNote() {
    const body = note.trim();
    if (!body) return;
    const id = newRecordId();
    change((d) => ({
      ...d,
      clients: d.clients.map((c) =>
        c.id === client.id
          ? {
              ...c,
              notes: [
                {
                  id,
                  day: l.date,
                  date: dateLabel(l.date),
                  kind: "note",
                  title: "Заметка к занятию · " + l.time,
                  body,
                },
                ...c.notes,
              ],
            }
          : c,
      ),
    }));
    setNote("");
  }
  return (
    <Panel
      opener={trigger}
      title={cancel ? "Отмена занятия" : "Занятие"}
      close={close}
    >
      <div className="drawer-body">
        <span className="pill">{l.status}</span>
        <h2>
          {dateLabel(l.date, {
            weekday: "long",
            day: "numeric",
            month: "long",
          })}{" "}
          · {l.time}
        </h2>
        <p>
          {client.subject} · {l.duration} мин
        </p>
        <Link className="client-link" href={"/clients/" + client.id}>
          <span className="avatar">
            {client.name
              .split(" ")
              .map((n) => n[0])
              .join("")}
          </span>
          <div>
            <b>{client.name}</b>
            <small>Карточка клиента</small>
          </div>
          <ArrowUpRight size={18} />
        </Link>
        {cancel ? (
          <>
            <small>Шаг 2 из 2</small>
            <h3>Кто отменил?</h3>
            <Choice
              label="Кто отменил"
              options={["Клиент", "Я"]}
              value={who}
              onChange={(v) => {
                setWho(v);
                setBill(false);
              }}
            />
            {who === "Клиент" && (
              <>
                <h3>Когда предупредил?</h3>
                <Choice
                  label="Когда предупредили"
                  options={["Заранее", "Поздно"]}
                  value={when}
                  onChange={setWhen}
                />
                <label className="check">
                  <input
                    type="checkbox"
                    checked={bill}
                    onChange={(e) => setBill(e.target.checked)}
                  />
                  Списать как проведённое
                </label>
                <small>
                  {bill
                    ? pack
                      ? "Спишется 1 занятие из пакета"
                      : money(l.price)
                    : "Без списания"}
                </small>
              </>
            )}
            <label>
              Причина отмены
              <textarea
                placeholder="Необязательно"
                value={why}
                onChange={(e) => setWhy(e.target.value)}
              />
            </label>
          </>
        ) : (
          <>
            {client.reminders.map((r) => (
              <div className="reminder" key={r.id}>
                <Flag size={16} />
                <div>
                  <b>Перед занятием</b>
                  <p>{r.body}</p>
                </div>
                <button
                  onClick={() =>
                    change((d) => ({
                      ...d,
                      clients: d.clients.map((c) =>
                        c.id === client.id
                          ? {
                              ...c,
                              reminders: c.reminders.filter(
                                (v) => v.id !== r.id,
                              ),
                            }
                          : c,
                      ),
                    }))
                  }
                >
                  Выполнено
                </button>
              </div>
            ))}
            {!finalLesson(l) && started && (
              <>
                <h3>Как прошло?</h3>
                <div className="chips">
                  <button onClick={() => mark("Прошло", true)}>Прошло</button>
                  <button onClick={() => mark("Не пришёл", false)}>
                    Не пришёл
                  </button>
                  <button onClick={() => setCancel(true)}>Отменили</button>
                </div>
              </>
            )}
            <dl className="facts">
              {[
                ["Услуга", client.subject],
                ["Стоимость", money(l.price)],
                ["Баланс клиента", money(balance(records, client.id))],
                ["Где", "Онлайн"],
                [
                  "Пакет",
                  pack ? pack.left + " из " + pack.count : "Без пакета",
                ],
                ...(l.reason ? [["Причина отмены", l.reason]] : []),
              ].map(([k, v]) => (
                <div key={k}>
                  <dt>{k}</dt>
                  <dd>{v}</dd>
                </div>
              ))}
            </dl>
            <label>
              Что прошли, что задали
              <textarea
                placeholder="Что прошли и задали"
                value={note}
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
            {note.trim() && (
              <button className="secondary" onClick={saveNote}>
                Сохранить заметку
              </button>
            )}
            {client.notes
              .filter(
                (n) =>
                  n.day === l.date &&
                  n.title === "Заметка к занятию · " + l.time,
              )
              .map((n) => (
                <p key={n.id}>{n.body}</p>
              ))}
          </>
        )}
      </div>
      <footer className="drawer-footer">
        {cancel ? (
          <>
            <button onClick={() => setCancel(false)}>Назад</button>
            <button
              className="danger"
              onClick={() =>
                mark(
                  "Отменено",
                  who === "Клиент" && bill,
                  [who, who === "Клиент" ? when : "", why.trim()]
                    .filter(Boolean)
                    .join(" · "),
                )
              }
            >
              Подтвердить отмену
            </button>
          </>
        ) : (
          <>
            {!finalLesson(l) && (
              <button className="danger-quiet" onClick={() => setCancel(true)}>
                Отменить занятие
              </button>
            )}
            <button className="secondary" onClick={close}>
              Закрыть
            </button>
          </>
        )}
      </footer>
    </Panel>
  );
}
