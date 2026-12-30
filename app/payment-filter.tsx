import { useEffect, useId, useLayoutEffect, useRef, useState, type KeyboardEvent, type RefObject } from "react";
import { CalendarDays, Check, ChevronDown } from "lucide-react";

type Props = {
  label: string;
  month?: boolean;
  buttonRef?: RefObject<HTMLButtonElement | null>;
  inlineLabel?: boolean;
  placeholder?: string;
  value: string;
  options: [string, string][];
  onChange: (value: string) => void;
};

export function PaymentFilter({ buttonRef, label, month, value, options, onChange, inlineLabel, placeholder }: Props) {
  const id = useId();
  const root = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const fallback = useRef<HTMLButtonElement>(null);
  const trigger = buttonRef ?? fallback;
  const [active, setActive] = useState<number | null>(null);
  const selected = Math.max(0, options.findIndex(([key]) => key === value));
  const open = active !== null;

  useEffect(() => {
    if (!open) return;
    function outside(event: PointerEvent) {
      if (!root.current?.contains(event.target as Node)) setActive(null);
    }
    document.addEventListener("pointerdown", outside);
    return () => document.removeEventListener("pointerdown", outside);
  }, [open]);

  useLayoutEffect(() => {
    const menu = list.current;
    const button = trigger.current;
    if (!open || !menu || !button) return;
    function position() {
      if (!menu || !button) return;
      const rect = button.getBoundingClientRect();
      const body = button.closest(".drawer-body")?.getBoundingClientRect();
      const below = (body?.bottom ?? window.innerHeight) - rect.bottom;
      const spaceAbove = rect.top - (body?.top ?? 0);
      const above = below < menu.scrollHeight + 16 && spaceAbove > below;
      menu.dataset.above = String(above);
      menu.style.setProperty("--room", Math.max(0, (above ? spaceAbove : below) - 16) + "px");
      if (body) return;
      const left = month ? rect.left : rect.right - menu.offsetWidth;
      const clamped = Math.max(8, Math.min(left, window.innerWidth - menu.offsetWidth - 8));
      // On narrow screens the menu is positioned outside the scrolling strip.
      const parent = menu.offsetParent;
      const origin = parent ? parent.getBoundingClientRect().left : rect.left;
      menu.style.left = clamped - origin + "px";
    }
    position();
    window.addEventListener("resize", position);
    window.addEventListener("scroll", position, true);
    return () => {
      window.removeEventListener("resize", position);
      window.removeEventListener("scroll", position, true);
    };
  }, [open, month, trigger]);

  useLayoutEffect(() => {
    if (active === null || !list.current) return;
    const menu = list.current;
    const item = menu.children[active] as HTMLElement;
    if (!item) return;
    const top = item.offsetTop;
    const bottom = top + item.offsetHeight;
    if (top < menu.scrollTop) menu.scrollTop = top;
    else if (bottom > menu.scrollTop + menu.clientHeight) menu.scrollTop = bottom - menu.clientHeight;
  }, [active]);

  function choose(index: number) {
    setActive(null);
    trigger.current?.focus({ preventScroll: true });
    const key = options[index][0];
    if (key !== value) onChange(key);
  }

  function keyboard(event: KeyboardEvent<HTMLButtonElement>) {
    const last = options.length - 1;
    switch (event.key) {
      case "ArrowDown": setActive(active === null ? selected : Math.min(active + 1, last)); break;
      case "ArrowUp": setActive(active === null ? selected : Math.max(active - 1, 0)); break;
      case "Home": setActive(0); break;
      case "End": setActive(last); break;
      case "Escape":
        if (!open) return;
        event.stopPropagation();
        setActive(null);
        break;
      case "Enter":
      case " ":
        if (active === null) setActive(selected);
        else choose(active);
        break;
      case "Tab": setActive(null); return;
      default: return;
    }
    event.preventDefault();
  }

  return (
    <div ref={root} className={month ? "payment-filter month-select" : "payment-filter"}>
      <button ref={trigger} className="filter-trigger" type="button" role="combobox"
        disabled={!options.length} aria-label={label} aria-controls={open ? id : undefined} aria-expanded={open}
        aria-activedescendant={open ? id + "-" + active : undefined}
        onKeyDown={keyboard} onBlur={() => setActive(null)}
        onClick={() => setActive(open ? null : selected)}>
        {month && <CalendarDays size={14} aria-hidden="true" />}
        {inlineLabel && <span className="filter-prefix">{label}</span>}
        <span>{!value && placeholder ? placeholder : options[selected]?.[1]}</span>
        <ChevronDown size={14} aria-hidden="true" />
      </button>
      {open && (
        <div ref={list} id={id} role="listbox" aria-label={label} className="menu-popover filter-list"
          onMouseDown={event => event.preventDefault()}>
          {options.map(([key, text], index) => (
            <button type="button" role="option" key={key} tabIndex={-1} id={id + "-" + index}
              aria-selected={value === key} data-active={index === active}
              onClick={() => choose(index)}>
              {text}{value === key && <Check size={16} aria-hidden="true" />}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
