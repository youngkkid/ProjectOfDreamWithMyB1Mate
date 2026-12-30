import { useId, useLayoutEffect, useRef, useState, type RefObject } from "react";
import { CalendarDays, ChevronLeft, ChevronRight } from "lucide-react";
import { dateLabel, monday, shift, TODAY } from "./model";

function nextMonth(first: string) {
  return shift(first, 32).slice(0, 7) + "-01";
}

export function LessonDate({ label, value, min, onChange, buttonRef, name }: {
  label: string;
  value: string;
  min: string;
  onChange: (day: string) => void;
  buttonRef?: RefObject<HTMLButtonElement | null>;
  name?: string;
}) {
  const local = useRef<HTMLButtonElement>(null);
  const trigger = buttonRef ?? local;
  const root = useRef<HTMLDivElement>(null);
  const id = useId();
  const [cursor, setCursor] = useState("");
  const first = cursor ? cursor.slice(0, 7) + "-01" : "";
  const start = first && monday(first);
  const next = first && nextMonth(first);
  const text = value ? dateLabel(value, { weekday:"short", day:"numeric", month:"short" }).replace(/\.$/, "") : "Выбрать дату";

  useLayoutEffect(() => {
    if (!cursor) return;
    const field = root.current;
    const grid = field?.querySelector<HTMLElement>(".lesson-month");
    grid?.querySelector<HTMLElement>('[tabindex="0"]')?.focus({preventScroll:true});
    grid?.scrollIntoView({block:"nearest"});
    function outside(e: PointerEvent) {
      if (!field?.contains(e.target as Node)) setCursor("");
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [cursor]);

  function close() {
    setCursor("");
    trigger.current?.focus({preventScroll:true});
  }
  function move(day: string) { setCursor(day < min ? min : day); }
  return <div className="lesson-date" ref={root}
    onBlur={e => { if (!e.currentTarget.contains(e.relatedTarget)) setCursor(""); }}
    onKeyDown={e => {
      if (cursor && e.key === "Escape") { e.preventDefault(); e.stopPropagation(); close(); }
    }}>
    <span className="mc-label">{label}</span>
    {name && <input type="hidden" name={name} value={value} />}
    <button type="button" className="lesson-date-trigger" ref={trigger}
      aria-label={label + ", " + (value ? dateLabel(value,{day:"numeric",month:"long",year:"numeric"}) : text)}
      aria-expanded={!!cursor} aria-controls={cursor ? id : undefined}
      onClick={() => cursor ? close() : move(value || TODAY)}>
      <CalendarDays size={16} aria-hidden="true"/><span>{text}</span>
    </button>
    {cursor && <div className="lesson-month" id={id} role="group" aria-label={label}>
      <div className="lesson-month-nav">
        <button type="button" aria-label="Предыдущий месяц" disabled={first <= min}
          onClick={() => move(shift(first,-1))}><ChevronLeft size={16}/></button>
        <strong aria-live="polite">{dateLabel(first,{month:"long",year:"numeric"})}</strong>
        <button type="button" aria-label="Следующий месяц" onClick={() => move(next)}><ChevronRight size={16}/></button>
      </div>
      {["Пн","Вт","Ср","Чт","Пт","Сб","Вс"].map(d => <small key={d}>{d}</small>)}
      {Array.from({length:42},(_,i) => {
        const d = shift(start,i);
        if (d >= next && monday(d) >= next) return null;
        return <button type="button" key={d} disabled={d < min} tabIndex={cursor === d ? 0 : -1}
          aria-label={dateLabel(d)} aria-current={d === TODAY ? "date" : undefined}
          aria-pressed={d === value} data-outside={d < first || d >= next}
          onKeyDown={e => {
            const step: Record<string,number> = { ArrowLeft:-1, ArrowRight:1, ArrowUp:-7, ArrowDown:7 };
            if (step[e.key]) { e.preventDefault(); move(shift(d, step[e.key])); }
          }}
          onClick={() => { onChange(d); close(); }}>{Number(d.slice(-2))}</button>;
      })}
    </div>}
  </div>;
}
