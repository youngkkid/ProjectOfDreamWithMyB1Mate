"use client";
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
  const initials = profile.first.charAt(0) + profile.last.charAt(0);
  const onProfile = path === "/profile";
  const links = [
    { href: "/home", name: "Главная", icon: House },
    { href: "/calendar", name: "Календарь", icon: CalendarDays },
    { href: "/clients", name: "Ученики", icon: UsersRound },
  ];
  return (
    <div className="app-shell">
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
              {name === "Ученики" && <small>{records.clients.length}</small>}
            </Link>
          ))}
          <span
            className="menu-item unavailable"
            title="Оплаты доступны из карточки клиента"
          >
            <CreditCard size={16} />
            Оплаты
          </span>
        </div>
        <div className="practice-menu">
          <small>Моя практика</small>
          <span className="menu-item unavailable">
            <SlidersHorizontal size={16} />
            Услуги и цены
          </span>
          <span className="menu-item unavailable">
            <Send size={16} />
            Сообщения клиентам
          </span>
          <small>Серые разделы вне прототипа</small>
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
            </span>
            {name}
          </Link>
        ))}
        <span aria-disabled="true" title="Оплаты доступны в карточке ученика">
          <span>
            <CreditCard size={20} aria-hidden="true" />
          </span>
          Оплаты
        </span>
        <Link href="/profile" aria-current={onProfile ? "page" : undefined}>
          <span aria-hidden="true">
            <span className="nav-avatar">{initials}</span>
          </span>
          Профиль
        </Link>
      </nav>
      <main id="work" className="client-main" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
