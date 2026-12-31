import React, { useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, ArrowRight, Check, ChevronDown, ChevronLeft, ChevronRight, DoorOpen, Maximize2, Minimize2, Minus, Pin, Plus, X } from 'lucide-react';
import { dateKey, eventOnDate, fileUrl, fullDate, kinds, localDate, money, monthKey, route, shortDate } from './model';
import { PixelIcon } from './pixels';
import { useDesk } from './desk';
import { currentTab,tabsOf,worlds } from './worlds';

export function Tabs({items,value,onChange,label,className=''}) {
  return <div className={'tabs '+className} role="group" aria-label={label}>{(Array.isArray(items)?items:Object.entries(items)).map(([id,name])=><button type="button" key={id} aria-pressed={value===id} className={value===id?'active':''} onClick={()=>onChange(id)}>{name}</button>)}</div>;
}
// Keeps the open page in the address, so a link such as #library/music opens it and Back returns to the room.
export function useTab(space) {
  const [tab,setTab]=useState(()=>currentTab(space));
  useEffect(()=>{const update=()=>{if(route()===space)setTab(currentTab(space));};window.addEventListener('hashchange',update);return()=>window.removeEventListener('hashchange',update);},[]);
  return [tab,next=>{if(next!==tab)location.hash=space+'/'+next;}];
}
/* The ways around a section. Pages that belong together sit side by side, and the rest wait in their own drawer,
   so a section with fifteen pages never shows fifteen buttons. Compact mode lists them all. */
export function Places({space,tab,inRoom,compact,clock}) {
  const names=tabsOf(space,clock),{groups,room}=worlds[space];
  const [open,setOpen]=useState('');
  const box=useRef();
  useEffect(()=>setOpen(''),[tab,space]);
  useEffect(()=>{if(!open)return;const away=event=>{if(!box.current?.contains(event.target))setOpen('');};const press=event=>{if(event.key==='Escape'){setOpen('');box.current?.querySelector('[aria-expanded=true]')?.focus();}};document.addEventListener('pointerdown',away);document.addEventListener('keydown',press);return()=>{document.removeEventListener('pointerdown',away);document.removeEventListener('keydown',press);};},[open]);
  const go=id=>{location.hash=space+'/'+id;};
  if(!Object.keys(names).length)return null;
  if(compact)return <Tabs className="module-tabs" items={names} value={tab} onChange={go} label="Pages in this section"/>;
  const page=id=><button type="button" key={id} aria-pressed={tab===id} className={tab===id?'active':''} onClick={()=>go(id)}>{names[id]}</button>;
  const drawers=groups||{[inRoom&&names.room?'Everything here':'']:Object.keys(names).filter(id=>id!=='room')};
  return <nav className="places" aria-label="Pages in this section" ref={box}>
    {names.room&&!inRoom&&<button type="button" className="go-back" onClick={()=>go('room')}><DoorOpen size={15}/>Back to {room}</button>}
    {Object.entries(drawers).map(([name,ids])=>!name||ids.includes(tab)?<span className="place-group" role="group" aria-label={name||'Pages'} key={name}>{ids.filter(id=>names[id]).map(page)}</span>
      :<span className="place-drawer" key={name}><button type="button" aria-expanded={open===name} onClick={()=>setOpen(open===name?'':name)}>{name}<ChevronDown size={13}/></button>{open===name&&<span className="place-menu" role="group" aria-label={name}>{ids.map(page)}</span>}</span>)}
  </nav>;
}
export function Stars({value}) {
  return value?<span className="stars" role="img" aria-label={value+' of 5 stars'}><i style={{width:value*20+'%'}}>★★★★★</i>☆☆☆☆☆</span>:null;
}
export function Photo({entry,className=''}) {
  const id=entry.assets?.[0]||(['vision','photostrip'].includes(entry.kind)?entry.asset:'');
  return id?<img className={'thumb-photo '+className} src={fileUrl(id)} alt="" loading="lazy" onError={event=>{event.currentTarget.hidden=true;}}/>:null;
}

export function Window({title,icon:Icon,tools,children,className='',collapsible=true}) {
  const [collapsed,setCollapsed] = useState(false);
  const [full,setFull]=useState(false);
  useEffect(()=>{if(!full)return;const press=event=>{if(event.key==='Escape'&&!event.defaultPrevented&&!document.querySelector('dialog[open]'))setFull(false);};document.addEventListener('keydown',press);return()=>document.removeEventListener('keydown',press);},[full]);
  return <section className={'window '+className+(full?' maximized':'')}>
    <header className="window-title">{Icon && <Icon size={15}/>}<h2>{title}</h2>
      <div className="window-controls">{tools}{collapsible && !full && <button className="window-button" type="button" aria-label={(collapsed?'Expand ':'Minimize ')+title} aria-expanded={!collapsed} onClick={()=>setCollapsed(!collapsed)}>{collapsed?<Plus size={13}/>:<Minus size={13}/>}</button>}
        {!collapsed&&<button className="window-button grow" type="button" aria-label={(full?'Restore ':'Maximize ')+title} aria-pressed={full} onClick={()=>setFull(!full)}>{full?<Minimize2 size={12}/>:<Maximize2 size={12}/>}</button>}</div>
    </header>
    {!collapsed && children}
  </section>;
}
export function Dialog({title,close,children,sheet}) {
  const ref = useRef();
  // Whatever opened the dialog gets the focus back, so a keyboard carries on from the same place.
  useEffect(()=>{const before=document.activeElement;ref.current.showModal();return()=>{if(before?.isConnected&&before!==document.body)before.focus({preventScroll:true});};},[]);
  return <dialog ref={ref} data-surface={sheet} onCancel={event=>{event.preventDefault();close();}} aria-labelledby="dialog-title">
    <div className="window-title"><span id="dialog-title">{title}</span><button className="window-button" aria-label="Close dialog" onClick={close}><X size={15}/></button></div>
    <div className="dialog-content">{children}</div>
  </dialog>;
}
// A painted object from the current room sits beside the words. Loading lines (they end in an ellipsis) stay plain.
export function Empty({children}) {
  const place=route(),waiting=typeof children==='string'&&children.endsWith('…');
  if(waiting||place==='home')return <p className="empty" role={waiting?'status':undefined}>{children}</p>;
  return <div className="empty at-rest"><PixelIcon name={place} size={40}/><p>{children}</p></div>;
}
/* A page with nothing on it yet shows the blank object it will become: empty frames, blank cards, unlabelled jars. */
export function Waiting({as,children,action}) {
  return <div className={'waiting waiting-'+as}><div className="blanks" aria-hidden="true">{[0,1,2,3].map(index=><i key={index}/>)}</div><p>{children}</p>{action}</div>;
}
export function TextButton({children,onClick,icon:Icon=ArrowRight}) {
  return <button className="text-button" type="button" onClick={onClick}>{children}<Icon size={14}/></button>;
}
export function TaskRow({entry,toggle,edit}) {
  return <div className={'task-line '+(entry.done?'complete':'')} data-record={entry.id}>
    <button className="checkbox" aria-label={(entry.done?'Reopen ':'Complete ')+entry.title} aria-pressed={entry.done} onClick={()=>toggle({...entry,done:!entry.done})}>{entry.done&&<Check size={14}/>}</button>
    <button className="task-name" onClick={()=>edit(entry.kind,entry)}>{entry.title}</button>
    {entry.priority && <span className="priority-mark" title="Priority">✦</span>}{entry.pinned&&<Pin size={12} className="pin-mark" aria-label="Pinned"/>}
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
export function describe(entry,currency) {
  const day=entry.occurrence||entry.date;
  return [kinds[entry.kind][0],day&&fullDate(localDate(day),undefined,{day:'numeric',month:'short',year:'numeric'}),entry.time,entry.recurrence,entry.duration&&entry.duration+' min',entry.creator,entry.category,entry.state,
    entry.kind==='checkin'?'Mood '+entry.rating+'/5 · Energy '+entry.energy+'/5':entry.rating&&entry.rating+'/5',
    entry.kind==='sleep'&&entry.amount+' h',entry.kind==='water'&&(entry.data?.ml?entry.data.ml+' ml':entry.amount+' glasses'),
    ['transaction','recurring','transfer','account','debt','debtPayment','contribution','wish'].includes(entry.kind)&&money(entry.amount,entry.currency||currency),
    entry.kind!=='task'&&entry.data?.type,entry.data?.due&&'Deadline '+shortDate(entry.data.due)].filter(Boolean).join(' · ');
}
// Pinned records come first and otherwise keep the order they arrived in.
export const pinnedFirst=entries=>entries.some(entry=>entry.pinned)?[...entries].sort((a,b)=>Number(Boolean(b.pinned))-Number(Boolean(a.pinned))):entries;
export function RecordList({entries:given,empty,limit=60,...props}) {
  const entries=pinnedFirst(given);
  const {edit,toggle,profile,progress}={...useDesk(),...props};
  const [shown,setShown]=useState(limit);
  return entries.length ? <><div className="record-list">{entries.slice(0,shown).map(entry=>{
    if(entry.kind==='task') return <TaskRow key={entry.id+(entry.occurrence||'')} entry={entry} edit={edit} toggle={toggle}/>;
    const Icon=kinds[entry.kind][2];
    const steps=entry.kind==='goal'?progress(entry.id):null;
    return <article className="record" data-record={entry.id} key={entry.id+(entry.occurrence||'')}>
      <button className="record-main" onClick={()=>edit(entry.kind,entry)}>
        {entry.assets?.length&&['memory','book','movie','series','album','hobbyEntry','garment','recipe','favorite'].includes(entry.kind)?<Photo entry={entry}/>:<Icon size={17}/>}<span><strong>{entry.title}{entry.favorite&&<span className="priority-mark" title="Favorite"> ★</span>}{entry.pinned&&<Pin size={12} className="pin-mark" aria-label="Pinned"/>}</strong><small>{describe(entry,profile?.currency)}</small></span><ChevronRight size={16}/>
      </button>
      {steps?.total>0 && <div className="record-progress"><progress aria-label={entry.title+' progress'} value={steps.done} max={steps.total}/><span>{steps.done}/{steps.total} {steps.unit}</span></div>}
      {entry.notes && <p>{entry.notes.length>400?entry.notes.slice(0,400)+'…':entry.notes}</p>}
      {!!entry.tags?.length&&<p className="tag-line">{entry.tags.map(tag=>'#'+tag).join(' ')}</p>}
      {entry.asset && <a className="file-link" href={'/api/assets/'+entry.asset}><ArrowDownToLine size={14}/> Download file</a>}
      {entry.url && <a className="file-link" href={entry.url} target="_blank" rel="noreferrer">Open link <ArrowRight size={14}/></a>}
    </article>;
  })}</div>{entries.length>shown&&<TextButton icon={Plus} onClick={()=>setShown(shown+limit)}>Show more ({entries.length-shown})</TextButton>}</>:<Empty>{empty}</Empty>;
}
