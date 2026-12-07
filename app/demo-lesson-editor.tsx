"use client";

import { useRef, useState, type FormEvent } from "react";
import { ArrowRight, CalendarClock, TriangleAlert } from "lucide-react";
import {
  createClient,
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
import { Panel } from "./ui";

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
  initialClient,
  initialTime,
}: {
  date: string;
  close: () => void;
  saved: (date: string) => void;
  lesson?: Lesson;
  editingDetails?: boolean;
  initialClient?: string | null;
  initialTime?: string;
}) {
  const { records, profile, change } = useDemo();
  const clients = records.clients.filter((c) => c.status !== "archived");
  const services = profile.services.filter((service) => !service.group);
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
  const [newClientName, setNewClientName] = useState("");
  const [clientError, setClientError] = useState("");
  const [error, setError] = useState("");
  const [day, setDay] = useState(lesson?.date ?? date);
  const [time, setTime] = useState(lesson?.time ?? (initialTime && validTime(initialTime) ? initialTime : "18:00"));
  const [duration, setDuration] = useState(String(lesson?.duration ?? defaultService?.minutes ?? 60));
  const [price, setPrice] = useState(lesson ? String(lesson.price) : defaultService?.price ?? "");
  const [location, setLocation] = useState(() =>
    lesson?.location ?? records.lessons
      .filter((item) => item.clientId === initialSelection?.id)
      .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))[0]?.location ?? "",
  );
  const locationEdited = useRef(false);
  const durationEdited = useRef(false);
  const priceEdited = useRef(false);
  const savedLesson = useRef(false);
  const clientNameInput = useRef<HTMLInputElement>(null);
  const clientSelect = useRef<HTMLSelectElement>(null);
  const dateInput = useRef<HTMLInputElement>(null);
  const selectedService = services[serviceIndex];
  const span = Number(duration);
  const total = minutes(time) + span;
  const validPeriod = isValidPeriod(day, time, span);
  const conflict = validPeriod ? records.lessons.find(
    (other) =>
      other.id !== lesson?.id &&
      other.date === day &&
      other.status !== "Отменено" &&
      minutes(other.time) < total &&
      minutes(time) < minutes(other.time) + other.duration,
  ) : undefined;
  const conflictClient = conflict && records.clients.find((c) => c.id === conflict.clientId);
  const title = editingDetails ? "Редактировать занятие" : move ? "Перенести занятие" : "Новое занятие";

  function chooseService(index: number) {
    const service: Service | undefined = services[index];
    setServiceIndex(index);
    if (!service) return;
    if (!durationEdited.current) setDuration(String(service.minutes));
    if (!priceEdited.current) setPrice(service.price);
  }

  function chooseClient(id: string) {
    setClientId(id);
    setClientError("");
    if (id === "new") {
      requestAnimationFrame(() => clientNameInput.current?.focus());
      return;
    }
    const client = clients.find((item) => item.id === id);
    if (!client) return;
    chooseService(serviceFor(client));
    if (!locationEdited.current) {
      const previous = records.lessons
        .filter((item) => item.clientId === id)
        .sort((a, b) => (b.date + b.time).localeCompare(a.date + a.time))[0];
      setLocation(previous?.location ?? "");
    }
  }

  function addClient() {
    const name = newClientName.trim();
    if (!name || name.length > 80) {
      setClientError("Введите имя длиной от 1 до 80 символов.");
      clientNameInput.current?.focus();
      return;
    }
    const client = {
      ...createClient(name, selectedService?.name, Number(selectedService?.price) || 0),
      createdOn: TODAY,
    };
    change((current) => ({ ...current, clients: [...current.clients, client] }));
    setClientId(client.id);
    setClientError("");
    setNewClientName("");
    clientSelect.current?.focus();
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (savedLesson.current) return;
    if (clientId === "new") {
      addClient();
      return;
    }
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
    change((current) => ({
      ...current,
      lessons: lesson
        ? current.lessons.map((item) =>
            item.id === lesson.id && !finalLesson(item) ? replacement : item,
          )
        : [...current.lessons, replacement],
    }));
    saved(day);
  }

  return (
    <Panel title={title} close={close} initialFocus={move ? dateInput : !lesson ? clientSelect : undefined}>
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
              <label>
                Ученик
                <select ref={clientSelect} name="client" value={clientId} onChange={(e) => chooseClient(e.target.value)} required>
                  <option value="">Выберите ученика</option>
                  {clients.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                  <option value="new">+ Новый ученик</option>
                </select>
              </label>
              {clientId === "new" && (
                <div className="editor-section">
                  <label>
                    Имя нового ученика
                    <input ref={clientNameInput} value={newClientName} maxLength={80} onChange={(e) => setNewClientName(e.target.value)} />
                  </label>
                  {clientError && <p className="negative" role="alert">{clientError}</p>}
                  <button type="button" className="mc-btn mc-btn-secondary" onClick={addClient}>Добавить ученика</button>
                </div>
              )}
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
                  {move ? "Время" : "Начало"}
                  <input name="time" type="time" required defaultValue={time} onInput={(e) => setTime(e.currentTarget.value)} />
                </label>
              </>
            )}
            <label>
              Длительность, мин
              <input name="duration" type="number" min="5" max="480" value={duration} required onChange={(e) => { durationEdited.current = true; setDuration(e.target.value); }} />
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
          {move && (
            <div className="editor-section">
              <strong>После переноса</strong>
              {lesson?.status === "Подтвердил" && <p>Подтверждение сбросится — оно относится к старому времени.</p>}
              <p>Изменение появится в истории ученика.</p>
              <small>Отправка уведомлений в Telegram недоступна в деморежиме.</small>
            </div>
          )}
          {!move && (
            <div className="editor-grid">
              <label>
                Цена, ₽
                <input name="price" type="number" min="0" value={price} required onChange={(e) => { priceEdited.current = true; setPrice(e.target.value); }} />
              </label>
              <label>
                Где
                <input name="location" maxLength={300} value={location} placeholder="Ссылка или адрес" onChange={(e) => { locationEdited.current = true; setLocation(e.target.value); }} />
              </label>
            </div>
          )}
          {error && <p className="negative" role="alert">{error}</p>}
        </div>
        <footer className="drawer-footer editor-footer">
          <button type="button" className="mc-btn mc-btn-secondary" onClick={close}>{move ? "Назад" : "Отмена"}</button>
          <button className="mc-btn mc-btn-primary">{move ? "Перенести" : "Сохранить"}</button>
        </footer>
      </form>
    </Panel>
  );
}
