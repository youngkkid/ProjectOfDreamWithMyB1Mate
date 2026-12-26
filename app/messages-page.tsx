"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { clientContacts } from "./demo-client-contact";
import { messageTemplates, renderTemplate, templateSample, type TemplateKey } from "./message-templates";
import { balance, money } from "./model";
import { useDemo } from "./store";

export function MessagesPage() {
  const { records, profile, setProfile } = useDemo();
  const search = useSearchParams();
  const client = records.clients.find((entry) => entry.id === search.get("client"));
  const [key, setKey] = useState<TemplateKey>("reminder");
  const [draft, setDraft] = useState(profile.templates?.reminder ?? messageTemplates.reminder.text);
  const [notice, setNotice] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const field = useRef<HTMLTextAreaElement>(null);
  const editorHeading = useRef<HTMLHeadingElement>(null);
  const templateOpener = useRef<HTMLButtonElement>(null);
  const template = messageTemplates[key];
  const allowed = Object.keys(templateSample).filter((name) => key === "invite" || name !== "ссылка");
  const unknown = [...new Set([...draft.matchAll(/\{([^{}]*)\}/g)]
    .map((entry) => entry[1]).filter((name) => !allowed.includes(name)))];
  const hasUnpairedBraces = /[{}]/.test(draft.replace(/\{[^{}]*\}/g, ""));
  const invalid = unknown.length > 0 || hasUnpairedBraces;
  const saved = profile.templates?.[key] ?? template.text;
  const person = client && clientContacts(client).person;
  const recipient = person?.receivesReminders ? person.name : client?.name;
  const preview = renderTemplate(draft, {
    ...templateSample,
    получатель: recipient ?? templateSample.получатель,
    ученик: client?.name ?? templateSample.ученик,
    услуга: client?.subject ?? templateSample.услуга,
    сумма: client ? money(Math.max(0, -balance(records, client.id))) : templateSample.сумма,
    преподаватель: [profile.first, profile.last].join(" "),
  });

  function insert(name: string) {
    const start = field.current?.selectionStart ?? draft.length;
    const end = field.current?.selectionEnd ?? start;
    const token = "{" + name + "}";
    const next = draft.slice(0, start) + token + draft.slice(end);
    if (next.length > 1000) return;
    setDraft(next);
    requestAnimationFrame(() => {
      field.current?.focus();
      field.current?.setSelectionRange(start + token.length, start + token.length);
    });
  }

  async function copyPreview() {
    try {
      await navigator.clipboard.writeText(preview);
      setNotice("Текст скопирован");
    } catch {
      setNotice("Не удалось скопировать. Выделите текст вручную.");
    }
  }

  function returnToTemplates() {
    setEditorOpen(false);
    requestAnimationFrame(() => templateOpener.current?.focus());
  }

  return (
    <section className="mc-p0-stack mc-template-page" data-editor-open={editorOpen}>
      <header className="page-head">
        <div>
          <Link className="text-button uk-phone-only template-profile-link" href="/profile">‹ Профиль</Link>
          <h1>Сообщения клиентам</h1><small>Что бот отправляет ученикам и родителям</small>
        </div>
      </header>
      <div className="mc-p0-columns">
        <div className="mc-p0-stack mc-template-list">
          <nav className="panel mc-p0-card template-navigation" aria-label="Шаблоны сообщений">
            {Object.entries(messageTemplates).map(([id, entry]) => (
              <button key={id} className="mc-row mc-p0-row-button" aria-pressed={id === key} onClick={(event) => {
                const templateKey = id as TemplateKey;
                setKey(templateKey);
                if (templateKey !== key) {
                  setDraft(profile.templates?.[templateKey] ?? entry.text);
                  setNotice("");
                }
                templateOpener.current = event.currentTarget;
                setEditorOpen(true);
                if (window.matchMedia("(max-width: 767px)").matches) {
                  requestAnimationFrame(() => {
                    window.scrollTo(0, 0);
                    editorHeading.current?.focus({ preventScroll: true });
                  });
                }
              }}>
                <span><strong>{entry.label}</strong><small>{entry.description}</small></span>
                <ChevronRight className="uk-phone-only" size={16} aria-hidden="true" />
              </button>
            ))}
          </nav>
          <section className="panel mc-p0-card">
            <h2>Доставка</h2>
            <p>Автоматическая отправка требует Telegram-бота.</p>
            <label className="check"><input type="checkbox" className="mc-switch" role="switch" checked={profile.quietHours ?? true} onChange={(event) => setProfile({ quietHours: event.target.checked })} /> Тихие часы 22:00–09:00</label>
          </section>
        </div>
        <form className="panel mc-p0-card mc-template-editor" onSubmit={(event) => {
          event.preventDefault();
          if (invalid || !draft.trim() || draft.length > 1000) return;
          setProfile({ templates: { ...profile.templates, [key]: draft } });
          setNotice("Шаблон сохранён");
        }}>
          <button type="button" className="mc-btn mc-btn-ghost mc-template-back" onClick={returnToTemplates}>
            <ChevronLeft size={16} aria-hidden="true" /> К шаблонам
          </button>
          <div className="row-between template-heading">
            <div><h2 ref={editorHeading} tabIndex={-1}>{template.label}</h2><small>{template.description}</small></div>
            <button type="button" className="mc-btn mc-btn-ghost" onClick={() => {
              setDraft(template.text);
              setNotice("");
            }}>Сбросить к стандартному</button>
          </div>
          <label className="mc-field">
            Текст
            <textarea ref={field} className={"mc-input mc-p0-message" + (invalid ? " is-error" : "")} aria-invalid={invalid} aria-describedby="template-validation" maxLength={1000} rows={5} value={draft} onChange={(event) => {
              setDraft(event.target.value);
              setNotice("");
            }} />
          </label>
          <p id="template-validation" className={invalid ? "negative" : "caption"}>
            {unknown.length > 0 && "Неизвестные переменные: " + unknown.map((name) => "{" + name + "}").join(", ") + ". "}
            {hasUnpairedBraces && "Проверьте фигурные скобки. "}
            {draft.length} / 1000
          </p>
          <p className="caption">Нажмите, чтобы вставить переменную</p>
          <div className="mc-wrap" aria-label="Переменные">
            {allowed.map((name) => <button type="button" className="mc-btn mc-btn-sm mc-btn-secondary" key={name} onClick={() => insert(name)}>{"{" + name + "}"}</button>)}
          </div>
          <figure className="mc-p0-stack template-preview">
            <figcaption className="caption">{recipient ? "Как увидит " + recipient : "Предпросмотр на примере"}</figcaption>
            <blockquote className="editor-section whitespace-pre-wrap">{preview}</blockquote>
          </figure>
          <div className="mc-wrap template-actions">
            <button className="mc-btn mc-btn-primary" disabled={invalid || !draft.trim() || draft === saved}>Сохранить</button>
            <button className="mc-btn mc-btn-secondary" type="button" disabled={invalid || !draft.trim()} onClick={() => void copyPreview()}>Скопировать текст</button>
          </div>
          {notice && <p role="status">{notice}</p>}
        </form>
      </div>
    </section>
  );
}
