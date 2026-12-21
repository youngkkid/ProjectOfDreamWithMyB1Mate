"use client";
import { useEffect } from "react";
import Link from "next/link";
import {
  CalendarDays,
  CircleHelp,
  CreditCard,
  House,
  LogOut,
  Send,
  SlidersHorizontal,
  UsersRound,
} from "lucide-react";
import { getDebtors } from "./payments-data";
import { useDemo } from "./store";
import { Brand } from "./ui";
export function Workspace({
  path,
  children,
  signOut,
}: {
  path: string;
  children: React.ReactNode;
  signOut: () => void;
}) {
  const { records, profile } = useDemo();
  // Pointer-initiated focus restoration must not display keyboard-only rings.
  useEffect(() => {
    const root = document.documentElement;
    const pointer = () => { root.dataset.inputModality = "pointer"; };
    const keyboard = (event: KeyboardEvent) => {
      if (!event.metaKey && !event.ctrlKey && !event.altKey) root.dataset.inputModality = "keyboard";
    };
    document.addEventListener("pointerdown", pointer, true);
    document.addEventListener("keydown", keyboard, true);
    return () => {
      document.removeEventListener("pointerdown", pointer, true);
      document.removeEventListener("keydown", keyboard, true);
      delete root.dataset.inputModality;
    };
  }, []);
  const initials = profile.first.charAt(0) + profile.last.charAt(0);
  const onProfile = path === "/profile";
  const inProfile = onProfile || path.startsWith("/settings/") || path === "/services" || path === "/messages";
  const links = [
    { href: "/home", name: "Главная", icon: House },
    { href: "/calendar", name: "Календарь", icon: CalendarDays },
    { href: "/clients", name: "Ученики", icon: UsersRound },
    { href: "/payments", name: "Оплаты", icon: CreditCard },
  ];
  const debtors = getDebtors(records).length;
  return (
    <div className={"app-shell" + (path === "/home" ? " mc-home-shell" : "")}>
      <a className="skip" href="#work">
        К содержанию
      </a>
      <nav className="sidebar" aria-label="Основное меню">
        <div className="sidebar-title">
          <Brand tone="dark" />
        </div>
        <Link
          className="profile"
          href="/profile"
          aria-current={onProfile ? "page" : undefined}
        >
          <span className="profile-avatar" aria-hidden="true">
            {initials}
          </span>
          <div>
            <b>
              {profile.first} {profile.last}
            </b>
            <p>{profile.profession}</p>
          </div>
        </Link>
        <div className="workspace-menu">
          {links.map(({ href, name, icon: Icon }) => (
            <Link
              className={
                "menu-item " + (path.startsWith(href) ? "menu-current" : "")
              }
              href={href}
              key={href}
              aria-current={path.startsWith(href) ? "page" : undefined}
            >
              <Icon size={16} />
              {name}
              {href === "/clients" && <small>{records.clients.length}</small>}
              {href === "/payments" && debtors > 0 && <small aria-label={"Должников: " + debtors}>{debtors}</small>}
            </Link>
          ))}
        </div>
        <div className="practice-menu">
          <small>Моя практика</small>
          <Link className={"menu-item " + (path === "/services" ? "menu-current" : "")} aria-current={path === "/services" ? "page" : undefined} href="/services">
            <SlidersHorizontal size={16} /> Услуги и цены
          </Link>
          <Link className={"menu-item " + (path === "/messages" ? "menu-current" : "")} aria-current={path === "/messages" ? "page" : undefined} href="/messages">
            <Send size={16} /> Сообщения клиентам
          </Link>
        </div>
        <div className="account-menu">
          <span className="menu-item unavailable">
            <CircleHelp size={16} />
            Поддержка
          </span>
          <button className="menu-item" onClick={signOut}>
            <LogOut size={16} />
            Выйти
          </button>
        </div>
      </nav>
      <header className="phone-brand">
        <Brand />
        {onProfile ? (
          <span className="profile-avatar" aria-hidden="true">
            {initials}
          </span>
        ) : (
          <Link href="/profile" className="profile-avatar" aria-label="Профиль">
            {initials}
          </Link>
        )}
      </header>
      <nav className="phone-nav" aria-label="Основное меню">
        {links.map(({ href, name, icon: Icon }) => (
          <Link
            key={href}
            href={href}
            aria-current={path.startsWith(href) ? "page" : undefined}
          >
            <span>
              <Icon size={20} aria-hidden="true" />
              {href === "/payments" && debtors > 0 && (
                <small className="phone-nav-count" aria-label={"Должников: " + debtors}>{debtors}</small>
              )}
            </span>
            {name}
          </Link>
        ))}
        <Link href="/profile" aria-current={inProfile ? "page" : undefined}>
          <span aria-hidden="true">
            <span className="nav-avatar">{initials}</span>
          </span>
          Профиль
        </Link>
      </nav>
      <main id="work" className={"client-main" + (path === "/home" ? " mc-home-main" : "")} tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
