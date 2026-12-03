import { Brand } from "./ui";

export function AuthPreview() {
  return (
    <aside className="auth-preview">
      <Brand />
      <div className="preview-intro">
        <h2>
          Ученики, расписание и оплаты — <em>в одном окне</em>
        </h2>
        <p>
          Для репетиторов, тренеров и менторов, у которых клиенты приходят
          каждую неделю.
        </p>
      </div>
      <div className="preview-art" aria-hidden="true">
        <div className="mini-money">
          <small>Получено в декабре</small>
          <strong>48 000 ₽</strong>
          <span>+12% к ноябрю</span>
        </div>
        <div className="mini-day">
          <b>Сегодня</b>
          <small>4 занятия</small>
          {[
            ["10:00", "Маша Ковалёва", "Прошло"],
            ["12:30", "Илья Петров", "Не отмечен"],
            ["15:00", "Соня Орлова", "Подтвердила"],
          ].map(([time, name, state]) => (
            <div key={time}>
              <time>{time}</time>
              <b>{name}</b>
              <span>{state}</span>
            </div>
          ))}
        </div>
        <div className="mini-msg">
          <b>Напоминание</b>
          <small>09:00</small>
          <p>Завтра в 15:00 — английский с Анной. Придёте?</p>
          <span>Буду　　 Не смогу</span>
        </div>
      </div>
      <small>Закрытая бета · вход по приглашениям</small>
    </aside>
  );
}
