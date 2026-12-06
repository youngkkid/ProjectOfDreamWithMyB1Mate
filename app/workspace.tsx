"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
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
}: {
  path: string;
  children: React.ReactNode;
}) {
  const { records, profile, setProfile } = useDemo(),
    router = useRouter();
  function signOut() {
    setProfile({ signed: false, sentAt: 0 });
    router.replace("/login");
  }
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
          <Brand />
        </div>
        <div className="profile">
          <span className="profile-avatar">
            {profile.first[0]}
            {profile.last[0]}
          </span>
          <div>
            <b>
              {profile.first} {profile.last}
            </b>
            <p>{profile.profession}</p>
          </div>
        </div>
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
        <span className="profile-avatar">
          {profile.first[0]}
          {profile.last[0]}
        </span>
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
        <details key={path}>
          <summary>
            <span>
              <span className="nav-avatar" aria-hidden="true">
                {profile.first[0]}
                {profile.last[0]}
              </span>
            </span>
            Профиль
          </summary>
          <div className="phone-nav-more">
            <span aria-disabled="true">Мои данные и вход</span>
            <span aria-disabled="true">Уведомления</span>
            <span aria-disabled="true">Услуги и цены</span>
            <span aria-disabled="true">Сообщения клиентам</span>
            <span aria-disabled="true">Поддержка</span>
            <button onClick={signOut}>Выйти</button>
          </div>
        </details>
      </nav>
      <main id="work" className="client-main" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
