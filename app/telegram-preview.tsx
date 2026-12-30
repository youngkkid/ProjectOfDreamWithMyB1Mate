"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { clientContacts } from "./demo-client-contact";
import { messageTemplates, renderTemplate, templateSample } from "./message-templates";
import { newRecordId, TODAY, dateLabel, type Client, type TelegramTarget } from "./model";
import { useDemo } from "./store";
import { Panel } from "./ui";

export function telegramConnected(client: Client, target: TelegramTarget) {
  return client.telegramConnections?.[target] ??
    (target === "person" && client.id === "demo-0" && clientContacts(client).person?.telegram === "olga_k");
}

export function TelegramInvitePanel({ client, target, close }: {
  client: Client;
  target: TelegramTarget;
  close: () => void;
}) {
  const { profile } = useDemo();
  const [copied, setCopied] = useState("");
  const recipient = (target === "person" ? clientContacts(client).person?.name : client.name) ?? client.name;
  const token = client.telegramInvites?.[target]?.token;
  if (!token) return null;
  const href = "/demo/telegram?" + new URLSearchParams({ id: client.id, target, token });
  const text = renderTemplate(profile.templates?.invite ?? messageTemplates.invite.text, {
    ...templateSample,
    получатель: recipient,
    ученик: client.name,
    преподаватель: [profile.first, profile.last].join(" "),
    ссылка: new URL(href, window.location.origin).href,
  });

  async function copy(value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied("Скопировано");
    } catch {
      setCopied("Не удалось скопировать. Выделите текст вручную.");
    }
  }

  return (
    <Panel nonModal title="Пригласить в Telegram" close={close}>
      <div className="drawer-body">
        <div className="editor-section">
          <strong>{recipient}</strong>
          {target === "person" && <small>Контактное лицо · {client.name}</small>}
        </div>
        <label>Персональная демоссылка
          <input className="mc-input" readOnly value={new URL(href, window.location.origin).href} />
        </label>
        <button className="mc-btn mc-btn-secondary" onClick={() => void copy(new URL(href, window.location.origin).href)}>Скопировать ссылку</button>
        <p className="caption">Одноразовая ссылка действует 30 дней в текущей демосессии. Повторное приглашение создаёт новую.</p>
        <label>Текст приглашения
          <textarea className="mc-input invite-text" rows={9} readOnly value={text} />
        </label>
        <Link className="text-button" href={href}>Открыть демоприглашение</Link>
        <p className="caption">После подключения статус появится в карточке. Отправка из интерфейса требует Telegram-бота.</p>
        {copied && <p role="status">{copied}</p>}
      </div>
      <footer className="drawer-footer">
        <button className="mc-btn mc-btn-primary" onClick={() => void copy(text)}>Скопировать приглашение</button>
      </footer>
    </Panel>
  );
}

export function TelegramDemo() {
  const search = useSearchParams();
  const { records, change, profile } = useDemo();
  const client = records.clients.find((entry) => entry.id === search.get("id"));
  const target = search.get("target") === "person" ? "person" : "client";
  const invitation = client?.telegramInvites?.[target];
  const [now] = useState(Date.now);
  const [success, setSuccess] = useState(false);
  const valid = Boolean(invitation && invitation.token === search.get("token") && invitation.expires > now);
  return (
    <section className="mc-p0-stack">
      <header className="page-head"><div><h1>Подключение Telegram</h1><small>Демо · {profile.first} {profile.last}</small></div></header>
      <div className="panel mc-p0-card">
        <p role="status">{success ? "Telegram подключён в демо." : valid ? "Подключите демонапоминания о занятиях." : "Ссылка недействительна или уже использована."}</p>
        {client && valid && (
          <button className="mc-btn mc-btn-primary" onClick={() => {
            const eventId = newRecordId();
            change((state) => ({
              ...state,
              clients: state.clients.map((entry) =>
                entry.id === client.id && entry.telegramInvites?.[target]?.token === invitation?.token
                  ? {
                      ...entry,
                      telegramInvites: { ...entry.telegramInvites, [target]: undefined },
                      telegramConnections: { ...entry.telegramConnections, [target]: true },
                      notes: [{
                        id: eventId,
                        date: dateLabel(TODAY, { day: "numeric", month: "long", weekday: "long" }),
                        day: TODAY,
                        kind: "client" as const,
                        title: "Telegram подключён · демо",
                        body: target === "person" ? "Контактное лицо" : "Ученик",
                      }, ...entry.notes],
                    }
                  : entry),
            }));
            setSuccess(true);
          }}>Подключить</button>
        )}
        <Link className="mc-btn mc-btn-secondary" href={client ? "/clients/" + client.id : "/clients"}>К карточке ученика</Link>
      </div>
    </section>
  );
}
