"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Brand } from "./ui";
import {
  ProfessionFields,
  professionLabels,
  ServiceFields,
} from "./onboarding-fields";
import {
  professions,
  readService,
  type Profession,
} from "../server/validation";
import type { Draft } from "../server/workspace";

export function InviteForm({
  token,
  address,
  name,
  agreement,
  error,
}: {
  token: string;
  address: string;
  name: string;
  agreement: { terms: string; privacy: string };
  error?: string;
}) {
  const badName = error === "name" || error === "both";
  const badConsent = error === "consent" || error === "both";
  function setZone(event: FormEvent<HTMLFormElement>) {
    const input = event.currentTarget.elements.namedItem(
      "timezone",
    ) as HTMLInputElement;
    input.value = Intl.DateTimeFormat().resolvedOptions().timeZone;
  }

  return (
    <form action="/api/auth/accept" method="post" onSubmit={setZone}>
      <input type="hidden" name="token" value={token} />
      <input type="hidden" name="timezone" defaultValue="UTC" />
      <input type="hidden" name="termsVersion" value={agreement.terms} />
      <input type="hidden" name="privacyVersion" value={agreement.privacy} />
      <label>
        Имя и фамилия
        <input
          name="name"
          autoComplete="name"
          defaultValue={name}
          required
          maxLength={150}
          aria-invalid={badName}
          aria-describedby={badName ? "name-error" : undefined}
        />
      </label>
      {badName && (
        <small id="name-error" role="alert">
          Укажите имя.
        </small>
      )}
      <label>
        Почта
        <input type="email" value={address} readOnly />
      </label>
      <label className="check">
        <input
          type="checkbox"
          name="consent"
          value="yes"
          required
          aria-invalid={badConsent}
          aria-describedby={badConsent ? "consent-error" : undefined}
        />
        <span>
          Принимаю{" "}
          <a href="/terms" target="_blank" rel="noreferrer">
            условия
          </a>{" "}
          и
          <a href="/privacy" target="_blank" rel="noreferrer">
            {" "}
            политику конфиденциальности
          </a>
        </span>
      </label>
      {badConsent && (
        <small id="consent-error" role="alert">
          Подтвердите согласие с условиями и политикой.
        </small>
      )}
      <button className="primary">Войти</button>
    </form>
  );
}

export function ResendForm({
  address,
  resendAt,
}: {
  address: string;
  resendAt: number;
}) {
  const [available, setAvailable] = useState(false);
  useEffect(() => {
    const timer = window.setTimeout(
      () => setAvailable(true),
      Math.max(0, resendAt - Date.now()),
    );
    return () => window.clearTimeout(timer);
  }, [resendAt]);

  return (
    <form action="/api/auth/request" method="post">
      <input type="hidden" name="email" value={address} />
      <button className="secondary" disabled={!available}>
        Отправить ещё раз
      </button>
    </form>
  );
}

export function LiveCabinet({ children }: { children: ReactNode }) {
  return (
    <div className="onboarding">
      <header className="on-top">
        <Brand />
        <form action="/api/auth/logout" method="post">
          <button>Выйти</button>
        </form>
      </header>
      {children}
    </div>
  );
}

export function LiveOnboarding({
  step,
  profession,
  other,
  services,
}: {
  step: "profession" | "services";
  profession: Profession | null;
  other: string;
  services: Draft[];
}) {
  const [selected, setSelected] = useState(profession);
  const [custom, setCustom] = useState(other);
  const [drafts, setDrafts] = useState(services);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const router = useRouter();
  const isProfession = step === "profession";
  const submitted = drafts.filter(({ id, touched }) => id || touched);
  const valid = isProfession
    ? !!selected && (selected !== "other" || !!custom.trim())
    : submitted.length > 0 && submitted.every((item) => readService(item));

  async function save(endpoint: string, value: unknown) {
    setBusy(true);
    setError("");
    try {
      const result = await fetch("/api/onboarding/" + endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(value),
      });
      if (result.status === 401) {
        router.replace("/login");
        return;
      }
      if (!result.ok) {
        setError("Не удалось сохранить. Проверьте поля и попробуйте ещё раз.");
        return;
      }
      const { next } = await result.json();
      router.push(next);
      router.refresh();
    } catch {
      setError("Не удалось связаться с сервером. Попробуйте ещё раз.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <LiveCabinet>
      <main className="on-content">
        <h1>{isProfession ? "Чем вы занимаетесь?" : "Что вы проводите?"}</h1>
        {isProfession ? (
          <ProfessionFields
            profession={
              selected ? professionLabels[professions.indexOf(selected)] : ""
            }
            other={custom}
            selectProfession={(name) =>
              setSelected(professions[professionLabels.indexOf(name)])
            }
            selectOther={setCustom}
          />
        ) : (
          <>
            <p>
              Укажите цену хотя бы одной услуги. Для бесплатной услуги введите 0
              ₽.
            </p>
            <ServiceFields
              live
              services={drafts}
              service={(index, patch) =>
                setDrafts((rows) =>
                  rows.map((row, i) =>
                    i === index ? { ...row, ...patch, touched: true } : row,
                  ),
                )
              }
              remove={(index) =>
                setDrafts((rows) => rows.filter((_, i) => i !== index))
              }
              add={() =>
                setDrafts((rows) => [
                  ...rows,
                  {
                    name: "",
                    minutes: 60,
                    price: "",
                    group: false,
                    capacity: 2,
                    touched: true,
                  },
                ])
              }
            />
          </>
        )}
        {error && <p role="alert">{error}</p>}
      </main>
      <footer className="on-footer">
        <div className="step-track" aria-label="Прогресс настройки">
          {["Профессия", "Услуги", "Рабочие часы", "Сводка дня"].map(
            (label, index) => (
              <span key={label} data-lit={index <= (isProfession ? 0 : 1)}>
                <i>{!isProfession && index === 0 ? "✓" : index + 1}</i>
                {label}
              </span>
            ),
          )}
        </div>
        <div className="on-buttons">
          {!isProfession && (
            <button disabled={busy} onClick={() => save("drafts", drafts)}>
              Назад
            </button>
          )}
          <span />
          <button
            className="primary"
            disabled={!valid || busy}
            onClick={() =>
              isProfession
                ? save("profession", { profession: selected, other: custom })
                : save("services", submitted)
            }
          >
            {busy ? "Сохраняем…" : "Далее"}
          </button>
        </div>
      </footer>
    </LiveCabinet>
  );
}
