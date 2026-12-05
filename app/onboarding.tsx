"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpen,
  Dumbbell,
  Compass,
  Shapes,
  Check,
  ChevronDown,
  Plus,
  Send,
  QrCode,
} from "lucide-react";
import { Brand, Choice } from "./ui";
import { steps } from "./routes";
import { initialProfile, servicePresets, type Service } from "./model";
import { useDemo } from "./store";

const names = ["Репетитор", "Тренер", "Ментор", "Другое"];
const icons = [BookOpen, Dumbbell, Compass, Shapes];
const subtitles = [
  "Уроки, ученики, домашние задания",
  "Тренировки, персональные и групповые",
  "Консультации и сопровождение",
  "Напишете, чем занимаетесь",
];
const weekdays = [
  "Понедельник",
  "Вторник",
  "Среда",
  "Четверг",
  "Пятница",
  "Суббота",
  "Воскресенье",
];
const stepLabels = ["Профессия", "Услуги", "Рабочие часы", "Сводка дня"];
const headings = [
  "Чем вы занимаетесь?",
  "Что вы проводите?",
  "Когда вы работаете?",
  "Утренняя сводка в Telegram",
];
export function Onboarding({ step }: { step: number }) {
  const { profile, setProfile } = useDemo(),
    router = useRouter(),
    [open, setOpen] = useState(0);
  const [profession, setProfession] = useState(profile.profession);
  const [other, setOther] = useState(profile.other);
  function saveProfession() {
    const changed = profession !== profile.profession;
    const edited = profile.services.filter(
      (service) => service.edited ?? service.price !== "",
    );
    setProfile({
      profession,
      other: other.trim(),
      services: changed
        ? [...edited, ...servicePresets(profession)]
        : profile.services,
    });
    setOpen(0);
    move(1);
  }
  function move(i: number) {
    setProfile({ step: i });
    router.push(steps[i]);
  }
  function finish(channel: string) {
    setProfile({ complete: true, channel });
    router.push("/home");
  }
  function service(i: number, patch: Partial<Service>) {
    setProfile({
      services: profile.services.map((s, n) =>
        n === i ? { ...s, ...patch, edited: true } : s,
      ),
    });
  }
  const validService = (s: Service) =>
    Boolean(s.name.trim()) &&
    Number.isInteger(s.minutes) &&
    s.minutes >= 5 &&
    s.minutes <= 480 &&
    /^\d+$/.test(s.price) &&
    (!s.group ||
      (Number.isInteger(s.capacity) && s.capacity >= 2 && s.capacity <= 50));
  const valid =
    step === 0
      ? profession !== "Другое" || !!other.trim()
      : step === 1
        ? profile.services.some(validService) &&
          profile.services.every((s) => !s.edited || validService(s))
        : step === 2
          ? profile.hours.every(
              (h) => !h.active || (h.from && h.to && h.from < h.to),
            )
          : !!profile.channel;
  return (
    <div className="onboarding">
      <header className="on-top">
        <Brand />
        <button
          onClick={() => {
            setProfile({ signed: false });
            router.push("/login");
          }}
        >
          Выйти
        </button>
      </header>
      <main className="on-content">
        <div className="mobile-on-progress">
          <div>
            {steps.map((route, i) => (
              <span key={route} data-state={i <= step ? "filled" : "empty"} />
            ))}
          </div>
          <small>Шаг {step + 1} из 4</small>
        </div>
        <h1>{headings[step]}</h1>
        <p>
          {
            [
              "Подстроим слова в интерфейсе и заготовки услуг. Поменять можно потом в настройках.",
              "Мы уже добавили частые услуги. Поправьте названия и цены под себя — нужна хотя бы одна.",
              "Нужно для онлайн-записи: клиенты увидят только свободные окна. Если запись пока не нужна — пропустите.",
              "Каждое утро в 8:00 — занятия на день, кто должен и у кого заканчивается пакет. Можно подключить сейчас или позже.",
            ][step]
          }
        </p>
        {step === 0 && (
          <>
            <div className="profession-grid">
              {names.map((n, i) => {
                const Icon = icons[i];
                return (
                  <button
                    key={n}
                    aria-pressed={profession === n}
                    onClick={() => setProfession(n)}
                  >
                    <Icon />
                    <b>{n}</b>
                    <span>{subtitles[i]}</span>
                    {profession === n && <Check className="chosen" size={18} />}
                  </button>
                );
              })}
            </div>
            {profession === "Другое" && (
              <label>
                Ваша профессия
                <input
                  value={other}
                  maxLength={60}
                  onChange={(e) => setOther(e.target.value)}
                />
              </label>
            )}
          </>
        )}
        {step === 1 && (
          <div className="stack">
            {profile.services.map((s, i) => (
              <section className="box" key={i}>
                <button
                  className="row-between full"
                  aria-expanded={open === i}
                  onClick={() => setOpen(open === i ? -1 : i)}
                >
                  <b>{s.name || "Новая услуга"}</b>
                  <span>
                    {s.minutes} мин ·{" "}
                    {s.price !== "" ? s.price + " ₽" : "цена не указана"}{" "}
                    <ChevronDown size={14} />
                  </span>
                </button>
                {open === i && (
                  <div className="form-grid">
                    <label>
                      Название
                      <input
                        value={s.name}
                        onChange={(e) => service(i, { name: e.target.value })}
                      />
                    </label>
                    <div className="pair">
                      <label>
                        Длительность, мин
                        <input
                          type="number"
                          min="5"
                          max="480"
                          value={s.minutes || ""}
                          onChange={(e) =>
                            service(i, { minutes: Number(e.target.value) })
                          }
                        />
                      </label>
                      <label>
                        Цена, ₽
                        <input
                          type="number"
                          min="0"
                          value={s.price}
                          placeholder="например, 1 500"
                          onChange={(e) =>
                            service(i, { price: e.target.value })
                          }
                        />
                        {s.price === "" && (
                          <small className="mc-help">
                            Без цены услуга не будет сохранена
                          </small>
                        )}
                      </label>
                    </div>
                    <div className="chips">
                      {[30, 45, 60, 90].map((t) => (
                        <button
                          type="button"
                          aria-pressed={s.minutes === t}
                          key={t}
                          onClick={() => service(i, { minutes: t })}
                        >
                          {t} мин
                        </button>
                      ))}
                    </div>
                    <Choice
                      label="Формат"
                      options={["Индивидуально", "В группе"]}
                      value={s.group ? "В группе" : "Индивидуально"}
                      onChange={(v) => service(i, { group: v === "В группе" })}
                    />
                    {s.group && (
                      <label>
                        Количество участников
                        <input
                          type="number"
                          min="2"
                          max="50"
                          value={s.capacity || ""}
                          onChange={(e) =>
                            service(i, { capacity: Number(e.target.value) })
                          }
                        />
                      </label>
                    )}
                    {profile.services.length > 1 && (
                      <button
                        className="text-button"
                        onClick={() => {
                          setProfile({
                            services: profile.services.filter(
                              (_, idx) => idx !== i,
                            ),
                          });
                          setOpen(0);
                        }}
                      >
                        Удалить услугу
                      </button>
                    )}
                  </div>
                )}
              </section>
            ))}
            <button
              className="add-service"
              onClick={() => {
                setOpen(profile.services.length);
                setProfile({
                  services: [
                    ...profile.services,
                    {
                      name: "",
                      minutes: 60,
                      price: "",
                      group: false,
                      capacity: 2,
                      edited: true,
                    },
                  ],
                });
              }}
            >
              <Plus size={16} />
              Ещё услуга
            </button>
          </div>
        )}
        {step === 2 && (
          <section className="box stack">
            <label>
              Часовой пояс
              <select
                value={profile.zone}
                onChange={(e) => setProfile({ zone: e.target.value })}
              >
                {[
                  "Москва, UTC+3",
                  "Екатеринбург, UTC+5",
                  "Новосибирск, UTC+7",
                ].map((z) => (
                  <option key={z}>{z}</option>
                ))}
              </select>
            </label>
            {profile.hours.map((h, i) => {
              function patch(p: Partial<typeof h>) {
                setProfile({
                  hours: profile.hours.map((a, n) =>
                    i === n ? { ...a, ...p } : a,
                  ),
                });
              }
              return (
                <div className="hour-row" key={i}>
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={h.active}
                      onChange={(e) => patch({ active: e.target.checked })}
                    />
                    {weekdays[i]}
                  </label>
                  {h.active ? (
                    <div className="time-pair">
                      <input
                        type="time"
                        aria-label={weekdays[i] + " с"}
                        value={h.from}
                        onChange={(e) => patch({ from: e.target.value })}
                      />{" "}
                      —{" "}
                      <input
                        type="time"
                        aria-label={weekdays[i] + " до"}
                        value={h.to}
                        onChange={(e) => patch({ to: e.target.value })}
                      />
                    </div>
                  ) : (
                    <small>Выходной</small>
                  )}
                </div>
              );
            })}
          </section>
        )}
        {step === 3 && (
          <div className="digest">
            <section className="box digest-connection">
              <div className="qr">
                <QrCode size={96} aria-hidden="true" />
                <small>Демо</small>
              </div>
              <div>
                <h2>Подключите Telegram</h2>
                <p>Откройте бота и нажмите «Старт».</p>
                <button
                  className="mc-btn mc-btn-primary"
                  onClick={() => setProfile({ channel: "Telegram" })}
                >
                  <Send size={15} />
                  {profile.channel === "Telegram"
                    ? "Telegram подключён ✓"
                    : "Открыть бота · демо"}
                </button>
              </div>
            </section>
            <div className="digest-preview">
              <b>Доброе утро, {profile.first}!</b>
              <p>Сегодня 4 занятия:</p>
              {[
                "10:00 · Маша Ковалёва",
                "12:30 · Илья Петров",
                "15:00 · Соня Орлова",
                "17:30 · Дима Ершов",
              ].map((row) => (
                <p key={row}>{row}</p>
              ))}
              <small>Пример сводки · 08:00</small>
            </div>
            <button
              className="text-button"
              onClick={() => setProfile({ channel: "Почта" })}
            >
              {profile.channel === "Почта"
                ? "Сводка на почту выбрана ✓"
                : "Нет Telegram? Присылать на почту"}
            </button>
          </div>
        )}
      </main>
      <footer className="on-footer">
        {step > 0 ? (
          <button
            className="on-back mc-btn mc-btn-ghost"
            onClick={() => move(step - 1)}
          >
            Назад
          </button>
        ) : (
          <span className="on-back" />
        )}
        <div className="step-track" aria-label={"Шаг " + (step + 1) + " из 4"}>
          {steps.map((s, i) => (
            <span
              key={s}
              data-stage={i < step ? "done" : i === step ? "current" : "future"}
            >
              <i>{i < step ? "✓" : i + 1}</i>
              {stepLabels[i]}
            </span>
          ))}
        </div>
        <div className="on-buttons">
          {step === 2 && (
            <button
              onClick={() => {
                setProfile({ hours: initialProfile.hours });
                move(3);
              }}
            >
              Пропустить
            </button>
          )}
          {step === 3 && <button onClick={() => finish("")}>Позже</button>}
          <button
            className="primary"
            disabled={!valid}
            onClick={() =>
              step === 0
                ? saveProfession()
                : step === 3
                  ? finish(profile.channel)
                  : move(step + 1)
            }
          >
            {step === 3 ? "Готово" : "Далее"}
          </button>
        </div>
      </footer>
    </div>
  );
}
