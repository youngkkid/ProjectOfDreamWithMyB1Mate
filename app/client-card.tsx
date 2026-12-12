"use client";

import { useId, useRef, useState } from "react";
import { ChevronLeft, Ellipsis, Plus, Send } from "lucide-react";
import Link from "next/link";
import { useDemo, useClientField } from "./store";
import {
  balance,
  dateLabel,
  money,
  TODAY,
  finalLesson,
  type Client,
  type TelegramTarget,
  newRecordId,
} from "./model";
import { PaymentPanel, type FinanceTab } from "./payment-panel";
import { DemoLessonEditor } from "./demo-lesson-editor";
import { DemoClientEditor } from "./demo-client-editor";
import { clientContacts, printedContacts } from "./demo-client-contact";
import { TelegramInvitePanel, telegramConnected } from "./telegram-preview";
import { ClientHistory } from "./client-history";

const clientStatuses = {
  active: "Активна",
  paused: "На паузе",
  archived: "В архиве",
};

function Overview({ client }: { client: Client }) {
  const { records } = useDemo();
  const sum = balance(records, client.id);
  const packs = records.packages
    .filter((p) => p.clientId === client.id && p.left > 0 && p.end >= TODAY)
    .sort((a, b) => a.start.localeCompare(b.start));
  const pack = packs[0];
  const lessons = records.lessons
    .filter((l) => l.clientId === client.id)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const next = lessons.find((l) => l.date >= TODAY && !finalLesson(l));
  const segments = pack ? Math.min(12, pack.count) : 0;
  const days = [
    ...new Set(lessons.map((l) => dateLabel(l.date, { weekday: "short" }))),
  ];
  return (
    <section className="overview mc-client-summary" aria-label="Сводка">
      <article className="panel metric">
        <h2>Баланс</h2>
        <p className={"metric-value " + (sum < 0 ? "negative" : "")}>
          {sum < 0 ? "Долг " : ""}
          {money(Math.abs(sum))}
        </p>
        <p className="metric-caption">
          {sum < 0 ? "Ожидаем оплату" : sum > 0 ? "Аванс" : "Всё оплачено"}
        </p>
      </article>
      <article className="panel metric">
        <h2>{pack ? "Пакет «" + (pack.name ?? pack.count + " занятий") + "»" : "Пакет"}</h2>
        <p className="metric-value">
          {pack ? pack.left : "—"}{" "}
          {pack && <small>из {pack.count} осталось</small>}
        </p>
        {pack && (
          <div className="package-progress" aria-hidden="true">
            {Array.from({ length: segments }, (_, i) => (
              <span key={i} data-used={i < Math.round(segments * (pack.count - pack.left) / pack.count)} />
            ))}
          </div>
        )}
        <p className="metric-caption">
          {pack
            ? "до " +
              dateLabel(pack.end) +
              (packs.length > 1 ? " · пакетов " + packs.length : "")
            : "Нет действующего пакета"}
        </p>
      </article>
      <article className="panel metric">
        <h2>Следующее занятие</h2>
        <p className="metric-value">
          {next
            ? dateLabel(next.date, { weekday: "short" }).replace(/^./, (letter) => letter.toUpperCase()) + ", " + next.time
            : "—"}
        </p>
        <p className="metric-caption">
          {next
            ? (next.status === "Подтвердил" ? "Подтверждено" : next.status) + " · " + dateLabel(next.date)
            : "Пока не запланировано"}
        </p>
      </article>
      <article className="panel metric">
        <h2>Расписание</h2>
        <p className="metric-value">{days.join(", ") || "—"}</p>
        <p className="metric-caption">{client.subject}</p>
      </article>
    </section>
  );
}
function ClientDetails({ client }: { client: Client }) {
  const { profile } = useDemo();
  const baseService = profile.services.find((service) => service.name === client.subject && !service.archived);
  const [about, setAbout] = useClientField(client, "about");
  const [invite, setInvite] = useState<TelegramTarget | null>(null);
  const [, setInvites] = useClientField(client, "telegramInvites");
  const [, setConnections] = useClientField(client, "telegramConnections");
  const contact = clientContacts(client);
  const person = contact.person;
  const [editing, setEditing] = useState(false);
  const editButton = useRef<HTMLButtonElement>(null);

  function finishEditing(value?: string) {
    if (value !== undefined) setAbout(value.trim());
    setEditing(false);
    requestAnimationFrame(() => editButton.current?.focus());
  }

  function telegramStatus(target: TelegramTarget, handle?: string) {
    if (telegramConnected(client, target)) return (
      <div className="mc-wrap">
        <span className="caption">Telegram подключён{handle && " · @" + handle}</span>
        <button className="mc-btn mc-btn-ghost mc-btn-sm" onClick={() =>
          setConnections((previous) => ({ ...previous, [target]: false }))
        }>Отключить</button>
      </div>
    );
    return (
      <div className="mc-wrap">
        <span className="caption">Telegram не подключён</span>
        <button className="mc-btn mc-btn-secondary mc-btn-sm" onClick={() => {
          const invitation = { token: newRecordId(), expires: Date.now() + 30 * 24 * 60 * 60 * 1000 };
          setInvites((previous) => ({ ...previous, [target]: invitation }));
          setInvite(target);
        }}>Пригласить в Telegram</button>
      </div>
    );
  }

  return (
    <aside className="details-column" aria-label="Сведения о клиенте">
      <section className="panel detail-panel contact-panel">
        <h2>Контакты</h2>
        <p className="caption">
          {printedContacts(contact) || client.contact ||
            (person ? "Связь через контактное лицо" : "Контакты пока не указаны")}
        </p>
        {telegramStatus("client", contact.telegram)}
        {person && (
          <div className="contact-block border-t border-line pt-4">
            <p className="caption">Контактное лицо · {person.relation.toLowerCase()}</p>
            <p className="font-semibold">{person.name}</p>
            {printedContacts(person) && <p className="caption">{printedContacts(person)}</p>}
            <p className="flex flex-wrap gap-2">
              {person.pays && <span className="tag">Платит</span>}
              {person.receivesReminders && <span className="tag">Получает напоминания</span>}
            </p>
            {telegramStatus("person", person.telegram)}
          </div>
        )}
      </section>
      {invite && <TelegramInvitePanel client={client} target={invite} close={() => setInvite(null)} />}

      <section className="panel detail-panel">
        <header className="flex flex-wrap items-center justify-between gap-2">
          <h2>О клиенте</h2>
          {!editing && (
            <button
              type="button"
              ref={editButton}
              className="action action-small"
              onClick={() => setEditing(true)}
            >
              {about ? "Изменить" : "Добавить заметку"}
            </button>
          )}
        </header>
        {editing ? (
          <textarea
            aria-label="О клиенте"
            className="text-field"
            defaultValue={about}
            maxLength={2000}
            rows={4}
            ref={(field) => field?.focus()}
            onBlur={(event) => {
              setAbout(event.currentTarget.value.trim());
              setEditing(false);
            }}
            onKeyDown={(event) => {
              if (event.key === "Escape") {
                event.preventDefault();
                finishEditing();
              } else if (
                event.key === "Enter" &&
                (event.ctrlKey || event.metaKey)
              ) {
                event.preventDefault();
                finishEditing(event.currentTarget.value);
              }
            }}
          />
        ) : (
          <p className="whitespace-pre-wrap wrap-anywhere">{about}</p>
        )}
      </section>

      <section className="panel detail-panel">
        <h2>Цена</h2>
        <p className="flex flex-wrap justify-between gap-x-3">
          {client.subject} <strong>{money(client.price)}</strong>
        </p>
        <p className="caption">{baseService?.price ? "Базовая цена · " + money(Number(baseService.price)) : "Цена занятия"}</p>
      </section>
    </aside>
  );
}

export function ClientCard({ client }: { client: Client }) {
  const [panel, setPanel] = useState<FinanceTab | null>(null);
  const [editingClient, setEditingClient] = useState(false);
  const [newLesson, setNewLesson] = useState(false);
  const [lessonSaved, setLessonSaved] = useState(false);
  const [tags, setTags] = useClientField(client, "tags");
  const [addingTag, setAddingTag] = useState(false);
  const [status, setStatus] = useClientField(client, "status");
  const tagButton = useRef<HTMLButtonElement>(null);
  const tagId = useId();
  const menuId = useId();

  function closeTagForm() {
    setAddingTag(false);
    requestAnimationFrame(() => tagButton.current?.focus());
  }

  return (
    <>
      <header className="client-header">
        <Link href="/clients" className="breadcrumb">
          <ChevronLeft size={14} aria-hidden="true" /> Клиенты
        </Link>
        <div className="client-heading">
          <div className="identity">
            <span className="client-avatar" aria-hidden="true">
              {client.name
                .split(" ")
                .map((n) => n[0])
                .slice(0, 2)
                .join("")}
            </span>
            <div className="grid gap-1.5">
              <h1>{client.name}</h1>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className={status === "active" ? "tag tag-green" : "tag"}>
                  {clientStatuses[status]}
                </span>
                {tags.map((tag) => (
                  <span className="tag" key={tag}>
                    {tag}
                  </span>
                ))}
                {tags.length < 10 && (
                  <button
                    type="button"
                    ref={tagButton}
                    className="icon-action"
                    aria-label="Добавить тег"
                    aria-expanded={addingTag}
                    onClick={() => setAddingTag(!addingTag)}
                  >
                    <Plus size={14} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className="client-actions mc-client-actions">
            <Link className="action action-secondary" href={"/messages?client=" + encodeURIComponent(client.id)}>
              <Send size={16} aria-hidden="true" /> Написать
            </Link>
            {status !== "archived" && (
              <button
                type="button"
                className="action action-secondary"
                onClick={() => {
                  setLessonSaved(false);
                  setNewLesson(true);
                }}
              >
                <Plus size={17} aria-hidden="true" /> Урок
              </button>
            )}
            <button
              type="button"
              className="action action-primary mc-client-primary"
              onClick={() => setPanel("Внести оплату")}
            >
              Внести оплату
            </button>
            <details className="context-menu">
              <summary
                className="action px-2.5"
                aria-label="Ещё"
                aria-controls={menuId}
              >
                <Ellipsis size={18} aria-hidden="true" />
              </summary>
              <div className="menu-popover" id={menuId}>
                <button
                  type="button"
                  onClick={(event) => {
                    const menu = event.currentTarget.closest("details");
                    menu?.removeAttribute("open");
                    menu?.querySelector("summary")?.focus();
                    setEditingClient(true);
                  }}
                >
                  Редактировать
                </button>
                <button
                  type="button"
                  onClick={(e) => {
                    const menu = e.currentTarget.closest("details");
                    menu?.removeAttribute("open");
                    menu?.querySelector("summary")?.focus();
                    setPanel("Продать пакет");
                  }}
                >
                  Продать пакет
                </button>
                {status !== "archived" && (
                  <button
                    type="button"
                    onClick={(event) => {
                      setStatus(status === "active" ? "paused" : "active");
                      const menu = event.currentTarget.closest("details");
                      menu?.removeAttribute("open");
                      menu?.querySelector("summary")?.focus();
                    }}
                  >
                    {status === "active"
                      ? "Поставить на паузу"
                      : "Вернуть с паузы"}
                  </button>
                )}
                <button
                  type="button"
                  onClick={(event) => {
                    setStatus(status === "archived" ? "active" : "archived");
                    const menu = event.currentTarget.closest("details");
                    menu?.removeAttribute("open");
                    menu?.querySelector("summary")?.focus();
                  }}
                >
                  {status === "archived" ? "Вернуть из архива" : "В архив"}
                </button>
              </div>
            </details>
          </div>
        </div>
        {addingTag && (
          <form
            className="inline-form"
            onSubmit={(event) => {
              event.preventDefault();
              const value = new FormData(event.currentTarget)
                .get("tag")
                ?.toString()
                .trim();
              if (
                value &&
                !tags.some((tag) => tag.toLowerCase() === value.toLowerCase())
              ) {
                setTags((current) => [...current, value]);
              }
              closeTagForm();
            }}
          >
            <label htmlFor={tagId} className="sr-only">
              Новый тег
            </label>
            <input
              id={tagId}
              className="text-field"
              name="tag"
              placeholder="Новый тег"
              maxLength={30}
              required
              ref={(input) => input?.focus()}
              onKeyDown={(event) => {
                if (event.key === "Escape") closeTagForm();
              }}
            />
            <button type="submit" className="action action-primary">
              Добавить
            </button>
          </form>
        )}
      </header>

      {lessonSaved && <p className="feedback" role="status">Занятие создано</p>}
      <Overview client={client} />

      <div className="client-content">
        <ClientHistory client={client} />
        <ClientDetails client={client} />
      </div>
      {newLesson && (
        <DemoLessonEditor date={TODAY} initialClient={client.id} close={() => setNewLesson(false)} saved={() => {
          setNewLesson(false);
          setLessonSaved(true);
        }} />
      )}
      {editingClient && (
        <DemoClientEditor client={client} close={() => setEditingClient(false)} />
      )}
      {panel && (
        <PaymentPanel
          client={client}
          initial={panel}
          close={() => setPanel(null)}
        />
      )}
    </>
  );
}
