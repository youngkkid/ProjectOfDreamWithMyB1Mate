"use client";
import { useRouter } from "next/navigation";
import { Send, QrCode } from "lucide-react";
import { Brand } from "./ui";
import {
  ProfessionFields,
  ServiceFields,
  WorkingHoursFields,
} from "./onboarding-fields";
import { steps } from "./routes";
import { initialProfile, type Service } from "./model";
import { useDemo } from "./store";

const stepLabels = ["Профессия", "Услуги", "Рабочие часы", "Сводка дня"];
const headings = [
  "Чем вы занимаетесь?",
  "Что вы проводите?",
  "Когда вы работаете?",
  "Утренняя сводка в Telegram",
];
export function Onboarding({ step }: { step: number }) {
  const { profile, setProfile } = useDemo(),
    router = useRouter();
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
        n === i ? { ...s, ...patch } : s,
      ),
    });
  }
  const valid =
    step === 0
      ? profile.profession !== "Другое" || !!profile.other.trim()
      : step === 1
        ? profile.services.length > 0 &&
          profile.services.every(
            (s) =>
              s.name.trim() &&
              s.minutes >= 5 &&
              s.minutes <= 480 &&
              Number.isInteger(s.minutes) &&
              /^\d+$/.test(s.price) &&
              (!s.group ||
                (Number.isInteger(s.capacity) &&
                  s.capacity >= 2 &&
                  s.capacity <= 50)),
          )
        : step === 2
          ? profile.hours.every(
              (h) => !h.active || (h.from && h.to && h.from < h.to),
            )
          : true;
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
        <small>Шаг {step + 1} из 4</small>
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
          <ProfessionFields
            profession={profile.profession}
            other={profile.other}
            selectProfession={(profession) => setProfile({ profession })}
            selectOther={(other) => setProfile({ other })}
          />
        )}
        {step === 1 && (
          <ServiceFields
            services={profile.services}
            service={service}
            remove={(index) =>
              setProfile({
                services: profile.services.filter((_, n) => n !== index),
              })
            }
            add={() =>
              setProfile({
                services: [
                  ...profile.services,
                  {
                    name: "",
                    minutes: 60,
                    price: "",
                    group: false,
                    capacity: 2,
                  },
                ],
              })
            }
          />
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
            <WorkingHoursFields
              days={profile.hours}
              update={(index, patch) =>
                setProfile({
                  hours: profile.hours.map((day, i) =>
                    i === index ? { ...day, ...patch } : day,
                  ),
                })
              }
            />
          </section>
        )}
        {step === 3 && (
          <div className="box digest">
            <div className="qr">
              <QrCode size={84} />
              <small>Демо</small>
            </div>
            <div>
              <h2>Подключите Telegram</h2>
              <p>Откройте бота и нажмите «Старт».</p>
              <button
                className="secondary"
                onClick={() => setProfile({ channel: "Telegram" })}
              >
                <Send size={15} />
                {profile.channel === "Telegram"
                  ? "Telegram подключён ✓"
                  : "Открыть бота · демо"}
              </button>
            </div>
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
        <div className="step-track" aria-label={"Шаг " + (step + 1) + " из 4"}>
          {steps.map((s, i) => (
            <span key={s} data-lit={i <= step}>
              <i>{i < step ? "✓" : i + 1}</i>
              {stepLabels[i]}
            </span>
          ))}
        </div>
        <div className="on-buttons">
          {step > 0 && <button onClick={() => move(step - 1)}>Назад</button>}
          <span />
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
              step === 3 ? finish(profile.channel) : move(step + 1)
            }
          >
            {step === 3 ? "Готово" : "Далее"}
          </button>
        </div>
      </footer>
    </div>
  );
}
