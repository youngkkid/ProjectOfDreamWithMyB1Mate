"use client";
import { observeFields } from "./field-motion";

import Link from "next/link";
import { useState, type FormEvent } from "react";
import { DigestPreview } from "./digest-preview";
import { useDemo } from "./store";
import { ChevronLeft } from "lucide-react";
import { PaymentFilter } from "./payment-filter";
import { Choice, Panel } from "./ui";

const professions = ["Репетитор", "Тренер", "Ментор", "Другое"];
const days = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const zones = ["Калининград, UTC+2", "Москва, UTC+3", "Самара, UTC+4", "Екатеринбург, UTC+5", "Новосибирск, UTC+7", "Владивосток, UTC+10"];
const suggestedTimes = ["07:00", "07:30", "08:00", "08:30", "09:00"];
const digestTimes = Array.from({ length: 48 }, (_, i) => String(Math.floor(i / 2)).padStart(2, "0") + (i % 2 ? ":30" : ":00"));

export function SettingsPage({ notifications }: { notifications: boolean }) {
  const { profile, setProfile } = useDemo();
  const [notice, setNotice] = useState("");
  const [profession, setProfession] = useState(profile.profession);
  const [hoursOpen, setHoursOpen] = useState(false);
  const [zone,setZone]=useState(profile.zone);
  const [hours, setHours] = useState(profile.hours);
  const [channel, setChannel] = useState(profile.channel || "Выкл");
  const [time, setTime] = useState(profile.digestTime ?? "08:00");
  const [connection, setConnection] = useState(false);
  const [telegram, setTelegram] = useState(profile.demoTelegramConnected ?? (profile.channel === "Telegram"));
  const [error, setError] = useState("");

  function profileSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const first = String(fields.get("first")).trim();
    const last = String(fields.get("last")).trim();
    const other = profession === "Другое" ? String(fields.get("other") ?? "").trim() : "";
    if (!first || !last || (profession === "Другое" && !other) ||
      hours.some((hour) => hour.active && (!hour.from || !hour.to || hour.from >= hour.to))) {
      setNotice("");
      setHoursOpen(true);
      setError("Проверьте имя, профессию и рабочие часы.");
      return;
    }
    setProfile({ first, last, profession, other, zone, hours });
    setError("");
    setNotice("Профиль сохранён");
  }

  return (
    <section className="mc-p0-stack settings-view">
      <Link className="settings-back" href="/profile"><ChevronLeft size={16}/>Профиль</Link>
      <header className="page-head"><div><h1>Настройки</h1><small>Профиль, уведомления и вход</small></div></header>
      <nav className="payments-tabs" aria-label="Настройки">
        <Link href="/settings/profile" aria-current={!notifications ? "page" : undefined}>Профиль</Link>
        <Link href="/settings/notifications" aria-current={notifications ? "page" : undefined}>Уведомления</Link>
      </nav>
      {notifications ? (
        <div className="notify-layout">
          <form className="panel mc-p0-card notify-form" onSubmit={(event) => {
            event.preventDefault();
            if (!digestTimes.includes(time) || (channel === "Telegram" && !telegram)) return;
            setProfile({ channel, digestTime: time });
            setNotice("Настройки уведомлений сохранены");
          }}>
            <div>
              <h2>Сводка дня</h2>
              <p className="caption">Каждое утро вы увидите занятия на день, кто должен и у кого заканчивается пакет</p>
            </div>
            <div className="mc-field">
              <span>Куда присылать</span>
              <Choice label="Куда присылать" options={["Telegram", "Почта", "Выключено"]}
                value={channel === "Email" || channel === "Почта" ? "Почта" : channel === "Telegram" ? "Telegram" : "Выключено"}
                disabledOptions={!telegram ? ["Telegram"] : undefined}
                onChange={(option) => setChannel(option === "Почта" ? "Email" : option === "Выключено" ? "Выкл" : option)} />
            </div>
            <div className="row-between bot-connection" data-connected={telegram}>
              <p>{telegram ? "Telegram подключён в демо" : "Telegram не подключён"}</p>
              {telegram ? <button type="button" className="mc-btn mc-btn-secondary" onClick={() => {
                setTelegram(false);
                setChannel(channel === "Telegram" ? "Email" : channel);
                setProfile({ channel: profile.channel === "Telegram" ? "Email" : profile.channel, demoTelegramConnected: false });
                setNotice("Telegram отключён в демо");
              }}>Отключить</button> : <button type="button" className="mc-btn mc-btn-secondary" onClick={() => setConnection(true)}>Подключить</button>}
            </div>
            <div className="mc-field">
              <span>Во сколько</span>
              <Choice label="Частое время сводки" options={suggestedTimes} value={time} onChange={setTime} />
              <details>
                <summary className="text-button">Другое время{!suggestedTimes.includes(time) ? " · " + time : ""}</summary>
                <PaymentFilter label="Время сводки" options={digestTimes.map(t=>[t,t])} value={time} onChange={setTime}/>
              </details>
            </div>
            <p className="caption">{profile.zone} · шаг 30 минут</p>
            <button className="mc-btn mc-btn-primary settings-save">Сохранить</button>
          </form>
          <div className="notify-preview"><DigestPreview first={profile.first} time={time} /></div>
          <section className="panel mc-p0-card notify-messages">
            <div className="row-between">
              <div><h2>Сообщения ученикам</h2><p className="caption">Напоминания, переносы и отмены занятий</p></div>
              <Link className="mc-btn mc-btn-secondary" href="/messages">Открыть</Link>
            </div>
          </section>
        </div>
      ) : (
        <div className="mc-p0-columns mc-p0-profile">
          <form ref={observeFields} className="panel mc-p0-card" onChange={()=>{setNotice("");setError("")}} onSubmit={profileSave}>
            <div><h2>Профиль</h2><p className="caption">Имя и профессию видят ученики в сообщениях</p></div>
            <div className="editor-grid">
              <label className="mc-field">Имя<input className="mc-input" name="first" required maxLength={60} defaultValue={profile.first} /></label>
              <label className="mc-field">Фамилия<input className="mc-input" name="last" required maxLength={60} defaultValue={profile.last} /></label>
            </div>
            <div className="mc-field job-options">Профессия<Choice label="Профессия" options={professions} value={profession} onChange={v=>{setProfession(v);setNotice("")}}/></div>
            {profession === "Другое" && <label data-field-reveal className="mc-field">Чем вы занимаетесь<input className="mc-input" name="other" required maxLength={60} defaultValue={profile.other} /></label>}
            <div className="editor-grid settings-contacts">
              <div className="mc-field">Часовой пояс<PaymentFilter label="Часовой пояс" options={[...new Set([profile.zone,...zones])].map(z=>[z,z])} value={zone} onChange={v=>{setZone(v);setNotice("")}}/></div>
              <label className="mc-field">Почта<input className="mc-input" readOnly placeholder="Не указана" value={profile.email} /><span className="caption">Почту для входа изменить нельзя</span></label>
            </div>
            <div className="row-between hours-heading"><h3>Рабочие часы</h3>
              <button type="button" className="text-button" aria-expanded={hoursOpen} aria-controls="working-hours" onClick={()=>setHoursOpen(!hoursOpen)}>{hoursOpen?"Свернуть":"Изменить"}</button>
            </div>
            {!hoursOpen && <div className="hours-week">
              {hours.map((hour,i)=><div key={days[i]} data-active={hour.active}><strong>{days[i]}</strong><span>{hour.active?[hour.from,hour.to].map(t=>t.replace(/:00$/,"")).join("–"):"вых."}</span></div>)}
            </div>}
            <div id="working-hours" hidden={!hoursOpen} data-field-reveal>
            {hours.map((hour, i) => (
              <div className="mc-p0-hours" key={days[i]}>
                <label className="check"><input type="checkbox" className="mc-switch" role="switch" checked={hour.active} onChange={(event) => setHours(hours.map((entry, j) => j === i ? { ...entry, active: event.target.checked } : entry))} /> {days[i]}</label>
                <input className="mc-input" type="time" aria-label={days[i] + " с"} disabled={!hour.active} defaultValue={hour.from} onInput={(event) => {
                  const value = event.currentTarget.value;
                  setHours((current) => current.map((entry, j) => j === i ? { ...entry, from: value } : entry));
                }} />
                <input className="mc-input" type="time" aria-label={days[i] + " до"} disabled={!hour.active} defaultValue={hour.to} onInput={(event) => {
                  const value = event.currentTarget.value;
                  setHours((current) => current.map((entry, j) => j === i ? { ...entry, to: value } : entry));
                }} />
              </div>
            ))}
            </div>
            {error && <p className="negative" role="alert">{error}</p>}
            <button className="mc-btn mc-btn-primary settings-save">Сохранить</button>
          </form>
          <div className="mc-p0-stack">
          <form className="panel mc-p0-card" onChange={()=>setNotice("")} onSubmit={event=>{
            event.preventDefault();
            const fields = new FormData(event.currentTarget);
            const lateHours = Number(fields.get("lateHours"));
            if(!Number.isInteger(lateHours)||lateHours<1||lateHours>72)return;
            setProfile({lateHours,chargeLate:fields.has("chargeLate"),chargeAbsent:fields.has("chargeAbsent")});
            setNotice("Правила списания сохранены");
          }}>
            <h2>Отмены и неявки</h2>
            <label className="mc-field">Порог поздней отмены, ч
              <input className="mc-input" type="number" min={1} max={72} required name="lateHours" defaultValue={profile.lateHours ?? 24}/>
              <small>От 1 до 72 часов до начала занятия</small>
            </label>
            <label className="check"><input type="checkbox" className="mc-switch" role="switch" name="chargeLate" defaultChecked={profile.chargeLate}/>Списывать при поздней отмене</label>
            <label className="check"><input type="checkbox" className="mc-switch" role="switch" name="chargeAbsent" defaultChecked={profile.chargeAbsent}/>Списывать при неявке</label>
            <p className="caption">Для всех услуг. При отметке занятия решение можно изменить.</p>
            <button className="mc-btn mc-btn-primary settings-save">Сохранить правила</button>
          </form>
          <section className="panel mc-p0-card">
            <h2>Вход</h2><p>По ссылке из письма</p>
            <div className="editor-section"><strong>Текущий браузер</strong><small>Эта демосессия</small></div>
            <p className="caption">Список устройств и выход из других сессий требуют серверной авторизации.</p>
            <Link className="mc-btn mc-btn-secondary" href="/profile">Открыть профиль</Link>
          </section>
          </div>
        </div>
      )}
      {notice && <p className="feedback" role="status">{notice}</p>}
      {connection && <Panel nonModal title="Подключить Telegram" close={() => setConnection(false)}>
        <div className="drawer-body"><p>В демо можно проверить состояние подключения. QR и доставка сводки требуют Telegram-бота.</p></div>
        <footer className="drawer-footer"><button className="mc-btn mc-btn-primary" onClick={() => {
          setTelegram(true);
          setChannel("Telegram");
          setProfile({ channel: "Telegram", demoTelegramConnected: true });
          setConnection(false);
          setNotice("Telegram подключён в демо");
        }}>Подключить в демо</button></footer>
      </Panel>}
    </section>
  );
}
