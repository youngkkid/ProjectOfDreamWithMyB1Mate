"use client";

import { useRef, useState } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { clientContacts } from "./demo-client-contact";
import { messageTemplates, renderTemplate, templateSample, type TemplateKey } from "./message-templates";
import { balance, money } from "./model";
import { Panel } from "./ui";
import { telegramConnected } from "./telegram-preview";
import { useDemo } from "./store";

export function MessagesPage() {
  const { records, profile, setProfile } = useDemo();
  const search = useSearchParams();
  const client = records.clients.find((entry) => entry.id === search.get("client"));
  const [key, setKey] = useState<TemplateKey>("reminder");
  const [draft, setDraft] = useState(profile.templates?.reminder ?? messageTemplates.reminder.text);
  const [notice, setNotice] = useState("");
  const [editorOpen, setEditorOpen] = useState(false);
  const [pending, setPending] = useState<TemplateKey | "back" | null>(null);
  const [group, setGroup] = useState<boolean | null>(null);
  const students = records.clients.filter(c=>c.status !== "archived");
  const connected = students.filter(c=>telegramConnected(c, "client") ||
    (clientContacts(c).person && telegramConnected(c, "person")));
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

  function navigate(next:TemplateKey | "back") {
    if(next!=="back" && next===key && editorOpen) return;
    if(draft!==saved) setPending(next);
    else switchTo(next);
  }
  function switchTo(next:TemplateKey | "back") {
    setPending(null);
    setNotice("");
    if(next!=="back"){
      setKey(next);
      setDraft(profile.templates?.[next] ?? messageTemplates[next].text);
      setEditorOpen(true);
      if(window.matchMedia("(max-width: 767px)").matches) requestAnimationFrame(()=>{
        window.scrollTo(0,0);
        editorHeading.current?.focus({preventScroll:true});
      });
      return;
    }
    setDraft(saved);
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
                templateOpener.current = event.currentTarget;
                navigate(id as TemplateKey);
              }}>
                <span><strong>{entry.label}</strong><small>{entry.description}</small></span>
                <ChevronRight className="uk-phone-only" size={16} aria-hidden="true" />
              </button>
            ))}
          </nav>
          <section className="panel mc-p0-card msg-bot">
            <h2>Telegram-бот</h2>
            <div className="msg-stats">
              {[true,false].map(flag=><button type="button" key={String(flag)} aria-expanded={group===flag} onClick={()=>setGroup(group===flag?null:flag)}>
                <span>{flag?"Подключён":"Не подключён"}</span>
                <strong>{flag?connected.length:students.length-connected.length}</strong><ChevronRight size={16} aria-hidden="true"/>
              </button>)}
            </div>
            {group!==null && <div className="msg-names">
              {students.filter(c=>connected.includes(c)===group).map(c=><Link key={c.id} href={"/clients/"+c.id}><span>{c.name}</span><ChevronRight size={16}/></Link>)}
              {(group?connected.length===0:students.length===connected.length)&&<small>Список пуст</small>}
            </div>}
            <label className="check"><input type="checkbox" className="mc-switch" role="switch" checked={profile.quietHours ?? true} onChange={(event) => setProfile({ quietHours: event.target.checked })} /> Тихие часы 22:00–09:00</label>
          </section>
        </div>
        <form className="panel mc-p0-card mc-template-editor" onSubmit={(event) => {
          event.preventDefault();
          if (invalid || !draft.trim() || draft.length > 1000) return;
          setProfile({ templates: { ...profile.templates, [key]: draft } });
          setNotice("Шаблон сохранён");
        }}>
          <div className="row-between template-heading">
            <div className="msg-title"><button type="button" aria-label="К шаблонам" className="mc-btn mc-btn-secondary mc-template-back" onClick={()=>navigate("back")}><ChevronLeft size={20} aria-hidden="true" /></button><div><h2 ref={editorHeading} tabIndex={-1}>{template.label}</h2><small>{template.description}</small></div></div>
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
      {pending && <Panel centered title="Закрыть без сохранения?" close={()=>setPending(null)}>
        <div className="drawer-body">Изменения в шаблоне будут потеряны.</div>
        <footer className="drawer-footer student-discard-actions">
          <button className="mc-btn mc-btn-secondary" onClick={()=>setPending(null)}>Продолжить редактирование</button>
          <button className="mc-btn mc-btn-danger" onClick={()=>switchTo(pending)}>Не сохранять</button>
        </footer>
      </Panel>}
    </section>
  );
}
