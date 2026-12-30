"use client";
import { observeFields } from "./field-motion";

import { useId, useRef, useState } from "react";
import { CreditCard, ChevronDown, ChevronLeft, Ellipsis, Plus, Send } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useDemo, useClientField } from "./store";
import {
  packageOrder,
  balance,
  dateLabel,
  money,
  TODAY,
  shift,
  finalLesson,
  type Client,
  type TelegramTarget,
  newRecordId,
} from "./model";
import { Panel } from "./ui";
import { PaymentPanel, type FinanceTab } from "./payment-panel";
import { DemoLessonEditor } from "./demo-lesson-editor";
import { DemoClientEditor } from "./demo-client-editor";
import { clientContacts, printedContacts } from "./demo-client-contact";
import { TelegramInvitePanel, telegramConnected } from "./telegram-preview";
import { SeriesActions } from "./series-actions";
import { ManualMessage } from "./manual-message";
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
    .filter((p) => p.clientId === client.id && p.start <= TODAY && p.left > 0 && (!p.end || p.end >= TODAY))
    .sort(packageOrder);
  const pack = packs.find(p => (p.subject ?? client.subject) === client.subject) ?? packs[0];
  const lessons = records.lessons
    .filter((l) => l.clientId === client.id)
    .sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
  const next = lessons.find((l) => l.date >= TODAY && !finalLesson(l));
  const segments = pack ? Math.min(12, pack.count) : 0;
  const days = [
    ...new Set(lessons.filter(l => l.date >= TODAY && !finalLesson(l)).map((l) => dateLabel(l.date, { weekday: "short" }))),
  ];
  return (
    <section className="overview mc-client-summary" aria-label="Сводка">
      <article className="panel metric">
        <h2>Баланс</h2>
        <p className={"metric-value " + (sum < 0 ? "negative" : "")}>
          {sum < 0 && <><span className="wide-only">Долг </span><span className="phone-only">−</span></>}
          {money(Math.abs(sum))}
        </p>
        <p className="metric-caption">
          {sum < 0 ? "Ожидаем оплату" : sum > 0 ? "Аванс" : "Всё оплачено"}
        </p>
      </article>
      <article className="panel metric">
        <h2>{pack ? "Пакет «" + (pack.name ?? pack.count + " занятий") + "»" : "Пакет"}</h2>
        <p className={"metric-value" + (pack && (pack.left === 1 || (pack.end && pack.end <= shift(TODAY, 3))) ? " negative" : "")}>
          {pack ? pack.left : "—"}{" "}
          {pack && <small>из {pack.count}<span className="wide-only"> осталось</span></small>}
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
            ? (pack.end ? "до " + dateLabel(pack.end) : "Без срока") +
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
            ? <><span className={"tag " + (next.status === "Подтвердил" ? "student-confirmed" : "")}>{next.status}</span> {dateLabel(next.date)}</>
            : "Пока не запланировано"}
        </p>
      </article>
      <article className="panel metric">
        <h2>Расписание</h2>
        <p className="metric-value student-days">{days.join(", ") || "—"}</p>
        <p className="metric-caption">{client.subject}</p>
      </article>
    </section>
  );
}
function ClientContacts({ client }: { client: Client }) {
  const [invite, setInvite] = useState<TelegramTarget | null>(null);
  const [, setInvites] = useClientField(client, "telegramInvites");
  const [, setConnections] = useClientField(client, "telegramConnections");
  const contact = clientContacts(client);
  const person = contact.person;

  function telegramStatus(target: TelegramTarget, handle?: string) {
    if (telegramConnected(client, target)) return (
      <div className="mc-wrap telegram-linked">
        <span className="caption">Telegram подключён{handle && " (@" + handle + ")"}</span>
        <button className="mc-btn mc-btn-ghost mc-btn-sm wide-only" onClick={() =>
          setConnections((previous) => ({ ...previous, [target]: false }))
        }>Отключить</button>
        <details className="phone-only telegram-options">
          <summary className="tag tag-green">Telegram</summary>
          <button className="mc-btn mc-btn-ghost mc-btn-sm" onClick={() =>
          setConnections((previous) => ({ ...previous, [target]: false }))
        }>Отключить Telegram</button>
        </details>
      </div>
    );
    return (
      <div className="telegram-pending">
        <span className="caption">Telegram не подключён</span>
        <button className="mc-btn mc-btn-secondary" onClick={() => {
          const invitation = { token: newRecordId(), expires: Date.now() + 30 * 24 * 60 * 60 * 1000 };
          setInvites((previous) => ({ ...previous, [target]: invitation }));
          setInvite(target);
        }}><Send size={14}/> <span>Пригласить<span className="wide-only"> в Telegram</span></span></button>
      </div>
    );
  }

  return (
    <section className="panel detail-panel contact-panel">
        <h2>Контакты</h2>
        <div className="student-contact"><strong>{client.name.split(" ")[0]}</strong>
        <p className="caption contact-address">
          {printedContacts(contact) || client.contact ||
            (person ? "Связь через контактное лицо" : "Контакты пока не указаны")}
        </p>
        {telegramStatus("client", contact.telegram)}</div>
        {person && (
          <div className="contact-block border-t border-line pt-4">
            <p className="caption wide-only">Контактное лицо, {person.relation.toLowerCase()}</p>
            <p className="font-semibold">{person.name}<span className="phone-only">{person.relation.toLowerCase()}{person.pays ? ", платит" : ""}</span></p>
            {printedContacts(person) && <p className="caption contact-address">{printedContacts(person)}</p>}
            <p className="flex flex-wrap gap-2 wide-only">
              {person.pays && <span className="tag">Платит</span>}
              {person.receivesReminders && <span className="tag">Получает напоминания</span>}
            </p>
            {telegramStatus("person", person.telegram)}
          </div>
        )}
      {invite && <TelegramInvitePanel client={client} target={invite} close={() => setInvite(null)} />}
    </section>
  );
}



function ClientDetails({ client }: { client: Client }) {
  const { profile, change } = useDemo();
  const [pricing, setPricing] = useState(false);
  const [amount, setAmount] = useState("");
  const baseService = profile.services.find((service) => service.name === client.subject && !service.archived);
  function savePrice(custom:boolean) {
    const price = custom ? Number(amount) : Number(baseService?.price);
    if (!Number.isSafeInteger(price) || price < 0 || (custom && !amount.trim())) return;
    change(data=>({...data, clients:data.clients.map(c=>c.id === client.id ? {...c,price,individualPrice:custom} : c)}));
    setPricing(false);
  }
  const [about, setAbout] = useClientField(client, "about");
  const [editing, setEditing] = useState(false);
  const editButton = useRef<HTMLButtonElement>(null);

  function finishEditing(value?: string) {
    if (value !== undefined) setAbout(value.trim());
    setEditing(false);
    requestAnimationFrame(() => editButton.current?.focus());
  }

  return (
    <aside className="details-column" aria-label="Сведения о клиенте">
      <section ref={observeFields} className="panel detail-panel">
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
        <div className="row-between"><h2>Цена</h2>
          {baseService && <button className="text-button" onClick={()=>{setAmount(String(client.price));setPricing(true)}}>Изменить</button>}
        </div>
        {pricing && baseService && <Panel centered title="Цена для ученика" close={()=>setPricing(false)}>
          <div className="drawer-body">
            <p>{client.name}, {client.subject}</p>
            <label className="mc-field">Цена занятия, ₽
              <input className="mc-input" inputMode="numeric" value={amount} onChange={e=>{const n=e.target.value.replace(/\s/g,"");if(/^\d*$/.test(n)&&Number.isSafeInteger(+n))setAmount(n)}}/>
            </label>
            <p className="caption">Новая цена действует только для новых занятий.</p>
            <button type="button" className="text-button" onClick={()=>savePrice(false)}>Вернуть базовую цену {money(Number(baseService.price))}</button>
          </div>
          <footer className="drawer-footer lesson-decision">
            <button className="mc-btn mc-btn-ghost" onClick={()=>setPricing(false)}>Отмена</button>
            <button className="mc-btn mc-btn-primary" disabled={!amount} onClick={()=>savePrice(true)}>Сохранить</button>
          </footer>
        </Panel>}
        <p className="flex flex-wrap justify-between gap-x-3">
          {client.subject || "Нет индивидуальной услуги"} {client.subject && <strong>{money(client.price)}</strong>}
        </p>
        <p className="caption">{baseService?.price ? "Базовая цена " + money(Number(baseService.price)) : "Цена занятия"}</p>
      </section>
    </aside>
  );
}

export function ClientCard({ client }: { client: Client }) {
  const [decision, setDecision] = useState<{kind:"delete"} | {kind:"cancel";id:string}>();
  const [panel, setPanel] = useState<FinanceTab | null>(null);
  const router = useRouter();
  const [editingClient, setEditingClient] = useState(false);
  const [focusContact, setFocusContact] = useState(false);
  const contact = clientContacts(client);
  const missingContact = !printedContacts(contact) && !(contact.person && printedContacts(contact.person));
  const { records, change } = useDemo();
  const clientPacks = records.packages.filter((pack) => pack.clientId === client.id);
  const hasHistory = records.lessons.some((item) => item.clientId === client.id) ||
    records.payments.some((item) => item.clientId === client.id) || clientPacks.length > 0;
  const series = new Map<string, (typeof records.lessons)[number]>();
  for (const lesson of records.lessons.filter((item) => item.clientId === client.id && item.date >= TODAY)
    .sort((a, b) => a.date.localeCompare(b.date))) {
    if (lesson.seriesId && !lesson.detached && !series.has(lesson.seriesId)) series.set(lesson.seriesId, lesson);
  }
  const [writing, setWriting] = useState(false);
  const [newLesson, setNewLesson] = useState(false);
  const [lessonSaved, setLessonSaved] = useState(false);
  const [tags, setTags] = useClientField(client, "tags");
  const [addingTag, setAddingTag] = useState(false);
  const [status, setStatus] = useClientField(client, "status");
  const tagButton = useRef<HTMLButtonElement>(null);
  const lessonButton = useRef<HTMLButtonElement>(null);
  const tagId = useId();
  const menuId = useId();

  function closeTagForm() {
    setAddingTag(false);
    requestAnimationFrame(() => tagButton.current?.focus());
  }

  return (
    <>
      <header ref={observeFields} className="client-header">
        <Link href="/clients" className="breadcrumb">
          <ChevronLeft size={14} aria-hidden="true" /> Ученики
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
                    className="icon-action student-tag-toggle"
                    aria-label={addingTag ? "Закрыть добавление тега" : "Добавить тег"}
                    aria-controls={addingTag ? tagId + "-form" : undefined}
                    aria-expanded={addingTag}
                    onClick={() => addingTag ? closeTagForm() : setAddingTag(true)}
                  >
                    <Plus size={16} aria-hidden="true" />
                  </button>
                )}
              </div>
            </div>
          </div>
          <div className="client-actions mc-client-actions">
            <button className="action action-secondary" disabled={missingContact} title={missingContact ? "Добавьте Telegram или телефон" : undefined} onClick={() => setWriting(true)}>
              <Send size={16} aria-hidden="true" /> Написать
            </button>
            {status !== "archived" && (
              <button
                type="button"
                className="action action-secondary"
                ref={lessonButton}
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
              <span className="wide-only">Внести оплату</span><span className="phone-only"><CreditCard size={16}/> Оплата</span>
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
                <button disabled={!client.subject}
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
                <button type="button" disabled={hasHistory} title={hasHistory ? "Есть занятия или оплаты. Используйте архив." : undefined}
                  onClick={(event) => {
                    event.currentTarget.closest("details")?.removeAttribute("open");
                    if (!hasHistory) setDecision({kind:"delete"});
                  }}>Удалить карточку</button>
              </div>
            </details>
          </div>
        </div>
        {addingTag && (
          <form
            className="inline-form student-tag-form"
            id={tagId + "-form"}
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
            <button type="button" className="mc-btn mc-btn-secondary" onClick={closeTagForm}>Отмена</button>
          </form>
        )}
      </header>

      {missingContact && <div className="editor-section">
        <p>Добавьте Telegram или телефон для связи с учеником.</p>
        <button className="text-button" onClick={() => {
          setFocusContact(true);
          setEditingClient(true);
        }}>Добавить контакт</button>
      </div>}
      {lessonSaved && <p className="feedback" role="status">Занятие создано</p>}
      <Overview client={client} />
      {writing && <ManualMessage client={client} close={() => setWriting(false)} />}

      <div className="client-content mc-client-content">
        <ClientContacts client={client} />
        <ClientHistory client={client} />
        <div className="student-details">
        <ClientDetails client={client} />
      {[...series].map(([id, lesson]) => <SeriesActions key={id} lesson={lesson} />)}
      {clientPacks.length > 0 && <details className="panel mc-p0-card student-packs">
        <summary>
          <span>Все пакеты</span>
          <span className="tag">{clientPacks.length}</span>
          <ChevronDown size={18} aria-hidden="true" />
        </summary>
        {clientPacks.map((pack) => (
          <section className="editor-section" key={pack.id}>
            <strong>{pack.name ?? pack.count + " занятий"} · {pack.subject ?? client.subject}</strong>
            <p>{!pack.left ? "Использован" : pack.end && pack.end < TODAY ? "Истёк" : pack.start > TODAY ? "Ожидает начала" : "Активен"}, остаток {pack.left} из {pack.count} {pack.end ? "до " + dateLabel(pack.end) : "без срока"}</p>
            {pack.left === pack.count ? <button className="text-button negative" onClick={() => {
              setDecision({kind:"cancel",id:pack.id});
            }}>Отменить пакет</button> : <small>Отмена недоступна, использовано {pack.count - pack.left} из {pack.count} занятий</small>}
          </section>
        ))}
        <button className="text-button" onClick={() => setPanel("Продать пакет")}>Продать новый пакет</button>
      </details>}
        </div>
      </div>
      {newLesson && (
        <DemoLessonEditor date={TODAY} initialClient={client.id} opener={lessonButton} close={() => setNewLesson(false)} saved={() => {
          setNewLesson(false);
          setLessonSaved(true);
        }} />
      )}
      {editingClient && (
        <DemoClientEditor client={client} focusContact={focusContact} close={() => {
          setEditingClient(false);
          setFocusContact(false);
        }} />
      )}
      {decision && <Panel centered title={decision.kind==="delete"?"Удалить карточку?":"Отменить пакет?"} close={()=>setDecision(undefined)}>
        <div className="drawer-body">
          <p>{decision.kind==="delete" ? "Карточка «"+client.name+"» и её заметки будут удалены без возможности восстановления." :
            "Начисление за пакет будет снято. Полученная оплата останется на балансе ученика."}</p>
        </div>
        <footer className="drawer-footer lesson-decision">
          <button type="button" className="mc-btn mc-btn-secondary" onClick={()=>setDecision(undefined)}>Назад</button>
          <button type="button" className="mc-btn mc-btn-danger" onClick={()=>{
            setDecision(undefined);
            if(decision.kind==="cancel"){
              change(data=>({...data, packages:data.packages.filter(item=>item.id!==decision.id || item.left!==item.count)}));
            } else if(!hasHistory) {
              change(data=>({...data, clients:data.clients.filter(item=>item.id!==client.id)}));
              router.replace("/clients");
            }
          }}>{decision.kind==="delete"?"Удалить":"Отменить пакет"}</button>
        </footer>
      </Panel>}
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
