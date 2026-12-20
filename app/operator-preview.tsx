"use client";

import Link from "next/link";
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

  return (
    <section className="mc-p0-stack">
      <header className="page-head"><div><h1>Бета-доступ</h1><small>Операторский экран · демо</small></div></header>
      <nav className="payments-tabs" aria-label="Бета-доступ">
        <Link href="/demo/admin/testers" aria-current={!requests ? "page" : undefined}>Тестировщики</Link>
        <Link href="/demo/admin/requests" aria-current={requests ? "page" : undefined}>Заявки</Link>
        <Link href="/home">В кабинет</Link>
      </nav>
      {requests ? (
        <section className="panel mc-p0-card">
          <h2>Заявки · {queue.filter((entry) => entry.status === "new").length} новых</h2>
          {queue.length ? <ul>{queue.map((entry) => (
            <li className="mc-row mc-p0-operator-row" key={entry.email}>
              <span className="mc-p0-row-detail">
                <strong>{entry.email}</strong>
                <small>{[entry.profession, entry.volume, entry.telegram].filter(Boolean).join(" · ")}</small>
              </span>
              {entry.status === "new" ? (
                <span className="mc-wrap">
                  <button className="mc-btn mc-btn-dark mc-btn-sm" onClick={() => decide(entry.email, "invited")}>Пригласить в демо</button>
                  <button className="mc-btn mc-btn-ghost mc-btn-sm" onClick={() => decide(entry.email, "rejected")}>Отклонить</button>
                </span>
              ) : <span role="status" className="mc-badge mc-badge-neutral">{entry.status === "invited" ? "Приглашён · демо" : "Отклонена"}</span>}
            </li>
          ))}</ul> : <p>Заявок пока нет. <Link className="text-button" href="/beta">Открыть демоформу заявки</Link></p>}
          <p className="caption">Статусы меняются в этом браузере. Письма и приглашения требуют серверной интеграции.</p>
        </section>
      ) : (
        <section className="panel mc-p0-card">
          <h2>Тестировщики</h2>
          <ul>{demoTesters.map((entry) => (
            <li className="mc-row mc-p0-operator-row" key={entry.email}>
              <span className="mc-p0-row-detail"><strong>{entry.email}</strong><small>Последний вход · {entry.last}</small></span>
              <span className="mc-badge mc-badge-neutral">{entry.status}</span>
              <small>{entry.mail}</small>
            </li>
          ))}</ul>
          <p className="caption">Выпуск и отзыв ссылок, почтовый журнал и проверка роли администратора относятся к серверной части.</p>
        </section>
      )}
    </section>
  );
}
