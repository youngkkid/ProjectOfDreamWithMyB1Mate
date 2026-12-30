"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail, Clock3, Lock, Info, Send, ArrowLeft } from "lucide-react";
import { useDemo } from "./store";
import { Brand, Panel } from "./ui";
import { t } from "./typography";
import { steps } from "./routes";

const professions = ["Репетитор", "Тренер", "Ментор", "Другое"];
const volumes = ["до 10", "10–30", "больше 30"];
function Preview() {
  return (
    <aside className="uk-auth-hero">
      <Brand tone="dark" />
      <h2 className="uk-auth-slogan">
        {t("Ученики, расписание и оплаты —")} <em>{t("в одном окне")}</em>
      </h2>
      <p className="uk-auth-intro">{t("Для репетиторов, тренеров и менторов, у которых клиенты приходят каждую неделю.")}</p>
      <div className="uk-auth-art" aria-hidden="true">
        <div className="uk-art-money">
          <small>Получено в декабре</small>
          <strong>48 000 ₽</strong>
          <span>+12% к ноябрю</span>
        </div>
        <div className="uk-art-day">
          <div className="uk-art-day-head">
            <b>Сегодня</b>
            <small>4 занятия</small>
          </div>
          {[
            ["10:00", "Маша Ковалёва", "Прошло", "success"],
            ["12:30", "Илья Петров", "Не отмечен", "warning"],
            ["15:00", "Соня Орлова", "Подтвердила", "info"],
          ].map(([time, name, state, tone]) => (
            <div className="uk-art-row" key={time}>
              <time>{time}</time>
              <b>{name}</b>
              <span className={"mc-badge mc-badge-" + tone}>{state}</span>
            </div>
          ))}
        </div>
        <div className="uk-art-msg">
          <div className="uk-art-msg-head">
            <span className="uk-tg-dot">
              <Send size={11} />
            </span>
            <b>Напоминание</b>
            <small>09:00</small>
          </div>
          Завтра в 15:00 — английский с Анной. Придёте?
          <div className="uk-art-answers">
            <span>Буду</span>
            <span>Не смогу</span>
          </div>
        </div>
      </div>
      <small className="uk-auth-beta">{t("Закрытая бета · вход по приглашениям")}</small>
    </aside>
  );
}
export function Auth({ path }: { path: string }) {
  const { profile, records, setProfile, change } = useDemo(),
    router = useRouter(),
    token = useSearchParams().get("demo");
  const [now, setNow] = useState(Date.now),
    [notice, setNotice] = useState(""),
    [profession, setProfession] = useState(""),
    [volume, setVolume] = useState("");
  const [info,setInfo]=useState("");
  const sent = path === "/login/sent",
    invite = path === "/invite/demo",
    expired = path === "/invite/expired",
    verify = path === "/auth/verify",
    beta = path === "/beta",
    betaSent = path === "/beta/sent";
  const wait = Math.max(
    0,
    Math.min(60, 60 - Math.floor((now - profile.sentAt) / 1000)),
  );
  const stale =
    token !== String(profile.sentAt) ||
    !profile.sentAt ||
    now - profile.sentAt >= 900000;
  useEffect(() => {
    if (!sent && !verify) return;
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, [sent, verify]);
  function send() {
    const time = Date.now();
    setProfile({ sentAt: time });
    setNow(time);
    setNotice("Демоссылка обновлена");
  }
  function enter() {
    setProfile({ signed: true, sentAt: 0 });
    router.replace(profile.complete ? "/home" : steps[profile.step]);
  }
  const timer =
    wait > 0
      ? " · " + Math.floor(wait / 60) + ":" + String(wait % 60).padStart(2, "0")
      : "";
  const centered = sent || expired || verify || betaSent;
  return (
    <div className="uk-auth">
      <Preview />
      <main className="uk-auth-main">
        <div className="uk-auth-top">
          {path === "/login" && (
            <span>
              Нет приглашения? <Link href="/beta">Хочу в бету</Link>
            </span>
          )}
          {beta && (
            <Link className="uk-back" href="/login">
              <ArrowLeft size={16} aria-hidden="true" /> Ко входу
            </Link>
          )}
        </div>
        <div className="uk-auth-body">
          <div
            className={"uk-auth-form uk-enter" + (centered ? " is-centered" : "")}
            key={path}
          >
            {path === "/login" && (
              <>
                <div>
                  <h1 className="uk-title">{t("Вход")}</h1>
                  <p className="uk-lead">{t("Пришлём ссылку на почту — пароль не нужен.")}</p>
                </div>
                <form
                  className="uk-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const email = String(
                      new FormData(e.currentTarget).get("email"),
                    ).trim();
                    setProfile({ email, sentAt: Date.now() });
                    router.push("/login/sent");
                  }}
                >
                  <label className="uk-field">
                    <span>Почта</span>
                    <input
                      className="mc-input"
                      type="email"
                      name="email"
                      required
                      defaultValue={profile.email}
                      placeholder="name@mail.ru"
                      autoComplete="email"
                    />
                  </label>
                  <button className="mc-btn mc-btn-primary uk-btn-lg">
                    Получить ссылку
                  </button>
                </form>
                <p className="uk-phone-only uk-note">
                  Нет приглашения? <Link href="/beta">Хочу в бету</Link>
                </p>
                <p className="uk-demo-links">
                  Демо: <Link href="/invite/demo">приглашение</Link> ·{" "}
                  <Link href="/invite/expired">устаревшее приглашение</Link>
                </p>
              </>
            )}
            {sent && (
              <div className="uk-sent-content">
                <span className="uk-state-icon is-soft">
                  <Mail size={28} aria-hidden="true" />
                </span>
                <div>
                  <h1 className="uk-title">{t("Проверьте почту")}</h1>
                  <p className="uk-lead">
                    {"Отправили ссылку на\u00a0"}
                    <b>{profile.email || "указанную почту"}</b>.
                    <span className="uk-sent-expiry-desktop"> {t("Она действует 15 минут.")}</span>
                  </p>
                </div>
                <div className="uk-callout uk-sent-expiry-mobile">
                  <Info size={16} aria-hidden="true" />
                  Ссылка действует 15 минут
                </div>
                <div className="uk-stack-8">
                  <a className="mc-btn mc-btn-primary uk-btn-lg uk-sent-open-mail" href="mailto:">
                    Открыть почту
                  </a>
                  <button
                    className="mc-btn mc-btn-secondary uk-btn-lg"
                    disabled={wait > 0}
                    onClick={send}
                  >
                    Отправить ещё раз{timer}
                  </button>
                  <Link className="uk-link" href="/login">
                    Изменить почту
                  </Link>
                </div>
                <p className="uk-callout" role="status">
                  <Info size={16} aria-hidden="true" />
                  {notice || t("Не пришло за пару минут? Загляните в «Спам».")}
                </p>
                <Link
                  className="uk-demo-links"
                  href={"/auth/verify?demo=" + profile.sentAt}
                >
                  Демо: открыть ссылку из письма
                </Link>
              </div>
            )}
            {verify && (
              <>
                <span className={"uk-state-icon" + (stale ? "" : " is-accent")}>
                  <Mail size={28} aria-hidden="true" />
                </span>
                <div>
                  <h1 className="uk-title">{stale ? "Ссылка устарела" : "Вход по ссылке"}</h1>
                  <p className="uk-lead">{profile.email}</p>
                </div>
                {stale ? (
                  <Link className="mc-btn mc-btn-primary uk-btn-lg uk-full" href="/login">
                    Получить новую ссылку
                  </Link>
                ) : (
                  <button className="mc-btn mc-btn-primary uk-btn-lg uk-full" onClick={enter}>
                    Войти
                  </button>
                )}
              </>
            )}
            {invite && !profile.acceptedInvite && (
              <>
                <div>
                  <h1 className="uk-title">Привет, {profile.first || "Анна"}!</h1>
                  <p className="uk-lead">{t("Вас пригласили в бету. Проверьте данные — и начнём.")}</p>
                </div>
                <form
                  className="uk-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const f = new FormData(e.currentTarget);
                    const first = String(f.get("first")).trim(),
                      last = String(f.get("last")).trim();
                    if (!first || !last) return;
                    const offset=-new Date().getTimezoneOffset();
                    const zone=Intl.DateTimeFormat().resolvedOptions().timeZone;
                    const city=zone==="Europe/Moscow"?"Москва":zone.split("/").pop()?.replaceAll("_"," ");
                    const utc=(offset>=0?"+":"−")+Math.floor(Math.abs(offset)/60)+(offset%60?":"+String(Math.abs(offset)%60).padStart(2,"0"):"");
                    setProfile({
                      signed: true, zone:city+", UTC"+utc,
                      first,
                      last,
                      email: "anna.smirnova@example.com",
                      acceptedInvite: true,
                      sentAt: 0,
                      step: 0,
                    });
                    router.push(steps[0]);
                  }}
                >
                  <div className="uk-pair">
                    <label className="uk-field">
                      <span>Имя</span>
                      <input
                        className="mc-input"
                        name="first" maxLength={60}
                        defaultValue={profile.first}
                        required
                        pattern={".*\\S.*"}
                      />
                    </label>
                    <label className="uk-field">
                      <span>Фамилия</span>
                      <input
                        className="mc-input"
                        name="last" maxLength={60}
                        defaultValue={profile.last}
                        required
                        pattern={".*\\S.*"}
                      />
                    </label>
                  </div>
                  <div className="uk-field">
                    <span>Почта</span>
                    <div className="uk-locked" aria-readonly="true">
                      anna.smirnova@example.com
                      <Lock size={16} aria-label="Нельзя изменить" />
                    </div>
                    <small>{t("На неё пришло приглашение — по ней же будете входить")}</small>
                  </div>
                  <label className="uk-check">
                    <input type="checkbox" required />
                    <span>
                      Принимаю <button type="button" className="auth-info" onClick={()=>setInfo("условия")}>условия</button> и{" "}
                      <button type="button" className="auth-info" onClick={()=>setInfo("политику обработки данных")}>политику обработки данных</button>
                    </span>
                  </label>
                  <button className="mc-btn mc-btn-primary uk-btn-lg">Создать кабинет</button>
                </form>
              </>
            )}
            {invite && profile.acceptedInvite && (
              <>
                <div>
                  <h1 className="uk-title">{t("Вы уже зарегистрированы")}</h1>
                  <p className="uk-lead">{t("Приглашение уже использовано. Войдите по ссылке из письма.")}</p>
                </div>
                <Link className="mc-btn mc-btn-primary uk-btn-lg" href="/login">
                  Войти
                </Link>
              </>
            )}
            {expired && (
              <>
                <span className="uk-state-icon">
                  <Clock3 size={28} aria-hidden="true" />
                </span>
                <div>
                  <h1 className="uk-title">{t("Приглашение устарело")}</h1>
                  <p className="uk-lead">
                    {t(
                      profile.renewed
                        ? "Новое приглашение готово — в деморежиме оно открывается здесь."
                        : "Ссылка действовала 7 дней. Запросите новую — пришлём на почту из приглашения.",
                    )}
                  </p>
                </div>
                {profile.renewed ? (
                  <Link className="mc-btn mc-btn-primary uk-btn-lg uk-full" href="/invite/demo">
                    Открыть новое приглашение
                  </Link>
                ) : (
                  <button
                    className="mc-btn mc-btn-primary uk-btn-lg uk-full"
                    onClick={() => setProfile({ renewed: true })}
                  >
                    Запросить новое приглашение
                  </button>
                )}
                <p className="uk-note">
                  Уже регистрировались? <Link href="/login">Войти</Link>
                </p>
              </>
            )}
            {beta && (
              <>
                <div>
                  <h1 className="uk-title">{t("Хочу в бету")}</h1>
                  <p className="uk-lead">{t("Сейчас вход по приглашениям. Оставьте заявку — напишем, когда откроем место.")}</p>
                </div>
                <form
                  className="uk-form uk-form-tight"
                  onSubmit={(e) => {
                    e.preventDefault();
                    const data = new FormData(e.currentTarget);
                    const email = String(data.get("email")).trim().toLowerCase();
                    if (!email || !profession) return;
                    const request = {
                      email, profession, volume,
                      telegram: String(data.get("telegram") ?? "").trim(),
                      submittedAt: Date.now(), status: "new" as const,
                    };
                    change((records) => {
                      const requests = records.demoBetaRequests ?? [];
                      return {
                        ...records,
                        demoBetaConfirmationEmail: email,
                        demoBetaRequests: requests.some((entry) => entry.email === email)
                          ? requests
                          : [request, ...requests],
                      };
                    });
                    router.push("/beta/sent");
                  }}
                >
                  <label className="uk-field">
                    <span>Почта</span>
                    <input
                      className="mc-input"
                      type="email"
                      name="email"
                      required
                      defaultValue={profile.email}
                      placeholder="name@mail.ru"
                      autoComplete="email"
                    />
                  </label>
                  <div className="uk-field" role="group" aria-label="Чем вы занимаетесь">
                    <span>Чем вы занимаетесь</span>
                    <div className="uk-chips mc-beta-professions">
                      {professions.map((p) => (
                        <button
                          type="button"
                          key={p}
                          aria-pressed={profession === p}
                          onClick={() => setProfession(p)}
                        >
                          {p}
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="uk-field" role="group" aria-label="Сколько клиентов в месяц">
                    <span>
                      Сколько клиентов в месяц <i>· необязательно</i>
                    </span>
                    <div className="uk-chips mc-beta-volume">
                      {volumes.map((v) => (
                        <button
                          type="button"
                          key={v}
                          aria-pressed={volume === v}
                          onClick={() => setVolume(volume === v ? "" : v)}
                        >
                          {v}
                        </button>
                      ))}
                    </div>
                  </div>
                  <label className="uk-field">
                    <span>
                      Telegram <i>· необязательно</i>
                    </span>
                    <input
                      className="mc-input"
                      name="telegram"
                      placeholder="@ник — для короткого созвона"
                    />
                  </label>
                  <label className="uk-check">
                    <input type="checkbox" required />
                    <span>
                      Согласен на <button type="button" className="auth-info" onClick={()=>setInfo("обработку данных")}>обработку данных</button>
                    </span>
                  </label>
                  <button
                    className="mc-btn mc-btn-primary uk-btn-lg"
                    disabled={!profession}
                  >
                    Отправить заявку
                  </button>
                </form>
              </>
            )}
            {betaSent && (
              <>
                <span className="uk-state-icon is-soft">
                  <Send size={28} aria-hidden="true" />
                </span>
                <div>
                  <h1 className="uk-title">{t("Спасибо!")}</h1>
                  <p className="uk-lead">
                    {"Напишем на\u00a0"}
                    <b>{records.demoBetaConfirmationEmail || "вашу почту"}</b>
                    {t(", когда откроем место. Обычно это занимает пару недель.")}
                  </p>
                </div>
                <Link className="mc-btn mc-btn-secondary uk-btn-lg uk-full" href="/login">
                  Вернуться ко входу
                </Link>
              </>
            )}
          </div>
        </div>
        <footer className="uk-auth-foot">
          <button type="button" className="auth-info" onClick={()=>setInfo("Условия")}>Условия</button>
          <button type="button" className="auth-info" onClick={()=>setInfo("Политика обработки данных")}>Политика обработки данных</button>
          <button type="button" className="auth-info" onClick={()=>setInfo("Поддержка")}>Поддержка</button>
        </footer>
      </main>
      {info && <Panel centered title={info.charAt(0).toUpperCase()+info.slice(1)} close={()=>setInfo("")}>
        <div className="drawer-body">{info==="Поддержка"?"Связь с поддержкой в демоверсии недоступна.":"В демоверсии документы не опубликованы. Используйте вымышленные данные. Согласие не отправляется."}</div>
        <footer className="drawer-footer"><button className="mc-btn mc-btn-secondary" onClick={()=>setInfo("")}>Закрыть</button></footer>
      </Panel>}
    </div>
  );
}
