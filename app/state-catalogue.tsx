"use client";

import { useRef, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { CalendarDays, Check, CircleAlert, FileText, Search, Users, WifiOff } from "lucide-react";
import { Choice, Panel } from "./ui";

const buttonKinds = [
  ["Главная", "primary", "+ Занятие"],
  ["Тёмная", "dark", "Закрыть день"],
  ["Вторичная", "secondary", "Перенести"],
  ["Тихая", "ghost", "Отмена"],
  ["Опасная", "danger", "Отменить занятие"],
] as const;

export function StateCatalogue() {
  const [selected, setSelected] = useState(false);
  const [day, setDay] = useState("Ср 16");
  const [amount, setAmount] = useState("0");
  const [invalid, setInvalid] = useState(false);
  const [result, setResult] = useState("");
  const [panel, setPanel] = useState("");
  const [online, setOnline] = useState(true);
  const [loading, setLoading] = useState(false);
  const [failure, setFailure] = useState(false);
  const [saveStatus, setSaveStatus] = useState("");
  const panelOpener = useRef<HTMLButtonElement>(null);
  const amountInput = useRef<HTMLInputElement>(null);
  const saving = saveStatus === "Сохраняем…";

  function validateAmount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const bad = !Number.isFinite(Number(amount)) || Number(amount) <= 0;
    setInvalid(bad);
    if (bad) amountInput.current?.focus();
    else setResult("Оплата внесена");
  }

  function openPanel(event: React.MouseEvent<HTMLButtonElement>, title: string) {
    panelOpener.current = event.currentTarget;
    setSaveStatus("");
    setPanel(title);
  }

  return (
    <section className="mc-catalogue" aria-labelledby="states-title">
      <header className="page-head">
        <div><h1 id="states-title">Состояния интерфейса</h1><small>Интерактивные примеры на демоданных</small></div>
      </header>
      <CatalogueGroup title="Отклик на действия">
        <div className="mc-catalogue-surface mc-stack">
          <h3>Кнопки</h3>
          <p>Проверьте наведение, нажатие и фокус с клавиатуры.</p>
          {buttonKinds.map(([label, kind, text]) => (
            <div className="mc-wrap" key={kind}>
              <button className={`mc-btn mc-btn-${kind}`} onClick={(event) => openPanel(event, label)}>{text}</button>
              <span className={`mc-btn mc-btn-${kind} is-hover`} aria-label={text + " · наведение"}>{text}</span>
              <span className={`mc-btn mc-btn-${kind} is-pressed`} aria-label={text + " · нажатие"}>{text}</span>
              <span className={`mc-btn mc-btn-${kind} is-focus`} aria-label={text + " · фокус"}>{text}</span>
              <button className={`mc-btn mc-btn-${kind}`} disabled aria-label={text + " · недоступно"}>{text}</button>
              <button className={`mc-btn mc-btn-${kind} is-loading`} disabled aria-busy="true" aria-label={text + " · загрузка"}>{text}</button>
            </div>
          ))}
        </div>
        <div className="mc-catalogue-surface mc-stack">
          <h3>Строка, день и слот</h3>
          <button className="mc-row mc-p0-row-button" aria-pressed={selected} onClick={() => setSelected(!selected)}>
            <span>15:00</span><span className="mc-row-main"><strong>Соня Орлова</strong><small>Английский · из пакета</small></span>
          </button>
          <Choice label="День недели" value={day} onChange={setDay} options={["Ср 16", "Чт 17", "Пт 18"]} />
          <button className="mc-btn mc-btn-secondary" onClick={(event) => openPanel(event, "Новое занятие · 14:00")}>
            <CalendarDays size={16} aria-hidden="true" /> Занятие · 14:00
          </button>
          <nav className="mc-side" aria-label="Пример меню">
            <Link className="mc-nav is-active" href="/clients"><Users size={16} aria-hidden="true" />Ученики</Link>
            <Link className="mc-nav" href="/calendar"><CalendarDays size={16} aria-hidden="true" />Календарь</Link>
          </nav>
        </div>
      </CatalogueGroup>

      <CatalogueGroup title="Пустые состояния">
        <div className="mc-catalogue-surface mc-stack">
          <Users size={22} aria-hidden="true" /><h3>Добавьте первого ученика</h3>
          <Link className="mc-btn mc-btn-primary" href="/clients">Открыть список</Link>
        </div>
        <div className="mc-catalogue-surface mc-stack"><Check size={22} aria-hidden="true" /><h3>Никто не должен</h3>
          <Link className="text-button" href="/payments/debtors">Открыть должников</Link>
        </div>
        <div className="mc-catalogue-surface mc-stack"><FileText size={22} aria-hidden="true" /><h3>История пуста</h3>
          <p>Здесь будут занятия, оплаты и заметки по ученику.</p>
        </div>
        <div className="mc-catalogue-surface mc-stack"><Search size={22} aria-hidden="true" /><h3>Никого не нашли</h3>
          <Link className="text-button" href="/clients">Изменить поиск</Link>
        </div>
      </CatalogueGroup>

      <CatalogueGroup title="Загрузка и сохранение">
        <div className="mc-catalogue-surface mc-stack">
          <button className="mc-btn mc-btn-secondary" type="button" aria-pressed={loading} onClick={() => setLoading(!loading)}>Показать загрузку</button>
          {loading && <div role="status">
            <p>Загрузка…</p><div className="mc-catalogue-skeleton" aria-hidden="true"><span /><span /><span /><span /></div>
          </div>}
        </div>
        <div className="mc-catalogue-surface mc-stack">
          <button className="mc-btn mc-btn-secondary" onClick={(event) => openPanel(event, "Сохранение в панели")}>Открыть панель</button>
        </div>
      </CatalogueGroup>

      <CatalogueGroup title="Ошибки и подтверждения">
        <form className="mc-catalogue-surface mc-stack" onSubmit={validateAmount} noValidate>
          <label className="editor-section">
            Сумма, ₽
            <input ref={amountInput} className={"mc-input" + (invalid ? " is-error" : "")} type="number" min="1" value={amount}
              aria-invalid={invalid} aria-describedby={invalid ? "states-amount-error" : undefined}
              onChange={(event) => { setAmount(event.target.value); setInvalid(false); }} />
          </label>
          {invalid && <p id="states-amount-error" className="negative" role="alert">Сумма должна быть больше нуля</p>}
          <button className="mc-btn mc-btn-primary">Проверить сумму</button>
        </form>
        <div className="mc-catalogue-surface mc-stack">
          <label className="row-between">Сеть <input className="mc-switch" type="checkbox" role="switch" checked={online} onChange={(event) => setOnline(event.target.checked)} /></label>
          {online ? <p role="status">В сети</p> : <p className="mc-hint" role="status"><WifiOff size={16} aria-hidden="true" /> Нет подключения · ждёт отправки</p>}
          <button className="mc-btn mc-btn-secondary" onClick={() => setFailure(true)}>Показать ошибку сохранения</button>
          {failure && <div className="mc-toast mc-catalogue-error"><span role="alert">Не удалось сохранить</span>
            <button className="text-button" onClick={() => { setFailure(false); setResult("Сохранено"); }}>Повторить</button>
          </div>}
          {result && <div className="mc-toast"><span role="status"><Check size={16} aria-hidden="true" /> {result}</span>
            <button className="text-button" onClick={() => setResult("")}>{result === "Оплата внесена" ? "Отменить" : "Закрыть"}</button>
          </div>}
        </div>
        <div className="mc-catalogue-surface mc-stack"><Search size={22} aria-hidden="true" /><h3>Такой страницы нет</h3>
          <Link className="mc-btn mc-btn-dark" href="/home">На главную</Link>
        </div>
        <div className="mc-catalogue-surface mc-stack"><CircleAlert size={22} aria-hidden="true" /><h3>Что-то сломалось у нас</h3>
          <button className="mc-btn mc-btn-dark" onClick={() => setResult("Страница обновлена")}>Обновить</button>
        </div>
      </CatalogueGroup>

      {panel && <Panel title={panel} opener={panelOpener} close={() => setPanel("")} nonModal>
        <div className="drawer-body">
          <p role="status">{saveStatus || "Пример панели"}</p>
        </div>
        <footer className="drawer-footer">
          <button className="mc-btn mc-btn-secondary" onClick={() => setPanel("")}>Закрыть</button>
          <button className="mc-btn mc-btn-primary" onClick={() => setSaveStatus(saving ? "Сохранено" : "Сохраняем…")}>
            {saving ? "Завершить сохранение" : "Сохранить"}
          </button>
        </footer>
      </Panel>}
    </section>
  );
}

function CatalogueGroup({ title, children }: { title: string; children: ReactNode }) {
  return <section className="mc-catalogue-group"><h2>{title}</h2><div className="mc-catalogue-grid">{children}</div></section>;
}
