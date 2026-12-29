import React, { useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowRight, Check, ChevronLeft, ChevronRight, Minus, Plus, Search, X } from 'lucide-react';
import { dateKey, eventOnDate, fullDate, kinds, localDate, money, monthKey } from './model';

export function Window({title,icon:Icon,tools,children,className='',collapsible=true}) {
  const [collapsed,setCollapsed] = useState(false);
  return <section className={'window '+className}>
    <header className="window-title">{Icon && <Icon size={15}/>}<span>{title}</span>
      <div className="window-controls">{tools}{collapsible && <button className="window-button" type="button" aria-label={(collapsed?'Expand ':'Minimize ')+title} aria-expanded={!collapsed} onClick={()=>setCollapsed(!collapsed)}>{collapsed?<Plus size={13}/>:<Minus size={13}/>}</button>}</div>
    </header>
    {!collapsed && children}
  </section>;
}
export function Dialog({title,close,children}) {
  const ref = useRef();
  useEffect(()=>{ ref.current.showModal(); },[]);
  return <dialog ref={ref} onCancel={event=>{event.preventDefault();close();}} aria-labelledby="dialog-title">
    <div className="window-title"><span id="dialog-title">{title}</span><button className="window-button" aria-label="Close dialog" onClick={close}><X size={15}/></button></div>
    <div className="dialog-content">{children}</div>
  </dialog>;
}
export function Empty({children}) { return <p className="empty">{children}</p>; }
export function TextButton({children,onClick,icon:Icon=ArrowRight}) {
  return <button className="text-button" type="button" onClick={onClick}>{children}<Icon size={14}/></button>;
}
export function TaskRow({entry,toggle,edit}) {
  return <div className={'task-line '+(entry.done?'complete':'')}>
    <button className="checkbox" aria-label={(entry.done?'Reopen ':'Complete ')+entry.title} aria-pressed={entry.done} onClick={()=>toggle({...entry,done:!entry.done})}>{entry.done&&<Check size={14}/>}</button>
    <button className="task-name" onClick={()=>edit(entry.kind,entry)}>{entry.title}</button>
    {entry.priority && <span className="priority-mark" title="Priority">✦</span>}
  </div>;
}
export function Calendar({today,selected,onSelect,records,onSchedule}) {
  const [month,setMonth] = useState(()=>localDate(today));
  useEffect(()=>{setMonth(localDate(selected));},[selected]);
  const year=month.getFullYear(), monthIndex=month.getMonth();
  const first=new Date(year,monthIndex,1);
  const offset=(first.getDay()+6)%7;
  const cells=Array.from({length:Math.ceil((offset+new Date(year,monthIndex+1,0).getDate())/7)*7},(_,i)=>new Date(year,monthIndex,i-offset+1));
  const repeating=records.filter(record=>['event','task'].includes(record.kind)&&record.recurrence&&record.state!=='archived');
  const dates=new Set(records.filter(record=>['event','task','reminder','workout','meal'].includes(record.kind)).map(record=>record.date));
  return <div className="calendar">
    <div className="calendar-head"><strong>{fullDate(month,undefined,{month:'long',year:'numeric'})}</strong><div><button className="square" aria-label="Previous month" onClick={()=>setMonth(new Date(year,monthIndex-1,1))}><ChevronLeft size={15}/></button><button className="square" aria-label="Next month" onClick={()=>setMonth(new Date(year,monthIndex+1,1))}><ChevronRight size={15}/></button></div></div>
    <div className="calendar-grid">
      {['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(day=><span className="weekday" key={day}>{day.slice(0,2)}</span>)}
      {cells.map(day=>{
        const key=dateKey(day);
        return <button key={key} aria-label={fullDate(day)} aria-pressed={key===selected} aria-current={key===today?'date':undefined} className={monthKey(day)===monthKey(month)?'':'other-month'} onClick={()=>onSelect(key)} onDragOver={onSchedule?event=>{if(event.dataTransfer.types.includes('text/everforward-task'))event.preventDefault();}:undefined} onDrop={onSchedule?event=>{event.preventDefault();onSchedule(event.dataTransfer.getData('text/everforward-task'),key);}:undefined}>{day.getDate()}{(dates.has(key)||repeating.some(entry=>eventOnDate(entry,key)))&&<i/>}</button>;
      })}
    </div>
  </div>;
}
export function RecordList({entries,edit,toggle,profile,progress,empty}) {
  return entries.length ? <div className="record-list">{entries.map(entry=>{
    if(entry.kind==='task') return <TaskRow key={entry.id} entry={entry} edit={edit} toggle={toggle}/>;
    const [label,,Icon]=kinds[entry.kind];
    return <article className="record" key={entry.id+(entry.occurrence||'')}>
      <button className="record-main" onClick={()=>edit(entry.kind,entry)}>
        <Icon size={17}/><span><strong>{entry.title}</strong><small>{label}{(entry.occurrence||entry.date)?' · '+fullDate(localDate(entry.occurrence||entry.date),undefined,{day:'numeric',month:'short',year:'numeric'}):''}{entry.time?' · '+entry.time:''}{entry.recurrence?' · '+entry.recurrence:''}{entry.duration?' · '+entry.duration+' min':''}{entry.creator?' · '+entry.creator:''}{entry.category?' · '+entry.category:''}{entry.state?' · '+entry.state:''}{entry.kind==='checkin'?' · Mood '+entry.rating+'/5 · Energy '+entry.energy+'/5':entry.rating?' · '+entry.rating+'/5':''}{entry.kind==='sleep'?' · '+entry.amount+' h':''}{entry.kind==='water'?' · '+entry.amount+' glasses':''}{entry.kind==='transaction'?' · '+money(entry.amount,entry.currency||profile?.currency):''}</small></span><ChevronRight size={16}/>
      </button>
      {entry.kind==='goal' && progress(entry.id).total>0 && <div className="record-progress"><progress value={progress(entry.id).done} max={progress(entry.id).total}/><span>{progress(entry.id).done}/{progress(entry.id).total} {progress(entry.id).unit}</span></div>}
      {entry.notes && <p>{entry.notes}</p>}
      {entry.asset && <a className="file-link" href={'/api/assets/'+entry.asset}><ArrowDownToLine size={14}/> Download file</a>}
      {entry.url && <a className="file-link" href={entry.url} target="_blank" rel="noreferrer">Open link <ArrowRight size={14}/></a>}
    </article>;
  })}</div>:<Empty>{empty}</Empty>;
}
export function SearchBox({query,setQuery,records,edit}) {
  const needle=query.trim().toLowerCase();
  const matches=needle?records.filter(entry=>[entry.title,entry.notes,kinds[entry.kind][0],entry.date].some(value=>value?.toLowerCase().includes(needle))).slice(0,30):[];
  return <><label className="search-field"><Search size={18}/><input autoFocus aria-label="Search your workspace" placeholder="Find a task, entry, goal, or file…" value={query} onChange={event=>setQuery(event.target.value)}/></label>
    {matches.length>0?<div className="record-list">{matches.map(entry=><button className="search-result" key={entry.id} onClick={()=>edit(entry.kind,entry)}><span>{entry.title}</span><small>{kinds[entry.kind][0]}</small></button>)}</div>:<Empty>{needle?'No matching records.':'Search titles, notes, record types, or dates.'}</Empty>}</>;
}
const sprite=[
  '.................', '.....x.....x.....', '....xox...xox....', '....xooxxxoox....',
  '...xooooooooox...', '...xooooooooox...', '...xoxoooooxox...', '...xoowowoooox...',
  '....xooooooox....', '..xxoooxoxoooxx..', '.xoooooxoxooooox.', '.xxxxxxxxxxxxxxx.',
];
export function Cat() {
  const colors={x:'#5c4138',o:'#d99864',w:'#f7d8a5'};
  return <div aria-hidden="true" className="cat-sprite">{sprite.join('').split('').map((pixel,i)=><i key={i} style={{background:colors[pixel]}}/>)}</div>;
}
