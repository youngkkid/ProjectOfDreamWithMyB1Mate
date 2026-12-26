export function DigestPreview({ first, time = "08:00" }: { first: string; time?: string }) {
  return (
    <aside className="uk-digest-preview">
      <small>Пример сводки</small>
      <div className="uk-bubble">
        <b>Доброе утро, {first}!</b>
        <br />
        Сегодня 4 занятия:
        <br />
        10:00 Маша Ковалёва
        <br />
        12:30 Илья Петров
        <br />
        15:00 Соня Орлова
        <br />
        17:30 Дима Ершов
        <br />
        <br />
        Должны: 7 клиентов, 12 500 ₽
        <br />
        Пакеты заканчиваются: 3
        <time>{time}</time>
      </div>
    </aside>
  );
}
