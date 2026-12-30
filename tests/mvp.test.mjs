import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { stripTypeScriptTypes } from 'node:module'
import { balance, dailySettlement, demoLessonEnded, emptyRecords, eligiblePackage, newClientForServices, settle, shift, TODAY } from '../app/model.ts'
// Use Node 24 without a Next.js resolver for the extensionless model import.
const model = new URL('../app/model.ts',import.meta.url)
const source = readFileSync(new URL('../app/payments-data.ts',import.meta.url),'utf8')
const {getMonthlyTotals,getDebtors} = await import('data:text/javascript,'+encodeURIComponent(stripTypeScriptTypes(source.replace('"./model"',JSON.stringify(model.href)))))
const service={name:'Алгебра',price:'2400',minutes:60,group:false}
const client=newClientForServices('Тест',[{...service,archived:true,name:'Архив'},service])
const lesson={id:'a',date:TODAY,time:'10:00',clientId:client.id,subject:service.name,price:2400,charge:0,status:'Запланирован',duration:60}
const base={...emptyRecords,clients:[client],lessons:[lesson]}
const pay={id:'p',amount:2400,date:TODAY,clientId:client.id,method:'Карта'}
const mark={id:'a',outcome:'Прошло'}
const pack={id:'k',clientId:client.id,subject:client.subject,count:2,left:2,sold:TODAY,start:TODAY,end:shift(TODAY,29),price:4000}
const sale={...base,packages:[pack],payments:[{...pay,amount:4000}]}
test('Ученик получает услугу и цену кабинета',()=>{assert.equal(client.subject,'Алгебра');assert.equal(client.price,2400)})
test('Вложенная форма сохраняет выбранную бесплатную услугу',()=>{const free={...service,name:'Пробное',price:'0'};const c=newClientForServices('Тест',[service,free],free);assert.equal(c.price,0);assert.equal(c.subject,free.name)})
test('Без индивидуальных услуг нет выдуманного тарифа',()=>assert.equal(newClientForServices('Тест',[{...service,group:true}]).subject,''))
test('Занятие, долг, частичная и полная оплата',()=>{
 const d=settle(base,[mark]);assert.equal(getDebtors(d)[0].balance,-2400)
 const part={...d,payments:[{...pay,amount:900}]};assert.equal(dailySettlement(part,TODAY).get('a').paid,900)
 const full={...part,payments:[...part.payments,{...pay,id:'q',amount:1500}]}
 assert.equal(getDebtors(full).length,0);assert.equal(getMonthlyTotals(full,'2026-12').received,2400)
})
test('Предоплата покрывает самое раннее занятие',()=>{
 const d=settle({...base,payments:[pay],lessons:[{...lesson,id:'b',time:'12:00'},lesson]},[{...mark,id:'b'},mark])
 assert.equal(dailySettlement(d,TODAY).get('a').paid,2400);assert.equal(dailySettlement(d,TODAY).get('b').paid,0)
})
test('Пакет исчерпан, только третье занятие создаёт долг',()=>{
 const d=settle({...sale,lessons:[lesson,{...lesson,id:'b',time:'12:00'},{...lesson,id:'c',time:'14:00'}]},['c','a','b'].map(id=>({...mark,id})))
 assert.equal(d.packages[0].left,0);assert.equal(balance(d,client.id),-2400);assert.equal(d.lessons[2].charge,2400);assert.equal(pack.left,2)
 assert.equal(getMonthlyTotals(d,'2026-12').accrued,6400)
})
test('Перенос за срок пакета, последний день включён',()=>{assert.ok(eligiblePackage(sale,{...lesson,date:pack.end}));assert.equal(eligiblePackage(sale,{...lesson,date:shift(pack.end,1)}),undefined)})
test('Чужая услуга не расходует пакет',()=>assert.equal(eligiblePackage(sale,{...lesson,subject:'Химия'}),undefined))
test('Пакет с ближайшим окончанием расходуется первым',()=>assert.equal(eligiblePackage(sale,lesson,[{...pack,end:null}, {...pack,id:'early',end:TODAY}]).id,'early'))
test('Отмена и неявка без списания',()=>{for(const outcome of ['Отменено','Не пришёл']){const d=settle(sale,[{...mark,outcome,billable:false}]);assert.equal(d.packages[0].left,2);assert.equal(balance(d,client.id),0)}})
test('Платная поздняя отмена расходует один урок',()=>assert.equal(settle(sale,[{...mark,outcome:'Отменено',billable:true}]).packages[0].left,1))
test('Повторное закрытие дня не дублирует оплату и запоминает способ',()=>{const marks=[{...mark,payment:pay}];const d=settle(base,marks);assert.deepEqual(settle(d,marks),d);assert.equal(d.lastPaymentMethod,'Карта');assert.equal(d.payments.length,1);assert.equal(balance(d,client.id),0)})
test('Занятие доступно для закрытия после окончания',()=>{assert.equal(demoLessonEnded(lesson,'10:59'),false);assert.equal(demoLessonEnded(lesson,'11:00'),true)})

import { affectedLessons, projectedSlot, lessonConflicts, lessonPrice, noticeIsLate, validCapacity } from '../app/model.ts'
const seriesLesson={...lesson,seriesId:'series',time:'12:30'}
const nextLesson={...seriesLesson,id:'next',date:shift(TODAY,2),time:'12:00'}
const other={...nextLesson,id:'other',seriesId:undefined,time:'14:00'}
test('Индивидуальный тариф имеет приоритет только у своей услуги',()=>{
  const learner={...client,price:1800,individualPrice:true}
  assert.equal(lessonPrice(service,learner),'1800')
  assert.equal(lessonPrice(service,{...learner,price:0}),'0')
  assert.equal(lessonPrice(service,{...learner,individualPrice:false}),'2400')
  assert.equal(lessonPrice({...service,name:'Другая'},learner),'2400')
})
test('После последнего списания новый урок стоит по индивидуальному тарифу',()=>{
  const learner={...client,price:1800,individualPrice:true}
  const tariff=Number(lessonPrice({...service,price:'1500'},learner))
  const data={...sale,clients:[learner],packages:[{...pack,left:1}],lessons:[lesson,{...lesson,id:'next',price:tariff,time:'19:15'}]}
  const d=settle(data,[mark,{...mark,id:'next'}])
  assert.equal(d.packages[0].left,0)
  assert.equal(balance(d,learner.id),-1800)
})
test('Серия пропускает отдельные, предыдущие и завершённые уроки',()=>{
  const rows=[seriesLesson,nextLesson,{...seriesLesson,id:'earlier',time:'09:00'},{...nextLesson,id:'x',detached:true},{...nextLesson,id:'y',status:'Прошло'},other]
  assert.deepEqual(affectedLessons(rows,seriesLesson,true),[seriesLesson,nextLesson])
  assert.deepEqual(affectedLessons(rows,seriesLesson,false),[seriesLesson])
})
test('Пересечение только на второй дате, старые позиции не учитываются',()=>{
  const slots=[seriesLesson,nextLesson].map(l=>projectedSlot(l,seriesLesson,TODAY,'14:00',true))
  const ids=new Set(['a','next'])
  const busy=[seriesLesson,nextLesson,other,{...other,id:'x',status:'Отменено'},{...other,id:'z',time:'15:00'}]
  assert.deepEqual(lessonConflicts(busy,slots,60,ids),[other])
  assert.deepEqual(lessonConflicts(busy,slots.slice(0,1),60,ids),[])
  assert.deepEqual(lessonConflicts(busy,[nextLesson],60,ids),[])
  assert.equal(lessonConflicts(busy,slots,61,ids).length,2)
})
test('Сдвиг даты и изменение деталей используют разные временные слоты',()=>{
  assert.deepEqual(projectedSlot(nextLesson,seriesLesson,shift(TODAY,1),'14:00',true),{date:shift(TODAY,3),time:'14:00'})
  assert.deepEqual(projectedSlot(nextLesson,seriesLesson,TODAY,'14:00',false),{date:nextLesson.date,time:'12:00'})
})
test('Порог поздней отмены и границы группы',()=>{
  assert.equal(noticeIsLate({...lesson,date:shift(TODAY,1)},'10:00',24),false)
  assert.equal(noticeIsLate({...lesson,date:shift(TODAY,1)},'10:01',24),true)
  assert.deepEqual([1,2,2.5,50,51].map(validCapacity),[false,true,false,true,false])
})
