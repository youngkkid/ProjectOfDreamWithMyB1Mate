"use client";
import { observeFields } from "./field-motion";
import { useId, useRef, useState, type RefObject } from "react";
import { Check, ChevronDown, Plus } from "lucide-react";
import { Panel, Choice, usePaymentPanel } from "./ui";
import {
  balance,
  dateLabel,
  money,
  newRecordId,
  shift,
  TODAY,
  type Client,
  type Payment,
} from "./model";
import { clientContacts } from "./demo-client-contact";
import { PaymentFilter } from "./payment-filter";
import { paymentMethods } from "./payments-data";
import { useDemo } from "./store";
const entryMethods: string[] = [paymentMethods.transfer, paymentMethods.cash, paymentMethods.card];

export type FinanceTab = "Внести оплату" | "Продать пакет";
export function PaymentPanel({
  client,
  initial,
  close: onClosed,
  lessonPayment,
  ledger,
  opener,
}: {
  client: Client;
  initial: FinanceTab;
  close: () => void;
  opener?: RefObject<HTMLElement | null>;
  ledger?: {
    previous?: Payment;
    saved: (payment: Payment, packagePrice?: number) => void;
  };
  lessonPayment?: {
    amount: number;
    draft?: Payment;
    lastMethod?: string;
    save: (payment: Payment) => void;
  };
}) {
  const { records, profile, change } = useDemo(),
    current = balance(records, client.id),
    debt = Math.max(0, -current);
  const configured = profile.services.find((s) => !s.archived && s.name === client.subject);
  const configuredOffers = configured?.offers?.filter(o => !o.archived);
  const archived = !client.subject || (!configured && profile.services.some(s => s.name === client.subject && s.archived));
  const offers = archived ? [] : configuredOffers ?? [4, 8, 12].map((count) => ({
    id: String(count),
    name: count + (count === 4 ? " занятия" : " занятий"),
    count,
    price: Math.round(client.price * (count === 4 ? 1 : count === 8 ? 14 / 15 : 0.9)) * count,
    days: count === 4 ? 30 : count === 8 ? 45 : 60,
  }));
  const person = clientContacts(client).person;
  const payerName = person?.pays ? person.name + " · " + person.relation.toLowerCase() : undefined;
  const previous = ledger?.previous;
  const [refund, setRefund] = useState((previous?.amount ?? 0) < 0);
  const [confirmation, setConfirmation] = useState<Payment | null>(null);
  const storedMethod = lessonPayment?.draft?.method ?? previous?.method;
  const recentMethod = lessonPayment?.lastMethod ?? records.lastPaymentMethod ?? records.payments.at(-1)?.method;
  const methods = storedMethod && !entryMethods.includes(storedMethod) ? [...entryMethods, storedMethod] : entryMethods;
  const { panelRef, close } = usePaymentPanel(onClosed);
  const confirmPanel = usePaymentPanel(() => setConfirmation(null));
  const [tab, setTab] = useState<FinanceTab>(initial),
    [amount, setAmount] = useState(
      String(
        lessonPayment?.draft?.amount ??
          lessonPayment?.amount ??
          (previous ? Math.abs(previous.amount) : debt || (ledger ? "" : client.price)),
      ),
    ),
    [offerId, setOfferId] = useState(offers.find((offer) => offer.count === 8)?.id ?? offers[0]?.id ?? "custom"),
    [when, setWhen] = useState("Сегодня"),
    [collect, setCollect] = useState("Сразу"),
    [cover, setCover] = useState(true),
    [method, setMethod] = useState(
      storedMethod ?? (recentMethod && entryMethods.includes(recentMethod) ? recentMethod : paymentMethods.transfer),
    ),
    [payer, setPayer] = useState(
      lessonPayment?.draft?.payer ??
        previous?.payer ??
        payerName ?? "Клиент",
    ),
    [date, setDate] = useState(lessonPayment?.draft?.date ?? previous?.date ?? TODAY),
    [comment, setComment] = useState(lessonPayment?.draft?.comment ?? previous?.comment ?? ""),
    [receipt, setReceipt] = useState(lessonPayment?.draft?.receipt ?? previous?.receipt ?? false);
  const formId = useId();
  const submitted = useRef(false);
  const sale = tab === "Продать пакет";
  const [customName, setCustomName] = useState("Свой пакет");
  const [customCount, setCustomCount] = useState("4");
  const [customPrice, setCustomPrice] = useState("");
  const [customDays, setCustomDays] = useState("30");
  const offer = offerId === "custom" ? {
    id: "custom", name: customName.trim(), count: Number(customCount), price: Number(customPrice), days: Number(customDays),
  } : offers.find((entry) => entry.id === offerId) ?? offers[0];
  const { count, price, days } = offer;
  const collected = sale
      ? collect === "Сразу"
        ? price + (cover ? debt : 0)
        : 0
      : Number(amount);
  const last = records.packages
      .filter((p) => p.clientId === client.id && (!p.subject || p.subject === client.subject) && p.left > 0 && (!p.end || p.end >= TODAY))
      .sort((a, b) => (b.end ?? "9999-12-31").localeCompare(a.end ?? "9999-12-31"))[0],
    start = when === "После текущего" && last?.end ? shift(last.end, 1) : TODAY;
  const validOffer = Boolean(offer.name && (days === null || (Number.isSafeInteger(days) && days > 0 &&
    days <= (Date.parse("9999-12-31") - Date.parse(start)) / 86400000 + 1)) &&
    count > 0 && Number.isSafeInteger(count) && Number.isSafeInteger(price) && price >= 0 &&
    Number.isSafeInteger(collected) && (offerId !== "custom" || customPrice.trim()));
  const saleTotal = collect === "Позже" ? price : collected;
  const projectedBalance = current - (previous?.amount ?? 0) + collected * (refund ? -1 : 1);
  function save(form: HTMLFormElement) {
    const fields = new FormData(form);
    const entered = sale ? collected : Number(String(fields.get("amount")).replace(/\s/g, ""));
    const paidOn = sale ? TODAY : String(fields.get("date") ?? "");
    if (!sale && (!Number.isSafeInteger(entered) || entered <= 0 || !paidOn || paidOn > TODAY))
      return;
    if (sale && !validOffer) return;
    if (submitted.current || confirmation || panelRef.current?.dataset.closing) return;
    const payment: Payment = {
      ...previous,
      id: previous?.id ?? lessonPayment?.draft?.id ?? newRecordId(),
      clientId: client.id,
      date: paidOn,
      amount: refund ? -entered : entered,
      method,
      payer,
      comment: comment.trim() || (sale ? "Оплата пакета" : ""),
      receipt,
    };
    if (refund) setConfirmation(payment);
    else persist(payment);
  }

  function persist(payment: Payment) {
    if (submitted.current) return;
    submitted.current = true;
    if (lessonPayment) {
      lessonPayment.save(payment);
      close();
      return;
    }
    const pack = sale ? {
      id: newRecordId(),
      clientId: client.id,
      count,
      name: offer.name,
      subject: client.subject,
      left: count,
      price,
      sold: TODAY,
      start,
      end: days === null ? null : shift(start, days - 1),
    } : undefined;
    change((d) => ({
      ...d,
      packages: pack ? [...d.packages, pack] : d.packages,
      payments: previous
        ? d.payments.map((entry) => entry.id === previous.id ? payment : entry)
        : payment.amount ? [...d.payments, payment] : d.payments,
      lastPaymentMethod: payment.amount ? payment.method : d.lastPaymentMethod,
    }));
    ledger?.saved(payment, pack?.price);
    close();
  }
  const [more, setMore] = useState(false);
  const customInput = useRef<HTMLInputElement>(null);
  const title = previous ? "Редактировать оплату" : refund ? "Возврат" : tab;
  const showTabs = !previous && !lessonPayment;
  const packageNote = last ? "пакет: осталось " + last.left + " из " + last.count : "без пакета";
  const payers = Array.from(new Set([...(payerName ? [payerName] : []), "Клиент", lessonPayment?.draft?.payer ?? previous?.payer ?? "Клиент"]));
  function payerLabel(name: string) {
    if (name === "Клиент") return client.name.split(" ")[0];
    if (name === payerName && person) return person.name.split(" ")[0] + " · " + person.relation.toLowerCase();
    return name;
  }
  const total = sale ? saleTotal : collected;
  const valid = sale ? validOffer : Number.isSafeInteger(collected) && collected > 0 && date && date <= TODAY;
  const paymentPanel = (
    <Panel panelRef={panelRef} opener={opener} title={title} headingAfter={<div className="finance-heading"><b>{showTabs && !refund ? client.name : title}</b><small>{showTabs && !refund ? "" : client.name + ", "}{current < 0 ? "Долг " : "Баланс "}{money(Math.abs(current))}{packageNote && ", " + packageNote}</small></div>} close={close}>
      <div ref={observeFields} className="drawer-body finance">
        <div className="finance-client">
          <span className="avatar">
            {client.name
              .split(" ")
              .map((n) => n[0])
              .join("")}
          </span>
          <div>
            <b>{client.name}</b>
            <small>
              {last
                ? "Пакет: осталось " + last.left + " из " + last.count
                : "Без пакета"}
            </small>
          </div>
          <strong className={current < 0 ? "owes" : ""}>
            {current < 0 ? "Долг " : ""}{money(Math.abs(current))}
          </strong>
        </div>
        {showTabs && (
          <div className="finance-tabs" role="group" aria-label="Операция">
            <button type="button" aria-pressed={!sale} onClick={() => setTab("Внести оплату")}>
              <span className="fin-wide">Оплата</span><span className="fin-phone">Внести оплату</span>
            </button>
            <button type="button" disabled={!client.subject} aria-pressed={sale} onClick={() => {setTab("Продать пакет"); setRefund(false);}}>
              Продать пакет
            </button>
          </div>
        )}
        {sale ? (
          <>
            <section className="offer-block">
              <h3>Пакет «{client.subject}»</h3>
              <div className="offer-list" role="radiogroup" aria-label="Выберите пакет">
                {offers.map(entry => {
                  const unit = entry.price / entry.count;
                  const discount = client.price ? Math.round((1 - unit / client.price) * 100) : 0;
                  return (
                    <label className="offer-card" key={entry.id}>
                      <input type="radio" name={formId + "-offer"} value={entry.id}
                        checked={offerId === entry.id} onChange={() => setOfferId(entry.id)} />
                      <span className="offer-copy">
                        <span className="offer-title">
                          <b>{entry.name}</b>
                          <strong>{money(entry.price)}</strong>
                        </span>
                        <small>{money(Math.round(unit))} за занятие, {entry.days === null ? "без срока" : entry.days + " дн."}{discount > 0 && " −" + discount + "%"}</small>
                      </span>
                    </label>
                  );
                })}
              </div>
              <button type="button" className="mc-btn mc-btn-secondary custom-offer"
                aria-pressed={offerId === "custom"} aria-controls={formId + "-custom"}
                onClick={() => {
                  setOfferId("custom");
                  requestAnimationFrame(() => customInput.current?.focus());
                }}>
                {offerId === "custom" ? <Check size={16} /> : <Plus size={16} />} Свой пакет
              </button>
              <div id={formId + "-custom"} className="custom-fields" hidden={offerId !== "custom"}>
                <label>Название пакета<input className="mc-input" ref={customInput} value={customName} maxLength={80} onChange={event => setCustomName(event.target.value)} /></label>
                <label>Занятий<input className="mc-input" type="number" inputMode="numeric" min="1" value={customCount} onChange={event => setCustomCount(event.target.value)} /></label>
                <label>Срок, дней<input className="mc-input" type="number" inputMode="numeric" min="1" value={customDays} onChange={event => setCustomDays(event.target.value)} /></label>
                <label>Цена пакета, ₽<input className="mc-input" type="number" inputMode="numeric" placeholder="0" min="0" value={customPrice} onChange={event => setCustomPrice(event.target.value)} /></label>
              </div>
            </section>
            <section className="offer-block">
              <h3>Начало действия</h3>
              {last?.end ? (
                <Choice label="Начало действия" options={["Сегодня", "После текущего"]} value={when} onChange={setWhen} />
              ) : <b>Сегодня, {dateLabel(TODAY)}</b>}
              <div className="offer-dates">
                {validOffer ? <span>{dateLabel(start)} — {days === null ? "без срока" : dateLabel(shift(start, days - 1))}</span>
                  : <span role="alert">Проверьте название, количество, цену и срок пакета.</span>}
                {last && <span>В текущем пакете осталось {last.left} {last.end ? "до " + dateLabel(last.end) : "без срока"}</span>}
              </div>
            </section>
            <section className="offer-block">
              <h3>Оплата пакета</h3>
              <Choice label="Оплата пакета" options={["Сразу", "Позже"]} value={collect} onChange={setCollect} />
              {collect === "Сразу" && debt > 0 && (
                <label className="check finance-receipt">
                  <input type="checkbox" checked={cover} onChange={e => setCover(e.target.checked)} />
                  <span className="receipt-mark" aria-hidden="true"><Check size={12} strokeWidth={3} /></span>
                  <span>Также погасить долг {money(debt)}</span>
                </label>
              )}
            </section>
          </>
        ) : (
          <>
            <div className="finance-amount">
              <label>Сумма
                <span className="money-field">
                  <input type="text" inputMode="numeric" name="amount" form={formId}
                    required value={amount.replace(/\B(?=(\d{3})+(?!\d))/g, " ")}
                    onChange={(e) => {
                      const value = e.target.value.replace(/\s/g, "");
                      if (!/^\d*$/.test(value) || !Number.isSafeInteger(Number(value))) return;
                      const field = e.currentTarget;
                      const digits = field.value.slice(0, field.selectionStart ?? field.value.length).replace(/\s/g, "").length;
                      setAmount(value);
                      requestAnimationFrame(() => {
                        if (document.activeElement !== field) return;
                        let pos = 0, seen = 0;
                        while (pos < field.value.length && seen < digits) {
                          if (/\d/.test(field.value[pos++])) seen++;
                        }
                        field.setSelectionRange(pos, pos);
                      });
                    }} />
                  <span aria-hidden="true">₽</span>
                </span>
              </label>
              {showTabs && !refund && debt > 0 && (
                <div className="finance-quick">
                  {[0, 4, 8].map(n => {
                    const value = debt + n * client.price;
                    return <button type="button" key={n} aria-pressed={value === collected}
                      onClick={() => setAmount(String(value))}>
                      {n ? <><span className="fin-wide">Долг + {n} {n === 4 ? "занятия" : "занятий"}</span><span className="fin-phone">+ {n} {n === 4 ? "урока" : "уроков"}</span></> : "Весь долг"}
                    </button>;
                  })}
                </div>
              )}
              {amount && !collected && <small role="alert">Укажите сумму больше нуля</small>}
            </div>
          </>
        )}
        {(!sale || collect === "Сразу") && (
          <>
            <div className="finance-method">
              <h3>Способ</h3>
              <Choice label="Способ оплаты" options={methods}
                value={method} onChange={setMethod} />
            </div>
            <div className="finance-payer">
              <h3 className="fin-wide">Кто платит</h3>
              <div className="fin-wide" role="group" aria-label="Кто платит">
                {payers.map(name => <button key={name} type="button" aria-pressed={name === payer}
                  onClick={() => setPayer(name)}>{payerLabel(name)}</button>)}
              </div>
              <div className="fin-phone">
                {payers.length > 1 ? (
                  <PaymentFilter label="Платит" inlineLabel value={payer} onChange={setPayer}
                    options={payers.map(name => [name, payerLabel(name)])} />
                ) : <div className="payer-value"><span>Платит</span><strong>{payerLabel(payer)}</strong></div>}
              </div>
            </div>
            {showTabs && <button className="fin-phone finance-more" type="button" aria-expanded={more} onClick={() => setMore(!more)}>Дополнительно <ChevronDown size={14} /></button>}
            <div className="finance-extras" data-collapsed={showTabs && !more}>
            <div className="finance-meta">
              {!sale && <label>Дата
                <input className="mc-input" form={formId} type="date" name="date" required max={TODAY}
                  value={date} onChange={(e) => setDate(e.target.value)} />
                {date > TODAY && <small role="alert">Дата не может быть в будущем</small>}
              </label>}
              <label>Комментарий
                <input className="mc-input" type="text" placeholder="Необязательно" value={comment}
                  onChange={(e) => setComment(e.target.value)} />
              </label>
            </div>
            {ledger && !previous && !sale && (
              <label className="check finance-refund">
                Возврат
                <input type="checkbox" role="switch" checked={refund} onChange={(event) => setRefund(event.target.checked)} />
              </label>
            )}
            </div>
            <label className="check finance-receipt">
              <input type="checkbox" checked={receipt} onChange={(e) => setReceipt(e.target.checked)} />
              <span className="receipt-mark" aria-hidden="true"><Check size={12} strokeWidth={3} /></span>
              <span>Чек выбит<span className="fin-phone"> в «Мой налог»</span>
                <small className="fin-wide">Отметка для себя, что чек в «Мой налог» пробит</small>
              </span>
            </label>
          </>
        )}
      </div>
      <form
        id={formId}
        className="drawer-footer"
        onSubmit={(e) => {
          e.preventDefault();
          save(e.currentTarget);
        }}
      >
        <div className="balance-line" aria-live="polite">
          <span>{lessonPayment ? "При закрытии дня" : sale ? collect === "Позже" ? "Будет начислено" : "Итого к оплате" : refund ? "Баланс после возврата" : "Баланс после оплаты"}</span>
          <strong className={sale || lessonPayment ? "" : projectedBalance < 0 ? "owes" : "paid"}>
            {sale && !validOffer ? "—" : money(sale || lessonPayment ? total : projectedBalance)}
            {!sale && !lessonPayment && projectedBalance === 0 && <span className="fin-wide">, долга нет</span>}
          </strong>
        </div>
        <button type="button" className="mc-btn mc-btn-ghost" onClick={close}>Отмена</button>
        <button className="mc-btn mc-btn-primary primary" disabled={!valid}>
          {previous ? "Сохранить" : sale ? "Продать пакет" : refund ? "Вернуть" : "Внести"}
          {!previous && total > 0 && (!sale || validOffer) ? " " + money(total) : ""}
        </button>
      </form>
    </Panel>
  );
  return (
    <>
      {paymentPanel}
      {confirmation && (
        <Panel {...confirmPanel} title="Подтвердить возврат">
          <div className="drawer-body">
            <p>Вернуть {money(Math.abs(confirmation.amount))} клиенту {client.name}?</p>
            {current - (previous?.amount ?? 0) + confirmation.amount < 0 && (
              <p className="mc-hint">
                После возврата долг составит {money(-(current - (previous?.amount ?? 0) + confirmation.amount))}.
              </p>
            )}
          </div>
          <footer className="drawer-footer">
            <button className="mc-btn mc-btn-secondary" onClick={confirmPanel.close}>Отмена</button>
            <button className="mc-btn mc-btn-danger" onClick={() => persist(confirmation)}>Подтвердить</button>
          </footer>
        </Panel>
      )}
    </>
  );
}
