"use client";
import Image from "next/image";
import {
  useLayoutEffect,
  useRef,
  useId,
  type ReactNode,
  type RefObject,
} from "react";
import { X } from "lucide-react";
export function Brand() {
  return (
    <span className="brand">
      <Image src="/icon.svg" width={32} height={32} alt="" />
      Уклад
    </span>
  );
}
export function Panel({
  title,
  close,
  children,
  centered = false,
  opener,
}: {
  centered?: boolean;
  opener?: RefObject<HTMLElement | null>;
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    id = useId();
  useLayoutEffect(() => {
    const dialog = ref.current!;
    const trigger = opener?.current ?? document.activeElement;
    dialog.showModal();
    return () => {
      dialog.close();
      if (trigger instanceof HTMLElement && trigger.isConnected) {
        trigger.focus({ preventScroll: true });
      }
      requestAnimationFrame(() => {
        if (
          document.activeElement === document.body &&
          !document.querySelector("dialog[open]")
        ) {
          document.getElementById("work")?.focus({ preventScroll: true });
        }
      });
    };
  }, [opener]);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      className={"drawer " + (centered ? "centered" : "side-panel")}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (e.target !== e.currentTarget) return;
        const { left, right, top, bottom } =
          e.currentTarget.getBoundingClientRect();
        if (
          e.clientX < left ||
          e.clientX > right ||
          e.clientY < top ||
          e.clientY > bottom
        )
          close();
      }}
    >
      <div className="drawer-layout">
        <header className="row-between">
          <h2 id={id}>{title}</h2>
          <button
            className="icon-action"
            aria-label="Закрыть панель"
            onClick={close}
          >
            <X size={20} />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
export function Choice({
  options,
  value,
  onChange,
  label,
}: {
  options: string[];
  value: string;
  onChange: (v: string) => void;
  label: string;
}) {
  return (
    <div className="choices" role="group" aria-label={label}>
      {options.map((option) => (
        <button
          type="button"
          key={option}
          aria-pressed={option === value}
          onClick={() => onChange(option)}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
