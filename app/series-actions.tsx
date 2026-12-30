"use client";

import { useId, useState } from "react";
import { ChevronDown, ChevronRight } from "lucide-react";
import { dateLabel, DEMO_TIME, finalLesson, newRecordId, TODAY, type Lesson } from "./model";
import { useDemo } from "./store";
import { DemoLessonEditor } from "./demo-lesson-editor";
import { LessonDate } from "./lesson-date";

type Action = "move" | "pause" | "end";
const titles = { move: "Перенести занятия", pause: "Сделать перерыв", end: "Завершить повторение" };
function count(n: number) {
  return n + " " + (n % 100 >= 11 && n % 100 <= 14 ? "занятий" :
    n % 10 === 1 ? "занятие" : [2,3,4].includes(n % 10) ? "занятия" : "занятий");
}
const slot = (l: Lesson) => dateLabel(l.date) + " в " + l.time;

export function SeriesActions({ lesson, onEnd, onMove, now = DEMO_TIME }: {
  lesson: Lesson; onEnd?: () => void; onMove?: (entry: Lesson) => void; now?: string;
}) {
  const { records, change } = useDemo();
  const id = useId();
  const [open, setOpen] = useState(false);
  const [action, setAction] = useState<Action>();
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [editing, setEditing] = useState<Lesson>();
  const [notice, setNotice] = useState("");
  const future = records.lessons.filter(item => item.seriesId === lesson.seriesId && !item.detached &&
    (item.date > TODAY || (item.date === TODAY && item.time > now)))
    .sort((a,b) => a.date.localeCompare(b.date) || a.time.localeCompare(b.time));
  const planned = future.filter(item => !finalLesson(item));
  const first = planned[0];
  const breaks = [...new Set(future.map(item => item.breakId).filter(Boolean))];
  const selected = planned.filter(item => item.date >= from && (action !== "pause" || item.date <= to));
  function choose(key: Action) {
    const start = planned.find(item => item.date >= lesson.date) ?? first;
    setFrom(start.date);
    setTo(start.date);
    setNotice("");
    setAction(key);
  }
  function apply() {
    if (!selected.length || !action) return;
    if (action === "move") {
      if (onMove) onMove(selected[0]);
      else setEditing(selected[0]);
      return;
    }
    const ids = new Set(selected.map(item => item.id));
    if (action === "pause") {
      const breakId = newRecordId();
      change(data => ({ ...data, lessons: data.lessons.map(item => ids.has(item.id)
        ? { ...item, status: "Отменено", charge: 0, reason: "Перерыв", breakId } : item) }));
      setNotice("Перерыв сохранён. Пропущено " + count(ids.size) + ".");
    } else {
      change(data => ({ ...data, lessons: data.lessons.filter(item => !ids.has(item.id)) }));
      setNotice("Повторение завершено с " + dateLabel(from) + ".");
      if (ids.has(lesson.id)) onEnd?.();
    }
    setAction(undefined);
  }
  return <section className="series-tools">
    <button className="series-toggle" type="button" aria-expanded={open} aria-controls={id}
      onClick={() => { setOpen(!open); setAction(undefined); }}>
      <span>Повторяющиеся занятия<small>{first ? "Ближайшее занятие " + slot(first) :
        breaks.length ? "В расписании перерыв" : "Будущих занятий нет"}</small></span>
      <ChevronDown size={18} aria-hidden="true" />
    </button>
    <div id={id} className="series-fold" inert={!open}><div>
      {!action ? <>
        {first && (Object.keys(titles) as Action[]).map(key =>
          <button type="button" key={key} className="series-row" onClick={() => choose(key)}>
            {titles[key]}<ChevronRight size={16} aria-hidden="true" />
          </button>)}
        {breaks.map(key => {
          const paused = future.filter(item => item.breakId === key);
          return <button type="button" className="series-row" key={key} onClick={() => {
            change(data => ({ ...data, lessons: data.lessons.map(item => paused.includes(item)
              ? { ...item, status: "Запланирован", reason: undefined, breakId: undefined } : item) }));
            setNotice("Занятия возвращены в расписание.");
          }}>{paused.length === 1 ? "Вернуть занятие " + slot(paused[0]) : "Вернуть занятия с " + dateLabel(paused[0].date) + " по " + dateLabel(paused[paused.length-1].date)}</button>;
        })}
        {!first && !breaks.length && <p>В этом расписании остались только прошедшие занятия.</p>}
        {notice && <p role="status">{notice}</p>}
      </> : <div className="series-form editor-form" key={action}>
        <strong>{titles[action]}</strong>
        <p>{action === "pause" ? "В выбранные дни занятия отменятся без списания. После перерыва расписание сохранится." :
          action === "end" ? "Все запланированные занятия с выбранной даты будут удалены. Прошедшие занятия и оплаты сохранятся." :
          "Выберите, с какого занятия изменить расписание. На следующем шаге укажите новую дату и время."}</p>
        <LessonDate label={action === "pause" ? "Первый день перерыва" : action === "end" ? "С какой даты прекратить занятия" : "Начиная с даты"}
          value={from} min={TODAY} onChange={value => { setFrom(value); if (value > to) setTo(value); }} />
        {action === "pause" && <LessonDate label="Последний день перерыва включительно" value={to} min={from} onChange={setTo} />}
        <p role="status">{!selected.length ? "На эти даты нет запланированных занятий." :
          (action === "end" ? "Будет удалено " : action === "pause" ? "Будет пропущено " : "Выбрано ") + count(selected.length)}
          {selected.slice(0,3).map(item => <span key={item.id}>{slot(item)}</span>)}
          {selected.length > 3 && <span>И ещё {count(selected.length - 3)}</span>}
        </p>
        <div className="series-buttons">
          <button type="button" className="mc-btn mc-btn-ghost" onClick={() => setAction(undefined)}>Назад</button>
          <button type="button" className={"mc-btn " + (action === "end" ? "mc-btn-danger" : "mc-btn-primary")}
            disabled={!selected.length} onClick={apply}>{action === "move" ? "Выбрать время" : action === "pause" ? "Подтвердить перерыв" : "Удалить занятия"}</button>
        </div>
      </div>}
    </div></div>
    {editing && <DemoLessonEditor date={editing.date} lesson={editing} applyFollowing
      close={() => setEditing(undefined)} saved={(_,result) => { setEditing(undefined); setAction(undefined); setNotice(result ?? "Расписание изменено"); }} />}
  </section>;
}
