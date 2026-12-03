import Link from "next/link";
import { notFound } from "next/navigation";
import type { Account } from "../server/auth";
import { showPhone } from "../server/client-input";
import { findClient, listClients } from "../server/clients";
import { uuid } from "../server/validation";
import { LiveCabinet } from "./live-forms";
import { ClientEditor } from "./live-client-editor";

export async function LiveClients({
  account,
  id,
}: {
  account: Account;
  id?: string;
}) {
  const pupil = account.profession === "tutor";
  const label = pupil ? "Ученики" : "Клиенты";
  if (!id) {
    const clients = await listClients(account.id);
    return (
      <LiveCabinet>
        <main className="on-content" id="work" tabIndex={-1}>
          <Link href="/">Вернуться в кабинет</Link>
          <div className="row-between">
            <h1>{label}</h1>
            <ClientEditor pupil={pupil} />
          </div>
          <section className="box stack" aria-label={label}>
            {clients.length ? (
              clients.map((record) => (
                <Link
                  className="list-link"
                  key={record.id}
                  href={"/clients/" + record.id}
                >
                  {record.name}
                  <span>
                    {record.telegram
                      ? "@" + record.telegram
                      : record.phone
                        ? showPhone(record.phone)
                        : "Нет контакта"}
                  </span>
                </Link>
              ))
            ) : (
              <p>{pupil ? "Пока нет учеников." : "Пока нет клиентов."}</p>
            )}
          </section>
        </main>
      </LiveCabinet>
    );
  }

  if (!uuid(id)) notFound();
  const client = await findClient(account.id, id);
  if (!client) notFound();
  const status = {
    active: "Активный",
    paused: "На паузе",
    archived: "В архиве",
  }[client.status];
  return (
    <LiveCabinet>
      <main className="on-content" id="work" tabIndex={-1}>
        <Link href="/clients">{label}</Link>
        <header className="box stack">
          <div className="row-between">
            <h1 className="break-words min-w-0">{client.name}</h1>
            <ClientEditor pupil={pupil} record={client} />
          </div>
          <span>{status}</span>
          {client.telegram && <p>Telegram · @{client.telegram}</p>}
          {client.phone && <p>Телефон · {showPhone(client.phone)}</p>}
          {!client.telegram && !client.phone && (
            <p>Контакты пока не указаны.</p>
          )}
        </header>
        {client.about && (
          <section className="box stack">
            <h2>{pupil ? "Об ученике" : "О клиенте"}</h2>
            <p className="whitespace-pre-wrap break-words">{client.about}</p>
          </section>
        )}
        {client.created && (
          <section className="box stack">
            <h2>История</h2>
            <p>
              <time dateTime={client.created.toISOString()}>
                {new Intl.DateTimeFormat("ru", {
                  dateStyle: "long",
                  timeZone: account.timezone,
                }).format(client.created)}
              </time>{" "}
              · {pupil ? "Ученик добавлен" : "Клиент добавлен"}
            </p>
          </section>
        )}
      </main>
    </LiveCabinet>
  );
}
