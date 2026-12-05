"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Mail, Clock3 } from "lucide-react";
import { useDemo } from "./store";
import { Brand } from "./ui";
import { steps } from "./routes";

function Preview() {
  return (
    <aside className="auth-preview">
      <Brand />
      <div className="preview-intro">
        <h2>
          Ученики, расписание и оплаты — <em>в одном окне</em>
        </h2>
        <p>
          Для репетиторов, тренеров и менторов, у которых клиенты приходят
          каждую неделю.
        </p>
      </div>
      <div className="preview-art" aria-hidden="true">
        <div className="mini-money">
          <small>Получено в декабре</small>
          <strong>48 000 ₽</strong>
          <span>+12% к ноябрю</span>
        </div>
        <div className="mini-day">
          <b>Сегодня</b>
          <small>4 занятия</small>
          {[
            ["10:00", "Маша Ковалёва", "Прошло"],
            ["12:30", "Илья Петров", "Не отмечен"],
            ["15:00", "Соня Орлова", "Подтвердила"],
          ].map(([time, name, state]) => (
            <div key={time}>
              <time>{time}</time>
              <b>{name}</b>
              <span>{state}</span>
            </div>
          ))}
        </div>
        <div className="mini-msg">
          <b>Напоминание</b>
          <small>09:00</small>
          <p>Завтра в 15:00 — английский с Анной. Придёте?</p>
          <span>Буду　　 Не смогу</span>
        </div>
      </div>
      <small>Закрытая бета · вход по приглашениям</small>
    </aside>
  );
}
export function Auth({ path }: { path: string }) {
  const { profile, setProfile } = useDemo(),
    router = useRouter(),
    token = useSearchParams().get("demo");
  const [now, setNow] = useState(Date.now),
    [notice, setNotice] = useState("");
  const sent = path === "/login/sent",
    invite = path === "/invite/demo",
    expired = path === "/invite/expired",
    verify = path === "/auth/verify";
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
  return (
    <div className="auth-layout">
      <Preview />
      <main className="auth-main">
        <div className="auth-top">
          {path === "/login" && (
            <span>
              Есть приглашение?{" "}
              <Link href="/invite/demo">Открыть приглашение</Link>
            </span>
          )}
        </div>
        <div
          className={
            "auth-form" + (sent || expired || verify ? " auth-state" : "")
          }
          key={path}
        >
          {path === "/login" && (
            <>
              <h1>Вход</h1>
              <p>Пришлём ссылку на почту — пароль не нужен.</p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const email = String(
                    new FormData(e.currentTarget).get("email"),
                  ).trim();
                  setProfile({ email, sentAt: Date.now() });
                  router.push("/login/sent");
                }}
              >
                <label>
                  Почта
                  <input
                    type="email"
                    name="email"
                    required
                    defaultValue={profile.email}
                    placeholder="anna.smirnova@example.com"
                    autoComplete="email"
                  />
                </label>
                <button className="primary">Получить ссылку</button>
              </form>
            </>
          )}
          {sent && (
            <>
              <Mail className="state-icon" />
              <h1>Проверьте почту</h1>
              <p>
                Отправили демоссылку на{" "}
                <b>{profile.email || "указанную почту"}</b>.
              </p>
              <p className="auth-expiry">
                <Clock3 size={16} aria-hidden="true" /> Ссылка действует 15
                минут.
              </p>
              <button disabled={wait > 0} onClick={send}>
                Отправить ещё раз
                {wait > 0
                  ? " · " +
                    Math.floor(wait / 60) +
                    ":" +
                    String(wait % 60).padStart(2, "0")
                  : ""}
              </button>
              <Link href="/login">Изменить почту</Link>
              <Link
                className="primary"
                href={"/auth/verify?demo=" + profile.sentAt}
              >
                Открыть ссылку для входа · демо
              </Link>
              <small className="mc-hint" role="status">
                {notice ||
                  "Не нашли письмо? Проверьте папку «Спам». В деморежиме воспользуйтесь ссылкой выше."}
              </small>
            </>
          )}
          {verify && (
            <>
              <Mail className="state-icon" />
              <h1>{stale ? "Ссылка устарела" : "Вход по ссылке"}</h1>
              <p>{profile.email}</p>
              {stale ? (
                <Link href="/login">Получить новую ссылку</Link>
              ) : (
                <button className="primary" onClick={enter}>
                  Войти
                </button>
              )}
            </>
          )}
          {invite && !profile.acceptedInvite && (
            <>
              <h1>Привет, Анна!</h1>
              <p>Вас пригласили в бету. Проверьте данные — и начнём.</p>
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  const first = String(f.get("first")).trim(),
                    last = String(f.get("last")).trim();
                  if (!first || !last) return;
                  setProfile({
                    signed: true,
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
                <div className="pair">
                  <label>
                    Имя
                    <input
                      name="first"
                      defaultValue={profile.first}
                      required
                      pattern={".*\\S.*"}
                    />
                  </label>
                  <label>
                    Фамилия
                    <input
                      name="last"
                      defaultValue={profile.last}
                      required
                      pattern={".*\\S.*"}
                    />
                  </label>
                </div>
                <label>
                  Почта
                  <input readOnly value="anna.smirnova@example.com" />
                </label>
                <small>
                  На неё пришло приглашение — по ней же будете входить
                </small>
                <label className="check">
                  <input type="checkbox" required />
                  Принимаю условия и политику обработки данных в деморежиме
                </label>
                <button className="primary">Создать кабинет</button>
              </form>
              <Link href="/invite/expired">
                Проверить устаревшее приглашение
              </Link>
            </>
          )}
          {invite && profile.acceptedInvite && (
            <>
              <h1>Вы уже зарегистрированы</h1>
              <p>Приглашение уже использовано. Войдите по ссылке из письма.</p>
              <Link className="primary" href="/login">
                Войти
              </Link>
            </>
          )}
          {expired && (
            <>
              <Clock3 className="state-icon state-icon-muted" />
              <h1>Приглашение устарело</h1>
              <p>
                Ссылка действовала 7 дней. Запросите новую — в деморежиме она
                появится здесь.
              </p>
              {profile.renewed ? (
                <>
                  <p role="status">Новое приглашение готово в деморежиме.</p>
                  <Link className="primary" href="/invite/demo">
                    Открыть новое приглашение
                  </Link>
                </>
              ) : (
                <button
                  className="primary"
                  onClick={() => setProfile({ renewed: true })}
                >
                  Запросить новое приглашение
                </button>
              )}
              <Link href="/login">Уже регистрировались? Войти</Link>
            </>
          )}
        </div>
        <footer>Условия　 Политика обработки данных　 Поддержка</footer>
      </main>
    </div>
  );
}
