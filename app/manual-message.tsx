"use client";

import { useState } from "react";
import { clientContacts } from "./demo-client-contact";
import { messageTemplates, renderTemplate } from "./message-templates";
import { balance, dateLabel, demoLessonEnded, finalLesson, money, type Client, type Lesson } from "./model";
import { useDemo } from "./store";
import { Panel, usePaymentPanel } from "./ui";

type MessageKind = "debt" | "reminder" | "move" | "cancel";

export function ManualMessage({ client, lesson, initial, close, paymentPanel }: {
  paymentPanel?: boolean;
  client: Client;
  lesson?: Lesson;
  initial?: MessageKind;
  close: () => void;
}) {
  const payment = usePaymentPanel(close);
  const { records, profile } = useDemo();
  const contact = clientContacts(client);
  const next = lesson ?? records.lessons.filter((item) =>
    item.clientId === client.id && !finalLesson(item) && !demoLessonEnded(item),
  ).sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time))[0];
  const [kind, setKind] = useState<MessageKind>(initial ?? (next ? "reminder" : "debt"));
  const [draft, setDraft] = useState<string>();
  const [notice, setNotice] = useState("");
  const person = contact.person;
  const representative = kind === "debt" ? person?.pays : person?.receivesReminders;
  const recipient = representative && person ? person : { ...contact, name: client.name };
  const message = draft ?? renderTemplate(profile.templates?.[kind] ?? messageTemplates[kind].text, {
    получатель: recipient.name,
    ученик: client.name,
    преподаватель: profile.first + " " + profile.last,
    дата: next ? dateLabel(next.date) : "",
    время: next?.time ?? "",
    услуга: next?.subject ?? client.subject,
    сумма: money(Math.max(0, -balance(records, client.id))),
    ссылка: "",
  });
  const encoded = encodeURIComponent(message);
  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setNotice("Текст скопирован");
    } catch {
      setNotice("Выделите текст и скопируйте вручную.");
    }
  }
  return (
    <Panel title="Отправить вручную" {...(paymentPanel ? payment : { nonModal: true, close })}>
      <div className="drawer-body">
        <strong>{recipient.name}</strong>
        <label>Шаблон
          <select value={kind} onChange={(event) => {
            setKind(event.target.value as MessageKind);
            setDraft(undefined);
            setNotice("");
          }}>
            <option value="debt">Напоминание об оплате</option>
            {next && <option value="reminder">Напоминание об уроке</option>}
            {initial && ["move", "cancel"].includes(initial) && <option value={initial}>{messageTemplates[initial].label}</option>}
          </select>
        </label>
        <label>Текст сообщения
          <textarea rows={7} maxLength={1000} value={message} onChange={(event) => {
            setDraft(event.target.value);
            setNotice("");
          }} />
        </label>
        <small>Правки относятся только к этому сообщению.</small>
        {message.trim() && <>
          <a className="mc-btn mc-btn-secondary" target="_blank" rel="noreferrer"
            href={recipient.telegram || recipient.phone ? "https://t.me/" + (recipient.telegram || recipient.phone) + "?text=" + encoded : "https://t.me/share/url?url=&text=" + encoded}>
            Открыть в Telegram
          </a>
          {recipient.phone && <a className="mc-btn mc-btn-secondary" target="_blank" rel="noreferrer"
            href={"https://wa.me/" + recipient.phone.replace(/\D/g, "") + "?text=" + encoded}>Открыть в WhatsApp</a>}
        </>}
        {recipient.phone && <div className="mc-wrap">
          <a className="text-button" href={"tel:" + recipient.phone}>Позвонить</a>
          <button type="button" className="text-button" onClick={async () => {
            if (!recipient.phone) return;
            try {
              await navigator.clipboard.writeText(recipient.phone);
              setNotice("Номер скопирован");
            } catch {
              setNotice(recipient.phone);
            }
          }}>Скопировать номер</button>
        </div>}
        {notice && <p role="status">{notice}</p>}
      </div>
      <footer className="drawer-footer">
        <button className="mc-btn mc-btn-primary" disabled={!message.trim()} onClick={copy}>Скопировать текст</button>
      </footer>
    </Panel>
  );
}
