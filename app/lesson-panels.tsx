"use client";
import { observeFields } from "./field-motion";
import { useState, type RefObject } from "react";
import Link from "next/link";
import { ArrowUpRight, Check, ChevronDown, Ellipsis, Flag } from "lucide-react";
import { useDemo } from "./store";
import {
  noticeIsLate,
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
import { PaymentFilter } from "./payment-filter";
import { Panel, Choice, usePaymentPanel } from "./ui";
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
  const { records, change, profile } = useDemo(),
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
  const review = usePaymentPanel(close);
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
      <Panel centered opener={trigger} title="Закрыть день" {...review}>
        <div ref={observeFields} className="drawer-body day-review">
          <p className="day-caption">
            {dateLabel(date, { weekday:"long", day:"numeric", month:"long" })} · {all.length} {all.length === 1 ? "занятие" : all.length < 5 ? "занятия" : "занятий"}
          </p>
          {done.length > 0 && (
            <details className="day-settled">
              <summary>
                <Check size={16} aria-hidden="true"/>
                <b>{done.length} уже отмечено</b>
                {done.length === 1 && <span className="day-preview">{records.clients.find(c => c.id === done[0].clientId)?.name}, {done[0].time}</span>}
                <span className="day-expand">Показать</span><span className="day-collapse">Скрыть</span>
                <ChevronDown size={16} aria-hidden="true"/>
              </summary>
              {done.map(l => <p key={l.id}>{l.time} {records.clients.find(c => c.id === l.clientId)?.name}, {l.status.toLowerCase()}{l.packageId && ", из пакета"}</p>)}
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
              ? "Из пакета, осталось " + (cap?.left ?? 0)
              : !row
                ? "Без списания"
                : row.paid === row.price
                  ? row.direct
                    ? "Оплачено"
                    : "Покрыто предоплатой"
                  : "Ждём " +
                    money(row.price - row.paid) +
                    (row.paid ? ", покрыто " + money(row.paid) : "");
            return (
              <section className="day-lesson" key={l.id}>
                <time>{l.time}</time>
                <div className="day-info">
                  <h3>{c.name}</h3>
                  <p>{l.subject || c.subject} <span className={row && row.price > row.paid ? "day-owed" : undefined}>{paymentStatus}</span>
                    {row && !result.packageId && (row.paid < row.price || m.payment) && <>
                      {" "}<button className="day-link" type="button" aria-label={(m.payment ? "Изменить оплату" : "Внести оплату") + ", " + c.name} onClick={() => setPaymentFor(l)}>{m.payment ? "Изменить оплату" : "Внести"}</button>
                      {m.payment && <button className="day-link" type="button" onClick={() => update(l.id, { payment:undefined })}>Убрать оплату</button>}
                    </>}
                  </p>
                </div>
                <Choice
                  label={"Отметка для " + c.name}
                  options={outcomes}
                  value={m.outcome}
                  onChange={(v) =>
                    update(l.id, {
                      outcome: v as Outcome,
                      billable: v === "Прошло" || (v === "Не пришёл" && !!profile.chargeAbsent),
                      payment: v === "Прошло" ? m.payment : undefined,
                      reason: v === "Отменено" ? "Я" : undefined,
                    })
                  }
                />
                <div className="day-reveal" inert={m.outcome !== "Отменено"}>
                  <div className="day-reason">
                    <PaymentFilter inlineLabel label="Кто отменил" value={m.reason ?? "Я"}
                      options={["Я","Клиент заранее","Клиент поздно"].map(v => [v,v])}
                      onChange={reason => update(l.id, { reason, billable:reason === "Клиент поздно" && !!profile.chargeLate, payment:undefined })}/>
                  </div>
                </div>
                <div className="day-reveal" inert={m.outcome !== "Не пришёл" && m.reason !== "Клиент поздно"}>
                  <div><label className="check">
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
                  </label></div>
                </div>
              </section>
            );
          })}
        </div>
        <footer className="drawer-footer day-footer">
          <div className="day-totals" aria-live="polite">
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
            <button className="mc-btn mc-btn-ghost" onClick={review.close}>Позже</button>
            <button
              className="mc-btn mc-btn-primary"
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
            amount: Math.max(0, paymentFor.price - (settlement.get(paymentFor.id)?.paid ?? 0)),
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
  const { records, change, profile } = useDemo(),
    client = records.clients.find((c) => c.id === l.clientId)!;
  const card = usePaymentPanel(close);
  const [summary,setSummary] = useState("");
  const [absence,setAbsence] = useState(false);
  const late = noticeIsLate(l,now,profile.lateHours);
  function openCancel() {
    setWhen(late ? "Поздно" : "Заранее");
    setWho("Клиент");
    setBill(late && !!profile.chargeLate);
    setWhy("");
    setCancel(true);
  }
  const [cancel, setCancel] = useState(initialAction === "cancel"),
    [who, setWho] = useState("Клиент"),
    [when, setWhen] = useState(late ? "Поздно" : "Заранее"),
    [bill, setBill] = useState(late && !!profile.chargeLate),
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
    setSummary("");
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
                  title: "Заметка к занятию в " + l.time,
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
  const [seriesMove, setSeriesMove] = useState<Lesson>();
  if (seriesMove) return <DemoLessonEditor lesson={seriesMove} date={seriesMove.date} applyFollowing
    opener={trigger} close={close} back={() => setSeriesMove(undefined)} saved={(date, result) => {
      setSummary(result ?? "");
      if (seriesMove.id === l.id) moved(date);
      setSeriesMove(undefined);
      setNotice("move");
    }} />;
  if (editor && canChange) return (
    <DemoLessonEditor
      date={l.date}
      lesson={l}
      editingDetails={editor === "edit"}
      opener={trigger}
      close={close}
      back={() => setEditor(null)}
      saved={(date, result) => {
        setSummary(result ?? "");
        if (editor === "reschedule") {
          moved(date);
          setNotice("move");
        }
        setEditor(null);
      }}
    />
  );
  return (
    <>
      <Panel
        {...card}
        opener={trigger}
        title={cancel ? "Отмена занятия" : client.name}
        headingBefore={!cancel && <div className="mc-wrap lesson-heading-meta">
          <span className={"mc-badge " + (l.status === "Не отмечен" ? "mc-badge-warning" : "mc-badge-neutral")}>{l.status}</span>
          <small>{dateLabel(l.date, { weekday: "short", day: "numeric", month: "short" })}, {l.time}</small>
        </div>}
        headingAfter={!cancel && <small>{subject}, {l.duration} мин за {money(l.price)}</small>}
        headerAction={!cancel && canChange && (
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
              {started && <button onClick={() => setEditor("reschedule")}>
                Перенести
              </button>}
              <button onClick={() => setEditor("edit")}>
                Изменить детали
              </button>
              {l.status === "Подтвердил" && (
                <button onClick={() => confirm("Запланирован")}>
                  Снять подтверждение
                </button>
              )}
              <button onClick={openCancel}>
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
      >
        <div key={cancel ? "cancel" : "card"} ref={observeFields} className={cancel ? "drawer-body lesson-card lesson-cancel" : "drawer-body lesson-card"}>
          {cancel && <p>{client.name}, {dateLabel(l.date)} в {l.time}</p>}
          {cancel ? (
            <>
              {l.seriesId && !l.detached && <><h3>Что отменить?</h3><Choice label="Что отменить" options={["Только это занятие", "Это и следующие"]}
                value={following ? "Это и следующие" : "Только это занятие"} onChange={(value) => setFollowing(value === "Это и следующие")} /></>}
              <h3>Кто отменил?</h3>
              <Choice
                label="Кто отменил"
                options={["Клиент", "Я"]}
                value={who}
                onChange={(v) => {
                  setWho(v);
                  setBill(v==="Клиент" && when==="Поздно" && !!profile.chargeLate);
                }}
              />
              {who === "Я" && <button className="mc-btn mc-btn-secondary" onClick={() => {
                setCancel(false);
                setEditor("reschedule");
              }}>Назначить новое время</button>}
              {who === "Клиент" && (
                <>
                  <h3>Когда предупредил?</h3>
                  <small>Поздно — меньше чем за {profile.lateHours ?? 24} ч до занятия.</small>
                  <Choice
                    label="Когда предупредили"
                    options={["Заранее", "Поздно"]}
                    value={when}
                    onChange={(v) => {
                      setWhen(v);
                      setBill(v==="Поздно" && !!profile.chargeLate);
                    }}
                  />
                  {when === "Поздно" && (
                    <label className="check">
                      <input
                        className="uk-box" type="checkbox"
                        checked={bill}
                        onChange={(e) => setBill(e.target.checked)}
                      />
                      Списать как проведённое
                    </label>
                  )}
                  {when === "Поздно" && <p>Баланс после отмены {money(balance(records, client.id) - (bill && !pack ? l.price : 0))}</p>}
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
              {l.seriesId && !l.detached && <SeriesActions key={l.id} lesson={l} now={now} onMove={setSeriesMove} onEnd={close} />}
              {summary && <p className="caption" role="status">{summary}</p>}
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
                  <Flag size={16} aria-hidden="true" />
                  <div>
                    <b>Перед занятием</b>
                    <p className="whitespace-pre-wrap wrap-anywhere">
                      {r.body}
                    </p>
                  </div>
                  <button className="reminder-action"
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
                      onClick={() => {setBill(!!profile.chargeAbsent);setAbsence(true)}}
                    >
                      Не пришёл
                    </button>
                    <button
                      className="mc-btn mc-btn-secondary"
                      onClick={openCancel}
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
                    onClick={openCancel}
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
                      <a className="text-button" href={"https://yandex.ru/maps/?text=" + encodeURIComponent(location)} target="_blank" rel="noreferrer">{location} (на карте)</a>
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
                <input className="uk-box" type="checkbox" checked={remindNext} onChange={(event) => setRemindNext(event.target.checked)} />
                Напомнить перед следующим занятием
              </label>}
              {note.trim() && (
                <button className="mc-btn mc-btn-secondary" onClick={saveNote}>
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
        <footer className={cancel ? "drawer-footer lesson-decision" : "drawer-footer"}>
          {cancel ? (
            <>
              <button type="button" className="mc-btn mc-btn-ghost" onClick={() => { setFollowing(false); setBill(false); setCancel(false); }}>Назад</button>
              <button
                type="button" className="mc-btn mc-btn-danger"
                onClick={() =>
                  mark(
                    "Отменено",
                    who === "Клиент" && when === "Поздно" && bill,
                    [who, who === "Клиент" ? when : "", why.trim()]
                      .filter(Boolean)
                      .join(", "),
                  )
                }
              >
                Подтвердить отмену
              </button>
            </>
          ) : (
            <>
              <button className="mc-btn mc-btn-secondary" onClick={card.close}>
                Закрыть
              </button>
            </>
          )}
        </footer>
      </Panel>
      {writing && <ManualMessage client={client} lesson={l} initial={notice} close={() => setWriting(false)} />}
      {absence && <Panel centered title="Отметить неявку?" close={()=>setAbsence(false)}>
        <div className="drawer-body">
          <p>{client.name}, {dateLabel(l.date)} в {l.time}</p>
          <label className="check"><input type="checkbox" className="uk-box" checked={bill} onChange={e=>setBill(e.target.checked)}/>Списать как проведённое</label>
          <p className="caption">{!bill?"Без списания":pack?"Спишется 1 занятие из пакета":"Спишется "+money(l.price)}</p>
        </div>
        <footer className="drawer-footer lesson-decision">
          <button className="mc-btn mc-btn-secondary" onClick={()=>setAbsence(false)}>Назад</button>
          <button className="mc-btn mc-btn-primary" onClick={()=>{setAbsence(false);mark("Не пришёл",bill)}}>Подтвердить</button>
        </footer>
      </Panel>}
      {deleting && canChange && (
        <Panel nonModal title="Удалить занятие?" close={() => setDeleting(false)}>
          <div className="drawer-body">
            <p>
              {client.name}, {dateLabel(l.date)} в {l.time}
            </p>
          </div>
          <footer className="drawer-footer lesson-decision">
            <button type="button" className="mc-btn mc-btn-ghost" onClick={() => setDeleting(false)}>Отмена</button>
            <button className="mc-btn mc-btn-danger" onClick={remove}>
              Удалить занятие
            </button>
          </footer>
        </Panel>
      )}
    </>
  );
}
