"use client";
import {
  useLayoutEffect,
  useRef,
  useId,
  type ReactNode,
  type RefObject,
} from "react";
import { X } from "lucide-react";
export function Mark({
  size = 32,
  tone = "light",
}: {
  size?: number;
  tone?: "light" | "dark";
}) {
  // Logo mark «Укладка»: three bars on a tile. On dark surfaces the tile is lifted.
  return (
    <svg
      className="uk-mark"
      width={size}
      height={size}
      viewBox="0 0 32 32"
      aria-hidden="true"
    >
      <rect
        width="32"
        height="32"
        rx="8.6"
        fill={tone === "dark" ? "var(--graphite-tile)" : "var(--graphite)"}
      />
      <rect x="14.72" y="9.12" width="9.6" height="3.2" rx="1.44" fill="var(--accent)" opacity=".33" />
      <rect x="10.24" y="14.4" width="14.08" height="3.2" rx="1.44" fill="var(--accent)" opacity=".67" />
      <rect x="6.4" y="19.68" width="17.92" height="3.2" rx="1.44" fill="var(--accent)" />
    </svg>
  );
}
export function Brand({
  tone = "light",
  size = 32,
}: { tone?: "light" | "dark"; size?: number } = {}) {
  return (
    <span className="brand uk-brand" data-tone={tone}>
      <Mark size={size} tone={tone} />
      Уклад
    </span>
  );
}
const splashHints = [
  "10:00 · Маша Ковалёва",
  "+6 000 ₽ · оплата",
  "Пакет: осталось 3 из 8",
  "Илья подтвердил занятие",
];
export function SplashScreen({
  leaving = false,
  status = "Собираем ваше расписание…",
}: {
  leaving?: boolean;
  status?: string;
}) {
  return (
    <main className={"uk-splash" + (leaving ? " is-leaving" : "")}>
      <div className="uk-splash-grid" aria-hidden="true" />
      <div className="uk-splash-hints" aria-hidden="true">
        {splashHints.map((hint) => (
          <span key={hint}>{hint}</span>
        ))}
      </div>
      <div className="uk-splash-center">
        <span className="uk-splash-mark" aria-hidden="true">
          <i />
          <i />
          <i />
        </span>
        <div>
          <p className="uk-splash-name">Уклад</p>
          <p className="uk-splash-status" role="status">
            {status}
          </p>
        </div>
      </div>
      <small className="uk-splash-foot">Закрытая бета</small>
    </main>
  );
}
// Keep the dialog in the top layer until its exit completes. This also
// prevents the dismissing pointer event from reaching controls underneath.
export function usePaymentPanel(onClosed: () => void) {
  const panelRef = useRef<HTMLDialogElement>(null);
  function close() {
    const dialog = panelRef.current;
    if (!dialog?.open) return;
    if (dialog.dataset.closing) return;
    dialog.dataset.closing = "true";
    const finish = () => {
      if (panelRef.current === dialog && dialog.open) onClosed();
    };
    const animation = dialog.getAnimations().find(
      item => "animationName" in item && item.animationName === "payment-exit",
    );
    if (!animation) finish();
    else animation.finished.then(finish, finish);
  }
  return { panelRef, close };
}

export function Panel({
  title,
  panelRef,
  close,
  children,
  centered = false,
  nonModal = false,
  opener,
  initialFocus,
  headingBefore,
  headingAfter,
  headerAction,
}: {
  panelRef?: RefObject<HTMLDialogElement | null>;
  centered?: boolean;
  nonModal?: boolean;
  opener?: RefObject<HTMLElement | null>;
  initialFocus?: RefObject<HTMLElement | null>;
  headingBefore?: ReactNode;
  headingAfter?: ReactNode;
  headerAction?: ReactNode;
  title: string;
  close: () => void;
  children: ReactNode;
}) {
  const fallbackRef = useRef<HTMLDialogElement>(null);
  const startedOutside = useRef(false);
  const ref = panelRef ?? fallbackRef,
    closeButton = useRef<HTMLButtonElement>(null),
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
      // The dialog must be open before its close button can receive focus.
      const focusTarget = initialFocus?.current ?? closeButton.current;
      focusTarget?.focus({ preventScroll: true });
    }
    function handleEscape(event: KeyboardEvent) {
      if (
        event.key === "Escape" &&
        !event.defaultPrevented &&
        dialog.open &&
        !document.querySelector("dialog:modal") &&
        Array.from(document.querySelectorAll("dialog[open]")).at(-1) === dialog &&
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
  }, [centered, nonModal, opener, initialFocus, ref]);
  return (
    <dialog
      ref={ref}
      aria-labelledby={id}
      data-payment-panel={panelRef ? "" : undefined}
      onPointerDown={(event) => {
        startedOutside.current = event.target === event.currentTarget && event.button === 0;
      }}
      onPointerCancel={() => { startedOutside.current = false; }}
      onClickCapture={event => {
        if (event.currentTarget.dataset.closing) {
          event.preventDefault();
          event.stopPropagation();
        }
      }}
      className={"drawer " + (centered ? "centered" : "side-panel")}
      onCancel={(e) => {
        e.preventDefault();
        close();
      }}
      onClick={(e) => {
        if (panelRef && !startedOutside.current) return;
        startedOutside.current = false;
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
          <div>
            {headingBefore}
            <h2 id={id}>{title}</h2>
            {headingAfter}
          </div>
          {headerAction}
          <button
            className="icon-action"
            ref={headerAction ? closeButton : undefined}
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
  disabledOptions,
}: {
  disabledOptions?: string[];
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
          disabled={disabledOptions?.includes(option)}
          onClick={() => onChange(option)}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
