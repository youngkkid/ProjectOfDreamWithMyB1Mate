"use client";

import { useState } from "react";
import {
  BookOpen,
  Dumbbell,
  Compass,
  Shapes,
  Check,
  ChevronDown,
  Plus,
} from "lucide-react";
import { Choice } from "./ui";
import type { WorkingDay } from "../server/validation";
import type { Service } from "./model";

export const professionLabels = ["Репетитор", "Тренер", "Ментор", "Другое"];
const icons = [BookOpen, Dumbbell, Compass, Shapes];
const subtitles = [
  "Уроки, ученики, домашние задания",
  "Тренировки, персональные и групповые",
  "Консультации и сопровождение",
  "Напишете, чем занимаетесь",
];

export function ProfessionFields({
  profession,
  other,
  selectProfession,
  selectOther,
}: {
  profession: string;
  other: string;
  selectProfession: (value: string) => void;
  selectOther: (value: string) => void;
}) {
  return (
    <>
      <div className="profession-grid">
        {professionLabels.map((n, i) => {
          const Icon = icons[i];
          return (
            <button
              key={n}
              aria-pressed={profession === n}
              onClick={() => selectProfession(n)}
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
            onChange={(e) => selectOther(e.target.value)}
          />
        </label>
      )}
    </>
  );
}

export function ServiceFields({
  services,
  service,
  remove,
  add,
  live = false,
}: {
  services: Service[];
  service: (index: number, patch: Partial<Service>) => void;
  remove: (index: number) => void;
  add: () => void;
  live?: boolean;
}) {
  const [open, setOpen] = useState(0);
  return (
    <div className="stack">
      {services.map((s, i) => (
        <section className="box" key={i}>
          <button
            className="row-between full"
            aria-expanded={open === i}
            onClick={() => setOpen(open === i ? -1 : i)}
          >
            <b>{s.name || "Новая услуга"}</b>
            <span>
              {s.minutes} мин ·{" "}
              {live && !s.price
                ? "Цена не указана"
                : live && /^0+$/.test(s.price)
                  ? "Бесплатно"
                  : (s.price || "0") + " ₽"}{" "}
              <ChevronDown size={14} />
            </span>
          </button>
          {open === i && (
            <div className="form-grid">
              <label>
                Название
                <input
                  value={s.name}
                  maxLength={80}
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
                    onChange={(e) => service(i, { price: e.target.value })}
                  />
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
              {services.length > 1 && (
                <button
                  className="text-button"
                  onClick={() => {
                    remove(i);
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
          setOpen(services.length);
          add();
        }}
      >
        <Plus size={16} />
        Ещё услуга
      </button>
    </div>
  );
}

const weekdays = [
  "Понедельник",
  "Вторник",
  "Среда",
  "Четверг",
  "Пятница",
  "Суббота",
  "Воскресенье",
];

export function WorkingHoursFields({
  days,
  update,
}: {
  days: WorkingDay[];
  update: (index: number, patch: Partial<WorkingDay>) => void;
}) {
  return days.map((day, index) => (
    <div className="hour-row" key={weekdays[index]}>
      <label className="check">
        <input
          type="checkbox"
          checked={day.active}
          onChange={(event) => update(index, { active: event.target.checked })}
        />
        {weekdays[index]}
      </label>
      {day.active ? (
        <div className="time-pair">
          <input
            type="time"
            aria-label={weekdays[index] + " с"}
            value={day.from}
            onChange={(event) => update(index, { from: event.target.value })}
          />{" "}
          —{" "}
          <input
            type="time"
            aria-label={weekdays[index] + " до"}
            value={day.to}
            min={day.from}
            onChange={(event) => update(index, { to: event.target.value })}
          />
        </div>
      ) : (
        <small>Выходной</small>
      )}
    </div>
  ));
}
