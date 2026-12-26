"use client";

import { useState, type FormEvent } from "react";
import { money, newRecordId, TODAY, type PackageOffer, type Service } from "./model";
import { useDemo } from "./store";
import { Choice, Panel } from "./ui";

const standardMinutes = ["30", "45", "60", "90"];
const emptyService: Service = { name: "", price: "", minutes: 60, group: false, capacity: 2 };

export function ServicesPage() {
  const { profile, setProfile } = useDemo();
  const [index, setIndex] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const [showArchive, setShowArchive] = useState(false);
  const services = profile.services;

  function persist(service: Service) {
    if (index === null) return;
    const updated = index === services.length
      ? [...services, service]
      : services.map((entry, i) => i === index ? service : entry);
    setProfile({ services: updated });
    setIndex(null);
    setNotice(service.archived ? "Услуга перемещена в архив" : "Услуга сохранена");
  }

  return (
    <section className="mc-p0-stack">
      <header className="page-head">
        <div><h1>Услуги и цены</h1><small>Что вы проводите и какие пакеты предлагаете</small></div>
      </header>
      {notice && <p className="feedback" role="status">{notice}</p>}
      <ul className="panel mc-p0-card">
        {services.map((service, i) => (!service.archived || showArchive) && (
          <li key={i}>
            <button className="mc-row mc-p0-row-button" onClick={() => setIndex(i)}>
              <span className="mc-row-main">
                <strong>{service.name}</strong>
                <small>{service.minutes} мин · {service.group ? "группа" : "индивидуально"}{service.archived && " · в архиве"}</small>
              </span>
              <small>Пакетов: {service.offers?.length ?? 0}</small>
              <strong>{service.price === "" ? "Цена не указана" : Number(service.price) === 0 ? "Бесплатно" : money(Number(service.price))}</strong>
            </button>
          </li>
        ))}
        <li><button className="mc-row mc-p0-row-button" onClick={() => setIndex(services.length)}>+ Добавить услугу</button></li>
      </ul>
      {services.some((service) => service.archived) && (
        <label className="check"><input type="checkbox" checked={showArchive} onChange={(event) => setShowArchive(event.target.checked)} /> Показать архив</label>
      )}
      {index !== null && <ServiceEditor key={index} service={services[index] ?? emptyService} existing={index < services.length} close={() => setIndex(null)} saved={persist} />}
    </section>
  );
}

function ServiceEditor({ service, existing, close, saved }: {
  service: Service;
  existing: boolean;
  close: () => void;
  saved: (service: Service) => void;
}) {
  const initialMinutes = String(service.minutes);
  const [duration, setDuration] = useState(standardMinutes.includes(initialMinutes) ? initialMinutes : "Своя");
  const [customMinutes, setCustomMinutes] = useState(initialMinutes);
  const [group, setGroup] = useState(service.group);
  const [offers, setOffers] = useState(service.offers ?? []);
  const [error, setError] = useState("");

  function updateOffer(id: string, next: Partial<PackageOffer>) {
    setOffers((current) => current.map((offer) => offer.id === id ? { ...offer, ...next } : offer));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = new FormData(event.currentTarget);
    const name = String(fields.get("name") ?? "").trim();
    const price = String(fields.get("price") ?? "").trim();
    const minutes = Number(fields.get("minutes"));
    const capacity = group ? Number(fields.get("capacity")) : service.capacity;
    if (!name || !price || !Number.isSafeInteger(Number(price)) || Number(price) < 0 ||
      !Number.isInteger(minutes) || minutes < 5 || minutes > 480 ||
      (group && (!Number.isInteger(capacity) || capacity < 2)) ||
      offers.some((offer) => !offer.name.trim() || !Number.isSafeInteger(offer.price) || offer.price < 0 ||
        !Number.isSafeInteger(offer.count) || offer.count < 1 ||
        !Number.isSafeInteger(offer.days) || offer.days < 1 ||
        offer.days > (Date.parse("9999-12-31") - Date.parse(TODAY)) / 86400000)) {
      setError("Проверьте название, цену, длительность и параметры пакетов.");
      return;
    }
    const location = String(fields.get("location") ?? "").trim();
    saved({ ...service, name, price, minutes, group, capacity, location, offers: offers.map((offer) => ({
      ...offer, name: offer.name.trim(),
    })), edited: true });
  }

  return (
    <Panel nonModal title={existing ? service.name : "Новая услуга"} close={close}>
      <form className="drawer-layout editor-form service-editor" onSubmit={submit}>
        <div className="drawer-body">
          <div className="editor-grid">
            <label>Название<input name="name" required maxLength={80} defaultValue={service.name} /></label>
            <label>Цена, ₽<input name="price" type="number" required min="0" step="1" defaultValue={service.price} /></label>
          </div>
          <div className="mc-p0-stack">
            <div className="mc-field">
              <span>Длительность, мин</span>
              <Choice label="Длительность, мин" options={[...standardMinutes, "Своя"]} value={duration} onChange={setDuration} />
              {duration === "Своя" ? (
                <input className="mc-input" aria-label="Своя длительность, мин" name="minutes" type="number" min="5" max="480" required value={customMinutes} onChange={(event) => setCustomMinutes(event.target.value)} />
              ) : <input type="hidden" name="minutes" value={duration} />}
            </div>
            <div className="mc-field">
              <span>Формат</span>
              <Choice label="Формат" options={["Индивидуально", "Группа"]} value={group ? "Группа" : "Индивидуально"} onChange={(format) => setGroup(format === "Группа")} />
            </div>
          </div>
          {group && <label>Вместимость<input name="capacity" type="number" min="2" required defaultValue={service.capacity} /></label>}
          <label>Где<input name="location" maxLength={300} defaultValue={service.location} placeholder="Ссылка или адрес" /></label>
          <h3>Пакеты</h3>
          {offers.map((offer) => (
            <fieldset className="editor-section" key={offer.id}>
              <label>Название пакета<input required maxLength={80} value={offer.name} onChange={(event) => updateOffer(offer.id, { name: event.target.value })} /></label>
              <div className="editor-grid">
                <label>Занятий<input type="number" required min="1" value={offer.count || ""} onChange={(event) => updateOffer(offer.id, { count: Number(event.target.value) })} /></label>
                <label>Дней<input type="number" required min="1" value={offer.days || ""} onChange={(event) => updateOffer(offer.id, { days: Number(event.target.value) })} /></label>
              </div>
              <label>Цена пакета, ₽<input type="number" required min="0" value={Number.isFinite(offer.price) ? offer.price : ""} onChange={(event) => updateOffer(offer.id, { price: event.target.valueAsNumber })} /></label>
              <button className="mc-btn mc-btn-ghost" type="button" onClick={() => setOffers((current) => current.filter((entry) => entry.id !== offer.id))}>Убрать шаблон</button>
            </fieldset>
          ))}
          <button className="mc-btn mc-btn-secondary" type="button" onClick={() => {
            const offer = { id: newRecordId(), name: "4 занятия", price: 0, count: 4, days: 30 };
            setOffers((current) => [...current, offer]);
          }}>+ Шаблон пакета</button>
          {error && <p className="negative" role="alert">{error}</p>}
        </div>
        <footer className="drawer-footer">
          {existing && <button type="button" className="mc-btn mc-btn-secondary" onClick={() => saved({ ...service, archived: !service.archived })}>
            {service.archived ? "Восстановить" : "В архив"}
          </button>}
          <button className="mc-btn mc-btn-primary">Сохранить</button>
        </footer>
      </form>
    </Panel>
  );
}
