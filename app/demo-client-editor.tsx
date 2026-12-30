"use client";
import { observeFields } from "./field-motion";

import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  clientContacts,
  contactMatches,
  normalizeClientText,
  normalizePhone,
  normalizeTelegram,
  primaryContactLabel,
} from "./demo-client-contact";
import { newClientForServices, type Service, type Client, type ClientContact } from "./model";
import { useDemo } from "./store";
import { PaymentFilter } from "./payment-filter";
import { Panel, usePaymentPanel } from "./ui";

function initialDraft(client: Client | undefined, initialName: string) {
  const contacts = client ? clientContacts(client) : {};
  const person = contacts.person;
  return {
    name: client?.name ?? initialName,
    telegram: contacts.telegram ?? "",
    phone: contacts.phone ?? "",
    throughPerson: Boolean(person),
    personName: person?.name ?? "",
    relation: person?.relation ?? "Мама",
    personTelegram: person?.telegram ?? "",
    personPhone: person?.phone ?? "",
    pays: person?.pays ?? true,
    receivesReminders: person?.receivesReminders ?? true,
    about: client?.about ?? "",
    tags: client?.tags ?? [],
  };
}

type Draft = ReturnType<typeof initialDraft>;
type ContactField = "telegram" | "phone" | "personTelegram" | "personPhone";
const contactParsers = {
  telegram: normalizeTelegram,
  phone: normalizePhone,
  personTelegram: normalizeTelegram,
  personPhone: normalizePhone,
};

function validate(draft: Draft) {
  const errors: Partial<Record<keyof Draft, string>> = {};
  if (!draft.name.trim() || draft.name.trim().length > 80)
    errors.name = "Введите имя длиной от 1 до 80 символов.";
  if (draft.throughPerson && !draft.personName.trim())
    errors.personName = "Укажите имя контактного лица.";
  for (const field of Object.keys(contactParsers) as ContactField[]) {
    if (field.startsWith("person") && !draft.throughPerson) continue;
    if (draft[field].trim() && !contactParsers[field](draft[field]))
      errors[field] = contactParsers[field] === normalizePhone
        ? "Введите российский номер или международный номер с +."
        : "Введите ник Telegram из 5–32 латинских букв, цифр или знаков подчёркивания.";
  }
  return errors;
}

function primary(draft: Draft): ClientContact {
  return {
    phone: normalizePhone(draft.phone),
    telegram: normalizeTelegram(draft.telegram),
  };
}

function secondary(draft: Draft): ClientContact {
  return draft.throughPerson
    ? {
        phone: normalizePhone(draft.personPhone),
        telegram: normalizeTelegram(draft.personTelegram),
      }
    : {};
}

export function DemoClientEditor({
  client,
  initialName = "",
  initialService,
  close,
  onSaved,
  nested = false,
  focusContact = false,
}: {
  client?: Client;
  initialName?: string;
  initialService?: Service;
  close: () => void;
  onSaved?: (client: Client) => void;
  nested?: boolean;
  focusContact?: boolean;
}) {
  const { records, profile, change } = useDemo();
  const router = useRouter();
  const id = useId();
  const telegramInput = useRef<HTMLInputElement>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const submitted = useRef(false);
  const [initial, setInitial] = useState(() => initialDraft(client, initialName));
  const [draft, setDraft] = useState(initial);
  const [checked, setChecked] = useState(initial);
  const [attempted, setAttempted] = useState(false);
  const [approved, setApproved] = useState("");
  const [discard, setDiscard] = useState<{ href?: string } | null>(null);
  const [added, setAdded] = useState<Client>();
  const [tag, setTag] = useState("");
  const pupil = profile.profession === "Репетитор";
  const title = client ? "Редактировать карточку" : pupil ? "Новый ученик" : "Новый клиент";
  const others = records.clients.filter((record) => record.id !== client?.id);
  const knownTags = [...new Map(
    records.clients.flatMap((record) => record.tags)
      .map((value) => [normalizeClientText(value), value]),
  ).values()];
  const direct = primary(draft);
  const directMatches = others.filter((record) => contactMatches(direct, clientContacts(record)));
  const duplicateKey = JSON.stringify([direct, directMatches.map((record) => record.id)]);
  const blocked = directMatches.length > 0 && approved !== duplicateKey;
  const checkedContact = primary(checked);
  const matches = others.filter((record) => contactMatches(checkedContact, clientContacts(record)));
  const checkedKey = JSON.stringify([checkedContact, matches.map((record) => record.id)]);
  const familyMatches = others.filter((record) => {
    const contact = clientContacts(record);
    return (
      contactMatches(secondary(checked), contact) ||
      Boolean(contact.person && (
        contactMatches(primary(checked), contact.person) ||
        contactMatches(secondary(checked), contact.person)
      ))
    );
  });
  const nameMatches = checked.name.trim()
    ? others.filter((record) => normalizeClientText(checked.name) === normalizeClientText(record.name)).slice(0, 3)
    : [];
  const errors = attempted ? validate(draft) : {};
  const dirty = Boolean(tag.trim()) || JSON.stringify(draft) !== JSON.stringify(initial);

  useEffect(() => {
    const timer = window.setTimeout(() => setChecked(draft), 300);
    return () => window.clearTimeout(timer);
  }, [draft]);

  function update<K extends keyof Draft>(field: K, value: Draft[K]) {
    setDraft((current) => ({ ...current, [field]: value }));
    if (field === "telegram" || field === "phone") setApproved("");
  }

  const destination = useRef<string | undefined>(undefined);
  const drawer = usePaymentPanel(() => {
    close();
    if (destination.current) router.push(destination.current);
  });
  function leave(href?: string) {
    destination.current = href;
    setDiscard(null);
    drawer.close();
  }

  function requestLeave(href?: string) {
    if (dirty) setDiscard({ href });
    else leave(href);
  }

  function appendTag() {
    const value = tag.trim();
    if (!value) return draft.tags;
    const normalized = normalizeClientText(value);
    if (draft.tags.length >= 10 || draft.tags.some((item) => normalizeClientText(item) === normalized))
      return draft.tags;
    return [...draft.tags, knownTags.find((item) => normalizeClientText(item) === normalized) ?? value];
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitted.current || blocked) return;
    const issues = validate(draft);
    const firstField = Object.keys(issues)[0];
    if (firstField) {
      setAttempted(true);
      event.currentTarget.querySelector<HTMLElement>('[name="' + firstField + '"]')?.focus();
      return;
    }
    submitted.current = true;
    const name = draft.name.trim();
    const person = draft.throughPerson ? {
      ...secondary(draft),
      name: draft.personName.trim(),
      relation: draft.relation,
      pays: draft.pays,
      receivesReminders: draft.receivesReminders,
    } : undefined;
    const originalContact = client ? clientContacts(client) : undefined;
    const changedClient = originalContact?.telegram !== direct.telegram || originalContact?.phone !== direct.phone;
    const changedPerson = originalContact?.person?.telegram !== person?.telegram ||
      originalContact?.person?.phone !== person?.phone || Boolean(originalContact?.person) !== Boolean(person);
    const saved = {
      ...(client ?? newClientForServices(name, profile.services, initialService)),
      name,
      about: draft.about.trim(),
      tags: appendTag(),
      contact: !direct.phone && !direct.telegram && !initial.phone && !initial.telegram
        ? client?.contact
        : undefined,
      contactDetails: { ...direct, person },
      telegramInvites: client ? {
        client: changedClient ? undefined : client.telegramInvites?.client,
        person: changedPerson ? undefined : client.telegramInvites?.person,
      } : undefined,
      telegramConnections: client ? {
        client: changedClient ? false : client.telegramConnections?.client,
        person: changedPerson ? false : client.telegramConnections?.person,
      } : undefined,
    };
    change((current) => ({
      ...current,
      clients: client
        ? current.clients.map((record) => record.id === saved.id ? saved : record)
        : [...current.clients, saved],
    }));
    const action = (event.nativeEvent as SubmitEvent).submitter?.getAttribute("value");
    if (!client && action === "more") {
      const empty = initialDraft(undefined, "");
      setInitial(empty);
      setDraft(empty);
      setChecked(empty);
      setAdded(saved);
      setAttempted(false);
      setApproved("");
      setTag("");
      requestAnimationFrame(() => {
        nameInput.current?.focus();
        submitted.current = false;
      });
    } else {
      onSaved?.(saved);
      leave();
    }
  }

  function input(
    field: "name" | "personName" | ContactField,
    label: string,
    placeholder?: string,
  ) {
    const phone = field === "phone" || field === "personPhone";
    return (
      <label>
        <span id={id + "-label-" + field}>{label}</span>
        <input
          aria-labelledby={id + "-label-" + field}
          ref={field === "name" ? nameInput : field === "telegram" ? telegramInput : undefined}
          name={field}
          type={phone ? "tel" : "text"}
          value={draft[field]}
          maxLength={field === "name" || field === "personName" ? 80 : 64}
          placeholder={placeholder}
          onChange={(e) => update(field, e.target.value)}
          aria-invalid={errors[field] ? true : undefined}
          aria-describedby={errors[field] ? id + field : undefined}
          required={field === "name" || field === "personName"}
        />
        {errors[field] && <small id={id + field} role="alert">{errors[field]}</small>}
      </label>
    );
  }

  function matchRow(record: Client, prefix: string) {
    return (
      <div className="mc-hint editor-match" key={record.id}>
        <span>
          {prefix} <strong>{record.name}</strong>
          {record.status === "archived" && " · в архиве"}
          {primaryContactLabel(record) && <small>{primaryContactLabel(record)}</small>}
        </span>
        <button className="mc-btn mc-btn-sm mc-btn-ghost" type="button" onClick={() => requestLeave("/clients/" + record.id)}>
          Открыть
        </button>
      </div>
    );
  }

  return (
    <>
      <Panel panelRef={drawer.panelRef} title={title} initialFocus={focusContact ? telegramInput : nameInput} close={() => requestLeave()}>
        <form className="drawer-layout" onSubmit={save} noValidate>
          <div ref={observeFields} className="drawer-body editor-form student-editor">
            {added && (
              <p className="feedback" role="status">
                {added.name} · карточка создана.{" "}
                <Link href={"/clients/" + added.id}>Открыть</Link>
              </p>
            )}
            {input("name", "Имя")}
            {nameMatches.filter((record) => !matches.includes(record)).map((record) => matchRow(record, "Уже есть:"))}
            <div className="editor-grid">
              {input("telegram", "Telegram", "@ник или ссылка")}
              {input("phone", "Телефон", "+7")}
            </div>
            {!draft.telegram && !draft.phone && !draft.throughPerson && (
              <small>Без Telegram или телефона не будет сообщений по шаблонам.</small>
            )}
            {matches.map((record) => matchRow(record, "Совпадающий контакт:"))}
            {matches.length > 0 && (
              blocked ? (
                <button className="mc-btn mc-btn-secondary" type="button" disabled={checkedKey !== duplicateKey} onClick={() => setApproved(checkedKey)}>
                  Всё равно {client ? "сохранить" : "создать"}
                </button>
              ) : approved === checkedKey ? (
                <small role="status">Совпадение подтверждено.</small>
              ) : null
            )}
            <div className="editor-section">
              <label className="check editor-toggle">
                <span>
                  <strong>Связь через другого человека</strong>
                  <small>Родитель или тот, кто платит</small>
                </span>
                <input type="checkbox" className="mc-switch" role="switch" checked={draft.throughPerson} onChange={(e) => update("throughPerson", e.target.checked)} />
              </label>
              {draft.throughPerson && (
                <>
                  <div className="editor-grid">
                    {input("personName", "Имя контакта")}
                    <div className="student-picker">
                      <span className="mc-label">Кем приходится</span>
                      <PaymentFilter label="Кем приходится" value={draft.relation}
                        options={["Мама","Папа","Другое"].map(v => [v,v])}
                        onChange={v => update("relation",v)} />
                    </div>
                  </div>
                  <div className="editor-grid">
                    {input("personTelegram", "Telegram контакта", "@ник или ссылка")}
                    {input("personPhone", "Телефон контакта", "+7")}
                  </div>
                  <div className="editor-flags">
                    <label className="check">
                      <input type="checkbox" checked={draft.pays} onChange={(e) => update("pays", e.target.checked)} /> Платит
                    </label>
                    <label className="check">
                      <input type="checkbox" checked={draft.receivesReminders} onChange={(e) => update("receivesReminders", e.target.checked)} /> Получает напоминания
                    </label>
                  </div>
                </>
              )}
            </div>
            {familyMatches.map((record) => (
              <p className="mc-hint" role="status" key={record.id}>
                Этот контакт уже указан у <strong>{record.name}</strong>
                {record.status === "archived" && " (в архиве)"}. Если это одна семья — всё в порядке.
              </p>
            ))}
            <label>
              Заметка
              <textarea value={draft.about} maxLength={2000} placeholder="Цель, особенности, как удобнее заниматься" onChange={(e) => update("about", e.target.value)} />
            </label>
            <div className="editor-flags">
              {draft.tags.map((value) => (
                <button key={value} type="button" className="tag" aria-label={"Убрать тег " + value} onClick={() => update("tags", draft.tags.filter((item) => item !== value))}>
                  {value} ×
                </button>
              ))}
            </div>
            {draft.tags.length < 10 && (
              <div className="editor-tag-input">
                <label>
                  Тег
                  <input list={id + "-tags"} value={tag} maxLength={30} onChange={(e) => setTag(e.target.value)} onKeyDown={(e) => {
                    if (e.key !== "Enter" || !tag.trim()) return;
                    e.preventDefault();
                    update("tags", appendTag());
                    setTag("");
                  }} />
                  <datalist id={id + "-tags"}>{knownTags.map((value) => <option key={value} value={value} />)}</datalist>
                </label>
                <button className="mc-btn mc-btn-secondary" type="button" disabled={!tag.trim()} onClick={() => {
                  update("tags", appendTag());
                  setTag("");
                }}>
                  Добавить тег
                </button>
              </div>
            )}
          </div>
          <footer className="drawer-footer editor-footer">
            <button type="submit" value="save" className="mc-btn mc-btn-primary" disabled={blocked}>Сохранить</button>
            {!client && !nested && <button type="submit" value="more" className="mc-btn mc-btn-secondary" disabled={blocked}>Ещё одного</button>}
          </footer>
        </form>
      </Panel>
      {discard && (
        <Panel centered title="Закрыть без сохранения?" close={() => setDiscard(null)}>
          <div className="drawer-body">Изменения в карточке будут потеряны.</div>
          <footer className="drawer-footer student-discard-actions">
            <button className="mc-btn mc-btn-secondary" onClick={() => setDiscard(null)}>Продолжить редактирование</button>
            <button className="mc-btn mc-btn-danger" onClick={() => leave(discard.href)}>Не сохранять</button>
          </footer>
        </Panel>
      )}
    </>
  );
}
