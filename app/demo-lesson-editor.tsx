"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  dateLabel,
  newRecordId,
  minutes,
  shift,
  TODAY,
  finalLesson,
  type Lesson,
} from "./model";
import { useDemo } from "./store";
import { Panel } from "./ui";

export function DemoLessonEditor({
  date,
  close,
  saved,
  lesson,
  editingDetails = false,
}: {
  date: string;
  close: () => void;
  saved: (date: string) => void;
  lesson?: Lesson;
  editingDetails?: boolean;
}) {
  const { records, change } = useDemo();
  const clients = records.clients.filter((c) => c.status !== "archived");
  const [error, setError] = useState("");
  const [day, setDay] = useState(lesson?.date ?? date);
  const [time, setTime] = useState(lesson?.time ?? "18:00");
  const [duration, setDuration] = useState(lesson?.duration ?? 60);
  const earliest = shift(TODAY, -56);
  const overlap = records.lessons.some(
    (other) =>
      other.id !== lesson?.id &&
      other.date === day &&
      other.status !== "Отменено" &&
      minutes(other.time) < minutes(time) + duration &&
      minutes(time) < minutes(other.time) + other.duration,
  );
  const title = editingDetails
    ? "Редактировать занятие"
    : lesson
      ? "Перенести занятие"
      : "Новое занятие";

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const day =
      editingDetails && lesson ? lesson.date : String(form.get("date") ?? "");
    const time =
      editingDetails && lesson ? lesson.time : String(form.get("time") ?? "");
    const duration = Number(form.get("duration"));
    const client = (lesson ? records.clients : clients).find(
      (c) => c.id === (lesson?.clientId ?? form.get("client")),
    );
    if (
      !client ||
      !day ||
      day < earliest ||
      !time ||
      !Number.isInteger(duration) ||
      duration < 5 ||
      duration > 480 ||
      minutes(time) + duration >= 24 * 60
    ) {
      setError(
        "Укажите дату, начало и длительность от 5 до 480 минут. Занятие должно закончиться до полуночи.",
      );
      return;
    }
    const subject = String(
      form.get("subject") ?? lesson?.subject ?? client.subject,
    ).trim();
    const location = String(
      form.get("location") ?? lesson?.location ?? "",
    ).trim();
    const price = Number(form.get("price") ?? lesson?.price ?? client.price);
    if (
      !subject ||
      location.length > 300 ||
      !Number.isSafeInteger(price) ||
      price < 0
    ) {
      setError(
        "Укажите услугу и неотрицательную цену. Поле «Где» вмещает до 300 символов.",
      );
      return;
    }
    if (
      lesson &&
      !editingDetails &&
      day === lesson.date &&
      time === lesson.time &&
      duration === lesson.duration
    ) {
      close();
      return;
    }
    const entry =
      lesson && !editingDetails
        ? {
            id: newRecordId(),
            day: TODAY,
            from:
              dateLabel(lesson.date) +
              ", " +
              lesson.time +
              " · " +
              lesson.duration +
              " мин",
            to: dateLabel(day) + ", " + time + " · " + duration + " мин",
          }
        : undefined;
    const replacement: Lesson = {
      ...lesson,
      id: lesson?.id ?? newRecordId(),
      clientId: client.id,
      date: day,
      time,
      duration,
      subject,
      price,
      location,
      status: editingDetails && lesson ? lesson.status : "Запланирован",
      charge: 0,
      reschedules: entry
        ? [...(lesson?.reschedules ?? []), entry]
        : lesson?.reschedules,
    };
    change((previous) => ({
      ...previous,
      lessons: lesson
        ? previous.lessons.map((l) =>
            l.id === lesson.id && !finalLesson(l) ? replacement : l,
          )
        : [...previous.lessons, replacement],
    }));
    saved(day);
  }

  return (
    <Panel title={title} close={close}>
      {!lesson && !clients.length ? (
        <>
          <div className="drawer-body">
            <p>Чтобы поставить занятие, добавьте ученика.</p>
          </div>
          <footer className="drawer-footer">
            <Link className="mc-btn mc-btn-primary" href="/clients?new=1">
              Добавить ученика
            </Link>
          </footer>
        </>
      ) : (
        <form className="drawer-layout" onSubmit={submit}>
          <div className="drawer-body">
            {!lesson && (
              <label>
                Ученик
                <select name="client" required>
                  {clients.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </label>
            )}
            {!editingDetails && (
              <>
                <label>
                  Дата
                  <input
                    name="date"
                    type="date"
                    min={earliest}
                    required
                    defaultValue={day}
                    onInput={(e) => setDay(e.currentTarget.value)}
                  />
                </label>
                <label>
                  Начало
                  <input
                    name="time"
                    type="time"
                    required
                    defaultValue={time}
                    onInput={(e) => setTime(e.currentTarget.value)}
                  />
                </label>
              </>
            )}
            <label>
              Длительность, мин
              <input
                name="duration"
                type="number"
                min="5"
                max="480"
                defaultValue={duration}
                required
                onInput={(e) => setDuration(Number(e.currentTarget.value))}
              />
            </label>
            {editingDetails && lesson && (
              <>
                <label>
                  Услуга
                  <input
                    name="subject"
                    defaultValue={
                      lesson.subject ??
                      records.clients.find((c) => c.id === lesson.clientId)
                        ?.subject
                    }
                    required
                  />
                </label>
                <label>
                  Цена, ₽
                  <input
                    name="price"
                    type="number"
                    min="0"
                    defaultValue={lesson.price}
                    required
                  />
                </label>
                <label>
                  Где
                  <input
                    name="location"
                    maxLength={300}
                    defaultValue={lesson.location}
                  />
                </label>
              </>
            )}
            {overlap && (
              <p className="mc-hint" role="status">
                Это время пересекается с другим занятием. Сохранить всё равно
                можно.
              </p>
            )}
            {error && (
              <p className="negative" role="alert">
                {error}
              </p>
            )}
          </div>
          <footer className="drawer-footer">
            <button type="button" onClick={close}>
              Отмена
            </button>
            <button className="mc-btn mc-btn-primary">
              {lesson && !editingDetails ? "Перенести" : "Сохранить"}
            </button>
          </footer>
        </form>
      )}
    </Panel>
  );
}
