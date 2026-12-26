"use client";
import { useState, type RefObject } from "react";
import Link from "next/link";
import { ArrowUpRight, CalendarCheck, Ellipsis, Flag } from "lucide-react";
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
  demoLessonEnded,
  withDemoLessonStatus,
  dailySettlement,
  eligiblePackage,
  type Lesson,
  type Mark,
  type Outcome,
} from "./model";
import { Panel, Choice } from "./ui";
import { PaymentPanel } from "./payment-panel";
import { SeriesActions } from "./series-actions";
import { ManualMessage } from "./manual-message";
import { DemoLessonEditor } from "./demo-lesson-editor";

const outcomes: Outcome[] = ["Прошло", "Не пришёл", "Отменено"];
export function CloseDay({
  date,
  now,
  close,
  trigger,
}: {
  date: string;
  now: string;
  close: () => void;
  trigger: RefObject<HTMLElement | null>;
}) {
  const { records, change } = useDemo(),
    all = records.lessons
      .filter((l) => l.date === date)
      .sort((a, b) => a.time.localeCompare(b.time)),
    done = all.filter(finalLesson),
    pending = all.filter((l) => !finalLesson(l) && demoLessonEnded(l, now));
  const [marks, setMarks] = useState<Mark[]>(() =>
    pending.map((l) => ({
      id: l.id,
      outcome: "Прошло",
    })),
  );
  function update(id: string, patch: Partial<Mark>) {
    setMarks((ms) => ms.map((m) => (m.id === id ? { ...m, ...patch } : m)));
  }
  const [paymentFor, setPaymentFor] = useState<Lesson | null>(null);
  const preview = settle(records, marks);
  const day = preview.lessons.filter((l) => l.date === date);
  const settlement = dailySettlement(preview, date);
  const sum = Array.from(settlement.values()).reduce(
    (total, row) => total + row.price,
    0,
  );
  const paid = Array.from(settlement.values()).reduce(
    (total, row) => total + row.paid,
    0,
  );
  const [lastMethod, setLastMethod] = useState<string>();
  const draftPayment = marks.find(
    (mark) => mark.id === paymentFor?.id,
  )?.payment;
  return (
    <>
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
              <summary>
                ✓ Уже отмечено · {done.length} <span>Показать</span>
              </summary>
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
            const row = settlement.get(l.id);
            const cap = preview.packages.find(
              (pack) => pack.id === result.packageId,
            );
            const paymentStatus = result.packageId
              ? "Из пакета · остаток " + (cap?.left ?? 0)
              : !row
                ? "Без списания"
                : row.paid === row.price
                  ? row.direct
                    ? "Оплачено"
                    : "Покрыто предоплатой"
                  : "Ждём " +
                    money(row.price - row.paid) +
                    (row.paid ? " · покрыто " + money(row.paid) : "");
            return (
              <section className="mark-card" key={l.id}>
                <div className="row-between">
                  <h3>{c.name}</h3>
                  <time>{l.time}</time>
                </div>
                <p>
                  {c.subject} · {l.duration} мин · {paymentStatus}
                </p>
                <Choice
                  label={"Отметка для " + c.name}
                  options={outcomes}
                  value={m.outcome}
                  onChange={(v) =>
                    update(l.id, {
                      outcome: v as Outcome,
                      billable: v === "Прошло",
                      payment: v === "Прошло" ? m.payment : undefined,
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
                          payment: undefined,
                        })
                      }
                    >
                      {["Я", "Клиент заранее", "Клиент поздно"].map((v) => (
                        <option key={v}>{v}</option>
                      ))}
                    </select>
                  </label>
                )}
                {(m.outcome === "Не пришёл" ||
                  m.reason === "Клиент поздно") && (
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={!!m.billable}
                      onChange={(e) =>
                        update(l.id, {
                          billable: e.target.checked,
                          payment: e.target.checked ? m.payment : undefined,
                        })
                      }
                    />
                    Списать как проведённое
                  </label>
                )}
                {row &&
                  !result.packageId &&
                  (row.paid < row.price || m.payment) && (
                    <div className="row-payment">
                      <button
                        className="text-button"
                        type="button"
                        onClick={() => setPaymentFor(l)}
                      >
                        {m.payment ? "Изменить оплату" : "Внести оплату"}
                      </button>
                      {m.payment && (
                        <button
                          className="text-button"
                          type="button"
                          onClick={() => update(l.id, { payment: undefined })}
                        >
                          Убрать оплату
                        </button>
                      )}
                    </div>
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
      {paymentFor && (
        <PaymentPanel
          key={paymentFor.id}
          initial="Внести оплату"
          client={records.clients.find(
            (client) => client.id === paymentFor.clientId,
          )!}
          close={() => setPaymentFor(null)}
          lessonPayment={{
            amount: paymentFor.price,
            draft: draftPayment,
            lastMethod,
            save: (payment) => {
              setLastMethod(payment.method);
              update(paymentFor.id, { payment });
            },
          }}
        />
      )}
    </>
  );
}
export function LessonPanel({
  lesson: l,
  close,
  now = DEMO_TIME,
  trigger,
  initialAction,
  moved,
}: {
  lesson: Lesson;
  now?: string;
  initialAction?: string | null;
  moved: (date: string) => void;
  trigger: RefObject<HTMLElement | null>;
  close: () => void;
}) {
  const { records, change } = useDemo(),
    client = records.clients.find((c) => c.id === l.clientId)!;
  const [cancel, setCancel] = useState(initialAction === "cancel"),
    [who, setWho] = useState("Клиент"),
    [when, setWhen] = useState("Заранее"),
    [bill, setBill] = useState(false),
    [why, setWhy] = useState(""),
    [note, setNote] = useState("");
  const [editor, setEditor] = useState<"reschedule" | "edit" | null>(
    initialAction === "reschedule" ? "reschedule" : null,
  );
  const [deleting, setDeleting] = useState(false);
  const canChange = !finalLesson(l);
  const canDelete = !l.seriesId && !demoLessonEnded(l, now) && canChange && l.status !== "Не отмечен";
  const subject = l.subject ?? client.subject;
  const location = l.location || "Онлайн";
  function confirm(status: Lesson["status"]) {
    change((previous) => ({
      ...previous,
      lessons: previous.lessons.map((item) =>
        item.id === l.id && !finalLesson(item) ? { ...item, status } : item,
      ),
    }));
  }
  function remove() {
    if (!canDelete) return;
    change((previous) => ({
      ...previous,
      lessons: previous.lessons.filter(
        (item) => item.id !== l.id || finalLesson(item),
      ),
    }));
    close();
  }
  const pack = eligiblePackage(records, l);
  const [remindNext, setRemindNext] = useState(false);
  const [copyStatus, setCopyStatus] = useState("");
  const [following, setFollowing] = useState(false);
  const [notice, setNotice] = useState<"move" | "cancel">();
  const [writing, setWriting] = useState(false);
  const started = l.date < TODAY || (l.date === TODAY && l.time <= now);
  function mark(outcome: Outcome, billable: boolean, reason?: string) {
    change((data) => {
      const updated = settle(data, [{ id: l.id, outcome, billable, reason }]);
      if (outcome !== "Отменено" || !following || !l.seriesId) return updated;
      return { ...updated, lessons: updated.lessons.filter((item) =>
        item.seriesId !== l.seriesId || item.detached || item.date <= l.date || finalLesson(item)) };
    });
    if (outcome === "Отменено") setNotice("cancel");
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
              reminders: remindNext ? [...c.reminders, { id, body }] : c.reminders,
              notes: [
                {
                  id,
                  lessonId: l.id,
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
    setRemindNext(false);
  }
  return (
    <>
      <Panel
        nonModal
        opener={trigger}
        title={cancel ? "Отмена занятия" : client.name}
        headingBefore={!cancel && <div className="mc-wrap lesson-heading-meta">
          <span className="mc-badge mc-badge-neutral">{l.status}</span>
          <small>{dateLabel(l.date, { weekday: "short", day: "numeric", month: "short" })} · {l.time}</small>
        </div>}
        headingAfter={!cancel && <small>{subject} · {l.duration} мин · {money(l.price)}</small>}
        close={close}
      >
        <div className="drawer-body">
            {!cancel && canChange && (
              <details className="context-menu lesson-more">
                <summary
                  className="icon-action"
                  aria-label="Действия с занятием"
                >
                  <Ellipsis size={20} />
                </summary>
                <div
                  className="menu-popover"
                  onClick={(e) =>
                    e.currentTarget.closest("details")?.removeAttribute("open")
                  }
                >
                  <button onClick={() => setEditor("reschedule")}>
                    Перенести
                  </button>
                  <button onClick={() => setEditor("edit")}>
                    Редактировать
                  </button>
                  {l.status === "Подтвердил" && (
                    <button onClick={() => confirm("Запланирован")}>
                      Снять подтверждение
                    </button>
                  )}
                  <button onClick={() => setCancel(true)}>
                    Отменить занятие
                  </button>
                  {canDelete && (
                    <button onClick={() => setDeleting(true)}>
                      Удалить занятие
                    </button>
                  )}
                </div>
              </details>
            )}
          {cancel && <p>{client.name} · {dateLabel(l.date)} · {l.time}</p>}
          {cancel ? (
            <>
              {l.seriesId && !l.detached && <Choice label="Что отменить" options={["Только это занятие", "Это и следующие"]}
                value={following ? "Это и следующие" : "Только это занятие"} onChange={(value) => setFollowing(value === "Это и следующие")} />}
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
              {who === "Я" && <button className="text-button" onClick={() => {
                setCancel(false);
                setEditor("reschedule");
              }}>Назначить новое время</button>}
              {who === "Клиент" && (
                <>
                  <h3>Когда предупредил?</h3>
                  <Choice
                    label="Когда предупредили"
                    options={["Заранее", "Поздно"]}
                    value={when}
                    onChange={(v) => {
                      setWhen(v);
                      setBill(false);
                    }}
                  />
                  {when === "Поздно" && (
                    <label className="check">
                      <input
                        type="checkbox"
                        checked={bill}
                        onChange={(e) => setBill(e.target.checked)}
                      />
                      Списать как проведённое
                    </label>
                  )}
                  {when === "Поздно" && <p>Баланс после отмены · {money(balance(records, client.id) - (bill && !pack ? l.price : 0))}</p>}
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
              {l.seriesId && !l.detached && <SeriesActions lesson={l} onEnd={close} />}
              {notice && <div className="editor-section" role="status">
                <strong>{notice === "move" ? "Занятие перенесено" : "Занятие отменено"}</strong>
                <button className="text-button" onClick={() => setWriting(true)}>Скопировать сообщение</button>
              </div>}
              {((l.status === "Отменено" && l.date >= TODAY && !l.breakId) ||
                l.status === "Прошло" || l.status === "Не пришёл") && (
                <button className="mc-btn mc-btn-secondary" onClick={() => {
                  change((data) => ({
                    ...data,
                    packages: data.packages.map((item) => item.id === l.packageId ? { ...item, left: item.left + 1 } : item),
                    lessons: data.lessons.map((item) => item.id === l.id ? withDemoLessonStatus({
                      ...item, status: "Запланирован", reason: undefined, packageId: undefined, charge: 0,
                    }, now) : item),
                  }));
                  setNotice(undefined);
                }}>{l.status === "Отменено" ? "Восстановить занятие" : "Снять отметку"}</button>
              )}
              {client.reminders.map((r) => (
                <div className="reminder" key={r.id}>
                  <Flag size={16} />
                  <div>
                    <b>Перед занятием</b>
                    <p className="whitespace-pre-wrap wrap-anywhere">
                      {r.body}
                    </p>
                  </div>
                  <button
                    onClick={() =>
                      change((d) => ({
                        ...d,
                        clients: d.clients.map((c) =>
                          c.id === client.id
                            ? {
                                ...c,
                                notes: c.notes.map((item) => item.id === r.id ? { ...item, status: "Выполнено" } : item),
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
                  <div className="lesson-actions">
                    <button
                      className="mc-btn mc-btn-primary"
                      onClick={() => mark("Прошло", true)}
                    >
                      Прошло
                    </button>
                    <button
                      className="mc-btn mc-btn-secondary"
                      onClick={() => mark("Не пришёл", false)}
                    >
                      Не пришёл
                    </button>
                    <button
                      className="mc-btn mc-btn-secondary"
                      onClick={() => setCancel(true)}
                    >
                      Отменили
                    </button>
                  </div>
                </>
              )}
              {canChange && !started && (
                <div className="lesson-actions">
                  {l.status === "Подтвердил" ? (
                    <button
                      className="mc-btn mc-btn-primary"
                      onClick={() => setEditor("reschedule")}
                    >
                      Перенести
                    </button>
                  ) : (
                    <>
                      <button
                        className="mc-btn mc-btn-primary"
                        onClick={() => confirm("Подтвердил")}
                      >
                        Подтвердить
                      </button>
                      <button
                        className="mc-btn mc-btn-secondary"
                        onClick={() => setEditor("reschedule")}
                      >
                        Перенести
                      </button>
                    </>
                  )}
                  <button
                    className="mc-btn mc-btn-secondary"
                    onClick={() => setCancel(true)}
                  >
                    Отменить занятие
                  </button>
                </div>
              )}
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
              <dl className="facts">
                {[
                  ["Услуга", subject],
                  ["Стоимость", money(l.price)],
                  ["Баланс клиента", money(balance(records, client.id))],
                  [
                    "Где",
                    /^https?:\/\//i.test(location) ? (
                      <div className="mc-wrap">
                      <a
                        className="text-button"
                        href={location}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Ссылка на занятие
                      </a>
                      <button className="text-button" onClick={async () => {
                        try {
                          await navigator.clipboard.writeText(location);
                          setCopyStatus("Ссылка скопирована");
                        } catch {
                          setCopyStatus(location);
                        }
                      }}>Скопировать ссылку</button>
                      {copyStatus && <small role="status">{copyStatus}</small>}
                      </div>
                    ) : location !== "Онлайн" ? (
                      <a className="text-button" href={"https://yandex.ru/maps/?text=" + encodeURIComponent(location)} target="_blank" rel="noreferrer">{location} · На карте</a>
                    ) : (
                      location
                    ),
                  ],
                  [
                    "Пакет",
                    pack ? pack.left + " из " + pack.count : "Без пакета",
                  ],
                  ...(l.reason ? [["Причина отмены", l.reason]] : []),
                ].map(([k, v]) => (
                  <div key={String(k)}>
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
              {note.trim() && <label className="check">
                <input type="checkbox" checked={remindNext} onChange={(event) => setRemindNext(event.target.checked)} />
                Напомнить перед следующим занятием
              </label>}
              {note.trim() && (
                <button className="secondary" onClick={saveNote}>
                  Сохранить заметку
                </button>
              )}
              {client.notes
                .filter(
                  (n) =>
                    n.lessonId === l.id ||
                    (!n.lessonId &&
                      n.day === l.date &&
                      n.title === "Заметка к занятию · " + l.time),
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
                    who === "Клиент" && when === "Поздно" && bill,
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
              <button className="secondary" onClick={close}>
                Закрыть
              </button>
            </>
          )}
        </footer>
      </Panel>
      {writing && <ManualMessage client={client} lesson={l} initial={notice} close={() => setWriting(false)} />}
      {editor && canChange && (
        <DemoLessonEditor
          date={l.date}
          lesson={l}
          editingDetails={editor === "edit"}
          close={() => setEditor(null)}
          saved={(date) => {
            if (editor === "reschedule") {
              moved(date);
              setNotice("move");
            }
            setEditor(null);
          }}
        />
      )}
      {deleting && canChange && (
        <Panel nonModal title="Удалить занятие?" close={() => setDeleting(false)}>
          <div className="drawer-body">
            <p>
              {client.name} · {dateLabel(l.date)}, {l.time}
            </p>
          </div>
          <footer className="drawer-footer">
            <button onClick={() => setDeleting(false)}>Отмена</button>
            <button className="mc-btn mc-btn-danger" onClick={remove}>
              Удалить занятие
            </button>
          </footer>
        </Panel>
      )}
    </>
  );
}
