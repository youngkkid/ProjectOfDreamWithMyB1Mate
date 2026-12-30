"use client";
import { observeFields } from "./field-motion";

import { useEffect, useRef, useState } from "react";
import {
  Box,
  CalendarDays,
  CreditCard,
  Ellipsis,
  Flag,
  StickyNote,
  FileText,
  UserRound,
} from "lucide-react";
import type { HistoryEntry } from "./client-demo";
import { clientHistory, newRecordId, type Client } from "./model";
import { PaymentFilter } from "./payment-filter";
import { useClientField, useDemo } from "./store";

const filters = [
  { id: "all", label: "Все" },
  { id: "lesson", label: "Занятия" },
  { id: "money", label: "Деньги" },
  { id: "note", label: "Заметки" },
] as const;

const icons = {
  client: UserRound,
  lesson: CalendarDays,
  payment: CreditCard,
  package: Box,
  note: StickyNote,
};

const demoDate = "17 декабря, четверг";
const pageSize = 5;

type RemovedNote = {
  entry: HistoryEntry;
  index: number;
  reminder?: Client["reminders"][number];
};

export function ClientHistory({ client }: { client: Client }) {
  const { records } = useDemo();
  const [entries, setEntries] = useClientField(client, "notes");
  const [reminders, setReminders] = useClientField(client, "reminders");
  const [filter, setFilter] = useState<(typeof filters)[number]["id"]>("all");
  const [expanded, setExpanded] = useState(false);
  const [composing, setComposing] = useState(false);
  const [draft, setDraft] = useState("");
  const [remind, setRemind] = useState(false);
  const [editing, setEditing] = useState<string | null>(null);
  const [removedNote, setRemovedNote] = useState<RemovedNote | null>(null);
  const composer = useRef<HTMLTextAreaElement>(null);
  const notesFilter = useRef<HTMLButtonElement>(null);

  const filtered = [...entries, ...clientHistory(records, client)]
    .sort((a, b) => (b.day ?? "").localeCompare(a.day ?? ""))
    .filter(
      ({ kind }) =>
        filter === "all" ||
        kind === filter ||
        (filter === "money" && (kind === "payment" || kind === "package")),
    );
  const visible = expanded ? filtered : filtered.slice(0, pageSize);
  const grouped = new Map<string, HistoryEntry[]>();
  for (const entry of visible) {
    const day = grouped.get(entry.date) ?? [];
    day.push(entry);
    grouped.set(entry.date, day);
  }

  useEffect(() => {
    if (!removedNote) return;
    const timeout = window.setTimeout(() => setRemovedNote(null), 5000);
    return () => window.clearTimeout(timeout);
  }, [removedNote]);

  function resetComposer() {
    setDraft("");
    setRemind(false);
    setEditing(null);
    setComposing(false);
  }

  function saveNote() {
    const body = draft.trim();
    if (!body) return;

    const id = editing ?? newRecordId();
    setEntries((current) =>
      editing
        ? current.map((entry) =>
            entry.id === editing
              ? { ...entry, body, status: remind ? undefined : entry.status }
              : entry,
          )
        : [
            {
              id,
              date: demoDate,
              day: "2026-12-17",
              kind: "note",
              title: "Заметка",
              body,
            },
            ...current,
          ],
    );
    setReminders((current) => {
      const remaining = current.filter((entry) => entry.id !== id);
      return remind ? [...remaining, { id, body }] : remaining;
    });
    setFilter("note");
    resetComposer();
    requestAnimationFrame(() => notesFilter.current?.focus());
  }

  function resolveReminder(reminder: Client["reminders"][number]) {
    setReminders((current) => current.filter(({ id }) => id !== reminder.id));
    setEntries((current) => {
      if (current.some(({ id }) => id === reminder.id)) {
        return current.map((entry) =>
          entry.id === reminder.id ? { ...entry, status: "Выполнено" } : entry,
        );
      }
      return [
        {
          ...reminder,
          date: demoDate,
          day: "2026-12-17",
          kind: "note",
          title: "Заметка",
          status: "Выполнено",
        },
        ...current,
      ];
    });
  }

  function editNote(entry: HistoryEntry) {
    setEditing(entry.id);
    setDraft(entry.body);
    setRemind(reminders.some(({ id }) => id === entry.id));
    setComposing(true);
    requestAnimationFrame(() => composer.current?.focus());
  }

  function removeNote(entry: HistoryEntry) {
    setRemovedNote({
      entry,
      index: entries.indexOf(entry),
      reminder: reminders.find(({ id }) => id === entry.id),
    });
    setEntries((current) => current.filter(({ id }) => id !== entry.id));
    setReminders((current) => current.filter(({ id }) => id !== entry.id));
    if (editing === entry.id) resetComposer();
  }

  function restoreNote() {
    if (!removedNote) return;
    const { entry, index, reminder } = removedNote;
    setEntries((current) => [
      ...current.slice(0, index),
      entry,
      ...current.slice(index),
    ]);
    if (reminder) setReminders((current) => [...current, reminder]);
    setRemovedNote(null);
  }

  return (
    <div className="activity-column">
      {reminders.map((reminder) => (
        <section
          key={reminder.id}
          className="reminder"
          aria-label="Перед следующим занятием"
        >
          <Flag
            size={16}
            className="shrink-0 text-[#795f1a]"
            aria-hidden="true"
          />
          <div className="min-w-0">
            <h2 className="font-semibold">Перед следующим занятием</h2>
            <p className="text-[0.8125rem] text-muted whitespace-pre-wrap wrap-anywhere">
              {reminder.body}
            </p>
          </div>
          <button
            type="button"
            className="action action-small reminder-action"
            onClick={() => resolveReminder(reminder)}
          >
            <span className="wide-only">Выполнено</span><span className="phone-only">Готово</span>
          </button>
        </section>
      ))}

      <section className="panel timeline" aria-labelledby="history-title">
        <header className="timeline-header">
          <h2 id="history-title">История</h2>
          <div className="history-mobile-filter">
            <PaymentFilter label="Фильтр истории" value={filter} options={filters.map(item => [item.id,item.label])}
              onChange={value => { setFilter(filters.find(f => f.id === value)?.id ?? "all"); setExpanded(false); }} />
          </div>
          <div className="filters" role="group" aria-label="Фильтр истории">
            {filters.map(({ id, label }) => (
              <button
                key={id}
                type="button"
                ref={id === "note" ? notesFilter : undefined}
                aria-pressed={filter === id}
                onClick={() => {
                  setFilter(id);
                  setExpanded(false);
                }}
              >
                {label}
              </button>
            ))}
          </div>
        </header>

        <form
          ref={observeFields} className="note-form"
          onSubmit={(event) => {
            event.preventDefault();
            saveNote();
          }}
        >
          <textarea
            ref={composer}
            aria-label={editing ? "Редактировать заметку" : "Новая заметка"}
            className="text-field"
            placeholder="Новая заметка о клиенте..."
            rows={composing ? 3 : 1}
            maxLength={2000}
            value={draft}
            onFocus={() => setComposing(true)}
            onChange={(event) => setDraft(event.currentTarget.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && (event.metaKey || event.ctrlKey)) {
                event.preventDefault();
                saveNote();
              } else if (event.key === "Escape") {
                resetComposer();
                event.currentTarget.blur();
              }
            }}
          />
          {composing && (
            <>
              <label className="flex items-start gap-2 text-[0.8125rem]">
                <input
                  type="checkbox"
                  className="uk-box mt-1"
                  checked={remind}
                  onChange={(event) => setRemind(event.currentTarget.checked)}
                />
                Напомнить перед следующим занятием
              </label>
              <div className="flex flex-wrap gap-2">
                <button
                  type="submit"
                  className="action action-primary action-small"
                  disabled={!draft.trim()}
                >
                  Сохранить
                </button>
                <button
                  type="button"
                  className="action action-small"
                  onClick={resetComposer}
                >
                  Отмена
                </button>
                {draft.length >= 1800 && (
                  <span className="self-center text-sm text-muted">
                    {draft.length} / 2000
                  </span>
                )}
              </div>
            </>
          )}
        </form>

        {removedNote && (
          <div className="flex flex-wrap items-center gap-2">
            <span role="status">Заметка удалена</span>
            <button
              type="button"
              className="action action-small action-secondary"
              onClick={restoreNote}
            >
              Вернуть
            </button>
          </div>
        )}
        {grouped.size === 0 && (
          filter === "all" ? (
            <div className="mc-empty-state">
              <FileText size={22} aria-hidden="true" />
              <h3>История пуста</h3>
              <p>Здесь будут занятия, оплаты и заметки по ученику.</p>
              <button className="mc-btn mc-btn-secondary" type="button" onClick={() => composer.current?.focus()}>
                Добавить заметку
              </button>
            </div>
          ) : (
            <p className="py-3 text-muted">
              {filter === "lesson" ? "Пока нет занятий" : filter === "money" ? "Пока нет оплат" : "Пока нет заметок"}
            </p>
          )
        )}
        {[...grouped].map(([date, items]) => (
          <section key={date} className="history-group">
            <h3>{date}</h3>
            <ul>
              {items.map((entry) => {
                const Icon = icons[entry.kind];
                const isNote = entry.kind === "note";
                const lineBreak = isNote ? entry.body.search(/[\r\n]/) : -1;
                const preview =
                  lineBreak < 0
                    ? entry.body
                    : entry.body.slice(0, lineBreak) + "…";
                return (
                  <li key={entry.id} className="history-entry">
                    <span className="entry-icon">
                      <Icon size={16} aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="font-semibold">{entry.title}</p><small className="phone-only">{date.split(",")[0]}</small>
                      <p
                        className={
                          isNote
                            ? "entry-body entry-note-preview"
                            : "entry-body"
                        }
                      >
                        {preview}
                      </p>
                    </div>
                    <div className="entry-result">
                      {entry.status && (
                        <span
                          className={
                            entry.status === "Отменено"
                              ? "tag tag-red"
                              : "tag tag-green"
                          }
                        >
                          {entry.status}
                        </span>
                      )}
                      {entry.detail && (
                        <span className="caption">{entry.detail}</span>
                      )}
                      {entry.amount && (
                        <span
                          className={
                            entry.kind === "payment" && entry.amount.startsWith("+")
                              ? "font-bold text-leaf"
                              : "font-bold"
                          }
                        >
                          {entry.amount}
                        </span>
                      )}
                      {entry.kind === "note" && (
                        <details className="context-menu">
                          <summary
                            className="icon-action size-8"
                            aria-label="Действия с заметкой"
                          >
                            <Ellipsis size={18} aria-hidden="true" />
                          </summary>
                          <div className="menu-popover">
                            <button
                              type="button"
                              onClick={(event) => {
                                event.currentTarget
                                  .closest("details")
                                  ?.removeAttribute("open");
                                editNote(entry);
                              }}
                            >
                              Изменить
                            </button>
                            <button
                              type="button"
                              onClick={() => removeNote(entry)}
                            >
                              Удалить
                            </button>
                          </div>
                        </details>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          </section>
        ))}
        {!expanded && filtered.length > pageSize && (
          <button
            type="button"
            className="action action-small self-start"
            onClick={() => setExpanded(true)}
          >
            Показать ещё
          </button>
        )}
      </section>
    </div>
  );
}
