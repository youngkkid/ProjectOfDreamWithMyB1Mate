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
  const links = [
    { href: "/home", name: "Главная", icon: House },
    { href: "/calendar", name: "Календарь", icon: CalendarDays },
    { href: "/clients", name: "Клиенты", icon: UsersRound },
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
              {name === "Клиенты" && <small>{records.clients.length}</small>}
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
          <button
            className="menu-item"
            onClick={() => {
              setProfile({ signed: false, sentAt: 0 });
              router.replace("/login");
            }}
          >
            <LogOut size={16} />
            Выйти
          </button>
        </div>
      </nav>
      <main id="work" className="client-main" tabIndex={-1}>
        {children}
      </main>
    </div>
  );
}
