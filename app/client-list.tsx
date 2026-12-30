"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Search, ListFilter, Plus, Send, Phone, UserRound, Ellipsis, Users } from "lucide-react";
import {
  balance,
  dateLabel,
  finalLesson,
  money,
  TODAY,
  type Client,
} from "./model";
import { DemoClientEditor } from "./demo-client-editor";
import { clientContacts, primaryContactLabel, printedContacts } from "./demo-client-contact";
import { useDemo } from "./store";
import { PaymentPanel } from "./payment-panel";
import { Panel } from "./ui";

const statuses = [
  { id: "all", label: "Все" },
  { id: "active", label: "Активные" },
  { id: "archived", label: "Архив" },
] as const;
type Filters = { noContact: boolean; tags: string[] };
const normalize = (text: string) =>
  text.toLocaleLowerCase("ru").replaceAll("ё", "е").trim();
const numbers = (text: string) =>
  text.replace(/\D/g, "").replace(/^8(?=\d{10}$)/, "7");
const contactOf = primaryContactLabel;
function matchesQuery(client: Client, query: string) {
  if (!query) return true;
  const contact = clientContacts(client);
  const person = contact.person;
  if (/^[+\d ()-]+$/.test(query)) {
    const digits = numbers(query);
    return (
      digits.length >= 3 &&
      [contact.phone, person?.phone, client.contact].some((phone) =>
        Boolean(phone && numbers(phone).includes(digits)),
      )
    );
  }
  return normalize([
    client.name,
    printedContacts(contact),
    person?.name,
    person && printedContacts(person),
    client.contact,
  ].join(" ")).includes(query);
}
function filterClients(clients: Client[], filters: Filters) {
  return clients.filter(
    (client) =>
      (!filters.noContact || !contactOf(client)) &&
      (!filters.tags.length ||
        filters.tags.some((tag) => client.tags.includes(tag))),
  );
}
function emphasize(name: string, query: string) {
  const start = query ? normalize(name).indexOf(query) : -1;
  if (start < 0) return name;
  return (
    <>
      {name.slice(0, start)}
      <mark>{name.slice(start, start + query.length)}</mark>
      {name.slice(start + query.length)}
    </>
  );
}

export function ClientList() {
  const { records, change } = useDemo();
  const params = useSearchParams();
  const openFilters = useRef<HTMLButtonElement>(null);
  const [draft, setDraft] = useState<Filters | null>(null);
  const [quick, setQuick] = useState<{client:Client; action:"pay"|"edit"} | null>(null);
  useEffect(() => {
    if (!draft) return;
    function outside(e: PointerEvent) {
      if (!openFilters.current?.parentElement?.contains(e.target as Node)) setDraft(null);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [draft]);
  const [tagSearch, setTagSearch] = useState("");
  const query = params.get("q") ?? "";
  const term = normalize(query);
  const filters = {
    noContact: params.get("no_contact") === "1",
    tags: params.getAll("tag"),
  };
  const previousStatus =
    statuses.find((s) => s.id === params.get("status"))?.id ?? "active";
  const shownStatus = term ? "all" : previousStatus;
  const allTags = [...new Set(records.clients.flatMap((c) => c.tags))].sort(
    (a, b) => a.localeCompare(b, "ru", {numeric:true}),
  );
  const queryMatches = records.clients
    .filter((c) => matchesQuery(c, term))
    .sort((a, b) => a.name.localeCompare(b.name, "ru"));
  const matches = filterClients(queryMatches, filters);
  const active = matches.filter((c) => c.status !== "archived");
  const archived = matches.filter((c) => c.status === "archived");
  const visibleCount =
    shownStatus === "all"
      ? matches.length
      : shownStatus === "active"
        ? active.length
        : archived.length;
  const sections =
    shownStatus === "archived"
      ? [{ label: "", clients: archived }]
      : [
          { label: "", clients: active },
          {
            label: "В архиве · " + archived.length,
            clients: shownStatus === "all" ? archived : [],
          },
        ];
  const filterCount = Number(filters.noContact) + filters.tags.length;
  const canCreateFromSearch = queryMatches.length === 0 && /^\p{L}[\p{L}\p{M} .'’-]*$/u.test(query.trim()) && query.trim().length <= 80;
  const showEmptyAdd =
    visibleCount === 0 && !term && !filterCount && shownStatus !== "archived";

  function update(patch: Record<string, string | string[] | null>) {
    const url = new URL(window.location.href);
    for (const [key, value] of Object.entries(patch)) {
      url.searchParams.delete(key);
      for (const item of value === null
        ? []
        : Array.isArray(value)
          ? value
          : [value]) {
        if (item) url.searchParams.append(key, item);
      }
    }
    window.history.replaceState(null, "", url);
  }
  function closeFilters() {
    setDraft(null);
    openFilters.current?.focus();
  }
  return (
    <section className="client-list">
      <header className="page-head">
        <div>
          <h1>Ученики</h1>
          <small>
            {term ? "Найдено " + visibleCount : <>
              {records.clients.filter((client) => client.status !== "archived").length} активных
              <span className="paused-count">{" · "}{records.clients.filter((client) => client.status === "paused").length} на паузе</span>
              {" · "}{records.clients.filter((client) => client.status === "archived").length} в архиве
            </>}
          </small>
        </div>
        {!showEmptyAdd && (
          <button
            className="mc-btn mc-btn-primary"
            onClick={() => update({ new: "1" })}
          >
            <Plus size={16} /> Ученик
          </button>
        )}
      </header>
      <div className="client-list-tools">
        <label className="client-search">
          <Search size={17} aria-hidden="true" />
          <input
            type="search"
            className="mc-input"
            aria-label="Поиск учеников"
            placeholder="Имя, телефон, @ник"
            value={query}
            onChange={(e) => update({ q: e.target.value })}
          />
        </label>
        <div className="student-status-line">
        <div
          className="choices list-status"
          role="group"
          aria-label="Статус учеников"
        >
          {statuses.map((s) => (
            <button
              key={s.id}
              aria-pressed={shownStatus === s.id}
              disabled={!!term}
              onClick={() =>
                update({ status: s.id === "active" ? null : s.id })
              }
            >
              {s.label}
              {(s.id !== "all" || term) && <span>{s.id === "all" ? matches.length : s.id === "active" ? active.length : archived.length}</span>}
            </button>
          ))}
        </div>
      {filterCount > 0 && (
        <div className="chips" aria-label="Применённые фильтры">
          {filters.noContact && (
            <button onClick={() => update({ no_contact: null })}>
              Без контакта ×
            </button>
          )}
          {filters.tags.map((tag) => (
            <button
              key={tag}
              onClick={() =>
                update({ tag: filters.tags.filter((t) => t !== tag) })
              }
            >
              {tag} ×
            </button>
          ))}
          <button onClick={() => update({ no_contact: null, tag: null })}>
            Сбросить
          </button>
        </div>
      )}
        </div>
        <div className="client-filter">
          <button
            type="button"
            className="mc-btn mc-btn-secondary"
            ref={openFilters}
            aria-expanded={!!draft}
            onClick={() => {
              setTagSearch("");
              setDraft(draft ? null : filters);
            }}
          >
            <ListFilter size={16} />
            <span>Фильтры</span>
            {filterCount > 0 && <b>{filterCount}</b>}
          </button>
          {draft && (
            <form
              className="box client-filter-form"
              aria-label="Фильтры учеников"
              onKeyDown={(e) => {
                if (e.key === "Escape") closeFilters();
              }}
              onSubmit={(e) => {
                e.preventDefault();
                update({
                  no_contact: draft.noContact ? "1" : null,
                  tag: draft.tags,
                });
                closeFilters();
              }}
            >
              <label className="row-between">
                <b>Без контакта</b>
                <input
                  type="checkbox"
                  role="switch" className="mc-switch" checked={draft.noContact}
                  onChange={(e) =>
                    setDraft({ ...draft, noContact: e.target.checked })
                  }
                />
              </label>
              <fieldset>
                <legend>Теги · можно несколько</legend>
                <div className="client-search"><Search size={15} aria-hidden="true"/><input
                  type="search"
                  className="mc-input"
                  aria-label="Найти тег"
                  placeholder="Найти тег"
                  value={tagSearch}
                  onChange={(e) => setTagSearch(e.target.value)}
                /></div>
                <div className="filter-tags">
                  {allTags
                    .filter((tag) =>
                      normalize(tag).includes(normalize(tagSearch)),
                    )
                    .map((tag) => (
                      <label className="check" key={tag}>
                        <input
                          type="checkbox"
                          checked={draft.tags.includes(tag)}
                          onChange={(e) =>
                            setDraft({
                              ...draft,
                              tags: e.target.checked
                                ? [...draft.tags, tag]
                                : draft.tags.filter((v) => v !== tag),
                            })
                          }
                        />
                        {tag}
                        <small>
                          {
                            queryMatches.filter((c) => c.tags.includes(tag))
                              .length
                          }
                        </small>
                      </label>
                    ))}
                </div>
              </fieldset>
              <footer className="row-between">
                <button
                  type="button"
                  onClick={() => {
                    setDraft({ noContact: false, tags: [] });
                    setTagSearch("");
                  }}
                >
                  Сбросить
                </button>
                <button className="mc-btn mc-btn-dark" type="submit">
                  Показать{" "}
                  {
                    filterClients(
                      queryMatches.filter(
                        (c) =>
                          shownStatus === "all" ||
                          (shownStatus === "archived"
                            ? c.status === "archived"
                            : c.status !== "archived"),
                      ),
                      draft,
                    ).length
                  }
                </button>
              </footer>
            </form>
          )}
        </div>
      </div>
      <div className="box client-table">
        <div className="client-list-row client-table-heading">
          <span>Имя и контакт</span>
          <span>Теги</span>
          <span>Ближайшее занятие</span>
          <span>Баланс</span>
        </div>
        {sections
          .filter((group) => group.clients.length > 0)
          .map((group) => (
            <div key={group.label}>
              {group.label && (
                <h2 className="archive-divider">{group.label}</h2>
              )}
              {group.clients.map((client) => {
                const sum = balance(records, client.id),
                  details = clientContacts(client),
                  contact = details.telegram ? "@" + details.telegram : contactOf(client),
                  ContactIcon = details.telegram ? Send : details.phone ? Phone : UserRound;
                const next = records.lessons
                  .filter(
                    (l) =>
                      l.clientId === client.id &&
                      l.date >= TODAY &&
                      !finalLesson(l),
                  )
                  .sort((a, b) =>
                    (a.date + a.time).localeCompare(b.date + b.time),
                  )[0];
                return (
                  <div className="student-record" key={client.id}>
                  <Link
                    className="client-list-row"
                    data-status={client.status}
                    href={"/clients/" + client.id}
                  >
                    <div className="client-list-name">
                      <span className="avatar">
                        {client.name
                          .split(/\s+/)
                          .slice(0, 2)
                          .map((n) => n[0])
                          .join("")}
                      </span>
                      <div>
                        <b>{emphasize(client.name, term)}</b>
                        {client.status !== "active" && (
                          <span className="tag">
                            {client.status === "archived"
                              ? "В архиве"
                              : "Пауза"}
                          </span>
                        )}
                        <small>
                          {contact ? <ContactIcon size={12} aria-hidden="true" /> : <i />}
                          {emphasize(contact || "нет контакта", term)}
                        </small>
                      </div>
                    </div>
                    <span className="client-list-tags">
                      {client.tags.slice(0, 2).map((tag) => (
                        <span className="tag" key={tag}>
                          {tag}
                        </span>
                      ))}
                      {client.tags.length > 2 && (
                        <span className="tag">+{client.tags.length - 2}</span>
                      )}
                    </span>
                    <span className="client-list-next">
                      {next
                        ? (next.date === TODAY
                            ? "Сегодня"
                            : dateLabel(next.date, { weekday: "short" })) +
                          ", " +
                          next.time
                        : "—"}
                    </span>
                    <strong
                      className={
                        sum < 0 ? "negative" : sum > 0 ? "positive" : "muted"
                      }
                    >
                      {sum > 0 ? "+" : ""}
                      {money(sum)}
                    </strong>
                  </Link>
                  <details className="context-menu student-menu"
                    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) e.currentTarget.open = false; }}
                    onKeyDown={e => { if (e.key === "Escape") {
                      e.currentTarget.open = false;
                      e.currentTarget.querySelector("summary")?.focus();
                    } }}>
                    <summary aria-label={"Действия · " + client.name}><Ellipsis size={18}/></summary>
                    <div className="menu-popover" onClick={e => e.currentTarget.closest("details")?.removeAttribute("open")}>
                      <button onClick={() => setQuick({client,action:"pay"})}>Внести оплату</button>
                      <button onClick={() => setQuick({client,action:"edit"})}>Редактировать</button>
                    </div>
                  </details>
                  </div>
                );
              })}
            </div>
          ))}
        {visibleCount === 0 && (
          <div className="client-list-empty mc-empty-state">
            {showEmptyAdd ? <Users size={22} aria-hidden="true" /> : <Search size={22} aria-hidden="true" />}
            <h2>
              {term || filterCount
                ? "Никого не нашли"
                : shownStatus === "archived"
                  ? "В архиве никого нет"
                  : "Добавьте первого ученика"}
            </h2>
            {showEmptyAdd && <p>Расписание, оплаты и история появятся вокруг него.</p>}
            {term && <p>По запросу «{query.trim()}» нет совпадений с текущими фильтрами.</p>}
            {canCreateFromSearch && (
              <button className="mc-btn mc-btn-secondary" onClick={() => update({ new: "1" })}>
                Создать ученика «{query.trim()}»
              </button>
            )}
            {showEmptyAdd && (
              <button
                className="mc-btn mc-btn-primary"
                onClick={() => update({ new: "1" })}
              >
                Добавить ученика
              </button>
            )}
          </div>
        )}
      </div>
      {quick?.action === "pay" && <PaymentPanel client={quick.client} initial="Внести оплату" close={() => setQuick(null)} />}
      {quick?.action === "edit" && <DemoClientEditor client={quick.client} close={() => setQuick(null)} />}
      {params.get("new") === "1" && (
        <DemoClientEditor
          initialName={query}
          close={() => update({ new: null })}
        />
      )}
      {params.get("template") === "1" && (
        <Panel
          title="Приглашение в Telegram"
          close={() => update({ template: null })}
        >
          <div className="drawer-body">
            <p>
              Здравствуйте! Здесь можно будет получать напоминания и
              подтверждать занятия.
            </p>
            <p>Отправка приглашения доступна после подключения Telegram.</p>
          </div>
          <footer className="drawer-footer">
            <button
              className="mc-btn mc-btn-primary"
              onClick={() => {
                change((previous) => ({
                  ...previous,
                  demoInvitePrepared: true,
                }));
                update({ template: null });
              }}
            >
              Шаблон готов · демо
            </button>
            <Link className="mc-btn mc-btn-secondary" href="/home">
              На главную
            </Link>
          </footer>
        </Panel>
      )}
    </section>
  );
}
