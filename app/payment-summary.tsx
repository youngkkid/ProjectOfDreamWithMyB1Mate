import { useState } from "react";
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
  const debtEnd = shift(TODAY.slice(0,7) + "-01", -1);
  const previousDebtors = getDebtors({
    ...records,
    payments: records.payments.filter((payment) => payment.date <= debtEnd),
    lessons: records.lessons.filter((lesson) => lesson.date <= debtEnd),
    packages: records.packages.filter((pack) => pack.sold <= debtEnd),
  });
  const debt = debtors.reduce((sum, row) => sum - row.balance, 0);
  const previousDebt = previousDebtors.reduce((sum, row) => sum - row.balance, 0);
  const packagesSold = records.packages.filter((pack) => pack.sold.startsWith(month));
  const active = records.packages.filter((pack) => pack.left > 0 && pack.start <= TODAY && (!pack.end || pack.end >= TODAY));
  const expiring = active.filter((pack) => pack.left === 1 || (pack.end && pack.end <= shift(TODAY, 3)));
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
  function axis(value: number) {
    return Math.abs(value) >= 1000 ? Math.round(value/1000) + "к" : Math.round(value);
  }
  const week = TODAY.startsWith(month) ? Math.floor((Number(TODAY.slice(-2)) - 1) / 7) : -1;
  const [picked, pick] = useState<number | null>(null);
  const monthName = (id: string) => dateLabel(id + "-01", {month:"long"});
  const name = monthName(month);
  const past = monthName(previousMonth);
  const short = (n: string) => n.slice(0,3);
  const sold = packagesSold.reduce((sum, pack) => sum + pack.price, 0);
  const lessons = records.lessons.filter(l => l.date.startsWith(month));
  const paid = current.payments.filter(p => p.amount > 0);
  const mean = paid.length ? Math.round(paid.reduce((sum,p) => sum+p.amount,0)/paid.length) : 0;
  const byMethod = methods.filter(m => current.methods.has(m.label)).sort((a,b) => b.amount-a.amount);
  const share = (amount: number) => current.received > 0 ? amount / current.received * 100 : null;
  const change = (a: number,b: number,good: boolean) => {
    if (b <= 0) return <span>{difference(a-b)}</span>;
    const n = Math.round((a-b)/b*100);
    return <span className={"mc-badge " + ((n >= 0) === good || !n ? "up" : "down")}>{n > 0 ? "+" : ""}{n}%</span>;
  };
  const last = new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5)),0)).getUTCDate();
  const priorLast = Number(previousEnd.slice(-2));
  const weeks = series.slice(0, last === 28 && !comparison[4] ? 4 : 5);
  const period = (i: number) => (7*i+1)+"–"+Math.min(7*i+7, i===4 && last===28 ? priorLast : last);
  const selected = picked ?? (week >= 0 ? week : weeks.length-1);
  const detail = (i: number) => <>
    <b>{period(i)}{i===week && " · идёт"}</b>
    <span>{short(name)} <b>{money(series[i])}</b> · {short(past)} {money(comparison[i])}</span>
  </>;
  const average = <span>Средняя оплата <b>{money(mean)}</b></span>;
  return (
    <>
      <div className="mc-payment-dashboard-grid">
        <article className="payment-metric payment-metric-primary">
          <h2>Получено<span className="pay-wide"> в {dateLabel(month+"-01",{day:"numeric",month:"long"}).split(" ")[1].replace(/я$/, "е").replace(/а$/, "е")}</span></h2>
          <strong>{money(current.received)}</strong>
          <footer>{change(current.received,previous.received,true)} <span>к {["январю","февралю","марту","апрелю","маю","июню","июлю","августу","сентябрю","октябрю","ноябрю","декабрю"][Number(previousMonth.slice(-2))-1]}<span className="pay-wide"> ({money(previous.received)})</span></span></footer>
        </article>
        <article className="payment-metric payment-surface">
          <h2>Начислено</h2><strong>{money(current.accrued)}</strong>
          <footer>Занятий · {lessons.filter(l=>l.status==="Прошло").length} · Неявок · {lessons.filter(l=>l.status==="Не пришёл").length}</footer>
        </article>
        <article className="payment-metric payment-surface">
          <h2><span className="pay-wide">Общий долг сегодня</span><span className="pay-small">Долг сегодня</span></h2><strong>{money(debt)}</strong>
          <footer>{change(debt,previousDebt,false)} к {dateLabel(TODAY.slice(0,7)+"-01")}</footer>
        </article>
        <article className="payment-metric payment-surface">
          <h2>Продано пакетов</h2><strong>{packagesSold.length}</strong>
          <footer>на {money(sold)}<span className="pay-wide"> · {active.length} активных</span></footer>
        </article>
      </div>
      <div className="mc-payment-summary-panels">
        <section className="payment-surface payment-methods mc-payment-summary-chart">
          <header><div><h2>Поступления по неделям</h2>
            <p><span className="pay-wide">Деньги, которые пришли — оплаты</span><span className="pay-small">Оплаты</span> минус возвраты</p></div>
            <p className="mc-payment-chart-legend"><span>{name}</span><span>{past}</span>{week >= 0 && <span>Неделя идёт</span>}</p>
          </header>
          <div className="plot">
            {[0,1,2,3].map(n => <div key={n} className="guide" style={{top:n/3*100+"%"}}><span>{axis(positive-(positive+negative)*n/3)}</span></div>)}
            <ol className="mc-payment-chart" onMouseLeave={()=>pick(null)}>
              {weeks.map((amount,i) => (
                <li key={i}>
                  <button type="button" className="mc-payment-chart-bars" style={{ "--chart-zero": zero + "%" } as CSSProperties}
                    aria-label={period(i)+", "+name+" "+money(amount)+", "+past+" "+money(comparison[i])}
                    onMouseEnter={()=>pick(i)} onClick={()=>pick(i)} onFocus={()=>pick(i)} onBlur={()=>pick(null)} onKeyDown={e=>{if(e.key==="Escape")pick(null)}}>
                    {[comparison[i],amount].map((value,column) => (
                      <span key={column} data-current={column === 1} data-live={column === 1 && i === week}
                        data-negative={value < 0} style={{height:Math.abs(value)/range*100+"%"}} />
                    ))}
                  </button>
                  <small>{period(i)}<span className="pay-wide"> {short(name)}</span></small>
                  {picked===i && <div className="week-pop pay-wide">{detail(i)}</div>}
                </li>
              ))}
            </ol>
          </div>
          <div className="week-detail pay-small">{detail(selected)}</div>
        </section>
        <section className="payment-surface payment-methods mc-payment-summary-methods">
          <header><h2>Способы оплаты</h2><div className="pay-small">{average}</div></header>
          <p className="pay-wide">Доля от полученного за месяц</p>
          <dl>
            {byMethod.map(({label,amount}) => {
              const percent = share(amount);
              return <div key={label}>
                <dt>{label}</dt>
                <dd>{money(amount)}{percent!==null && <span> · {Math.round(percent)}%</span>}</dd>
                <dd className="mc-payment-method-bar" aria-hidden="true"><i data-negative={amount<0} style={{width:Math.min(100,Math.abs(percent??0))+"%"}} /></dd>
              </div>;
            })}
          </dl>
          {!byMethod.length && <p>Поступлений пока нет</p>}
          <footer className="pay-wide">{average}</footer>
        </section>
        <section className="payment-surface payment-methods mc-payment-summary-debtors">
          <header><h2>Должны больше всех</h2><Link className="text-button" href="/payments/debtors">Все<span className="pay-wide"> должники</span></Link></header>
          {debtors.length ? <ul>{debtors.slice(0,3).map(({ client,balance }) => (
            <li key={client.id}>
              <Link href={"/clients/"+client.id}><span className="avatar" aria-hidden="true">{client.name.split(/\s+/).slice(0,2).map(p=>p[0]).join("")}</span>{client.name}
                <strong className="negative">{difference(balance)}</strong></Link>
            </li>
          ))}</ul> : <p>Никто не должен</p>}
        </section>
        <section className="payment-surface payment-methods mc-payment-summary-receipts">
          <header><h2>Чеки в «Мой налог»</h2><span><b>{receipts.total-receipts.count}</b> из {receipts.total} оплат</span></header>
          <progress className="mc-payment-receipts" aria-label="Доля оплат с чеком" max={receipts.total || 1} value={receipts.total-receipts.count} />
          <footer><span>{receipts.count} без чека · {money(receipts.amount)}</span>
            <Link className="text-button" href={receiptList(month)}>Показать</Link></footer>
        </section>
        <section className="payment-surface payment-methods mc-payment-summary-packages">
          <header><h2>Пакеты</h2><span className="pay-wide">на {dateLabel(TODAY)}</span>
          <span className="pay-small">{active.reduce((sum,p)=>sum+p.left,0)} занятий · продано на {money(sold)}</span></header>
          <dl>
            <div><dt>активных<small>в них занятий · {active.reduce((sum,p)=>sum+p.left,0)}</small></dt><dd>{active.length}</dd></div>
            <div><dt>на исходе<small>≤ 1 занятия или ≤ 3 дней</small></dt><dd>{expiring.length}</dd></div>
            <div><dt>продано<small>на {money(sold)}</small></dt><dd>{packagesSold.length}</dd></div>
          </dl>
        </section>
      </div>
    </>
  );
}
