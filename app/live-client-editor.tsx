"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { ClientField } from "../server/client-input";
import type { ClientRecord } from "../server/clients";
import { Panel } from "./ui";

const messages: Record<ClientField, string> = {
  name: "Введите имя длиной от 1 до 80 символов.",
  telegram:
    "Ник должен содержать от 5 до 32 латинских букв, цифр или знаков подчёркивания.",
  phone: "Введите российский номер или международный номер с +.",
  about: "Заметка может содержать до 2 000 символов.",
};

export function ClientEditor({
  pupil,
  record,
}: {
  pupil: boolean;
  record?: ClientRecord;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        className={record ? "secondary" : "primary"}
        onClick={() => setOpen(true)}
      >
        {record
          ? "Редактировать"
          : pupil
            ? "Добавить ученика"
            : "Добавить клиента"}
      </button>
      {open && (
        <ClientEditorPanel
          pupil={pupil}
          record={record}
          close={() => setOpen(false)}
        />
      )}
    </>
  );
}

function ClientEditorPanel({
  pupil,
  record,
  close,
}: {
  pupil: boolean;
  record?: ClientRecord;
  close: () => void;
}) {
  const router = useRouter();
  const nameInput = useRef<HTMLInputElement>(null);
  const creationKey = useRef<string>(null);
  const pending = useRef(false);
  const [busy, setBusy] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [fields, setFields] = useState<ClientField[]>([]);
  const [error, setError] = useState("");
  const [added, setAdded] = useState<ClientRecord | null>(null);

  useEffect(() => {
    nameInput.current?.focus();
  }, []);

  function dismiss() {
    if (
      pending.current ||
      (dirty && !window.confirm("Закрыть без сохранения?"))
    )
      return false;
    close();
    return true;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current) return;
    const form = event.currentTarget;
    const button = (event.nativeEvent as SubmitEvent)
      .submitter as HTMLButtonElement | null;
    const more = button?.value === "more";
    pending.current = true;
    setBusy(true);
    setFields([]);
    setError("");
    try {
      const headers = new Headers({ "Content-Type": "application/json" });
      if (!record) {
        creationKey.current ??= crypto.randomUUID();
        headers.set("Idempotency-Key", creationKey.current);
      }
      const result = await fetch(
        record ? "/api/clients/" + record.id : "/api/clients",
        {
          method: record ? "PATCH" : "POST",
          headers,
          body: JSON.stringify(Object.fromEntries(new FormData(form))),
        },
      );
      if (result.status === 401) {
        close();
        router.replace("/login");
        return;
      }
      if (result.status === 422) {
        const data = await result.json();
        if (Array.isArray(data.fields) && data.fields.length)
          setFields(data.fields);
        else setError("Не удалось сохранить карточку.");
        return;
      }
      if (!result.ok) {
        setError("Не удалось сохранить карточку. Попробуйте ещё раз.");
        return;
      }
      const saved: ClientRecord = await result.json();
      setDirty(false);
      if (more && !record) {
        creationKey.current = null;
        setAdded(saved);
        form.reset();
        nameInput.current?.focus();
      } else {
        close();
        if (!record) router.push("/clients/" + saved.id);
      }
      router.refresh();
    } catch {
      setError("Не удалось связаться с сервером. Попробуйте ещё раз.");
    } finally {
      pending.current = false;
      setBusy(false);
    }
  }

  function fieldError(field: ClientField) {
    return fields.includes(field) ? (
      <small id={"client-error-" + field} role="alert">
        {messages[field]}
      </small>
    ) : null;
  }

  function accessibility(field: ClientField) {
    return {
      "aria-invalid": fields.includes(field) || undefined,
      "aria-describedby": fields.includes(field)
        ? "client-error-" + field
        : undefined,
    };
  }

  return (
    <Panel
      title={
        record
          ? "Редактировать карточку"
          : pupil
            ? "Новый ученик"
            : "Новый клиент"
      }
      close={dismiss}
      centered
    >
      <form
        className="form-grid"
        onSubmit={submit}
        onChange={() => setDirty(true)}
      >
        {added && (
          <p role="status">
            {added.name} · карточка создана.{" "}
            <Link
              href={"/clients/" + added.id}
              onClick={(event) => {
                if (!dismiss()) event.preventDefault();
              }}
            >
              Открыть
            </Link>
          </p>
        )}
        <label>
          Имя
          <input
            ref={nameInput}
            name="name"
            required
            maxLength={80}
            defaultValue={record?.name ?? ""}
            {...accessibility("name")}
          />
        </label>
        {fieldError("name")}
        <label>
          Telegram
          <input
            name="telegram"
            maxLength={64}
            placeholder="@username"
            defaultValue={record?.telegram ?? ""}
            {...accessibility("telegram")}
          />
        </label>
        {fieldError("telegram")}
        <label>
          Телефон
          <input
            name="phone"
            type="tel"
            maxLength={64}
            placeholder="+7 900 123-45-67"
            defaultValue={record?.phone ?? ""}
            {...accessibility("phone")}
          />
        </label>
        {fieldError("phone")}
        <label>
          {pupil ? "Об ученике" : "О клиенте"}
          <textarea
            name="about"
            rows={3}
            maxLength={2000}
            defaultValue={record?.about ?? ""}
            {...accessibility("about")}
          />
        </label>
        {fieldError("about")}
        {error && <p role="alert">{error}</p>}
        <div className="chips">
          <button type="submit" className="primary" disabled={busy}>
            {busy ? "Сохраняем…" : "Сохранить"}
          </button>
          {!record && (
            <button
              type="submit"
              className="secondary"
              value="more"
              disabled={busy}
            >
              Сохранить и добавить ещё
            </button>
          )}
        </div>
      </form>
    </Panel>
  );
}
