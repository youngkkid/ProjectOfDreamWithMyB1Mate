"use client";

import { useRef, useState, type FormEvent, type RefObject } from "react";
import { ArrowRight, CalendarClock, TriangleAlert, X } from "lucide-react";
import {
  dateLabel,
  newRecordId,
  minutes,
  money,
  shift,
  TODAY,
  finalLesson,
  type Client,
  type Lesson,
  type Service,
} from "./model";
import { useDemo } from "./store";
import { DemoClientEditor } from "./demo-client-editor";
import { Panel, Choice } from "./ui";

const weekdays = ["Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Вс"];
const weekday = (day: string) => (new Date(day + "T12:00Z").getUTCDay() + 6) % 7;

function clock(total: number) {
  return [Math.floor(total / 60), total % 60]
    .map((part) => String(part).padStart(2, "0")).join(":");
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
  saved: (date: string) => void;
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
  const [price, setPrice] = useState(lesson ? String(lesson.price) : defaultService?.price ?? "");
  const [location, setLocation] = useState(() =>
    lesson?.location ?? defaultService?.location ?? records.lessons
      .filter((item) => item.clientId === initialSelection?.id)
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))[0]?.location ?? "",
  );
  const locationEdited = useRef(false);
  const durationEdited = useRef(false);
  const priceEdited = useRef(false);
  const savedLesson = useRef(false);
  const clientSelect = useRef<HTMLSelectElement>(null);
  const dateInput = useRef<HTMLInputElement>(null);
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
  const conflicts = (repeat ? slots : validPeriod ? [{ date: day, time }] : []).flatMap((slot) => {
    const overlap = records.lessons.find((item) =>
      item.id !== lesson?.id && item.date === slot.date && item.status !== "Отменено" &&
      minutes(item.time) < minutes(slot.time) + span &&
      minutes(slot.time) < minutes(item.time) + item.duration);
    return overlap ? [overlap] : [];
  });
  const conflict = repeat ? undefined : conflicts[0];
  const conflictClient = conflict && records.clients.find((c) => c.id === conflict.clientId);
  const title = editingDetails ? "Редактировать занятие" : move ? "Перенести занятие" : "Новое занятие";

  function changeRepeat(enabled: boolean) {
    setRepeat(enabled);
    if (enabled && !days.length && validDay(day)) setDays([weekday(day)]);
  }

  function chooseService(index: number) {
    const service: Service | undefined = services[index];
    setServiceIndex(index);
    if (!service) return;
    if (!locationEdited.current) setLocation(service.location ?? "");
    if (!durationEdited.current) setDuration(String(service.minutes));
    if (!priceEdited.current) setPrice(service.price);
  }

  function chooseClient(id: string) {
    if (id === "new") {
      setAddingClient(true);
      return;
    }
    setClientId(id);
    const client = clients.find((item) => item.id === id);
    if (!client) return;
    chooseService(serviceFor(client));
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
      close();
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
      from: dateLabel(lesson.date) + ", " + lesson.time + " · " + lesson.duration + " мин",
      to: dateLabel(day) + ", " + time + " · " + span + " мин",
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
      item.seriesId === lesson.seriesId && item.date < lesson.date);
    const offset = lesson ? (Date.parse(day) - Date.parse(lesson.date)) / 86400000 : 0;
    const updated = records.lessons.map((item) => {
      if (!lesson || finalLesson(item)) return item;
      if (item.id !== lesson.id && !(following && lesson.seriesId && item.seriesId === lesson.seriesId &&
        !item.detached && item.date >= lesson.date)) return item;
      const next = item.id === lesson.id ? replacement : {
        ...item, duration: span,
        ...(move ? { date: shift(item.date, offset), time, status: "Запланирован" as const }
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
      lessons: lesson ? updated : [...current.lessons, ...additions],
    }));
    saved(additions[0].date);
  }

  const panel = (
    <Panel nonModal title={title} close={close} opener={opener} initialFocus={move ? dateInput : !lesson ? clientSelect : undefined}>
      <form className="drawer-layout" onSubmit={submit} onInput={() => error && setError("")} noValidate>
        <div className="drawer-body editor-form">
          {move && lesson && lessonClient && (
            <div className="editor-summary">
              <span className="editor-summary-icon"><CalendarClock size={20} aria-hidden="true" /></span>
              <div><strong>{lessonClient.name}</strong><small>{lesson.subject ?? lessonClient.subject} · {lesson.duration} мин</small></div>
            </div>
          )}
          {!lesson && (
            <>
              <div className="mc-lesson-client">
                <label>
                  Ученик
                  <span className="mc-lesson-client-field" data-selected={Boolean(selectedClient)}>
                    {selectedClient && <span className="mc-avatar" aria-hidden="true">
                      {selectedClient.name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]).join("")}
                    </span>}
                    <select ref={clientSelect} name="client" value={clientId} onChange={(event) => chooseClient(event.target.value)} required>
                      <option value="">Выберите ученика</option>
                      {clients.map((client) => <option key={client.id} value={client.id}>{client.name}</option>)}
                      <option value="new">+ Новый ученик</option>
                    </select>
                  </span>
                </label>
                {selectedClient && <button
                  className="mc-btn mc-btn-ghost"
                  type="button"
                  aria-label="Очистить выбранного ученика"
                  onClick={() => {
                    setClientId("");
                    setError("");
                    clientSelect.current?.focus({ preventScroll: true });
                  }}
                ><X size={16} aria-hidden="true" /></button>}
              </div>
              <label>
                Услуга
                <select name="subject" value={selectedService ? serviceIndex : ""} onChange={(e) => chooseService(Number(e.target.value))} required>
                  {!services.length && <option value="">Нет индивидуальных услуг</option>}
                  {services.map((service, index) => (
                    <option key={index} value={index}>{service.name} · {service.minutes} мин · {service.price.trim() ? money(Number(service.price)) : "цена не указана"}</option>
                  ))}
                </select>
              </label>
            </>
          )}
          <div className={editingDetails ? undefined : "editor-time-grid"}>
            {!editingDetails && (
              <>
                <label>
                  {move ? "Новая дата" : "Дата"}
                  <input ref={dateInput} name="date" type="date" min={earliest} required defaultValue={day} onInput={(e) => setDay(e.currentTarget.value)} />
                </label>
                <label>
                  Время
                  <input name="time" type="time" required defaultValue={time} onInput={(e) => setTime(e.currentTarget.value)} />
                </label>
              </>
            )}
            <label>
              Длительность
              <span className="mc-input-unit"><input aria-label="Длительность, мин" name="duration" type="number" min="5" max="480" value={duration} required onChange={(e) => { durationEdited.current = true; setDuration(e.target.value); }} /><span aria-hidden="true">мин</span></span>
            </label>
          </div>
          {editingDetails && lesson && (
            <label>
              Услуга
              <input name="subject" defaultValue={lesson.subject ?? lessonClient?.subject} required />
            </label>
          )}
          {conflict ? (
            <p className="mc-hint editor-overlap" role="status">
              <TriangleAlert size={16} aria-hidden="true" />
              <span>Пересекается с занятием{conflictClient && " · " + conflictClient.name}, {conflict.time}–{clock(minutes(conflict.time) + conflict.duration)}. Сохранить можно.</span>
            </p>
          ) : move && validPeriod && (
            <p className="editor-available" role="status">Время свободно — пересечений нет</p>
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
            <section className="mc-repeat-block">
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
                {end === "Дата" && <label>Последняя дата<input type="date" min={day} value={until} onChange={(event) => setUntil(event.target.value)} /></label>}
                {end === "После N" && <label>Количество занятий<input type="number" min="1" value={count} onChange={(event) => setCount(event.target.value)} /></label>}
                <div className="editor-section" role="status">
                  {days.map((index) => weekdays[index] + " в " + (different ? times[index] ?? time : time)).join(", ")}
                  {validDay(day) && <p>С {dateLabel(day)} · {end === "Никогда" ? "бессрочно" : end === "Дата" && validDay(until) ? "до " + dateLabel(until) : end === "После N" ? "занятий " + count : "выберите дату"}</p>}
                  <p>Занятий до {dateLabel(horizon)} · {slots.length}</p>
                  {conflicts.length > 0 && <details><summary>Пересечения · {conflicts.length} · Показать</summary>
                    {conflicts.map((item) => <p key={item.id}>{dateLabel(item.date)} · {item.time} · {records.clients.find((c) => c.id === item.clientId)?.name}</p>)}
                  </details>}
                </div>
              </>}
            </section>
          )}
          {lesson?.seriesId && !lesson.detached && (
            <fieldset className="editor-section mc-series-scope">
              <legend>Занятие из серии</legend>
              <label className="check"><input type="radio" name="scope" checked={!following} onChange={() => setFollowing(false)} /> Только это занятие</label>
              <label className="check"><input type="radio" name="scope" checked={following} onChange={() => setFollowing(true)} /> Это и следующие</label>
              {following && move && <small>Все следующие занятия сдвинутся на столько же дней и будут начинаться в {time}.</small>}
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
          <button type="button" className="mc-btn mc-btn-secondary" onClick={close}>{move ? "Назад" : "Отмена"}</button>
          <button className="mc-btn mc-btn-primary">{move ? "Перенести" : repeat ? "Создать серию" : "Сохранить"}</button>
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
