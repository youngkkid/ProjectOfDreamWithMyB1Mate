"use client";
import Link from "next/link";
import { observeFields } from "./field-motion";

import { useRef, useState, type FormEvent, type RefObject } from "react";
import { ArrowRight, Check, TriangleAlert, X } from "lucide-react";
import {
  affectedLessons, projectedSlot, lessonConflicts, lessonPrice,
  dateLabel,
  newRecordId,
  minutes,
  money,
  shift,
  TODAY,
  type Client,
  type Lesson,
  type Service,
} from "./model";
import { useDemo } from "./store";
import { DemoClientEditor } from "./demo-client-editor";
import { LessonDate } from "./lesson-date";
import { PaymentFilter } from "./payment-filter";
import { Panel, Choice, usePaymentPanel } from "./ui";

const weekdays = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const weekday = (day: string) => (new Date(day + "T12:00Z").getUTCDay() + 6) % 7;

function clock(total: number) {
  return [Math.floor(total / 60), total % 60]
    .map((part) => String(part).padStart(2, "0")).join(":");
}

function lessonQuantity(n: number) {
  const form = new Intl.PluralRules("ru").select(n);
  return n + " " + (form === "one" ? "занятие" : form === "few" ? "занятия" : "занятий");
}

const validTime = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);
const validDay = (value: string) =>
  /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value + "T12:00Z"));
const earliest = shift(TODAY, -56);
function isValidPeriod(day: string, time: string, duration: number) {
  return validDay(day) && day >= earliest && validTime(time) &&
    Number.isInteger(duration) && duration >= 5 && duration <= 480 &&
    minutes(time) + duration < 24 * 60;
}

const shortDay = (date: string) =>
  dateLabel(date, { weekday: "short", day: "numeric", month: "short" });

export function DemoLessonEditor({
  date,
  close,
  back,
  saved,
  lesson,
  editingDetails = false,
  applyFollowing = false,
  opener,
  initialClient,
  initialTime,
}: {
  date: string;
  close: () => void;
  back?: () => void;
  saved: (date: string, summary?: string) => void;
  lesson?: Lesson;
  editingDetails?: boolean;
  applyFollowing?: boolean;
  opener?: RefObject<HTMLElement | null>;
  initialClient?: string | null;
  initialTime?: string;
}) {
  const { records, profile, change } = useDemo();
  const clients = records.clients.filter((c) => c.status !== "archived");
  const services = profile.services.filter((service) => !service.group && !service.archived);
  const move = Boolean(lesson && !editingDetails);
  const lessonClient = lesson && records.clients.find((c) => c.id === lesson.clientId);
  const initialSelection = clients.find((c) => c.id === initialClient);
  function serviceFor(client?: Client) {
    const index = services.findIndex((service) => service.name === client?.subject);
    return index >= 0 ? index : 0;
  }
  const defaultService = services[serviceFor(initialSelection)];
  const [serviceIndex, setServiceIndex] = useState(serviceFor(initialSelection));
  const [clientId, setClientId] = useState(initialSelection?.id ?? "");
  const selectedClient = clients.find((client) => client.id === clientId);
  const [addingClient, setAddingClient] = useState(false);
  const [error, setError] = useState("");
  const [day, setDay] = useState(lesson?.date ?? date);
  const [time, setTime] = useState(lesson?.time ?? (initialTime && validTime(initialTime) ? initialTime : "18:00"));
  const [duration, setDuration] = useState(String(lesson?.duration ?? defaultService?.minutes ?? 60));
  const [price, setPrice] = useState(lesson ? String(lesson.price) : defaultService ? lessonPrice(defaultService, initialSelection) : "");
  const [location, setLocation] = useState(() =>
    lesson?.location ?? defaultService?.location ?? records.lessons
      .filter((item) => item.clientId === initialSelection?.id)
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))[0]?.location ?? "",
  );
  const locationEdited = useRef(false);
  const durationEdited = useRef(false);
  const priceEdited = useRef(false);
  const savedLesson = useRef(false);
  const returning = useRef(false);
  const drawer = usePaymentPanel(() => {
    if (returning.current && back) back();
    else close();
  });
  function goBack() {
    returning.current = true;
    drawer.close();
  }
  const clientSelect = useRef<HTMLButtonElement>(null);
  const dateInput = useRef<HTMLButtonElement>(null);
  const selectedService = services[serviceIndex];
  const span = Number(duration);
  const total = minutes(time) + span;
  const validPeriod = isValidPeriod(day, time, span);
  const [repeat, setRepeat] = useState(false);
  const [days, setDays] = useState<number[]>([]);
  const [times, setTimes] = useState<Record<number, string>>({});
  const [different, setDifferent] = useState(false);
  const [end, setEnd] = useState("Никогда");
  const [until, setUntil] = useState("");
  const [count, setCount] = useState("8");
  const [following, setFollowing] = useState(applyFollowing);
  const slots: { date: string; time: string }[] = [];
  const horizon = shift(TODAY, 56);
  if (repeat && validPeriod) {
    for (let date = day; date <= horizon; date = shift(date, 1)) {
      if (end === "Дата" && date > until) break;
      if (end === "После N" && slots.length >= Number(count)) break;
      const index = weekday(date);
      if (days.includes(index)) slots.push({ date, time: different ? times[index] ?? time : time });
    }
  }
  const targets = lesson ? affectedLessons(records.lessons, lesson, following) : [];
  const targetIds = new Set(targets.map(item => item.id));
  const batch = Boolean(lesson?.seriesId && following && !lesson.detached);
  const proposed = repeat ? slots : !validPeriod ? [] : lesson
    ? targets.map(item => projectedSlot(item, lesson, day, time, move)) : [{ date: day, time }];
  const conflicts = lessonConflicts(records.lessons, proposed, span, targetIds);
  const conflict = repeat || batch ? undefined : conflicts[0];
  const conflictClient = conflict && records.clients.find((c) => c.id === conflict.clientId);
  const title = editingDetails ? "Изменить детали занятия" : move ? "Перенести занятие" : "Новое занятие";

  function changeRepeat(enabled: boolean) {
    setRepeat(enabled);
    if (enabled && !days.length && validDay(day)) setDays([weekday(day)]);
  }

  function chooseService(index: number, owner = selectedClient) {
    const service: Service | undefined = services[index];
    setServiceIndex(index);
    if (!service) return;
    if (!locationEdited.current) setLocation(service.location ?? "");
    if (!durationEdited.current) setDuration(String(service.minutes));
    if (!priceEdited.current) setPrice(lessonPrice(service, owner));
  }

  function chooseClient(id: string) {
    if (id === "new") {
      setAddingClient(true);
      return;
    }
    setClientId(id);
    const client = clients.find((item) => item.id === id);
    if (!client) return;
    chooseService(serviceFor(client), client);
    if (!locationEdited.current) {
      const previous = records.lessons
        .filter((item) => item.clientId === id)
        .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))[0];
      setLocation(services[serviceFor(client)]?.location ?? previous?.location ?? "");
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savedLesson.current) return;
    const form = new FormData(event.currentTarget);
    const day = editingDetails && lesson ? lesson.date : String(form.get("date") ?? "");
    const time = editingDetails && lesson ? lesson.time : String(form.get("time") ?? "");
    const span = Number(form.get("duration"));
    const client = lessonClient ?? clients.find((item) => item.id === clientId);
    if (!client) {
      setError("Выберите ученика или добавьте нового.");
      clientSelect.current?.focus();
      return;
    }
    if (!lesson && !selectedService) {
      setError("Сначала добавьте индивидуальную услугу в разделе «Услуги и цены».");
      return;
    }
    if (!isValidPeriod(day, time, span)) {
      setError("Укажите корректную дату, начало и длительность от 5 до 480 минут. Занятие должно закончиться до полуночи.");
      return;
    }
    const subject = (move ? lesson?.subject ?? client.subject : editingDetails ? String(form.get("subject") ?? "") : selectedService?.name ?? "").trim();
    const lessonLocation = String(form.get("location") ?? lesson?.location ?? "").trim();
    const rawPrice = move ? String(lesson?.price) : String(form.get("price") ?? "").trim();
    const amount = Number(rawPrice);
    if (!subject || lessonLocation.length > 300 || !rawPrice || !Number.isSafeInteger(amount) || amount < 0) {
      setError("Укажите услугу и неотрицательную цену. Поле «Где» вмещает до 300 символов.");
      return;
    }
    if (lesson && move && day === lesson.date && time === lesson.time && span === lesson.duration) {
      setError("Измените дату, время или длительность.");
      return;
    }
    if (repeat && (!slots.length || slots.some((slot) => !isValidPeriod(slot.date, slot.time, span)) ||
      (end === "После N" && (!Number.isSafeInteger(Number(count)) || Number(count) < 1)))) {
      setError("Проверьте дни, время и окончание серии. Первое занятие должно попасть в ближайшие 8 недель.");
      return;
    }
    savedLesson.current = true;
    const entry = lesson && move ? {
      id: newRecordId(),
      day: TODAY,
      from: dateLabel(lesson.date) + ", " + lesson.time + " (" + lesson.duration + " мин)",
      to: dateLabel(day) + ", " + time + " (" + span + " мин)",
    } : undefined;
    const replacement: Lesson = {
      ...lesson,
      id: lesson?.id ?? newRecordId(),
      clientId: client.id,
      date: day,
      time,
      duration: span,
      subject,
      price: amount,
      location: lessonLocation,
      status: editingDetails && lesson ? lesson.status : "Запланирован",
      charge: 0,
      reschedules: entry ? [...(lesson?.reschedules ?? []), entry] : lesson?.reschedules,
    };
    const seriesId = newRecordId();
    const additions = repeat ? slots.map((slot) => ({
      ...replacement, ...slot, seriesId, id: newRecordId(),
    })) : [replacement];
    const split = lesson && records.lessons.some((item) =>
      item.seriesId === lesson.seriesId && item.date + item.time < lesson.date + lesson.time);
    const updated = records.lessons.map((item) => {
      if (!lesson || !targetIds.has(item.id)) return item;
      const next = item.id === lesson.id ? replacement : {
        ...item, duration: span,
        ...(move ? { ...projectedSlot(item, lesson, day, time, true), status: "Запланирован" as const }
          : { price: amount, subject, location: lessonLocation }),
      };
      if (move && item.id !== lesson.id) {
        next.reschedules = [...(item.reschedules ?? []), {
          id: newRecordId(), day: TODAY,
          from: dateLabel(item.date) + ", " + item.time,
          to: dateLabel(next.date) + ", " + next.time,
        }];
      }
      return lesson.seriesId ? { ...next, seriesId: following && split ? seriesId : lesson.seriesId, detached: !following } : next;
    });
    if (lesson && updated.some((item, index) => item !== records.lessons[index] &&
      !isValidPeriod(item.date, item.time, item.duration))) {
      savedLesson.current = false;
      setError("Проверьте время следующих занятий серии.");
      return;
    }
    change((current) => ({
      ...current,
      clients: !lesson && !client.subject
        ? current.clients.map(c => c.id === client.id ? { ...c, subject, price: amount } : c)
        : current.clients,
      lessons: lesson ? updated : [...current.lessons, ...additions],
    }));
    const unchanged = lesson && batch ? records.lessons.filter(item =>
      item.seriesId === lesson.seriesId && !targetIds.has(item.id)).length : 0;
    saved(additions[0].date, batch ? "Изменено " + targets.length + ", без изменений " + unchanged : undefined);
  }

  if (!lesson && !services.length) return (
    <Panel {...drawer} title={title} opener={opener}>
      <div className="drawer-body">
        <h3>Добавьте индивидуальную услугу</h3>
        <p>Пока в календаре можно записать одного ученика. Групповые услуги сохраняются в прайсе.</p>
      </div>
      <footer className="drawer-footer">
        <button className="mc-btn mc-btn-ghost" onClick={drawer.close}>Отмена</button>
        <Link className="mc-btn mc-btn-primary" href="/services">Услуги и цены</Link>
      </footer>
    </Panel>
  );

  const panel = (
    <Panel {...drawer} title={title} opener={opener} initialFocus={move ? dateInput : !lesson ? clientSelect : undefined}>
      <form className="drawer-layout" onSubmit={submit} onInput={() => error && setError("")} noValidate>
        <div className="drawer-body editor-form lesson-editor">
          {lesson && lessonClient && (
            <div className="editor-summary">
              <span className="editor-summary-icon" aria-hidden="true">{lessonClient.name.split(/\s+/).slice(0,2).map(n => n[0]).join("")}</span>
              <div><strong>{lessonClient.name}</strong><small>{lesson.subject ?? lessonClient.subject}, {lesson.duration} мин{lesson.seriesId && !lesson.detached && ", в серии"}</small></div>
            </div>
          )}
          {!lesson && (
            <>
              <div className="student-picker">
                <span className="mc-label">Ученик</span>
                <div className="mc-lesson-client-field" data-selected={Boolean(selectedClient)}>
                  {selectedClient && <span className="mc-avatar" aria-hidden="true">
                    {selectedClient.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("")}
                  </span>}
                  <PaymentFilter label="Ученик" placeholder="Выберите ученика" buttonRef={clientSelect}
                    value={clientId} onChange={chooseClient}
                    options={[...clients.map((client): [string, string] => [client.id, client.name]), ["new", "+ Новый ученик"]]} />
                {selectedClient && <button
                  className="mc-btn mc-btn-ghost"
                  type="button"
                  aria-label="Очистить выбранного ученика"
                  onClick={() => {
                    setClientId("");
                    if (!priceEdited.current) setPrice(selectedService?.price ?? "");
                    setError("");
                    clientSelect.current?.focus({ preventScroll: true });
                  }}
                ><X size={16} aria-hidden="true" /></button>}
                </div>
              </div>
              <div className="student-picker">
                <span className="mc-label">Услуга</span>
                <PaymentFilter label="Услуга" placeholder="Нет индивидуальных услуг"
                  value={selectedService ? String(serviceIndex) : ""} onChange={(v) => chooseService(Number(v))}
                  options={services.map((service, index) => [String(index),
                    service.name + ", " + service.minutes + " мин" + (lessonPrice(service, selectedClient).trim() ? " за " + money(Number(lessonPrice(service, selectedClient))) : " (цена не указана)")])} />
              </div>
            </>
          )}
          <div className={editingDetails ? undefined : "editor-time-grid"}>
            {!editingDetails && (
              <>
                <LessonDate label={move ? "Новая дата" : "Дата"} buttonRef={dateInput} name="date"
                  min={earliest} value={day} onChange={(value) => {
                    setDay(value);
                    setError("");
                    if (until && until < value) setUntil("");
                    if (repeat && days.length === 1 && days[0] === weekday(day)) setDays([weekday(value)]);
                  }} />
                <label>
                  Время
                  <input name="time" type="time" required defaultValue={time} onInput={(e) => setTime(e.currentTarget.value)} />
                </label>
              </>
            )}
            <label>
              <span className="lesson-duration-label">Длительность</span><span className="lesson-min-label">Мин</span>
              <span className="mc-input-unit"><input aria-label="Длительность, мин" name="duration" type="number" min="5" max="480" value={duration} required onChange={(e) => { durationEdited.current = true; setDuration(e.target.value); }} /><span aria-hidden="true">мин</span></span>
            </label>
          </div>
          {editingDetails && lesson && (
            <label>
              Услуга
              <input name="subject" defaultValue={lesson.subject ?? lessonClient?.subject} required />
            </label>
          )}
          {batch && conflicts.length > 0 ? (
            <details className="lesson-conflicts mc-hint" open>
              <summary><TriangleAlert size={16}/>Пересечения ({conflicts.length})<span className="show-conflicts">Показать</span><span className="hide-conflicts">Скрыть</span></summary>
              {conflicts.map(item => <p key={item.id}>{dateLabel(item.date)}, {item.time}–{clock(minutes(item.time)+item.duration)} · {records.clients.find(c => c.id === item.clientId)?.name}</p>)}
              <p>Сохранить можно.</p>
            </details>
          ) : conflict ? (
            <p className="mc-hint editor-overlap" role="status">
              <TriangleAlert size={16} aria-hidden="true" />
              <span>Пересечение{conflictClient && " с другим занятием (" + conflictClient.name + ")"}, {conflict.time}–{clock(minutes(conflict.time) + conflict.duration)}. Сохранить можно.</span>
            </p>
          ) : move && validPeriod && (
            <p className="editor-available" role="status"><Check size={16} aria-hidden="true" />Время свободно — пересечений нет</p>
          )}
          {move && lesson && validPeriod && (
            <div className="editor-move-preview">
              <div>
                <small>Сейчас</small>
                <strong>{shortDay(lesson.date)}</strong>
                <span>{lesson.time}–{clock(minutes(lesson.time) + lesson.duration)}</span>
              </div>
              <ArrowRight size={16} aria-hidden="true" />
              <div>
                <small>Станет</small>
                <strong>{shortDay(day)}</strong>
                <span>{time}–{clock(total)}</span>
              </div>
            </div>
          )}
          {!move && (
            <div className="editor-grid mc-lesson-price-grid">
              <label>
                Цена
                <span className="mc-input-unit"><input aria-label="Цена, ₽" name="price" type="number" min="0" value={price} required onChange={(e) => { priceEdited.current = true; setPrice(e.target.value); }} /><span aria-hidden="true">₽</span></span>
              </label>
              <label>
                Где
                <input name="location" maxLength={300} value={location} placeholder="Ссылка или адрес" onChange={(e) => { locationEdited.current = true; setLocation(e.target.value); }} />
              </label>
            </div>
          )}
          {!lesson && (
            <section ref={observeFields} className="mc-repeat-block">
              <label className="row-between">Повторять
                <input
                  type="checkbox"
                  className="mc-switch"
                  role="switch"
                  checked={repeat}
                  onChange={(event) => changeRepeat(event.currentTarget.checked)}
                  onKeyDown={(event) => {
                    if (event.key !== "Enter") return;
                    event.preventDefault();
                    if (!event.repeat) changeRepeat(!event.currentTarget.checked);
                  }}
                />
              </label>
              {repeat && <>
                <div className="mc-series-days" role="group" aria-label="Дни недели">
                  {weekdays.map((label, index) => (
                    <button className={"mc-btn mc-btn-sm " + (days.includes(index) ? "mc-btn-dark" : "mc-btn-secondary")}
                      key={label} type="button" aria-pressed={days.includes(index)}
                      onClick={() => setDays(days.includes(index) ? days.filter((d) => d !== index) : [...days, index].sort())}>
                      {label}
                    </button>
                  ))}
                </div>
                <Choice label="Время занятий" options={["В " + time + " по всем дням", "Разное время"]}
                  value={different ? "Разное время" : "В " + time + " по всем дням"} onChange={(value) => setDifferent(value === "Разное время")} />
                {different && days.map((index) => <label key={index}>{weekdays[index]}
                  <input type="time" value={times[index] ?? time} onChange={(event) => setTimes({ ...times, [index]: event.target.value })} />
                </label>)}
                <strong>Заканчивается</strong>
                <Choice label="Заканчивается" options={["Никогда", "Дата", "После N"]} value={end} onChange={setEnd} />
                {end === "Дата" && <LessonDate label="Последняя дата" min={day} value={until} onChange={setUntil} />}
                {end === "После N" && <label>Количество занятий<input type="number" min="1" value={count} onChange={(event) => setCount(event.target.value)} /></label>}
                <div className="editor-section repeat-description" role="status">
                  <p>{days.length ? days.map((index) => weekdays[index] + " в " + (different ? times[index] ?? time : time)).join(", ") : "Выберите дни недели"}</p>
                  {validDay(day) && <p>С {dateLabel(day)}{end === "Никогда" ? " без даты окончания" : end === "Дата" && validDay(until) ? " по " + dateLabel(until) : end === "После N" ? ", всего " + lessonQuantity(Number(count)) : ", выберите дату окончания"}</p>}
                  <p>{lessonQuantity(slots.length)} до {dateLabel(horizon)}</p>
                  {conflicts.length > 0 && <details className="lesson-conflicts"><summary><TriangleAlert size={16} aria-hidden="true" />Пересечения ({conflicts.length})<span className="show-conflicts">Показать</span><span className="hide-conflicts">Скрыть</span></summary>
                    {conflicts.map((item) => <p key={item.id}>{records.clients.find((c) => c.id === item.clientId)?.name}, {dateLabel(item.date)} в {item.time}</p>)}
                  </details>}
                </div>
              </>}
            </section>
          )}
          {lesson?.seriesId && !lesson.detached && (
            <fieldset className="editor-section mc-series-scope">
              <legend>Занятие из серии — что {move ? "перенести" : "изменить"}?</legend>
              <label className="check"><input type="radio" name="scope" checked={!following} onChange={() => setFollowing(false)} /><span>Только это занятие<small>Остальные останутся по расписанию</small></span></label>
              <label className="check"><input type="radio" name="scope" checked={following} onChange={() => setFollowing(true)} /><span>Это и следующие<small>{move ? "Следующие занятия начнутся в " + time : "Новые условия применятся ко всей оставшейся серии"}</small></span></label>
              {following && move && day !== lesson.date && <small>Даты следующих занятий сдвинутся на столько же дней.</small>}
            </fieldset>
          )}
          {move && (
            <div className="editor-section">
              <strong>После переноса</strong>
              {lesson?.status === "Подтвердил" && <p>Подтверждение сбросится — оно относится к старому времени.</p>}
              <p>Изменение появится в истории ученика.</p>
              <label className="check">
                <input type="checkbox" className="mc-switch" role="switch" disabled />
                Сообщить ученику
              </label>
              <small>Отправка уведомлений требует подключения Telegram.</small>
            </div>
          )}
          {error && <p className="negative" role="alert">{error}</p>}
        </div>
        <footer className="drawer-footer editor-footer">
          <button type="button" className="mc-btn mc-btn-ghost" onClick={back ? goBack : drawer.close}>{move ? "Назад" : "Отмена"}</button>
          <button className="mc-btn mc-btn-primary" disabled={!!(move && lesson && day === lesson.date && time === lesson.time && span === lesson.duration)}>{move ? "Перенести" : repeat ? "Создать серию" : "Сохранить"}</button>
        </footer>
      </form>
    </Panel>
  );
  return (
    <>
      {panel}
      {addingClient && (
        <DemoClientEditor
          nested
          initialService={selectedService}
          onSaved={(client) => {
            setClientId(client.id);
            setError("");
          }}
          close={() => setAddingClient(false)}
        />
      )}
    </>
  );
}
