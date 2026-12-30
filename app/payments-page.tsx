"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import { PaymentFilter } from "./payment-filter";
import { Check, ChevronLeft, ChevronRight, MessageCircle, Plus } from "lucide-react";
import { dateLabel, demoLessonEnded, finalLesson, money, TODAY, type Client, type Payment } from "./model";
import { PaymentSummary, receiptList, unreceipted } from "./payment-summary";
import { PaymentPanel } from "./payment-panel";
import { getDebtors, getMonthlyTotals, paymentMethods, paymentMonth } from "./payments-data";
import { useDemo } from "./store";
import { ManualMessage } from "./manual-message";
import { Panel, usePaymentPanel } from "./ui";

const tabs = [
  { id: "list", label: "Все оплаты" },
  { id: "debtors", label: "Должники" },
  { id: "summary", label: "Итоги" },
] as const;

const shortDate = (day: string) =>
  dateLabel(day, { weekday:"short", day: "numeric", month: "short" }).replace(/\.$/, "");
const monthLabel = (month: string) =>
  dateLabel(month + "-01", { month: "long", year: "numeric" }).replace(/\sг\.$/, "");
const validMonth = (value: string | null): value is string =>
  value !== null && /^[1-9]\d{3}-(0[1-9]|1[0-2])$/.test(value);
const signedMoney = (amount: number) =>
  (amount < 0 ? "−" : "+") + money(Math.abs(amount));

function ClientName({ client, note }: { client: Client; note?: string }) {
  return (
    <span className="payment-client">
      <span className="avatar" aria-hidden="true">
        {client.name.split(/\s+/).slice(0, 2).map((part) => part[0]).join("")}
      </span>
      <span>
        <strong>{client.name}</strong>
        {client.status === "archived" && <small className="tag">В архиве</small>}
        {note && <small>{note}</small>}
      </span>
    </span>
  );
}

type Editor = { clientId: string; previous?: Payment };
type Feedback = { payment: Payment; packagePrice?: number; previous?: Payment };

export function PaymentsPage({ path }: { path: string }) {
  const { records, change } = useDemo();
  const router = useRouter();
  const search = useSearchParams();
  const [recipient, setRecipient] = useState<Client>();
  const [editor, setEditor] = useState<Editor | null>(null);
  const [choosing, setChoosing] = useState(false);
  const picker = usePaymentPanel(() => setChoosing(false));
  const [clientId, setClientId] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const opener = useRef<HTMLElement>(null);
  const filterControl = useRef<HTMLInputElement>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const tab = path.slice("/payments/".length);
  const rawMonth = search.get("month");
  const month = validMonth(rawMonth) ? rawMonth : paymentMonth;
  const method = search.get("method") ?? "";
  const methodLabel = Object.hasOwn(paymentMethods, method)
    ? paymentMethods[method as keyof typeof paymentMethods]
    : "";
  const noReceipt = search.get("no_receipt") === "1";
  const debtors = getDebtors(records);
  const totalDebt = debtors.reduce((total, entry) => total - entry.balance, 0);
  const totals = getMonthlyTotals(records, month);
  const receipts = unreceipted(records, month);
  const visiblePayments = totals.payments
    .filter((entry) => (!methodLabel || entry.method === methodLabel) && (!noReceipt || !entry.receipt))
    .sort((a, b) => b.date.localeCompare(a.date));
  const displayedTotal = visiblePayments.reduce((sum, entry) => sum + entry.amount, 0);
  const clients = new Map(records.clients.map((client) => [client.id, client]));
  const editingClient = editor ? clients.get(editor.clientId) : undefined;
  const months = Array.from({ length: 12 }, (_, index) => {
    const [year, month] = paymentMonth.split("-").map(Number);
    return new Date(Date.UTC(year, month - 1 - index, 1)).toISOString().slice(0, 7);
  });
  const availableMonths = [...new Set([
    ...months,
    ...records.payments.map((payment) => payment.date.slice(0, 7)),
    ...records.lessons.map((lesson) => lesson.date.slice(0, 7)),
    ...records.packages.map((pack) => pack.sold.slice(0, 7)),
    month,
  ])].filter(validMonth).sort((a, b) => b.localeCompare(a));

  useEffect(() => {
    if (!feedback) return;
    const timer = window.setTimeout(() => setFeedback(null), 5000);
    return () => window.clearTimeout(timer);
  }, [feedback]);

  function filter(name: string, value: string) {
    const params = new URLSearchParams(search);
    if (value) params.set(name, value);
    else params.delete(name);
    router.push(path + (params.size ? "?" + params : ""), { scroll: false });
  }

  function editPayment(event: MouseEvent<HTMLElement>, client: Client, previous?: Payment) {
    opener.current = event.currentTarget;
    setEditor({ clientId: client.id, previous });
  }

  function closeEditor() {
    const trigger = opener.current;
    const active = document.activeElement;
    if (trigger && (active === document.body || active?.closest("dialog[open]"))) {
      requestAnimationFrame(() => {
        // A refund closes both panels. Restore focus after their native cleanup.
        const focused = document.activeElement;
        if (
          !document.querySelector("dialog[open]") &&
          (focused === document.body || focused?.id === "work")
        ) {
          (trigger.isConnected ? trigger : addButton.current)?.focus();
        }
      });
    }
    setEditor(null);
  }

  function undo() {
    if (!feedback) return;
    const { payment, previous } = feedback;
    change((state) => ({
      ...state,
      payments: state.payments.flatMap((entry) => {
        if (entry.id !== payment.id) return [entry];
        if (!previous) return [];
        return [{
          ...previous,
          receipt: entry === payment ? previous.receipt : entry.receipt,
        }];
      }),
    }));
    setFeedback(null);
    addButton.current?.focus();
  }

  function toggleReceipt(payment: Payment) {
    change((state) => ({
      ...state,
      payments: state.payments.map((entry) =>
        entry.id === payment.id ? { ...entry, receipt: !entry.receipt } : entry,
      ),
    }));
    if (noReceipt) filterControl.current?.focus();
  }

  const monthIndex = availableMonths.indexOf(month);
  const previous = new Date(month + "-01T00:00:00Z");
  previous.setUTCDate(0);
  const comparison = ["январём","февралём","мартом","апрелем","маем","июнем","июлем","августом","сентябрём","октябрём","ноябрём","декабрём"][previous.getUTCMonth()];
  function monthField() {
    return (
      <PaymentFilter label="Месяц" month value={month}
        options={availableMonths.map(key => [key, monthLabel(key)])}
        onChange={value => filter("month", value)} />
    );
  }

  return (
    <section className="payments-page">
      <header className="page-head">
        <div>
          <h1>Оплаты</h1>
          <small>Долги, поступления и итоги<span className="pay-wide"> месяца</span></small>
        </div>
        <button
          ref={addButton}
          className="mc-btn mc-btn-primary"
          disabled={!records.clients.length}
          onClick={(event) => {
            opener.current = event.currentTarget;
            setClientId("");
            setChoosing(true);
          }}
        >
          <Plus size={16} aria-hidden="true" /> Оплата
        </button>
      </header>
      <div className="payments-controls">
      <nav className="payments-tabs" aria-label="Разделы оплат">
        {tabs.map(({ id, label }) => (
          <Link
            key={id}
            href={"/payments/" + id + (month === paymentMonth ? "" : "?month=" + month)}
            aria-current={id === tab ? "page" : undefined}
          >
            {label}{id === "debtors" && debtors.length > 0 && <small>{debtors.length}</small>}
          </Link>
        ))}
      </nav>
      {tab === "summary" && <div className="summary-period">
        <button className="pay-small" aria-label="Предыдущий месяц" disabled={!availableMonths[monthIndex+1]} onClick={() => filter("month", availableMonths[monthIndex+1])}><ChevronLeft size={16} /></button>
        {monthField()}
        <span>сравнение с {comparison}</span>
        <button className="pay-small" aria-label="Следующий месяц" disabled={!monthIndex} onClick={() => filter("month", availableMonths[monthIndex-1])}><ChevronRight size={16} /></button>
      </div>}
      </div>

      {recipient && <ManualMessage paymentPanel client={recipient} initial="debt" close={() => setRecipient(undefined)} />}
      {feedback && (
        <div className="mc-toast payment-feedback">
          <p role="status">
            {feedback.packagePrice !== undefined ? "Пакет продан" : feedback.previous ? "Изменения сохранены" : feedback.payment.amount < 0 ? "Возврат записан" : "Оплата внесена"}
            {" · " + money(feedback.packagePrice ?? Math.abs(feedback.payment.amount))}
          </p>
          {feedback.packagePrice === undefined && <button type="button" onClick={undo}>Отменить</button>}
        </div>
      )}

      {tab === "list" && (
        <>
          <div className="payment-filters">
            <div className="payment-strip">
              <div className="payment-scroll" role="group" aria-label="Фильтры оплат">
                {monthField()}
                <PaymentFilter label="Способ оплаты" value={methodLabel ? method : ""}
                  options={[["", "Все способы"], ...Object.entries(paymentMethods).filter(([key]) =>
                    key !== "other" || method === key || records.payments.some(entry => entry.method === paymentMethods.other))]}
                  onChange={value => filter("method", value)} />
                <label className="check payment-receipt-filter">
                  <input ref={filterControl} type="checkbox" checked={noReceipt} onChange={(event) => filter("no_receipt", event.target.checked ? "1" : "")} />
                  <span className="receipt-mark" aria-hidden="true"><Check size={12} strokeWidth={3} /></span>
                  <span className="pay-wide">Только без чека</span><span className="pay-small">Без чека · {receipts.count}</span>
                </label>
              </div>
            </div>
            <p className="payment-filter-total" aria-live="polite"><b>{visiblePayments.length} {({one:"оплата",few:"оплаты",many:"оплат"} as Record<string,string>)[new Intl.PluralRules("ru").select(visiblePayments.length)]}</b> · {money(displayedTotal)}</p>
          </div>

          {visiblePayments.length ? (
            <div className="payment-surface ledger">
              <div className="payment-table-header" aria-hidden="true">
                <span>Дата</span>
                <span>Ученик</span>
                <span>Способ</span>
                <span>Сумма</span>
                <span>Чек</span>
              </div>
              <ul className="payment-list" aria-label="Список оплат">
                {visiblePayments.map((payment, index) => {
                  const client = clients.get(payment.clientId);
                  return (
                    <li className="payment-list-row" key={payment.id}>
                      {visiblePayments[index-1]?.date !== payment.date && <b className="pay-small ledger-day">{dateLabel(payment.date, {weekday:"short",day:"numeric",month:"long"})}</b>}
                      <button
                        className="payment-row-main"
                        type="button"
                        disabled={!client}
                        aria-label={"Редактировать: " + (client?.name ?? "Ученик") + ", " + signedMoney(payment.amount) + ", " + shortDate(payment.date)}
                        onClick={(event) => client && editPayment(event, client, payment)}
                      >
                        <span className="payment-row-date">{shortDate(payment.date)}</span>
                        {client ? <ClientName client={client} /> : <span>Ученик недоступен</span>}
                        <span className="payment-row-method">
                          {payment.amount < 0 && "Возврат · "}{payment.method}
                          {payment.payer !== "Клиент" && " · " + payment.payer}
                        </span>
                        <strong className={payment.amount < 0 ? "negative" : undefined}>{signedMoney(payment.amount)}</strong>
                      </button>
                      <button
                        type="button"
                        className={"payment-receipt " + (payment.receipt ? "is-receipted" : "")}
                        aria-pressed={payment.receipt}
                        aria-label={"Чек выбит: " + (client?.name ?? "Ученик") + ", " + signedMoney(payment.amount) + ", " + shortDate(payment.date)}
                        onClick={() => toggleReceipt(payment)}
                      >
                        {payment.receipt ? <><Check size={14} aria-hidden="true" /> Чек</> : "Без чека"}
                      </button>
                    </li>
                  );
                })}
              </ul>
              <p className="pay-wide ledger-note">Клик по строке открывает редактирование оплаты. Возвраты — со знаком минус.</p>
            </div>
          ) : (
            <p className="payment-empty payment-surface">
              {methodLabel || noReceipt ? "По выбранным фильтрам оплат нет" : "В этом месяце оплат пока нет"}
            </p>
          )}
        </>
      )}

      {tab === "debtors" && (
        <>
          <div className="mc-payment-debt-grid">
            <article className="payment-metric payment-metric-primary">
              <h2>Всего должны</h2>
              <strong>{money(totalDebt)}</strong>
              <p>Должников: {debtors.length}</p>
            </article>
            <article className="payment-metric payment-surface">
              <h2>Без чека</h2>
              <strong>{receipts.count} <small>оплат</small></strong>
              <Link className="text-button" href={receiptList(month)}>{money(receipts.amount)} · Показать</Link>
            </article>
          </div>
          {debtors.length ? (
            <ul className="payment-surface payment-list debts" aria-label="Список должников">
              <li className="debt-heading" aria-hidden="true"><span className="pay-small">Сначала больший долг</span><span className="pay-wide">Ученик</span><span className="pay-wide">Последнее занятие</span><span className="pay-wide">Долг</span></li>
              {debtors.map(({ client, balance }) => {
                const last = records.lessons
                  .filter((lesson) => lesson.clientId === client.id && lesson.status !== "Отменено" && lesson.date <= TODAY && (demoLessonEnded(lesson) || finalLesson(lesson)))
                  .sort((a, b) => b.date.localeCompare(a.date))[0];
                return (
                  <li className="payment-debtor" key={client.id}>
                    <Link href={"/clients/" + client.id}>
                      <ClientName client={client} note={last ? (last.status === "Не пришёл" ? "Неявка" : "Урок") + " · " + shortDate(last.date) : undefined} />
                      <span className="pay-wide">{last && (last.status === "Не пришёл" ? "Неявка — " : "Последний урок — ") + shortDate(last.date)}</span>
                    </Link>
                    <strong className="negative">{"−" + money(-balance)}</strong>
                    <div className="debt-actions">
                      <button className="mc-btn mc-btn-secondary" aria-label={"Внести оплату: " + client.name} onClick={(event) => editPayment(event, client)}>
                        <span>Внести<span className="pay-wide"> оплату</span></span>
                      </button>
                      <button className="mc-btn mc-btn-ghost" aria-label={"Напомнить об оплате: " + client.name} onClick={() => setRecipient(client)}>
                        <MessageCircle size={16} aria-hidden="true" />
                        Напомнить
                      </button>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <div className="payment-empty payment-surface mc-debt-empty">
              <Check size={22} aria-hidden="true" />
              <h2>Никто не должен</h2>
              <p>Все занятия оплачены. Новые долги появятся после отметки «Прошло».</p>
            </div>
          )}
        </>
      )}

      {tab === "summary" && (
        <>

          <PaymentSummary key={month} records={records} month={month} />
        </>
      )}
      {!records.clients.length && <p className="caption">Чтобы внести оплату, сначала <Link className="text-button" href="/clients">добавьте ученика</Link>.</p>}

      {choosing && (
        <Panel {...picker} opener={opener} title="Выберите ученика">
          <form className="drawer-layout" onSubmit={(event) => {
            event.preventDefault();
            if (!clients.has(clientId)) return;
            setChoosing(false);
            setEditor({ clientId });
          }}>
            <div className="drawer-body">
              <div className="student-picker">
                <span className="mc-label">Ученик</span>
                <PaymentFilter label="Ученик" placeholder="Выберите ученика" value={clientId} onChange={setClientId}
                  options={records.clients.map(client => [client.id, client.name + (client.status === "archived" ? " · в архиве" : "")])} />
              </div>
            </div>
            <footer className="drawer-footer">
              <button type="button" className="mc-btn mc-btn-secondary" onClick={picker.close}>Отмена</button>
              <button className="mc-btn mc-btn-primary" disabled={!clientId}>Далее</button>
            </footer>
          </form>
        </Panel>
      )}

      {editingClient && editor && (
        <PaymentPanel
          key={editor.previous?.id ?? editingClient.id}
          client={editingClient}
          initial="Внести оплату"
          opener={opener}
          close={closeEditor}
          ledger={{
            previous: editor.previous,
            saved: (payment, packagePrice) => setFeedback({ payment, packagePrice, previous: editor.previous }),
          }}
        />
      )}
    </section>
  );
}
