"use client";
import { observeFields } from "./field-motion";
import { DigestPreview } from "./digest-preview";
import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Check,

  Plus,
  Send,
  QrCode,
  X,
  Globe,
} from "lucide-react";
import { PaymentFilter } from "./payment-filter";
import { Brand } from "./ui";
import { t } from "./typography";
import { steps } from "./routes";
import { validCapacity, initialProfile, servicePresets, type Service } from "./model";
import { useDemo } from "./store";

const names = ["Репетитор", "Тренер", "Ментор", "Другое"];
// Profession icons from the OnbProfession board: simple 2 px line drawings.
const iconPaths = [
  ["M4 5a1 1 0 0 1 1-1h5a2 2 0 0 1 2 2v14a2 2 0 0 0-2-2H5a1 1 0 0 1-1-1z", "M20 5a1 1 0 0 0-1-1h-5a2 2 0 0 0-2 2v14a2 2 0 0 1 2-2h5a1 1 0 0 0 1-1z"],
  ["M6 8v8M18 8v8M3 10v4M21 10v4M6 12h12"],
  ["M3 20a6 6 0 0 1 12 0", "M16 4l2 2 3-3"],
  ["M8 12h.01M12 12h.01M16 12h.01"],
];
function ProfessionIcon({ index }: { index: number }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {index === 2 && <circle cx="9" cy="8" r="3" />}
      {index === 3 && <circle cx="12" cy="12" r="9" />}
      {iconPaths[index].map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}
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
    [open, setOpen] = useState(0),
    [customMinutes, setCustomMinutes] = useState<number | null>(null);
  // Remember where we came from so the step slides in from the right direction.
  const [seen, setSeen] = useState({ step, direction: "forward" });
  if (seen.step !== step)
    setSeen({ step, direction: step > seen.step ? "forward" : "back" });
  const direction = seen.step === step ? seen.direction : step > seen.step ? "forward" : "back";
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
    setCustomMinutes(null);
    setOpen(0);
    move(1);
  }
  function move(i: number) {
    setProfile({ step: i });
    router.push(steps[i]);
  }
  function finish(channel: string) {
    setProfile({ complete: true, channel, digestTime:"08:00", demoTelegramConnected:profile.demoTelegramConnected || channel==="Telegram", services:profile.services.filter(validService).map(s=>({...s,name:s.name.trim()})) });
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
    /^\d+$/.test(s.price) && Number.isSafeInteger(Number(s.price)) &&
    (!s.group ||
      validCapacity(s.capacity));
  const duplicate = profile.services.some((s,i,list)=>s.name.trim() && list.slice(0,i).some(x=>x.name.trim().toLowerCase()===s.name.trim().toLowerCase()));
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
  const leads = [
    "Подстроим слова в интерфейсе и заготовки услуг. Поменять можно потом в настройках.",
    "Укажите цену хотя бы для одной услуги. Остальные можно добавить позже.",
    "Клиенты увидят только свободные окна. Можно пропустить.",
    "Каждое утро в 8:00 — занятия на день, кто должен и у кого заканчивается пакет. Можно подключить сейчас или позже в настройках.",
  ];
  const priceLabel = (s: Service) =>
    s.price === "" ? "цена не указана" : s.price === "0" ? "Бесплатно" : Number(s.price).toLocaleString("ru-RU") + " ₽";
  return (
    <div className="uk-onb">
      <header className="uk-onb-top">
        <Brand size={30} />
        <button
          className="uk-onb-exit"
          onClick={() => {
            setProfile({ signed: false });
            router.push("/login");
          }}
        >
          Выйти
        </button>
      </header>
      <div className="uk-onb-progress" aria-hidden="true">
        <div>
          {steps.map((route, i) => (
            <span key={route} data-on={i === step} data-done={i < step} />
          ))}
        </div>
        <small>Шаг {step + 1} из 4</small>
      </div>
      <main ref={observeFields} className="uk-onb-main">
        <div className="uk-onb-inner uk-step" data-direction={direction} key={step}>
          <div className="uk-onb-head">
            <h1 className="uk-title">{t(headings[step])}</h1>
            <p className="uk-lead">{t(leads[step])}</p>
          </div>
          {step === 0 && (
            <>
              <div className="uk-pro-grid">
                {names.map((n, i) => {
                  return (
                    <button
                      key={n}
                      className="uk-pro"
                      aria-pressed={profession === n}
                      onClick={() => setProfession(n)}
                    >
                      <span className="uk-pro-icon">
                        <ProfessionIcon index={i} />
                      </span>
                      <span>
                        <b>{n}</b>
                        <small>{t(subtitles[i])}</small>
                      </span>
                      <span className="uk-pro-check" aria-hidden="true">
                        <Check size={14} strokeWidth={3} />
                      </span>
                    </button>
                  );
                })}
              </div>
              {profession === "Другое" && (
                <label className="uk-field uk-enter">
                  <span>Ваша профессия</span>
                  <input
                    className="mc-input"
                    value={other}
                    maxLength={60}
                    autoFocus
                    onChange={(e) => setOther(e.target.value)}
                  />
                </label>
              )}
            </>
          )}
          {step === 1 && (
            <div className="uk-services">
              {profile.services.map((s, i) =>
                open === i ? (
                  <section className="uk-service is-open uk-enter" key={i}>
                    <div className="uk-service-row">
                      <label className="uk-field">
                        <span>Название</span>
                        <input
                          className="mc-input"
                          maxLength={80} value={s.name}
                          placeholder="Например, Английский"
                          onChange={(e) => service(i, { name: e.target.value })}
                        />
                      </label>
                      <label className="uk-field">
                        <span>Цена</span>
                        <span className="uk-suffix">
                          <input
                            className="mc-input"
                            type="number"
                            min="0"
                            step="1"
                            inputMode="numeric"
                            value={s.price}
                            placeholder="Например, 1 500"
                            onChange={(e) => service(i, { price: e.target.value })}
                          />
                          <i>₽</i>
                        </span>
                        {s.price === "" && <small>Для бесплатного занятия укажите 0</small>}
                        {s.price !== "" && (!/^\d+$/.test(s.price)||!Number.isSafeInteger(Number(s.price))) && <small className="negative">Укажите целую сумму от 0 ₽</small>}
                      </label>
                    </div>
                    <div className="uk-service-options">
                      <div className="uk-field" role="group" aria-label="Длительность, мин">
                        <span>Длительность, мин</span>
                        <div className="uk-chips">
                          {[30, 45, 60, 90].map((t) => (
                            <button
                              type="button"
                              aria-pressed={s.minutes === t && customMinutes !== i}
                              key={t}
                              onClick={() => {
                                setCustomMinutes(null);
                                service(i, { minutes: t });
                              }}
                            >
                              {t}
                            </button>
                          ))}
                          {customMinutes === i || ![30, 45, 60, 90].includes(s.minutes) ? (
                            <input
                              className={
                                "mc-input uk-chip-input" +
                                (![30, 45, 60, 90].includes(s.minutes) ? " is-on" : "")
                              }
                              type="number"
                              min="5"
                              max="480"
                              placeholder="мин"
                              aria-label="Своя длительность, мин"
                              value={s.minutes || ""}
                              autoFocus={customMinutes === i}
                              onChange={(e) => service(i, { minutes: Number(e.target.value) })}
                            />
                          ) : (
                            <button type="button" aria-pressed={false} onClick={() => setCustomMinutes(i)}>
                              Своя
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="uk-field" role="group" aria-label="Формат">
                        <span>Формат</span>
                        <div className="uk-chips">
                          {["Индивидуально", "Группа"].map((v) => (
                            <button
                              type="button"
                              key={v}
                              aria-pressed={(v === "Группа") === s.group}
                              onClick={() => service(i, { group: v === "Группа" })}
                            >
                              {v}
                            </button>
                          ))}
                        </div>
                      </div>
                      {s.group && (
                        <label className="uk-field uk-enter">
                          <span>Участников</span>
                          <input
                            className="mc-input uk-chip-input"
                            type="number"
                            min="2"
                            max="50"
                            value={s.capacity || ""}
                            onChange={(e) => service(i, { capacity: Number(e.target.value) })}
                          />
                        </label>
                      )}
                    </div>
                  </section>
                ) : (
                  <section className="uk-service" key={i}>
                    <div className="uk-service-summary">
                      <b>{s.name || "Новая услуга"}</b>
                      <small>
                        {s.minutes} мин · {priceLabel(s)} · {s.group ? "группа" : "индивидуально"}
                      </small>
                    </div>
                    <button className="mc-btn mc-btn-ghost mc-btn-sm" onClick={() => setOpen(i)}>
                      Изменить
                    </button>
                    {profile.services.length > 1 && (
                      <button
                        className="uk-icon-btn"
                        aria-label={"Удалить «" + (s.name || "услугу") + "»"}
                        onClick={() => {
                          setProfile({
                            services: profile.services.filter((_, idx) => idx !== i),
                          });
                          setOpen(open > i ? open - 1 : open);
                          setCustomMinutes(null);
                        }}
                      >
                        <X size={16} />
                      </button>
                    )}
                  </section>
                ),
              )}
              <button
                className="mc-btn mc-btn-ghost uk-add"
                onClick={() => {
                  setOpen(profile.services.length);
                  setProfile({
                    services: [
                      ...profile.services,
                      { name: "", minutes: 60, price: "", group: false, capacity: 2, edited: true },
                    ],
                  });
                }}
              >
                <Plus size={16} />
                Ещё услуга
              </button>
              {duplicate && <small role="status">Названия совпадают. Различить услуги можно по длительности.</small>}
              {profile.services.some(s=>s.edited&&!validService(s)) && <small className="negative" role="status">Проверьте название, цену и длительность от 5 до 480 минут. В группе может быть от 2 до 50 человек.</small>}
              <small className="uk-footnote">{t("Цену можно менять для конкретного клиента — это делается в его карточке")}</small>
            </div>
          )}
          {step === 2 && (
            <>
              <section className="uk-hours">
                <div className="zone-row">
                  <span><Globe size={16}/>Часовой пояс</span>
                  <PaymentFilter label="Часовой пояс" value={profile.zone} options={Array.from(new Set(["Калининград, UTC+2","Москва, UTC+3","Самара, UTC+4","Екатеринбург, UTC+5","Омск, UTC+6","Новосибирск, UTC+7","Иркутск, UTC+8","Якутск, UTC+9","Владивосток, UTC+10","Магадан, UTC+11","Камчатка, UTC+12",profile.zone])).map(z=>[z,z])} onChange={zone=>setProfile({zone})}/>
                </div>
                {profile.hours.map((h, i) => {
                  function patch(p: Partial<typeof h>) {
                    setProfile({
                      hours: profile.hours.map((a, n) => (i === n ? { ...a, ...p } : a)),
                    });
                  }
                  return (
                    <div className="uk-hour" key={i} data-active={h.active}>
                      <button
                        type="button"
                        role="switch"
                        aria-checked={h.active}
                        aria-label={weekdays[i]}
                        className="uk-switch"
                        onClick={() => patch({ active: !h.active })}
                      />
                      <span className="uk-hour-day"><span>{weekdays[i]}</span><abbr title={weekdays[i]}>{["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"][i]}</abbr></span>
                      {h.active ? (
                        <span className="uk-hour-time uk-enter">
                          <input
                            className="mc-input"
                            type="time"
                            aria-label={weekdays[i] + " с"}
                            value={h.from}
                            onChange={(e) => patch({ from: e.target.value })}
                          />
                          <i>—</i>
                          <input
                            className="mc-input"
                            type="time"
                            aria-label={weekdays[i] + " до"}
                            value={h.to}
                            onChange={(e) => patch({ to: e.target.value })}
                          />
                        </span>
                      ) : (
                        <span className="uk-hour-off">Выходной</span>
                      )}
                    </div>
                  );
                })}
              </section>
              {!valid && <p className="negative" role="alert">Укажите начало и конец рабочего дня. Время окончания должно быть позже начала.</p>}
            </>
          )}
          {step === 3 && (
            <>
              <div className="uk-digest">
                <section className="uk-digest-connect">
                  <span className="uk-qr" aria-hidden="true">
                    <QrCode size={96} strokeWidth={1.5} /><small>Демо</small>
                  </span>
                  <div>
                    <b>Подключите Telegram</b>
                    <p>{t("Нажмите «Открыть бота», чтобы попробовать подключение в демо.")}</p>
                    <button
                      className={
                        "mc-btn " +
                        (profile.channel === "Telegram" ? "mc-btn-secondary" : "mc-btn-primary")
                      }
                      onClick={() => setProfile({ channel: "Telegram",demoTelegramConnected:true })}
                    >
                      <Send size={15} />
                      {profile.channel === "Telegram" ? "Бот подключён" : "Открыть бота"}
                    </button>
                    <span
                      className="uk-status"
                      data-state={profile.channel === "Telegram" ? "ok" : "wait"}
                      role="status"
                    >
                      {profile.channel === "Telegram"
                        ? "Подключено в демо"
                        : "Бот пока не подключён"}
                    </span>
                  </div>
                </section>
                <DigestPreview first={profile.first} />
              </div>
              <p className="uk-note uk-center">
                {profile.channel === "Почта" ? (
                  <>Сводка будет приходить на почту ✓</>
                ) : (
                  <>
                    Нет Telegram?{" "}
                    <button className="uk-link" onClick={() => finish("Почта")}>
                      Присылать на почту
                    </button>
                  </>
                )}
              </p>
            </>
          )}
        </div>
      </main>
      <footer className="uk-onb-foot">
        <div>
          {step > 0 && (
            <button className="mc-btn mc-btn-ghost" onClick={() => move(step - 1)}>
              Назад
            </button>
          )}
        </div>
        <ol className="uk-steps" aria-label={"Шаг " + (step + 1) + " из 4"}>
          {steps.map((route, i) => (
            <li key={route} data-stage={i < step ? "done" : i === step ? "current" : "future"}>
              <i aria-hidden="true">{i < step ? <Check size={14} strokeWidth={3} /> : i + 1}</i>
              {stepLabels[i]}
            </li>
          ))}
        </ol>
        <div className="uk-onb-actions">
          {step === 2 && (
            <button
              className="mc-btn mc-btn-ghost"
              onClick={() => {
                setProfile({ hours: initialProfile.hours });
                move(3);
              }}
            >
              Пропустить
            </button>
          )}
          {step === 3 && (
            <button className="mc-btn mc-btn-ghost" onClick={() => finish("")}>
              Позже
            </button>
          )}
          <button
            className="mc-btn mc-btn-primary uk-next"
            disabled={!valid}
            onClick={() =>
              step === 0 ? saveProfession() : step === 3 ? finish(profile.channel) : move(step + 1)
            }
          >
            {step === 3 ? "Готово" : "Далее"}
          </button>
        </div>
      </footer>
    </div>
  );
}
