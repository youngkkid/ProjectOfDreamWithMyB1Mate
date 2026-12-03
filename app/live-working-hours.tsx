"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { validWorkingDay, type WorkingDay } from "../server/validation";
import { WorkingHoursFields } from "./onboarding-fields";

const labels: Record<string, string> = {
  UTC: "UTC",
  "Europe/Moscow": "Москва",
  "Asia/Yekaterinburg": "Екатеринбург",
  "Asia/Novosibirsk": "Новосибирск",
};

export function LiveWorkingHours({
  initialZone,
  initialDays,
  editing,
}: {
  initialZone: string;
  initialDays: WorkingDay[];
  editing: boolean;
}) {
  const router = useRouter();
  const [zone, setZone] = useState(initialZone);
  const [days, setDays] = useState(initialDays);
  const [changeZone, setChangeZone] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const valid = days.every(validWorkingDay);
  const offset = new Intl.DateTimeFormat("ru", {
    timeZone: zone,
    timeZoneName: "shortOffset",
  })
    .formatToParts()
    .find(({ type }) => type === "timeZoneName")?.value;

  async function submit(action: "save" | "skip") {
    setBusy(true);
    setError("");
    try {
      const result = await fetch("/api/onboarding/hours", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          action === "save" ? { action, zone, days } : { action, zone },
        ),
      });
      if (result.status === 401) {
        router.replace("/login");
        return;
      }
      if (!result.ok) {
        setError(
          "Не удалось сохранить рабочие часы. Проверьте поля и попробуйте ещё раз.",
        );
        return;
      }
      router.push("/onboarding/telegram");
      router.refresh();
    } catch {
      setError("Не удалось связаться с сервером. Попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="box stack">
      <h2>Рабочие часы</h2>
      <p>
        Рабочие часы определяют, когда будут доступны окна для онлайн-записи.
      </p>
      {changeZone ? (
        <div>
          <label htmlFor="working-hours-zone">Часовой пояс</label>
          <select
            id="working-hours-zone"
            value={zone}
            onChange={(event) => setZone(event.target.value)}
          >
            {Array.from(
              new Set([
                initialZone,
                ...Object.keys(labels),
                ...Intl.supportedValuesOf("timeZone"),
              ]),
            ).map((value) => (
              <option key={value} value={value}>
                {labels[value] ?? value}
              </option>
            ))}
          </select>
        </div>
      ) : (
        <div className="row-between">
          <span>
            Часовой пояс · {labels[zone] ?? zone}
            {offset ? " · " + offset : ""}
          </span>
          <button
            type="button"
            className="text-button"
            onClick={() => setChangeZone(true)}
          >
            Изменить часовой пояс
          </button>
        </div>
      )}
      <WorkingHoursFields
        days={days}
        update={(index, patch) =>
          setDays((current) =>
            current.map((day, i) => (i === index ? { ...day, ...patch } : day)),
          )
        }
      />
      {!valid && (
        <p role="status">
          Для рабочего дня укажите время окончания позже начала.
        </p>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="chips">
        <Link href={editing ? "/onboarding/telegram" : "/onboarding/services"}>
          Назад
        </Link>
        {!editing && (
          <button
            className="secondary"
            disabled={busy}
            onClick={() => submit("skip")}
          >
            Пропустить
          </button>
        )}
        <button
          className="primary"
          disabled={!valid || busy}
          onClick={() => submit("save")}
        >
          Сохранить часы
        </button>
      </div>
    </section>
  );
}
