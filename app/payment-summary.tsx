import type { CSSProperties } from "react";
import Link from "next/link";
import { dateLabel, money, shift, TODAY, type Records } from "./model";
import { getDebtors, getMonthlyTotals, paymentMethods } from "./payments-data";

export function unreceipted(records: Records, month: string) {
  const payments = records.payments.filter((payment) => payment.date.startsWith(month));
  const missing = payments.filter((payment) => !payment.receipt);
  return {
    total: payments.length,
    count: missing.length,
    amount: missing.reduce((sum, payment) => sum + payment.amount, 0),
  };
}

export function receiptList(month: string) {
  return "/payments/list?month=" + month + "&no_receipt=1";
}

function weekTotals(payments: Records["payments"]) {
  const totals = [0, 0, 0, 0, 0];
  for (const payment of payments)
    totals[Math.floor((Number(payment.date.slice(-2)) - 1) / 7)] += payment.amount;
  return totals;
}

function difference(amount: number) {
  return (amount > 0 ? "+" : amount < 0 ? "−" : "") + money(Math.abs(amount));
}

export function PaymentSummary({ records, month }: { records: Records; month: string }) {
  const previousEnd = shift(month + "-01", -1);
  const previousMonth = previousEnd.slice(0, 7);
  const current = getMonthlyTotals(records, month);
  const previous = getMonthlyTotals(records, previousMonth);
  const debtors = getDebtors(records);
  const previousDebtors = getDebtors({
    ...records,
    payments: records.payments.filter((payment) => payment.date <= previousEnd),
    lessons: records.lessons.filter((lesson) => lesson.date <= previousEnd),
    packages: records.packages.filter((pack) => pack.sold <= previousEnd),
  });
  const debt = debtors.reduce((sum, row) => sum - row.balance, 0);
  const previousDebt = previousDebtors.reduce((sum, row) => sum - row.balance, 0);
  const packagesSold = records.packages.filter((pack) => pack.sold.startsWith(month));
  const active = records.packages.filter((pack) => pack.left > 0 && pack.start <= TODAY && pack.end >= TODAY);
  const expiring = active.filter((pack) => pack.left === 1 || pack.end <= shift(TODAY, 3));
  const receipts = unreceipted(records, month);
  const series = weekTotals(current.payments);
  const comparison = weekTotals(previous.payments);
  const values = [...series, ...comparison];
  const positive = Math.max(0, ...values);
  const negative = Math.max(0, ...values.map((value) => -value));
  const range = positive + negative || 1;
  const zero = negative ? positive / range * 100 : 100;
  const methods = Object.values(paymentMethods).map((label) => ({
    label, amount: current.methods.get(label) ?? 0,
  }));
  const maxMethod = Math.max(1, ...methods.map(({ amount }) => Math.abs(amount)));
  const week = TODAY.startsWith(month) ? Math.floor((Number(TODAY.slice(-2)) - 1) / 7) : -1;
  const percentage = previous.received > 0
    ? new Intl.NumberFormat("ru", { style: "percent", signDisplay: "exceptZero", maximumFractionDigits: 0 })
      .format((current.received - previous.received) / previous.received)
    : null;

  return (
    <>
      <p className="caption">Предыдущий месяц · {dateLabel(previousEnd, { month: "long", year: "numeric" })}</p>
      <div className="mc-payment-dashboard-grid">
        <article className="payment-metric payment-metric-primary">
          <h2>Получено</h2><strong>{money(current.received)}</strong>
          {percentage && <span className="mc-badge mc-badge-success">{percentage}</span>}
        </article>
        <article className="payment-metric payment-surface">
          <h2>Начислено</h2><strong>{money(current.accrued)}</strong>
        </article>
        <article className="payment-metric payment-surface">
          <h2>Долг сегодня</h2><strong>{money(debt)}</strong>
          <small>{difference(debt - previousDebt)} к концу прошлого месяца</small>
        </article>
        <article className="payment-metric payment-surface">
          <h2>Продано пакетов</h2><strong>{packagesSold.length}</strong>
          <small>на {money(packagesSold.reduce((sum, pack) => sum + pack.price, 0))}</small>
        </article>
      </div>
      <div className="mc-payment-summary-panels">
        <section className="payment-surface payment-methods mc-payment-summary-chart">
          <h2>Поступления по неделям</h2>
          <p className="mc-payment-chart-legend"><span>Выбранный месяц</span><span>Предыдущий месяц</span>{week >= 0 && <span>Текущая неделя</span>}</p>
          <ol className="mc-payment-chart">
            {series.map((amount, index) => {
              const end = index === 4
                ? new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5)), 0)).getUTCDate()
                : (index + 1) * 7;
              if (index * 7 + 1 > end && !comparison[index]) return null;
              const label = end >= index * 7 + 1 ? (index * 7 + 1) + "–" + end : "29–31";
              return (
                <li key={index}>
                  <div className="mc-payment-chart-bars" style={{ "--chart-zero": zero + "%" } as CSSProperties} role="img" aria-label={label + ": " + money(amount) + ", прошлый месяц " + money(comparison[index])}>
                    {[amount, comparison[index]].map((value, column) => (
                      <span key={column} data-current={column === 0} data-live={column === 0 && index === week}
                        data-negative={value < 0} style={{ height: Math.abs(value) / range * 100 + "%" }} title={money(value)} />
                    ))}
                  </div>
                  <small>{label}</small>
                </li>
              );
            })}
          </ol>
        </section>
        <section className="payment-surface payment-methods mc-payment-summary-methods">
          <h2>Способы оплаты</h2>
          <dl>
            {methods.map(({ label, amount }) => (
              <div key={label}>
                <dt>{label}<span className="mc-payment-method-bar" aria-hidden="true"><i data-negative={amount < 0} style={{ width: Math.abs(amount) / maxMethod * 100 + "%" }} /></span></dt>
                <dd>{money(amount)}</dd>
              </div>
            ))}
          </dl>
        </section>
        <section className="payment-surface payment-methods mc-payment-summary-debtors">
          <div className="row-between"><h2>Должны больше всех</h2><Link className="text-button" href="/payments/debtors">Все должники</Link></div>
          {debtors.length ? <ul>{debtors.slice(0, 3).map(({ client, balance }) => (
            <li className="mc-row" key={client.id}>
              <Link className="mc-row-main" href={"/clients/" + client.id}>{client.name}</Link>
              <strong className="negative">{difference(balance)}</strong>
            </li>
          ))}</ul> : <p className="caption">Никто не должен</p>}
        </section>
        <section className="payment-surface payment-methods mc-payment-summary-receipts">
          <div className="row-between"><h2>Чеки в «Мой налог»</h2><span>{receipts.total - receipts.count} из {receipts.total}</span></div>
          <progress className="mc-payment-receipts" aria-label="Доля оплат с чеком" max={receipts.total || 1} value={receipts.total - receipts.count} />
          <div className="row-between">
            <span>{receipts.count} без чека · {money(receipts.amount)}</span>
            <Link className="text-button" href={receiptList(month)}>Показать</Link>
          </div>
        </section>
        <section className="payment-surface payment-methods mc-payment-summary-packages">
          <h2>Пакеты</h2>
          <dl>
            <div><dt>Активных</dt><dd>{active.length}</dd></div>
            <div><dt>На исходе</dt><dd>{expiring.length}</dd></div>
            <div><dt>Продано за месяц</dt><dd>{packagesSold.length}</dd></div>
          </dl>
        </section>
      </div>
    </>
  );
}
