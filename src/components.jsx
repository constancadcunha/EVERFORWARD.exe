import React, { useEffect,useRef,useState,useSyncExternalStore,createContext,useCallback,useContext,useLayoutEffect,useMemo } from 'react';
import { Star,ArrowDownToLine,ArrowRight,Check,ChevronDown,ChevronLeft,ChevronRight,DoorOpen,Ellipsis,Maximize2,Minimize2,Minus,Pin,Plus,X } from './glyphs.js';
import { dateKey, eventOnDate, fileUrl, fullDate, kinds, localDate, money, monthKey, route, shortDate } from './model';
import { PixelIcon } from './pixels';
import { kindIcon,pageIcon } from './icons';
import { InkView } from './ink';
import { useDesk } from './desk';
import { focusOn,useFloat } from './float';
import { currentTab,keepPanel,layoutStore,panelKept,tabsOf,worlds,appsOf } from './worlds';

// A long row shows its first few names, and keeps the rest behind one button that says which of them is open.
export function Tabs({items,value,onChange,label,className='',most=5,more='More'}) {
  const {panels}=useLayout(),list=Array.isArray(items)?items:Object.entries(items),whole=panels==='open'||list.length<=most;
  const shown=whole?list:list.slice(0,most-1),rest=whole?[]:list.slice(most-1);
  const button=([id,name])=><button type="button" key={id} aria-pressed={value===id} className={value===id?'active':''} onClick={()=>onChange(id)}>{name}</button>;
  return <div className={'tabs '+className} role="group" aria-label={label}>{shown.map(button)}{!!rest.length&&<Drop bare className={'tabs-more'+(rest.some(([id])=>id===value)?' chosen':'')} name={label||'More choices'} label={rest.find(([id])=>id===value)?.[1]||more}><span className="sheet-title">{label||'More'}</span>{rest.map(button)}</Drop>}</div>;
}
// Things to do with one record. They wait behind a small button, unless someone likes everything in view.
export function Actions({name,children}) {
  const {panels}=useLayout();
  return panels==='open'?<div className="action-list">{children}</div>:<Drop bare arrow={false} icon={Ellipsis} className="actions" name={name}><span className="sheet-title">{name}</span>{children}</Drop>;
}
// Keeps the open page in the address, so a link such as #library/music opens it and Back returns to the room.
export function useTab(space) {
  const [tab,setTab]=useState(()=>currentTab(space));
  useEffect(()=>{const update=()=>{if(route()===space)setTab(currentTab(space));};window.addEventListener('hashchange',update);return()=>window.removeEventListener('hashchange',update);},[]);
  return [tab,next=>{if(next!==tab)location.hash=space+'/'+next;}];
}
export const useLayout=()=>useSyncExternalStore(layoutStore.subscribe,layoutStore.read);
const sizeOf=query=>{const size=matchMedia(query),hear=tell=>{size.addEventListener('change',tell);return()=>size.removeEventListener('change',tell);},read=()=>size.matches;return()=>useSyncExternalStore(hear,read);};
// A phone turned on its side is still a phone, however wide it is.
// Between a phone and a laptop there is no room for every place of a section in one row.
const useSnug=sizeOf('(max-width:1060px)');
export const usePhone=sizeOf('(max-width:760px),(max-height:500px) and (pointer:coarse)');
// The upright paintings are for a phone held upright. On its side it has room for the wide ones.
export const useTall=sizeOf('(max-width:760px) and (orientation:portrait)');
// A tablet held upright: the folders fold to icons, and a room leaves space for a list of what is in it.
export const useUpright=sizeOf('(min-width:761px) and (max-width:1100px) and (orientation:portrait)');
/* A button that opens a small panel. On a phone the panel comes up from the bottom of the screen.
   It closes when something in it is chosen, on Escape, and when someone presses anywhere else. */
export function Drop({label,name,icon:Icon,children,className='',bare,stay,arrow=true,home}) {
  const [open,setOpen]=useState(false),trigger=useRef(),panel=useRef(),close=()=>setOpen(false);
  useFloat({open,close,anchor:trigger,panel,home});
  // Whatever was chosen may open something of its own, so the button has the focus back before that happens.
  const choose=event=>{if(stay||!event.target.closest('button,a'))return;focusOn(trigger.current);close();};
  return <span className={'drop '+className}><button type="button" ref={trigger} className={bare?undefined:'button'} aria-expanded={open} aria-label={name&&typeof label==='string'?label+'. '+name:label?undefined:name} title={name} onClick={()=>setOpen(!open)} onKeyDown={event=>{if(!open&&event.key==='ArrowDown'){event.preventDefault();setOpen(true);requestAnimationFrame(()=>panel.current&&focusOn(panel.current));}}}>{Icon&&<Icon size={15}/>}{label&&<span>{label}</span>}{arrow&&<ChevronDown size={13} className="drop-arrow"/>}</button>
    {open&&<span className="drop-panel" popover="manual" ref={panel} onClick={choose}>{typeof children==='function'?children(close):children}<button type="button" className="sheet-close" aria-label="Close" onClick={event=>{event.stopPropagation();focusOn(trigger.current);close();}}><X size={17}/></button></span>}</span>;
}
// The same top layer for a small panel that belongs to something else, like the tools of one picture.
export function Floating({anchor,close,className='',label,match=false,children}) {
  const panel=useRef();
  useFloat({open:true,close,anchor,panel,sheet:false,match});
  return <span className={'floating '+className} popover="manual" role="group" aria-label={label} ref={panel}>{children}</span>;
}
/* Which tracker is open, and the way to another one. The folder they are all in is beside it, under Trackers. */
function TrackerSwitch({space,tab}) {
  const here=location.hash.slice(1).split('/').slice(1,3).join('/'),groups=appsOf(space),all=groups.flatMap(([,list])=>list),now=all.find(({id})=>id===here)||all.find(({id})=>id===tab);
  return now?<Drop bare className="tracker-switch" name="Another tracker" label={<><PixelIcon name={now.icon} size={24}/><strong>{now.name}</strong></>}><span className="app-list">{groups.map(([name,list])=><span role="group" aria-label={name} key={name}><small aria-hidden="true">{name}</small>{list.map(({id,name:title,href,icon})=><a key={id} href={href} aria-current={id===now.id?'page':undefined}><PixelIcon name={icon}/><span>{title}</span></a>)}</span>)}</span></Drop>:null;
}
/* The ways around a section. Pages that belong together sit side by side, and the rest wait in their own drawer,
   so a section with fifteen pages never shows fifteen buttons. A phone has room for one button, which lists them all. */
export function Places({space,tab,inRoom,clock}) {
  const names=tabsOf(space,clock),{groups,room,main,apps}=worlds[space],phone=usePhone(),snug=useSnug(),{mode}=useLayout();
  const go=id=>{location.hash=space+'/'+id;};
  if(!Object.keys(names).length)return null;
  const page=id=>names[id]&&<button type="button" key={id} aria-pressed={tab===id} className={tab===id?'active':''} onClick={()=>go(id)}>{names[id]}</button>;
  const home=names.room&&mode==='room',called=phone&&!main||apps?'Room':names.room==='The room'?room.replace(/^the /,'').replace(/^./,letter=>letter.toUpperCase()):names.room;
  const back=home&&<button type="button" className="go-back" aria-pressed={tab==='room'} title={tab==='room'?undefined:'Back to '+room} aria-label={main||tab==='room'?called:('back to '+room).includes(called.toLowerCase())?'Back to '+room:called+'. Back to '+room} onClick={()=>tab!=='room'&&go('room')}>{phone&&<DoorOpen size={16}/>}<span>{called}</span></button>;
  // A section with a few main places shows the same ones everywhere, on a phone too.
  if(main)return <nav className="places main-places" aria-label="Pages in this section">{phone&&back}<span className="place-group">{!phone&&back}{Object.entries(main).map(([name,ids])=><button type="button" key={name} aria-pressed={ids.includes(tab)} className={ids.includes(tab)?'active':''} onClick={()=>tab!==ids[0]&&go(ids[0])}>{phone&&<PixelIcon name={pageIcon(space+'/'+ids[0])} size={24}/>}<span>{phone?name.split(' ')[0]:name}</span></button>)}</span>{apps&&main.Trackers.includes(tab)&&tab!=='all'&&<TrackerSwitch space={space} tab={tab}/>}</nav>;
  const drawers=Object.entries(groups||{Pages:Object.keys(names)}).map(([name,ids])=>[name,Object.keys(names).filter(id=>id!=='room'&&ids.includes(id))]);
  if(phone)return <nav className="places" aria-label="Pages in this section">{!inRoom&&back}<Drop bare className="place-drawer" label={inRoom&&names[tab]===names.room?'Go to':names[tab]}><span className="sheet-title">{'Pages in this section'}</span>{mode!=='room'&&page('room')}{drawers.map(([name,ids])=><span className="place-list" role="group" aria-label={name} key={name}>{drawers.length>1&&<small aria-hidden="true">{name}</small>}{ids.map(page)}</span>)}</Drop></nav>;
  // The first pages stand side by side and the rest wait in drawers. The row is the same on every page, so nothing in it moves.
  // A narrow window keeps all of them in drawers.
  return <nav className="places" aria-label="Pages in this section"><span className="place-group">{back}{drawers.map(([name,ids],at)=>at===0&&!snug?<span className="place-row" role="group" aria-label={name} key={name}>{ids.map(page)}</span>:<Drop bare className={'place-drawer'+(ids.includes(tab)?' chosen':'')} key={name} label={name}><span role="group" aria-label={name}>{ids.map(page)}</span></Drop>)}</span></nav>;
}
// Seven days across, for a phone: one is open, and the rest are one tap away.
export function DayPick({days,day,onPick,today,name,count}) {
  return <div className="day-pick" role="group" aria-label={name||'Day'}>{days.map(item=>{const [, ,number]=item.split('-'),many=count?.(item)||0;const long=new Date(item+'T12:00:00').toLocaleDateString('en',{weekday:'long'});
    return <button type="button" key={item} aria-pressed={item===day} className={item===today?'today':''} aria-label={long+' '+Number(number)+(many?', '+many:'')} onClick={()=>onPick(item)}><small>{long.slice(0,3)}</small><strong>{Number(number)}</strong><i aria-hidden="true">{'•'.repeat(Math.min(3,many))}</i></button>;})}</div>;
}
// A line that opens to show what it stands for. It remembers nothing: the short version is always the first one.
export function Fold({label,note,children,open=false,className=''}) {
  const {panels}=useLayout();
  const [shown,setShown]=useState(open||panels==='open');
  return <div className={'fold '+className}><button type="button" className="fold-line" aria-expanded={shown} onClick={()=>setShown(!shown)}><ChevronRight size={14}/><span>{label}</span>{note!==undefined&&note!==''&&<small>{note}</small>}</button>{shown&&<div className="fold-inside">{children}</div>}</div>;
}
// A few filters wait behind one button, unless someone likes everything in view.
export function Filters({using,children}) {
  return useLayout().panels==='open'?children:<Drop stay className="filter-drop" label={'Filters'+(using?' ('+using+')':'')}><span className="sheet-title">Filters</span>{children}</Drop>;
}
export function Stars({value}) {
  return value?<span className="stars" role="img" aria-label={value+' of 5 stars'}><i aria-hidden="true" style={{width:value*20+'%'}}>★★★★★</i>☆☆☆☆☆</span>:null;
}
export function Photo({entry,className=''}) {
  const id=entry.assets?.[0]||(['vision','photostrip'].includes(entry.kind)?entry.asset:'');
  return id?<img className={'thumb-photo '+className} src={fileUrl(id)} alt="" loading="lazy" onError={event=>{event.currentTarget.hidden=true;}}/>:null;
}

/* A window. `fold` is for the ones that only matter now and then: they wait as a bar with those words on it,
   beside each other, until someone opens them. Whatever someone opens or folds stays that way on this device. */
export function Window({title,icon:Icon,tools,children,className='',collapsible=true,fold,leave}) {
  const {panels}=useLayout();
  const [chosen,setChosen]=useState(()=>fold?panelKept(title):'');
  const collapsed=chosen?chosen==='folded':Boolean(fold)&&panels!=='open';
  const setCollapsed=next=>{setChosen(next?'folded':'open');if(fold)keepPanel(title,!next);};
  const [full,setFull]=useState(false);
  useEffect(()=>{if(!full)return;const press=event=>{if(event.key==='Escape'&&!event.defaultPrevented&&!document.querySelector('dialog[open]'))setFull(false);};document.addEventListener('keydown',press);return()=>document.removeEventListener('keydown',press);},[full]);
  if(fold&&collapsed)return <section className={'window folded '+className} aria-label={fold}><button type="button" className="fold-bar" aria-expanded={false} onClick={()=>setCollapsed(false)}>{Icon&&<PixelIcon name={Icon} size={24}/>}<span>{fold}</span><Plus size={14}/></button></section>;
  return <section className={'window '+className+(full?' maximized':'')}>
    <header className="window-title">{Icon&&<PixelIcon name={Icon} size={24}/>}<h2>{title}</h2><span className="window-lines" aria-hidden="true"/>
      <div className="window-controls">{tools}{(collapsible||fold) && !full && <button className="window-button" type="button" aria-label={(collapsed?'Expand ':'Minimize ')+title} aria-expanded={!collapsed} onClick={()=>setCollapsed(!collapsed)}>{collapsed?<Plus size={13}/>:<Minus size={13}/>}</button>}
        {!collapsed&&<button className="window-button grow" type="button" aria-label={(full?'Restore ':'Maximize ')+title} aria-pressed={full} onClick={()=>setFull(!full)}>{full?<Minimize2 size={12}/>:<Maximize2 size={12}/>}</button>}{leave&&!full&&<button className="window-button shut" type="button" aria-label={leave.name} title={leave.name} onClick={leave.act}><X size={13}/></button>}</div>
    </header>
    {!collapsed && children}
  </section>;
}
/* Every window that opens in front of a page: the same bar, the same close button, the same place in the middle. It comes small, medium or
   large. On a phone it stays in the middle too, and takes the whole screen once what is in it is taller than that.
   A form that has been changed asks before it is closed without saving. */
const InDialog=createContext(null);
export function Dialog({title,icon,close,children,sheet,className='',size='small'}) {
  const ref=useRef(),inside=useRef(),touched=useRef(false),form=useRef(false),[asking,setAsking]=useState(false),[whole,setWhole]=useState(false),phone=usePhone();
  // Whatever opened the dialog gets the focus back, so a keyboard carries on from the same place.
  useEffect(()=>{const before=document.activeElement;ref.current.showModal();return()=>{if(before?.isConnected&&before!==document.body)before.focus({preventScroll:true});};},[]);
  useLayoutEffect(()=>{
    if(!phone){setWhole(false);return;}
    const look=()=>inside.current&&setWhole(now=>now||inside.current.scrollHeight+46>innerHeight*.86),watch=new ResizeObserver(look);look();watch.observe(inside.current);for(const child of inside.current.children)watch.observe(child);return()=>watch.disconnect();
  },[phone]);
  const ask=useCallback(()=>{if(form.current&&touched.current)setAsking(true);else close();},[close]),touch=event=>{if(event.type!=='click'||event.target.closest?.('[aria-pressed]'))touched.current=true;};
  const value=useMemo(()=>({ask,form}),[ask]);
  return <dialog ref={ref} className={'pop-up '+className} data-size={size} data-whole={whole||undefined} data-surface={sheet} onCancel={event=>{if(event.target!==ref.current)return;event.preventDefault();if(asking)setAsking(false);else ask();}} aria-labelledby="dialog-title">
    <div className="window-title">{icon&&<PixelIcon name={icon} size={24}/>}<span id="dialog-title">{title}</span><span className="window-lines" aria-hidden="true"/><button type="button" className="window-button shut" aria-label="Close dialog" onClick={ask}><X size={15}/></button></div>
    <div className="dialog-content" ref={inside} onInput={touch} onClick={touch}><InDialog.Provider value={value}>{children}</InDialog.Provider></div>
    {asking&&<div className="ask-first" role="alertdialog" aria-label="Close without saving?"><p>Close without saving? What you changed here would be lost.</p><span className="button-group"><button type="button" className="button" onClick={close}>Close without saving</button><button type="button" className="primary" autoFocus onClick={()=>setAsking(false)}>Keep editing</button></span></div>}
  </dialog>;
}
/* The last line of a form in a pop-up. It adds a Cancel, which does what the close button does. A form that keeps an unfinished draft by itself
   passes `kept`, and isn't asked about. */
export function FormEnd({children,kept}) {
  const dialog=useContext(InDialog);
  useEffect(()=>{if(!dialog||kept)return;dialog.form.current=true;return()=>{dialog.form.current=false;};},[dialog,kept]);
  return <div className="form-actions">{children}{dialog&&<button type="button" className="button form-cancel" onClick={dialog.ask}>Cancel</button>}</div>;
}
// A painted object from the current room sits beside the words. Loading lines (they end in an ellipsis) stay plain.
export function Empty({children}) {
  const place=route(),waiting=typeof children==='string'&&children.endsWith('…');
  if(waiting||place==='home')return <p className="empty" role={waiting?'status':undefined}>{children}</p>;
  return <div className="empty at-rest"><PixelIcon name={pageIcon()} size={40}/><p>{children}</p></div>;
}
/* A page with nothing on it yet shows the blank object it will become: empty frames, blank cards, unlabelled jars. */
export function Waiting({as,children,action}) {
  return <div className={'waiting waiting-'+as}><div className="blanks" aria-hidden="true">{[0,1,2,3].map(index=><i key={index}/>)}</div><p>{children}</p>{action}</div>;
}
export function TextButton({children,onClick,disabled,icon:Icon=ArrowRight}) {
  return <button className="text-button" type="button" disabled={disabled} onClick={onClick}>{children}<Icon size={14}/></button>;
}
export function TaskRow({entry,toggle,edit}) {
  return <div className={'task-line '+(entry.done?'complete':'')} data-record={entry.id}>
    <button className="checkbox" aria-label={(entry.done?'Reopen ':'Complete ')+entry.title} aria-pressed={entry.done} onClick={()=>toggle({...entry,done:!entry.done})}>{entry.done&&<Check size={14}/>}</button>
    <button className="task-name" onClick={()=>edit(entry.kind,entry)}>{entry.title}</button>
    {entry.priority && <span className="priority-mark" title="Priority"><Star size={13} fill="currentColor"/></span>}{entry.pinned&&<Pin size={12} className="pin-mark" aria-label="Pinned"/>}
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
    const steps=entry.kind==='goal'?progress(entry.id):null;
    return <article className="record" data-record={entry.id} key={entry.id+(entry.occurrence||'')}>
      <button className="record-main" onClick={()=>edit(entry.kind,entry)}>
        {entry.assets?.length&&['memory','book','movie','series','album','hobbyEntry','garment','recipe','favorite'].includes(entry.kind)?<Photo entry={entry}/>:<PixelIcon name={kindIcon(entry.kind)} size={24}/>}<span><strong>{entry.title}{entry.favorite&&<span className="priority-mark" title="Favorite"> ★</span>}{entry.pinned&&<Pin size={12} className="pin-mark" aria-label="Pinned"/>}</strong><small>{describe(entry,profile?.currency)}</small></span><ChevronRight size={16}/>
      </button>
      {steps?.total>0 && <div className="record-progress"><progress aria-label={entry.title+' progress'} value={steps.done} max={steps.total}/><span>{steps.done}/{steps.total} {steps.unit}</span></div>}
      {entry.notes && <p>{entry.notes.length>400?entry.notes.slice(0,400)+'…':entry.notes}</p>}
      {entry.data?.ink&&<InkView ink={entry.data.ink} className="ink-scrap"/>}
      {!!entry.tags?.length&&<p className="tag-line">{entry.tags.map(tag=>'#'+tag).join(' ')}</p>}
      {entry.asset && <a className="file-link" href={'/api/assets/'+entry.asset}><ArrowDownToLine size={14}/> Download file</a>}
      {entry.url && <a className="file-link" href={entry.url} target="_blank" rel="noreferrer">Open link <ArrowRight size={14}/></a>}
    </article>;
  })}</div>{entries.length>shown&&<TextButton icon={Plus} onClick={()=>setShown(shown+limit)}>Show more ({entries.length-shown})</TextButton>}</>:<Empty>{empty}</Empty>;
}
