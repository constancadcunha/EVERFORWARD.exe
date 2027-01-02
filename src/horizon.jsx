import React,{ useMemo,useState } from 'react';
import { Plus } from './glyphs.js';
import { TextButton,usePhone } from './components';
import { CalendarBar,DaySheet } from './calendar';
import { FirstStep,Page,useKept } from './page';
import { calendarEntries,datedTasks,fullDate,kinds,localDate } from './model';
import { isOpen,occasions,upcomingBills } from './engine';
import { addDays,addMonths,daysBetween,daysIn,monthEnd,weekday } from './dates';
import { useDesk } from './desk';

// Everything with a date between two days, grouped by day. Something that repeats every day is shown once, so it doesn't bury the rest.
function dated(records,feeds,from,to) {
  const days=new Map();
  const daily=new Set();
  const add=(day,item)=>{
    if(day<from||day>to||daily.has(item.entry.id))return;
    if(item.entry.recurrence==='daily'){daily.add(item.entry.id);item={...item,label:'Every day'};}
    if(!days.has(day))days.set(day,[]);days.get(day).push(item);
  };
  for(const entry of calendarEntries(records,from,to))add(entry.occurrence,{entry,time:entry.time,label:'Event'});
  for(const entry of feeds.events)add(entry.date,{entry,time:entry.time,label:entry.feed});
  for(const entry of datedTasks(records,from,to))if(isOpen(entry))add(entry.occurrence||entry.date,{entry,time:entry.time,label:'Task'});
  for(const entry of records){
    if(entry.data?.due&&['task','project','careerItem'].includes(entry.kind)&&isOpen(entry))add(entry.data.due,{entry,label:'Deadline'});
    if(['assignment','exam','milestone','goal','trip'].includes(entry.kind)&&entry.date&&isOpen(entry))add(entry.date,{entry,label:entry.kind==='trip'?'Departure':kinds[entry.kind][0]});
  }
  const span=daysBetween(from,to);
  for(const item of occasions(records,from,span))if(item.entry.kind!=='event')add(item.date,{entry:item.entry,title:item.title,label:'Date to remember'});
  for(const item of upcomingBills(records,from,span))if(!item.recorded)add(item.date,{entry:item.entry,label:item.entry.data?.type||'Payment'});
  for(const list of days.values())list.sort((a,b)=>(a.time||'').localeCompare(b.time||''));
  return days;
}
const ranges={7:'Next 7 days',14:'Next two weeks',45:'Next six weeks',90:'Next three months'};
export function Agenda({feeds}) {
  const {records,today,edit}=useDesk(),[range,setRange]=useKept('agenda-range','14'),until=addDays(today,Number(range)||14);
  const days=useMemo(()=>[...dated(records,feeds,today,until)].sort(([a],[b])=>a.localeCompare(b)),[records,feeds,today,until]);
  return <Page file="calendar.exe" bar={<CalendarBar view="agenda" title="Agenda" date={today} beside={<select aria-label="How far ahead" value={range} onChange={event=>setRange(event.target.value)}>{Object.entries(ranges).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select>}/>}>
    <div className="agenda-list">{days.map(([day,items])=><section className="agenda-day" key={day}><h3>{day===today?'Today':day===addDays(today,1)?'Tomorrow':fullDate(localDate(day),undefined,{weekday:'long',day:'numeric',month:'long'})}</h3><ul>{items.map(({entry,title,time,label},index)=><li key={index} className={entry.feed?'feed':entry.kind==='event'?'event':entry.kind==='task'&&label==='Task'?'task':'due'}><time>{time||(label==='Task'?'':'all day')}</time>{entry.feed?<span>{entry.title}</span>:<button type="button" className="card-title" onClick={()=>edit(entry.kind,entry)}>{title||entry.title}</button>}<small>{label==='Event'?'':label}</small></li>)}</ul></section>)}
    {!days.length&&<FirstStep icon="openCalendar" title="Your agenda is open"><p>Nothing is set for the {ranges[range]?.toLowerCase()||'days ahead'}.</p><TextButton icon={Plus} onClick={()=>edit('event',null,{date:today})}>Add the first thing</TextButton></FirstStep>}</div></Page>;
}
export function Year({selected,setPicked}) {
  const {records,today}=useDesk(),phone=usePhone(),[sheet,setSheet]=useState(''),year=selected.slice(0,4);
  const days=useMemo(()=>dated(records,{events:[]},year+'-01-01',year+'-12-31'),[records,year]);
  // The small days are for pointing at. With a keyboard or a screen reader the month is the way in, and every day is a button there.
  const labelOf=first=>{const busy=[...days.keys()].filter(day=>day.startsWith(first.slice(0,7))).length;return fullDate(localDate(first),undefined,{month:'long'})+(busy?', '+busy+(busy===1?' day':' days')+' with plans':'');};
  return <Page file="calendar.exe" bar={<CalendarBar view="year" title={year} date={selected} steps={['year',addMonths(selected,-12),addMonths(selected,12)]} now={today.startsWith(year)}/>}>
    <div className="year-grid">{Array.from({length:12},(_,index)=>addMonths(year+'-01-01',index)).map(first=><section key={first} className={today.startsWith(first.slice(0,7))?'this-month':''}><h3><button type="button" className="card-title" aria-label={labelOf(first)} onClick={()=>{setPicked(first);location.hash='planner/month';}}>{fullDate(localDate(first),undefined,{month:'long'})}</button></h3><div className="year-days" aria-hidden="true" onClick={event=>{const day=event.target.closest('[data-day]')?.dataset.day;if(phone){setPicked(first);location.hash='planner/month';}else if(day)setSheet(day);}}>{Array.from({length:weekday(first)},(_,index)=><span key={index}/>)}{[...daysIn(first,monthEnd(first))].map(day=>{
      const list=days.get(day)||[],count=list.length,due=list.some(item=>!['Event','Task'].includes(item.label));
      return <span key={day} data-day={day} className={day===today?'today':''} data-busy={Math.min(3,count)||undefined} data-due={due||undefined} title={list.slice(0,4).map(item=>item.title||item.entry.title).join('\n')||undefined}>{Number(day.slice(8))}</span>;
    })}</div></section>)}</div>{sheet&&<DaySheet day={sheet} feeds={[]} close={()=>setSheet('')}/>}</Page>;
}
