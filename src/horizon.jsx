import React,{ useMemo } from 'react';
import { CalendarDays,ChevronLeft,ChevronRight,Plus } from 'lucide-react';
import { Empty,TextButton,Window } from './components';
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
export function Agenda({feeds}) {
  const {records,today,edit}=useDesk();
  const until=addDays(today,45);
  const days=useMemo(()=>[...dated(records,feeds,today,until)].sort(([a],[b])=>a.localeCompare(b)),[records,feeds,today]);
  return <Window title="agenda.txt" icon={CalendarDays} collapsible={false}><div className="window-body"><div className="widget-heading"><h3>The next six weeks</h3><TextButton icon={Plus} onClick={()=>edit('event',null,{date:today})}>Event</TextButton></div>
    {days.map(([day,items])=><section className="agenda-day" key={day}><h3 className="shelf-name">{day===today?'Today':day===addDays(today,1)?'Tomorrow':fullDate(localDate(day),undefined,{weekday:'long',day:'numeric',month:'long'})}</h3><ul>{items.map(({entry,title,time,label},index)=><li key={index}><time>{time||'Any time'}</time>{entry.feed?<span>{entry.title}</span>:<button className="card-title" onClick={()=>edit(entry.kind,entry)}>{title||entry.title}</button>}<small>{label}</small></li>)}</ul></section>)}
    {!days.length&&<Empty>Nothing is dated in the next six weeks.</Empty>}</div></Window>;
}
export function Year({selected,setPicked}) {
  const {records,today}=useDesk();
  const year=selected.slice(0,4);
  const days=useMemo(()=>dated(records,{events:[]},year+'-01-01',year+'-12-31'),[records,year]);
  const jump=(day,tab)=>{setPicked(day);location.hash='planner/'+tab;};
  return <Window title="year.plan" icon={CalendarDays} collapsible={false}><div className="window-body"><div className="button-group"><button className="square" aria-label="Previous year" onClick={()=>setPicked(addMonths(selected,-12))}><ChevronLeft size={14}/></button><h3>{year}</h3><button className="square" aria-label="Next year" onClick={()=>setPicked(addMonths(selected,12))}><ChevronRight size={14}/></button></div>
    <div className="year-grid">{Array.from({length:12},(_,index)=>addMonths(year+'-01-01',index)).map(first=><section key={first}><h3><button className="card-title" onClick={()=>jump(first,'month')}>{fullDate(localDate(first),undefined,{month:'long'})}</button></h3><div className="year-days">{Array.from({length:weekday(first)},(_,index)=><span key={index}/>)}{[...daysIn(first,monthEnd(first))].map(day=>{
      const count=days.get(day)?.length||0;
      return <button key={day} className={day===today?'today':''} data-busy={Math.min(3,count)||undefined} aria-label={fullDate(localDate(day),undefined,{day:'numeric',month:'long'})+(count?', '+count+' planned':'')} onClick={()=>jump(day,'day')}>{Number(day.slice(8))}</button>;
    })}</div></section>)}</div></div></Window>;
}
