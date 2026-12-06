"use client";
import { useId, useRef, useState } from "react";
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
import { useDemo } from "./store";
export type FinanceTab = "Внести оплату" | "Продать пакет";
export function PaymentPanel({
  client,
  initial,
  close,
  lessonPayment,
}: {
  client: Client;
  initial: FinanceTab;
  close: () => void;
  lessonPayment?: {
    amount: number;
    draft?: Payment;
    lastMethod?: string;
    save: (payment: Payment) => void;
  };
}) {
  const { records, change } = useDemo(),
    current = balance(records, client.id),
    debt = Math.max(0, -current);
  const [tab, setTab] = useState<FinanceTab>(initial),
    [amount, setAmount] = useState(
      String(
        lessonPayment?.draft?.amount ??
          lessonPayment?.amount ??
          (debt || client.price),
      ),
    ),
    [count, setCount] = useState(8),
    [when, setWhen] = useState("Сегодня"),
    [collect, setCollect] = useState("Сразу"),
    [cover, setCover] = useState(false),
    [method, setMethod] = useState(
      lessonPayment?.draft?.method ??
        lessonPayment?.lastMethod ??
        records.payments.at(-1)?.method ??
        "Перевод",
    ),
    [payer, setPayer] = useState(
      lessonPayment?.draft?.payer ??
        (client.id === "demo-0" ? "Ольга · мама" : "Клиент"),
    ),
    [date, setDate] = useState(lessonPayment?.draft?.date ?? TODAY),
    [comment, setComment] = useState(lessonPayment?.draft?.comment ?? ""),
    [receipt, setReceipt] = useState(lessonPayment?.draft?.receipt ?? false);
  const formId = useId();
  const submitted = useRef(false);
  const sale = tab === "Продать пакет",
    days = count === 4 ? 30 : count === 8 ? 45 : 60;
  function total(n: number) {
    return (
      Math.round(client.price * (n === 4 ? 1 : n === 8 ? 14 / 15 : 0.9)) * n
    );
  }
  const price = total(count),
    collected = sale
      ? collect === "Сразу"
        ? price + (cover ? debt : 0)
        : 0
      : Number(amount);
  const last = records.packages
      .filter((p) => p.clientId === client.id && p.left > 0 && p.end >= TODAY)
      .sort((a, b) => b.end.localeCompare(a.end))[0],
    start = when === "После текущего" && last ? shift(last.end, 1) : TODAY;
  function save() {
    if (
      !sale &&
      (!Number.isSafeInteger(collected) ||
        collected <= 0 ||
        !date ||
        date > TODAY)
    )
      return;
    if (submitted.current) return;
    submitted.current = true;
    const payment: Payment = {
      id: lessonPayment?.draft?.id ?? newRecordId(),
      clientId: client.id,
      date: sale ? TODAY : date,
      amount: collected,
      method,
      payer,
      comment: comment.trim() || (sale ? "Оплата пакета" : ""),
      receipt,
    };
    if (lessonPayment) {
      lessonPayment.save(payment);
      close();
      return;
    }
    const pack = {
      id: newRecordId(),
      clientId: client.id,
      count,
      left: count,
      price,
      sold: TODAY,
      start,
      end: shift(start, days - 1),
    };
    change((d) => ({
      ...d,
      packages: sale ? [...d.packages, pack] : d.packages,
      payments: collected ? [...d.payments, payment] : d.payments,
    }));
    close();
  }
  return (
    <Panel nonModal={!lessonPayment} title={tab} close={close}>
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
        {!lessonPayment && (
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
              {[4, 8, 12].map((n) => (
                <button
                  key={n}
                  aria-pressed={count === n}
                  onClick={() => setCount(n)}
                >
                  <b>
                    {n} {n === 4 ? "занятия" : "занятий"}
                  </b>
                  <strong>{money(total(n))}</strong>
                  <small>
                    {money(total(n) / n)} за занятие ·{" "}
                    {n === 4 ? 30 : n === 8 ? 45 : 60} дней
                  </small>
                </button>
              ))}
            </div>
            <h3>Начало действия</h3>
            <Choice
              label="Начало действия"
              options={last ? ["Сегодня", "После текущего"] : ["Сегодня"]}
              value={when}
              onChange={setWhen}
            />
            <small>
              {dateLabel(start)} — {dateLabel(shift(start, days - 1))}
            </small>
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
                form={formId}
                required
                min="1"
                step="1"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
              />
            </label>
            {!lessonPayment && (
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
              options={["Перевод", "Наличные", "Карта", "Другое"]}
              value={method}
              onChange={setMethod}
            />
            <label>
              Кто платит
              <select value={payer} onChange={(e) => setPayer(e.target.value)}>
                {[
                  ...(client.id === "demo-0" ? ["Ольга · мама"] : []),
                  "Клиент",
                  "Другое лицо",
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
                  required
                  max={TODAY}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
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
                ? "Итого к оплате"
                : "Баланс после оплаты"}
          </span>
          <strong>
            {money(lessonPayment || sale ? collected : current + collected)}
          </strong>
        </div>
      </div>
      <form
        id={formId}
        className="drawer-footer"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        <button type="button" onClick={close}>
          Отмена
        </button>
        <button className="primary">
          {sale ? "Продать пакет" : "Внести оплату"}
          {collected > 0 ? " · " + money(collected) : ""}
        </button>
      </form>
    </Panel>
  );
}
