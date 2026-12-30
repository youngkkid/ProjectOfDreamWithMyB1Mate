"use client";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus } from "lucide-react";
import { useState, useRef, type FormEvent } from "react";
import { observeFields } from "./field-motion";
import { validCapacity, money, newRecordId, TODAY, type PackageOffer, type Service } from "./model";
import { useDemo } from "./store";
import { Choice, Panel, usePaymentPanel } from "./ui";

const standard = ["30","45","60","90"];
const empty: Service = {name:"",price:"",minutes:60,group:false,capacity:2};
const plural = new Intl.PluralRules("ru");
function qty(n:number, one:string, few:string, many:string) {
  const form=plural.select(n);
  return n+" "+(form==="one"?one:form==="few"?few:many);
}
const packages=(n:number)=>qty(n,"пакет","пакета","пакетов");
const lessons=(n:number)=>qty(n,"занятие","занятия","занятий");
const activeOffers=(s:Service)=>s.offers?.filter(o=>!o.archived)??[];

export function ServicesPage(){
  const {profile,setProfile,change}=useDemo();
  const services=profile.services;
  const [index,open]=useState<number|null>(null);
  const [notice,notify]=useState("");
  const active=services.filter(s=>!s.archived);
  function persist(service:Service){
    if(index===null)return;
    const updated=[...services];
    const old = services[index];
    if (old && !old.group && !service.group && !service.archived) {
      change(data => ({
        ...data,
        clients: data.clients.map(c => {
          if (c.subject !== old.name) return c;
          const individualPrice = c.individualPrice ?? c.price !== Number(old.price);
          return {...c, subject:service.name, individualPrice, price:individualPrice ? c.price : Number(service.price)};
        }),
        packages: data.packages.map(pack => pack.subject === old.name ? {...pack,subject:service.name} : pack),
      }));
    }
    updated[index]=service;
    setProfile({services:updated});
    notify(service.archived?"Услуга в архиве":services[index]?.archived?"Услуга восстановлена":"Услуга сохранена");
  }
  function row(s:Service,i:number){
    const count=activeOffers(s).length;
    return <li key={i}><button className="svc-row" aria-expanded={index===i} onClick={()=>{notify("");open(i)}}>
      <span><strong>{s.name}</strong><small>{s.minutes} мин · {s.group?"группа":"индивидуально"}{count>0&&<span className="svc-mobile"> · {packages(count)}</span>}</small></span>
      <small className="svc-count">{count?packages(count):"—"}</small>
      <strong className="svc-price">{!s.price?"Цена не указана":Number(s.price)===0?"Бесплатно":money(Number(s.price))}</strong>
      <ChevronRight className="svc-mobile" size={16} aria-hidden/>
    </button></li>;
  }
  return <section className="svc" data-editing={index!==null}>
    <Link href="/profile" className="svc-mobile svc-back"><ChevronLeft size={18}/>Профиль</Link>
    <h1>Услуги и цены</h1>
    <p className="svc-sub"><span className="svc-wide">Что вы проводите, сколько стоит и какие пакеты продаёте</span>
      <span className="svc-mobile">{qty(active.length,"услуга","услуги","услуг")} · {packages(active.reduce((n,s)=>n+activeOffers(s).length,0))}</span></p>
    {notice&&<p className="feedback" role="status">{notice}</p>}
    <ul className="panel svc-list">
      {!active.length&&<li className="svc-empty">Пока нет активных услуг</li>}
      {services.map((s,i)=>!s.archived&&row(s,i))}
      <li><button className="svc-add" onClick={()=>{notify("");open(services.length)}}><span><Plus size={18}/></span><strong>Добавить услугу</strong><small>название, длительность, цена и пакеты</small></button></li>
    </ul>
    <p className="svc-hint">Цена из услуги подставляется в занятие. Для конкретного ученика её можно поменять в карточке.</p>
    {active.length<services.length&&<details className="svc-archive"><summary>Архив услуг ({services.length-active.length})<ChevronRight size={16}/></summary><ul className="panel svc-list">{services.map((s,i)=>s.archived&&row(s,i))}</ul></details>}
    {index!==null&&<ServiceEditor service={services[index]??empty} existing={!!services[index]} close={()=>open(null)} saved={persist}/>}
  </section>;
}

type Draft = Omit<PackageOffer,"count"|"price"|"days"> & {count:string;price:string;days:string;unlimited:boolean};
function ServiceEditor({service,existing,close,saved}:{service:Service;existing:boolean;close:()=>void;saved:(s:Service)=>void}){
  const pending=useRef<Service|null>(null);
  const panel=usePaymentPanel(()=>{
    if(pending.current) saved(pending.current);
    close();
  });
  const initial=String(service.minutes);
  const [duration,setDuration]=useState(standard.includes(initial)?initial:"Своя");
  const [custom,setCustom]=useState(initial);
  const [group,setGroup]=useState(service.group);
  const [capacity,setCapacity]=useState(String(service.capacity));
  const [price,setPrice]=useState(service.price);
  const [pricing,setPricing]=useState(false);
  const [offers,setOffers]=useState<Draft[]>(()=>service.offers?.map(o=>({...o,count:String(o.count),price:String(o.price),days:String(o.days??30),unlimited:o.days===null}))??[]);
  const [expanded,expand]=useState("");
  const [errors,setErrors]=useState<Record<string,string>>({});
  const [dirty,setDirty]=useState(false);
  const [confirm,setConfirm]=useState<"discard"|"archive"|null>(null);
  const [locationOpen,setLocationOpen]=useState(!!service.location);
  function update(id:string,patch:Partial<Draft>){
    setDirty(true);
    setOffers(list=>list.map(o=>o.id===id?{...o,...patch}:o));
  }
  function add(){
    const id=newRecordId();
    setDirty(true);
    setOffers(list=>[...list,{id,name:lessons(4),price:price?String(+price*4):"",count:"4",days:"30",unlimited:false}]);
    expand(id);
    requestAnimationFrame(()=>document.getElementById(id+"-name")?.focus());
  }
  function finish(next:Service){pending.current=next;panel.close()}
  function dismiss(){
    if(confirm)setConfirm(null);
    else if(dirty)setConfirm("discard");
    else panel.close();
  }
  function submit(e:FormEvent<HTMLFormElement>){
    e.preventDefault();
    if(confirm)return;
    const form=e.currentTarget;
    const data=new FormData(form);
    const name=String(data.get("name")??"").trim();
    const minutes=duration==="Своя"?custom:duration;
    const issues:Record<string,string>={};
    const valid=(v:string,min:number,max=Number.MAX_SAFE_INTEGER)=>v.trim()!==""&&Number.isSafeInteger(+v)&&+v>=min&&+v<=max;
    if(!name)issues.name="Укажите название";
    if(!valid(price,0))issues.price="Укажите целую сумму от 0 ₽";
    if(!valid(minutes,5,480))issues.minutes="От 5 до 480 минут";
    if(group&&!validCapacity(Number(capacity)))issues.capacity="От 2 до 50 человек";
    for(const o of offers){
      if(o.archived)continue;
      if(!o.name.trim())issues[o.id+"-name"]="Укажите название пакета";
      if(!valid(o.count,1))issues[o.id+"-count"]="От 1 занятия";
      if(!o.unlimited&&!valid(o.days,1,(Date.parse("9999-12-31")-Date.parse(TODAY))/86400000))issues[o.id+"-days"]="Проверьте срок в днях";
      if(!valid(o.price,0))issues[o.id+"-price"]="Укажите целую сумму от 0 ₽";
    }
    setErrors(issues);
    const first=Object.keys(issues)[0];
    if(first){
      const o=offers.find(item=>first.startsWith(item.id+"-"));
      if(o)expand(o.id);
      requestAnimationFrame(()=>form.elements.namedItem(first) instanceof HTMLElement && (form.elements.namedItem(first) as HTMLElement).focus());
      return;
    }
    finish({...service,archived:false,edited:true,name,price,group,minutes:+minutes,capacity:group?+capacity:service.capacity,location:String(data.get("location")??"").trim(),
      offers:offers.map(o=>({id:o.id,name:o.name.trim(),price:+o.price,count:+o.count,days:o.unlimited?null:+o.days,archived:o.archived}))});
  }
  function field(key:string){
    return {name:key,id:key,"aria-invalid":!!errors[key],"aria-describedby":errors[key]?key+"-error":undefined};
  }
  function error(key:string){return errors[key]&&<small role="alert" id={key+"-error"}>{errors[key]}</small>}
  const active=offers.filter(o=>!o.archived);
  const archived=offers.filter(o=>o.archived);
  return <><Panel title={existing?service.name:"Новая услуга"} panelRef={panel.panelRef} close={dismiss}
    headingAfter={<small className="svc-mobile">{service.archived?"В архиве":"Услуга"} · {packages(active.length)}</small>}>
    <form className="drawer-layout editor-form service-editor" ref={observeFields} noValidate onSubmit={submit}
      onChange={e=>{setDirty(true);const key=e.target instanceof HTMLInputElement?e.target.name:"";if(errors[key])setErrors({...errors,[key]:""})}}>
      <div className="drawer-body" inert={!!confirm}>
        <div className="svc-fields">
          <label>Название<input {...field("name")} required maxLength={80} defaultValue={service.name}/>{error("name")}</label>
          <label>Цена<span className="mc-input-unit"><input {...field("price")} inputMode="numeric" type="text" required value={pricing||!price?price:Number(price).toLocaleString("ru-RU")} onFocus={()=>setPricing(true)} onBlur={()=>setPricing(false)} onChange={e=>{const v=e.target.value.replace(/\s/g,"");if(/^\d*$/.test(v)&&Number.isSafeInteger(+v))setPrice(v)}}/><span>₽</span></span>{error("price")}</label>
        </div>
        <div className="mc-field svc-minutes"><span>Длительность, мин</span>
          <Choice label="Длительность, мин" options={[...standard,"Своя"]} value={duration} onChange={v=>{setDirty(true);setDuration(v)}}/>
          {duration==="Своя"&&<label data-field-reveal>Своя длительность, мин<input {...field("minutes")} type="number" min={5} max={480} value={custom} onChange={e=>setCustom(e.target.value)}/>{error("minutes")}</label>}
        </div>
        <div className="mc-field"><span>Формат</span>
          <Choice label="Формат" options={["Индивидуально","Группа"]} value={group?"Группа":"Индивидуально"} onChange={v=>{setDirty(true);setGroup(v==="Группа")}}/>
        </div>
        {group&&<label data-field-reveal>Вместимость<input {...field("capacity")} type="number" min={2} max={50} value={capacity} onChange={e=>setCapacity(e.target.value)}/>{error("capacity")}</label>}
        {locationOpen&&<label data-field-reveal>Где<input id="svc-location" name="location" maxLength={300} defaultValue={service.location} placeholder="Ссылка или адрес"/></label>}
        <section className="svc-packages">
          <header><h3>Пакеты</h3>{+price>0&&<small>выгода — от {money(+price)}</small>}</header>
          {active.map(o=>{
            const unit=o.count&&+o.count>0&&o.price!==""?+o.price/+o.count:null;
            const discount=unit!==null&&+price>0?Math.round((1-unit/+price)*100):0;
            const open=expanded===o.id;
            const change=(v:string)=>update(o.id,{count:v,...(o.name===lessons(+o.count)?{name:lessons(+v)}:{})});
            return <div key={o.id} className="svc-offer">
              <button type="button" aria-expanded={open} title={open?"Свернуть шаблон":"Изменить шаблон"} onClick={()=>expand(open?"":o.id)}>
                <strong>{o.name||"Новый пакет"}</strong><strong>{o.price===""?"—":money(+o.price)}</strong>
                <small><span className="svc-wide">{qty(+o.count,"урок","урока","уроков")} · </span>{o.unlimited?"Без срока":qty(+o.days,"день","дня","дней")}</small>
                <small className={discount>0?"svc-saving":""}>{unit!==null&&<><span className={discount>0?"svc-wide":""}>{money(Math.round(unit))}/урок </span>{discount>0&&"−"+discount+"%"}</>}</small>
              </button>
              {open&&<fieldset>
                <label>Название пакета<input {...field(o.id+"-name")} maxLength={80} value={o.name} onChange={e=>update(o.id,{name:e.target.value})}/>{error(o.id+"-name")}</label>
                <div className="svc-pair">
                  <label>Занятий<input {...field(o.id+"-count")} type="number" min={1} value={o.count} onChange={e=>change(e.target.value)}/>{error(o.id+"-count")}</label>
                  <label>Цена пакета, ₽<input {...field(o.id+"-price")} type="number" min={0} value={o.price} onChange={e=>update(o.id,{price:e.target.value})}/>{error(o.id+"-price")}</label>
                </div>
                <label className="check"><input className="uk-box" type="checkbox" checked={o.unlimited} onChange={e=>update(o.id,{unlimited:e.target.checked})}/>Без срока действия</label>
                {!o.unlimited&&<label data-field-reveal>Срок, дней<input {...field(o.id+"-days")} type="number" min={1} value={o.days} onChange={e=>update(o.id,{days:e.target.value})}/>{error(o.id+"-days")}</label>}
                <button className="mc-btn mc-btn-ghost" type="button" onClick={()=>{
                  const original=service.offers?.find(item=>item.id===o.id);
                  if(original)update(o.id,{...original,archived:true,price:String(original.price),count:String(original.count),days:String(original.days??30),unlimited:original.days===null});
                  else setOffers(list=>list.filter(item=>item!==o));
                  expand("");
                }}>{service.offers?.some(item=>item.id===o.id)?"В архив шаблонов":"Убрать шаблон"}</button>
              </fieldset>}
            </div>;
          })}
          <div className="svc-links"><button type="button" className="mc-btn mc-btn-ghost svc-template" onClick={add}><Plus size={16}/>Шаблон пакета</button>{!locationOpen&&<button type="button" className="mc-btn mc-btn-ghost svc-template" onClick={()=>{setLocationOpen(true);requestAnimationFrame(()=>document.getElementById("svc-location")?.focus())}}><Plus size={16}/>Ссылка или адрес</button>}</div>
          {archived.length>0&&<details className="svc-archive"><summary>Архив шаблонов ({archived.length})<ChevronRight size={16}/></summary>{archived.map(o=><div className="row-between" key={o.id}>{o.name}<button className="mc-btn mc-btn-secondary" type="button" onClick={()=>update(o.id,{archived:false})}>Восстановить</button></div>)}</details>}
          <p className="svc-wide svc-hint">Архивный шаблон пропадает из продажи. Уже проданные пакеты не меняются.</p>
        </section>

      </div>
      <footer className="drawer-footer">
          <button type="button" className="mc-btn mc-btn-ghost" onClick={()=>!existing||service.archived?dismiss():setConfirm("archive")}>{!existing||service.archived?"Отмена":"В архив"}</button>
          <button className="mc-btn mc-btn-primary">{service.archived?"Восстановить":"Сохранить"}</button>
      </footer>
    </form>
  </Panel>
  {confirm && <Panel centered title={confirm==="discard"?"Закрыть без сохранения?":"Перенести услугу в архив?"} close={()=>setConfirm(null)}>
    <div className="drawer-body">{confirm==="archive"?"Услугу можно будет восстановить из архива. ":""}{dirty?"Несохранённые изменения будут потеряны.":""}</div>
    <footer className="drawer-footer student-discard-actions">
      <button className="mc-btn mc-btn-secondary" onClick={()=>setConfirm(null)}>{confirm==="discard"?"Продолжить редактирование":"Назад"}</button>
      <button className="mc-btn mc-btn-danger" onClick={()=>{
        setConfirm(null);
        if(confirm==="discard")panel.close();
        else finish({...service,archived:true});
      }}>{confirm==="discard"?"Не сохранять":"В архив"}</button>
    </footer>
  </Panel>}
  </>
}
