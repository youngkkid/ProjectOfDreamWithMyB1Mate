import Link from "next/link";
import { ChevronRight, Bell, CircleHelp, LogOut, Send, Settings, Tag } from "lucide-react";
import type { Profile } from "./model";

const sections = [
  {
    title: "Мои настройки",
    items: [
      { title: "Мои данные и вход", icon: Settings, href: "/settings/profile", details: "Имя, рабочие часы, вход" },
      { title: "Уведомления", icon: Bell, href: "/settings/notifications", details: "Сводка и Telegram" },
    ],
  },
  {
    title: "Моя практика",
    items: [
      { title: "Услуги и цены", icon: Tag, href: "/services", details: "Услуги и пакеты" },
      { title: "Сообщения клиентам", icon: Send, href: "/messages", details: "Шаблоны для клиентов" },
    ],
  },
  { items: [{ title: "Поддержка", icon: CircleHelp, href: null, details: "Доступна участникам закрытой беты" }] },
];

export function ProfilePage({
  profile,
  signOut,
}: {
  profile: Profile;
  signOut: () => void;
}) {
  const fullName = [profile.first, profile.last].filter(Boolean).join(" ");
  const initials = profile.first.charAt(0) + profile.last.charAt(0);
  const details = [profile.other || profile.profession, profile.email]
    .filter(Boolean)
    .join(" · ");

  return (
    <div className="profile-page">
      <header className="page-head">
        <div>
          <h1>Профиль</h1>
          <small>Ваши данные, настройки и практика</small>
        </div>
      </header>
      <div className="profile-page-identity">
        <span className="profile-avatar" aria-hidden="true">
          {initials}
        </span>
        <div>
          <h2>{fullName}</h2>
          <p>{details}</p>
        </div>
      </div>
      {sections.map(({ title, items }) => (
        <div className="profile-page-section" key={title ?? items[0].title}>
          {title && <h2>{title}</h2>}
          <ul>
            {items.map(({ title: label, icon: Icon, href, details }) => {
              const content = (
                <>
                  <span className="profile-page-icon"><Icon size={20} aria-hidden="true" /></span>
                  <span><strong>{label}</strong><small>{details}</small></span>
                </>
              );
              return (
                <li key={label}>
                  {href ? <Link className="mc-profile-row" href={href}>{content}<ChevronRight size={16} aria-hidden="true" /></Link> : content}
                </li>
              );
            })}
          </ul>
        </div>
      ))}
      <div className="profile-page-actions">
        <button className="mc-btn mc-btn-ghost" onClick={signOut}>
          <LogOut size={16} aria-hidden="true" />
          Выйти из аккаунта
        </button>
      </div>
    </div>
  );
}
