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
export function Brand({ animated = false }: { animated?: boolean } = {}) {
  return (
    <span className="brand">
      {animated ? (
        <svg className="splash-mark" viewBox="0 0 132 132" aria-hidden="true">
          <rect width="132" height="132" rx="35.6" fill="var(--graphite)" />
          <g fill="var(--accent)">
            <rect
              x="60.72"
              y="37.62"
              width="39.6"
              height="13.2"
              rx="5.94"
              opacity=".33"
            />
            <rect
              x="42.24"
              y="59.4"
              width="58.08"
              height="13.2"
              rx="5.94"
              opacity=".67"
            />
            <rect x="26.4" y="81.18" width="73.92" height="13.2" rx="5.94" />
          </g>
        </svg>
      ) : (
        <Image src="/icon.svg" width={32} height={32} alt="" />
      )}
      Уклад
    </span>
  );
}
export function Panel({
  title,
  close,
  children,
  centered = false,
  nonModal = false,
  opener,
  initialFocus,
}: {
  centered?: boolean;
  nonModal?: boolean;
  opener?: RefObject<HTMLElement | null>;
  initialFocus?: RefObject<HTMLElement | null>;
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const ref = useRef<HTMLDialogElement>(null),
    id = useId();
  const closeRef = useRef(close);
  useLayoutEffect(() => {
    closeRef.current = close;
  }, [close]);
  useLayoutEffect(() => {
    const dialog = ref.current!;
    // A caller may point to a new opener when the same item moves in the UI.
    const getOpener = () => opener?.current;
    const trigger = getOpener() ?? document.activeElement;
    const phone = window.matchMedia("(max-width: 600px)");
    function syncMode() {
      if (dialog.open) dialog.close();
      if (!nonModal || centered || phone.matches) dialog.showModal();
      else dialog.show();
      initialFocus?.current?.focus({ preventScroll: true });
    }
    function handleEscape(event: KeyboardEvent) {
      if (
        event.key === "Escape" &&
        !event.defaultPrevented &&
        dialog.open &&
        !document.querySelector("dialog:modal") &&
        nonModal &&
        !centered &&
        !phone.matches
      ) {
        event.preventDefault();
        closeRef.current();
      }
    }
    syncMode();
    phone.addEventListener("change", syncMode);
    document.addEventListener("keydown", handleEscape);
    return () => {
      phone.removeEventListener("change", syncMode);
      document.removeEventListener("keydown", handleEscape);
      const restoreFocus =
        dialog.contains(document.activeElement) ||
        document.activeElement === document.body;
      dialog.close();
      const currentOpener = getOpener();
      if (
        restoreFocus &&
        currentOpener?.isConnected &&
        currentOpener !== trigger
      ) {
        currentOpener.focus();
      } else if (
        restoreFocus &&
        trigger instanceof HTMLElement &&
        trigger.isConnected
      ) {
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
  }, [centered, nonModal, opener, initialFocus]);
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
        if (e.target !== e.currentTarget || !e.currentTarget.matches(":modal"))
          return;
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
