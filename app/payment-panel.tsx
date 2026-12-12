"use client";
import { useId, useRef, useState, type RefObject } from "react";
import { Panel, Choice } from "./ui";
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
import { paymentMethods } from "./payments-data";
import { useDemo } from "./store";
export type FinanceTab = "Внести оплату" | "Продать пакет";
export function PaymentPanel({
  client,
  initial,
  close,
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
    saved: (payment: Payment) => void;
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
  const configuredOffers = profile.services.find((service) => !service.archived && service.name === client.subject)?.offers;
  const offers = configuredOffers?.length ? configuredOffers : [4, 8, 12].map((count) => ({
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
  const [tab, setTab] = useState<FinanceTab>(initial),
    [amount, setAmount] = useState(
      String(
        lessonPayment?.draft?.amount ??
          lessonPayment?.amount ??
          (previous ? Math.abs(previous.amount) : debt || (ledger ? "" : client.price)),
      ),
    ),
    [offerId, setOfferId] = useState(offers.find((offer) => offer.count === 8)?.id ?? offers[0].id),
    [when, setWhen] = useState("Сегодня"),
    [collect, setCollect] = useState("Сразу"),
    [cover, setCover] = useState(true),
    [method, setMethod] = useState(
      lessonPayment?.draft?.method ??
        lessonPayment?.lastMethod ??
        previous?.method ??
        records.lastPaymentMethod ??
        records.payments.at(-1)?.method ??
        "Перевод",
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
      .filter((p) => p.clientId === client.id && (!p.subject || p.subject === client.subject) && p.left > 0 && p.end >= TODAY)
      .sort((a, b) => b.end.localeCompare(a.end))[0],
    start = when === "После текущего" && last ? shift(last.end, 1) : TODAY;
  const validOffer = Boolean(offer.name && Number.isSafeInteger(days) && days > 0 &&
    days <= (Date.parse("9999-12-31") - Date.parse(start)) / 86400000 + 1 &&
    count > 0 && Number.isSafeInteger(count) && Number.isSafeInteger(price) && price >= 0 &&
    Number.isSafeInteger(collected) && (offerId !== "custom" || customPrice.trim()));
  const saleTotal = collect === "Позже" ? price : collected;
  const projectedBalance = current - (previous?.amount ?? 0) + collected * (refund ? -1 : 1);
  function save(form: HTMLFormElement) {
    const fields = new FormData(form);
    const entered = sale ? collected : Number(fields.get("amount"));
    const paidOn = sale ? TODAY : String(fields.get("date") ?? "");
    if (!sale && (!Number.isSafeInteger(entered) || entered <= 0 || !paidOn || paidOn > TODAY))
      return;
    if (sale && !validOffer) return;
    if (submitted.current || confirmation) return;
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
      end: shift(start, days - 1),
    } : undefined;
    change((d) => ({
      ...d,
      packages: pack ? [...d.packages, pack] : d.packages,
      payments: previous
        ? d.payments.map((entry) => entry.id === previous.id ? payment : entry)
        : payment.amount ? [...d.payments, payment] : d.payments,
      lastPaymentMethod: payment.amount ? payment.method : d.lastPaymentMethod,
    }));
    ledger?.saved(payment);
    close();
  }
  const paymentPanel = (
    <Panel nonModal={!lessonPayment} opener={opener} title={previous ? "Редактировать оплату" : refund ? "Возврат" : tab} close={close}>
      <div className="drawer-body finance">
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
          <strong>
            {current < 0 ? "Долг " : ""}
            {money(Math.abs(current))}
          </strong>
        </div>
        {!lessonPayment && !ledger && (
          <Choice
            label="Операция"
            options={["Внести оплату", "Продать пакет"]}
            value={tab}
            onChange={(v) => setTab(v as FinanceTab)}
          />
        )}

        {sale ? (
          <>
            <h3>Пакет · {client.subject}</h3>
            <div className="pack-choices">
              {offers.map((entry) => {
                const unit = entry.price / entry.count;
                const discount = client.price ? Math.round((1 - unit / client.price) * 100) : 0;
                return (
                <button
                  key={entry.id}
                  aria-pressed={offer.id === entry.id}
                  onClick={() => setOfferId(entry.id)}
                >
                  <b>{entry.name}</b>
                  <strong>{money(entry.price)}</strong>
                  <small>{money(Math.round(unit))} за занятие · {entry.days} дней{discount > 0 && " · −" + discount + "%"}</small>
                </button>
                );
              })}
            </div>
            <button type="button" className="text-button" onClick={() => setOfferId("custom")}>Свой пакет</button>
            {offerId === "custom" && <div className="editor-section">
              <label>Название пакета<input value={customName} maxLength={80} onChange={(event) => setCustomName(event.target.value)} /></label>
              <label>Занятий<input type="number" min="1" value={customCount} onChange={(event) => setCustomCount(event.target.value)} /></label>
              <label>Цена пакета, ₽<input type="number" min="0" value={customPrice} onChange={(event) => setCustomPrice(event.target.value)} /></label>
              <label>Дней<input type="number" min="1" value={customDays} onChange={(event) => setCustomDays(event.target.value)} /></label>
            </div>}
            <h3>Начало действия</h3>
            <Choice
              label="Начало действия"
              options={last ? ["Сегодня", "После текущего"] : ["Сегодня"]}
              value={when}
              onChange={setWhen}
            />
            <small>
              {validOffer ? dateLabel(start) + " — " + dateLabel(shift(start, days - 1)) : "Проверьте название, количество, цену и срок пакета."}
            </small>
            {last && <small>В текущем пакете осталось {last.left} до {dateLabel(last.end)}</small>}
            <h3>Оплата пакета</h3>
            <Choice
              label="Оплата пакета"
              options={["Сразу", "Позже"]}
              value={collect}
              onChange={setCollect}
            />
            {collect === "Сразу" && debt > 0 && (
              <label className="check">
                <input
                  type="checkbox"
                  checked={cover}
                  onChange={(e) => setCover(e.target.checked)}
                />
                Также погасить долг · {money(debt)}
              </label>
            )}
          </>
        ) : (
          <>
            <label>
              Сумма, ₽
              <input
                type="number"
                name="amount"
                form={formId}
                required
                min="1"
                step="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </label>
            {ledger && !previous && (
              <label className="check">
                <input type="checkbox" role="switch" checked={refund} onChange={(event) => setRefund(event.target.checked)} />
                Возврат
              </label>
            )}
            {!lessonPayment && !ledger && (
              <div className="chips">
                {[
                  ["Весь долг", debt],
                  ["Долг + 4 занятия", debt + 4 * client.price],
                  ["Долг + 8 занятий", debt + 8 * client.price],
                ].map(([label, n]) => (
                  <button
                    key={label}
                    aria-pressed={String(n) === amount}
                    onClick={() => setAmount(String(n))}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
          </>
        )}
        {(!sale || collect === "Сразу") && (
          <>
            <h3>Способ оплаты</h3>
            <Choice
              label="Способ оплаты"
              options={Object.values(paymentMethods)}
              value={method}
              onChange={setMethod}
            />
            <label>
              Кто платит
              <select value={payer} onChange={(e) => setPayer(e.target.value)}>
                {[
                  ...new Set([...(payerName ? [payerName] : []), "Клиент", "Другое лицо", payer]),
                ].map((p) => (
                  <option key={p}>{p}</option>
                ))}
              </select>
            </label>
            {!sale && (
              <label>
                Дата оплаты
                <input
                  form={formId}
                  type="date"
                  name="date"
                  required
                  max={TODAY}
                  defaultValue={date}
                  onInput={(e) => setDate(e.currentTarget.value)}
                />
              </label>
            )}
            <label>
              Комментарий
              <textarea
                placeholder="Необязательно"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={receipt}
                onChange={(e) => setReceipt(e.target.checked)}
              />
              Чек выбит
            </label>
            <small>Отметка для себя, что чек в «Мой налог» пробит</small>
          </>
        )}
        <div className="balance-line">
          <span>
            {lessonPayment
              ? "Будет сохранено при закрытии дня"
              : sale
                ? collect === "Позже" ? "Будет начислено" : "Итого к оплате"
                : refund ? "Баланс после возврата" : "Баланс после оплаты"}
          </span>
          <strong>
            {money(sale ? saleTotal : lessonPayment ? collected : projectedBalance)}
          </strong>
        </div>
      </div>
      <form
        id={formId}
        className="drawer-footer"
        onSubmit={(e) => {
          e.preventDefault();
          save(e.currentTarget);
        }}
      >
        <button type="button" onClick={close}>
          Отмена
        </button>
        <button className="primary" disabled={sale && !validOffer}>
          {previous ? "Сохранить" : sale ? "Продать пакет" : refund ? "Оформить возврат" : "Внести оплату"}
          {!previous && (sale ? saleTotal : collected) > 0 ? " · " + money(sale ? saleTotal : collected) : ""}
        </button>
      </form>
    </Panel>
  );
  return (
    <>
      {paymentPanel}
      {confirmation && (
        <Panel nonModal title="Подтвердить возврат" close={() => setConfirmation(null)}>
          <div className="drawer-body">
            <p>Вернуть {money(Math.abs(confirmation.amount))} клиенту {client.name}?</p>
            {current - (previous?.amount ?? 0) + confirmation.amount < 0 && (
              <p className="mc-hint">
                После возврата долг составит {money(-(current - (previous?.amount ?? 0) + confirmation.amount))}.
              </p>
            )}
          </div>
          <footer className="drawer-footer">
            <button className="mc-btn mc-btn-secondary" onClick={() => setConfirmation(null)}>Отмена</button>
            <button className="mc-btn mc-btn-danger" onClick={() => persist(confirmation)}>Подтвердить</button>
          </footer>
        </Panel>
      )}
    </>
  );
}
