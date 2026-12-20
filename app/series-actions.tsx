"use client";

import { useState } from "react";
import { dateLabel, finalLesson, newRecordId, TODAY, type Lesson } from "./model";
import { useDemo } from "./store";
import { DemoLessonEditor } from "./demo-lesson-editor";

export function SeriesActions({ lesson, onEnd }: { lesson: Lesson; onEnd?: () => void }) {
  const { records, change } = useDemo();
  const [from, setFrom] = useState(lesson.date);
  const [to, setTo] = useState(lesson.date);
  const [editing, setEditing] = useState<Lesson>();
  const [notice, setNotice] = useState("");
  const series = records.lessons.filter((item) => item.seriesId === lesson.seriesId && !item.detached)
    .sort((a, b) => a.date.localeCompare(b.date));
  const upcoming = series.filter((item) => from && item.date >= from && !finalLesson(item));
  const pause = upcoming.filter((item) => item.date <= to);
  const breaks = new Set(series.filter((item) => item.breakId && item.date >= TODAY).map((item) => item.breakId));
  function skip() {
    const id = newRecordId();
    change((data) => ({
      ...data,
      lessons: data.lessons.map((item) => pause.includes(item) ? {
        ...item, status: "Отменено", charge: 0, reason: "Перерыв", breakId: id,
      } : item),
    }));
    setNotice("Перерыв · занятий пропущено " + pause.length);
  }
  return (
    <details className="editor-section">
      <summary>Серия · {lesson.subject} · {dateLabel(lesson.date)} в {lesson.time}</summary>
      <label>С даты<input type="date" value={from} onChange={(event) => setFrom(event.target.value)} /></label>
      <button type="button" className="mc-btn mc-btn-secondary" disabled={!upcoming.length}
        onClick={() => setEditing(upcoming[0])}>Изменить расписание</button>
      <label>Конец перерыва<input type="date" min={from} value={to} onChange={(event) => setTo(event.target.value)} /></label>
      <button type="button" className="mc-btn mc-btn-secondary" disabled={!pause.length} onClick={skip}>Пропустить период · {pause.length}</button>
      {[...breaks].map((id) => {
        const first = series.find((item) => item.breakId === id)!;
        return <button type="button" key={id} className="text-button" onClick={() => {
          change((data) => ({
            ...data,
            lessons: data.lessons.map((item) => item.breakId === id && item.date >= TODAY ?
              { ...item, status: "Запланирован", reason: undefined, breakId: undefined } : item),
          }));
          setNotice("Перерыв снят");
        }}>Снять перерыв с {dateLabel(first.date)}</button>;
      })}
      <button type="button" className="text-button negative" disabled={!upcoming.length} onClick={() => {
        if (!window.confirm("Завершить серию? Будет удалено занятий: " + upcoming.length)) return;
        change((data) => ({ ...data, lessons: data.lessons.filter((item) => !upcoming.includes(item)) }));
        if (upcoming.includes(lesson)) onEnd?.();
        setNotice("Серия завершена");
      }}>Завершить серию</button>
      {notice && <p role="status">{notice}</p>}
      {editing && <DemoLessonEditor date={editing.date} lesson={editing} applyFollowing
        close={() => setEditing(undefined)} saved={() => { setEditing(undefined); setNotice("Расписание изменено"); }} />}
    </details>
  );
}
