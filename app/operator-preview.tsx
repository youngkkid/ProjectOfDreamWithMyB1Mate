"use client";

import Link from "next/link";
import { Brand } from "./ui";
import "./operator.css";
import { useDemo } from "./store";

const testers = [
  { email: "anna@example.com", status: "Принято", mail: "Доставлено", last: "17 декабря" },
  { email: "ivan@example.com", status: "Отправлено", mail: "Доставлено", last: "—" },
  { email: "olga@example.com", status: "Истекло", mail: "Доставлено", last: "—" },
];

export function OperatorPreview({ requests }: { requests: boolean }) {
  const { records, change } = useDemo();
  const queue = [...(records.demoBetaRequests ?? [])].sort((a, b) => b.submittedAt - a.submittedAt);
  const demoTesters = [...testers, ...queue.filter((entry) => entry.status === "invited" && !testers.some((tester) => tester.email === entry.email)).map((entry) => ({
    email: entry.email, status: "Приглашён · демо", mail: "Демописьмо", last: "—",
  }))];
  function decide(email: string, status: "invited" | "rejected") {
    change((state) => ({
      ...state,
      demoBetaRequests: state.demoBetaRequests?.map((entry) =>
        entry.email === email && entry.status === "new" ? { ...entry, status } : entry),
    }));
  }

  const newCount = queue.filter((entry) => entry.status === "new").length;
  return (
    <section className="mc-p0-stack">
      <div className="mc-side operator-bar">
        <div className="mc-wrap"><Brand tone="dark" /><span className="mc-badge mc-badge-neutral">Админка · демо</span></div>
        <Link className="mc-nav" href="/home">В кабинет →</Link>
      </div>
      <header className="page-head"><div><h1>Бета-доступ</h1><small>Операторский экран · демо</small></div></header>
      <nav className="payments-tabs" aria-label="Бета-доступ">
        <Link href="/demo/admin/testers" aria-current={!requests ? "page" : undefined}>Тестировщики {demoTesters.length}</Link>
        <Link href="/demo/admin/requests" aria-current={requests ? "page" : undefined}>Заявки {newCount}</Link>
      </nav>
      {requests ? (
        <section className="panel mc-p0-card">
          <h2>Заявки · {newCount} новых</h2>
          {queue.length ? (
            <table className="operator-table" role="table">
              <thead role="rowgroup"><tr role="row">
                <th scope="col">Почта</th><th scope="col">Профессия</th><th scope="col">Клиентов</th>
                <th scope="col">Telegram</th><th scope="col">Дата</th><th scope="col">Действия</th>
              </tr></thead>
              <tbody role="rowgroup">{queue.map((entry) => (
                <tr key={entry.email} role="row" tabIndex={-1}>
                  <th scope="row" data-label="Почта">{entry.email}</th>
                  <td role="cell" data-label="Профессия">{entry.profession}</td>
                  <td role="cell" data-label="Клиентов">{entry.volume || "—"}</td>
                  <td role="cell" data-label="Telegram">{entry.telegram || "—"}</td>
                  <td role="cell" data-label="Дата"><time dateTime={new Date(entry.submittedAt).toISOString()}>
                    {new Intl.DateTimeFormat("ru-RU", { dateStyle: "medium", timeZone: "Europe/Moscow" }).format(entry.submittedAt)}
                  </time></td>
                  <td role="cell" data-label="Действия">{entry.status === "new" ? (
                    <div className="mc-wrap">
                      <button className="mc-btn mc-btn-dark mc-btn-sm" onClick={(event) => { event.currentTarget.closest("tr")?.focus(); decide(entry.email, "invited"); }}>Пригласить в демо</button>
                      <button className="mc-btn mc-btn-ghost mc-btn-sm" onClick={(event) => { event.currentTarget.closest("tr")?.focus(); decide(entry.email, "rejected"); }}>Отклонить</button>
                    </div>
                  ) : <span role="status" className="mc-badge mc-badge-neutral">{entry.status === "invited" ? "Приглашён · демо" : "Отклонена"}</span>}</td>
                </tr>
              ))}</tbody>
            </table>
          ) : <p>Заявок пока нет. <Link className="text-button" href="/beta">Открыть демоформу заявки</Link></p>}
          <p className="caption">Статусы меняются в этом браузере. Письма и приглашения требуют серверной интеграции.</p>
        </section>
      ) : (
        <section className="panel mc-p0-card">
          <h2>Тестировщики</h2>
          <table className="operator-table" role="table">
            <thead role="rowgroup"><tr role="row">
              <th scope="col">Почта</th><th scope="col">Приглашение</th>
              <th scope="col">Последнее письмо</th><th scope="col">Последний вход</th>
            </tr></thead>
            <tbody role="rowgroup">{demoTesters.map((entry) => (
              <tr key={entry.email} role="row" tabIndex={-1}>
                <th scope="row" data-label="Почта">{entry.email}</th>
                <td role="cell" data-label="Приглашение"><span className="mc-badge mc-badge-neutral">{entry.status}</span></td>
                <td role="cell" data-label="Последнее письмо">{entry.mail}</td>
                <td role="cell" data-label="Последний вход">{entry.last}</td>
              </tr>
            ))}</tbody>
          </table>
          <p className="caption">Выпуск и отзыв ссылок, почтовый журнал и проверка роли администратора относятся к серверной части.</p>
        </section>
      )}
    </section>
  );
}
