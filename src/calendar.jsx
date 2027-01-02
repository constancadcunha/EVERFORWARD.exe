import React,{ useEffect,useLayoutEffect,useMemo,useRef,useState } from 'react';
import { ArrowDownToLine,Bell,ChevronLeft,ChevronRight,Clock3,Import,ListChecks,Minus,Plus,RefreshCw,Rss,X } from './glyphs.js';
import { api,calendarEntries,datedTasks,downloadCalendar,downloadTable,fullDate,localDate,plural,shortDate } from './model';
import { Empty,useLayout,Calendar,DayPick,Drop,Fold,RecordList,TaskRow,TextButton,usePhone } from './components';
import { useDesk } from './desk';
import { Extras,Name,Pile,Slip } from './slips';
import { repeatsOn,addDays,addMonths,daysIn,minutesOf,monthEnd,timeOf,weekday,weekStart } from './dates';
import { dayBlocks,dayEvents,freeSlots,habitMet,habitPlanned,isOpen,overlaps,rankTasks,taskMinutes } from './engine';
import { weekdays } from './catalogue';
import { expandCalendar } from './calendar-import';
import { CalendarPartner } from './connections';
import { DayWeight,Scribble,usePlanNote } from './agenda';
import { HabitRow } from './habits';
import { Pixel } from './pixels';
import { FirstStep,Back,Page,Segments,PopUp,useKept } from './page';

const of=(records,kind)=>records.filter(entry=>entry.kind===kind),clamp=(value,low,high)=>Math.min(high,Math.max(low,value));
const feedText=new Map();
// Subscribed calendars are read when the planner opens and kept in memory only.
export function useFeeds(from,to) {
  const {records,zone}=useDesk();
  const feeds=of(records,'calendarFeed');
  const [,update]=useState(0);
  const load=(force)=>feeds.forEach(feed=>{
    const kept=feedText.get(feed.id);
    if(!force&&kept&&kept.url===feed.data?.url&&Date.now()-kept.at<10*60000)return;
    feedText.set(feed.id,{...kept,url:feed.data?.url,at:Date.now(),error:''});
    api('calendar-feeds/'+feed.id).then(result=>feedText.set(feed.id,{url:feed.data?.url,at:Date.now(),text:result.text,retrieved:result.retrieved})).catch(error=>feedText.set(feed.id,{...kept,url:feed.data?.url,at:Date.now(),error:error.message})).finally(()=>update(value=>value+1));
  });
  useEffect(()=>load(false),[feeds.map(feed=>feed.id+feed.data?.url).join()]);
  const texts=feeds.map(feed=>feedText.get(feed.id)?.text).join('|').length;
  const events=useMemo(()=>feeds.flatMap(feed=>{const kept=feedText.get(feed.id);if(!kept?.text)return [];try{return expandCalendar(kept.text,from,to,zone).map((entry,index)=>({...entry,id:feed.id+index+entry.date,feed:feed.title}));}catch{return [];}}),[texts,from,to,zone]);
  return {feeds,events,status:id=>feedText.get(id),refresh:()=>load(true)};
}


const zooms=[28,36,44,58,76];
/* Each page remembers whether it shows hours or a list. Which hours, and how large, is the same everywhere. */
export function useHours(page,first) {const [view,setView]=useKept(page+'-view',first),[range,setRange]=useKept('hours-range','work'),[zoom,setZoom]=useKept('hours-zoom','2');return {view,setView,range,setRange,zoom:clamp(Number(zoom)||0,0,zooms.length-1),setZoom:value=>setZoom(String(value))};}
export function HoursChoice({hours}) {
  const {profile,saveSettings}=useDesk(),work={from:profile?.workHours?.from||'09:00',to:profile?.workHours?.to||'18:00'};
  const set=values=>{const next={...work,...values};if(next.from<next.to)saveSettings({workHours:next});};
  return <div className="hours-choice"><Segments label="Which hours" items={{work:'My hours',day:'Whole day'}} value={hours.range} onChange={hours.setRange}/>
    <div className="zoom-line"><span>Size</span><button type="button" className="square" aria-label="Smaller hours" disabled={!hours.zoom} onClick={()=>hours.setZoom(hours.zoom-1)}><Minus size={13}/></button><button type="button" className="square" aria-label="Larger hours" disabled={hours.zoom===zooms.length-1} onClick={()=>hours.setZoom(hours.zoom+1)}><Plus size={13}/></button></div>
    {profile&&<div className="zoom-line"><label>My hours start<input type="time" value={work.from} onChange={event=>event.target.value&&set({from:event.target.value})}/></label><label>and end<input type="time" value={work.to} onChange={event=>event.target.value&&set({to:event.target.value})}/></label></div>}</div>;
}
/* Deadlines and dates that belong to something bigger. They have no hour, so they are never drawn as an appointment. */
// Regular payments stand on the day they fall, by name and never with an amount, unless someone keeps them out of here.
const paymentsOn=(records,day,profile)=>profile?.money?.calendar===false?[]:of(records,'recurring').filter(entry=>!entry.done&&entry.date<=day&&repeatsOn(entry,day));
export const dueWord=entry=>entry.kind!=='recurring'?'Due':entry.data?.type==='Income'?'Money in':'Payment';
const dueKind=entry=>entry.kind==='recurring'?'bill':'due';
export const dueOn=(records,day,profile)=>[...deadlinesOn(records,day),...profile===undefined?[]:paymentsOn(records,day,profile)];
const deadlinesOn=(records,day)=>records.filter(entry=>isOpen(entry)&&(['task','project','careerItem'].includes(entry.kind)&&entry.data?.due===day||['milestone','goal','assignment','exam'].includes(entry.kind)&&entry.date===day));
const allDay=(records,feeds,day)=>[...dayEvents(records,day).filter(entry=>!entry.time),...feeds.filter(entry=>entry.date===day&&!entry.time)];
const habitsOn=(records,day)=>of(records,'habit').filter(entry=>entry.state!=='archived'&&habitPlanned(entry,day));
export function TimeGrid({days,feeds,hours}) {
  const {records,today,clock,edit,save,profile}=useDesk();
  const area=useRef();
  const drag=useRef(null);
  const [preview,setPreview]=useState(null);
  const hourHeight=zooms[hours.zoom],whole=hours.range==='day',opened=useRef(null);
  // The working hours, and as much more as something in the day needs. They never shrink while a block is being moved.
  const ends=days.flatMap(day=>[...dayBlocks(records,day),...feeds.filter(item=>item.date===day&&item.time).map(item=>({start:minutesOf(item.time),minutes:item.duration||30}))]).concat(of(records,'idealBlock').filter(block=>days.some(day=>weekdays.indexOf(block.data.day)===weekday(day))).map(block=>({start:minutesOf(block.data.start),minutes:block.data.minutes})));
  let from=whole?0:Math.floor(Math.min(minutesOf(profile?.workHours?.from||'09:00'),...ends.map(item=>item.start))/60),until=whole?24:Math.min(24,Math.ceil(Math.max(minutesOf(profile?.workHours?.to||'18:00'),...ends.map(item=>item.start+item.minutes))/60)+1);
  if(drag.current&&opened.current)[from,until]=opened.current;else opened.current=[from,until];
  const first=from*60,last=until*60;
  const y=minutes=>(minutes-first)/60*hourHeight;
  const ideal=of(records,'idealBlock');
  useEffect(()=>{if(area.current)area.current.parentElement.scrollTop=days.includes(today)?Math.max(0,y(minutesOf(clock))-120):whole?y(Math.max(first,minutesOf(profile?.workHours?.from||'09:00'))):0;},[]);
  const movable=entry=>!entry.recurrence;
  function place(entry,day,start,minutes){
    const next=clamp(Math.round(start/15)*15,0,1425);
    save({...entry,date:day,time:timeOf(next),...(entry.kind==='task'?{estimate:minutes,state:entry.state==='inbox'?'planned':entry.state}:{duration:minutes})},true);
  }
  function begin(event,block,mode){
    if(event.button||!movable(block.entry))return;
    event.stopPropagation();
    const box=area.current.getBoundingClientRect();
    drag.current={block,mode,x:event.clientX,y:event.clientY,column:box.width/days.length,moved:false,day:block.day};
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event){
    const active=drag.current;if(!active)return;
    const dy=event.clientY-active.y,dx=event.clientX-active.x;
    if(!active.moved&&Math.hypot(dx,dy)<5)return;
    active.moved=true;
    const delta=Math.round(dy/hourHeight*4)*15;
    const day=active.mode==='move'?days[clamp(days.indexOf(active.day)+Math.round(dx/active.column),0,days.length-1)]:active.day;
    active.next=active.mode==='move'?{day,start:clamp(active.block.start+delta,0,1425),minutes:active.block.minutes}:{day,start:active.block.start,minutes:clamp(active.block.minutes+delta,15,720)};
    setPreview({id:active.block.entry.id,...active.next});
  }
  function end(){
    const active=drag.current;drag.current=null;setPreview(null);
    if(!active)return;
    if(active.moved&&active.next)place(active.block.entry,active.next.day,active.next.start,active.next.minutes);
    else if(!active.moved)edit(active.block.entry.kind,active.block.entry);
  }
  function keys(event,block){
    if(!movable(block.entry))return;
    const {start,minutes,day}=block,index=days.indexOf(day);
    const next={ArrowUp:[day,start-15,minutes],ArrowDown:[day,start+15,minutes],ArrowLeft:[days[index-1]||addDays(day,-1),start,minutes],ArrowRight:[days[index+1]||addDays(day,1),start,minutes],'+':[day,start,minutes+15],'=':[day,start,minutes+15],'-':[day,start,Math.max(15,minutes-15)]}[event.key];
    if(next){event.preventDefault();place(block.entry,...next);}
  }
  return <div className="time-scroll"><div className="time-grid" ref={area} style={{height:y(last),'--days':days.length,'--hour':hourHeight+'px'}}>
    {Array.from({length:until-from},(_,index)=><span className="hour-label" key={index} style={{top:index*hourHeight}}>{timeOf((from+index)*60)}</span>)}
    {days.map((day,column)=>{
      const blocks=[...dayBlocks(records,day),...feeds.filter(item=>item.date===day&&item.time).map(item=>({entry:item,feed:true,start:minutesOf(item.time),minutes:item.duration||30,fixed:true}))].sort((a,b)=>a.start-b.start).map(block=>preview?.id===block.entry.id?{...block,...preview}:block);
      const shown=[...blocks.filter(block=>!preview||preview.id!==block.entry.id||preview.day===day)];
      if(preview?.day===day&&!shown.some(block=>block.entry.id===preview.id)){const entry=records.find(item=>item.id===preview.id);if(entry)shown.push({entry,...preview});}
      // Blocks that overlap share the width of the day.
      // Only what touches shares the width, so one crowded hour doesn't narrow the rest of the day.
      const placed=[];let group=[],ends=[];
      for(const block of shown.sort((a,b)=>a.start-b.start)){if(group.length&&block.start>=Math.max(...ends)){group=[];ends=[];}let lane=ends.findIndex(until=>until<=block.start);if(lane<0)lane=ends.push(0)-1;ends[lane]=block.start+block.minutes;const item={...block,lane,group};group.push(item);placed.push(item);for(const other of group)other.lanes=ends.length;}
      return <div className={'day-column'+(day===today?' today':'')} key={day} role="group" aria-label={fullDate(localDate(day))} style={{gridColumn:column+1}} onDragOver={event=>{if(event.dataTransfer.types.includes('text/everforward-task'))event.preventDefault();}} onDrop={event=>{
        event.preventDefault();
        const task=records.find(entry=>entry.id===event.dataTransfer.getData('text/everforward-task'));
        if(task)place(task,day,first+(event.clientY-event.currentTarget.getBoundingClientRect().top)/hourHeight*60,task.estimate||30);
      }} onDoubleClick={event=>{if(event.target===event.currentTarget)edit('event',null,{date:day,time:timeOf(clamp(Math.floor((first+(event.clientY-event.currentTarget.getBoundingClientRect().top)/hourHeight*60)/30)*30,0,1410)),duration:60});}}>
        {ideal.filter(block=>weekdays.indexOf(block.data.day)===weekday(day)).map(block=><span className="ideal-ghost" key={block.id} style={{top:y(minutesOf(block.data.start)),height:block.data.minutes/60*hourHeight}}>{block.title}</span>)}
        {day===today&&minutesOf(clock)>=first&&minutesOf(clock)<=last&&<span className="now-line" style={{top:y(minutesOf(clock))}}/>}
        {placed.map(block=>{const width=100/block.lanes;const entry=block.entry;return <div key={entry.id+(entry.occurrence||'')} role="button" tabIndex={0} className={'time-block '+(block.feed?'feed':entry.kind)+(block.done?' done':'')+(block.fixed?' fixed':'')} style={{top:Math.max(0,y(block.start)),height:Math.max(18,block.minutes/60*hourHeight-2),left:block.lane*width+'%',width:`calc(${width}% - 3px)`}}
          aria-label={entry.title+', '+timeOf(block.start)+', '+block.minutes+' minutes'+(block.feed?', from '+entry.feed:movable(entry)?'. Arrow keys move it, plus and minus change its length, Enter opens it.':', repeating')}
          onPointerDown={block.feed?undefined:event=>begin(event,{...block,day},'move')} onPointerMove={move} onPointerUp={end} onPointerCancel={()=>{drag.current=null;setPreview(null);}}
          onClick={block.feed||movable(entry)?undefined:()=>edit(entry.kind,entry)} onKeyDown={block.feed?undefined:event=>{if(event.key==='Enter'){event.preventDefault();edit(entry.kind,entry);}else keys(event,{...block,day});}}>
          <strong>{entry.title}</strong>{' '}<small>{timeOf(block.start)}{block.feed?' · '+entry.feed:''}</small>{!block.feed&&movable(entry)&&<span className="stretch" aria-hidden="true" onPointerDown={event=>begin(event,{...block,day},'stretch')} onPointerMove={move} onPointerUp={end}/>}</div>;})}
      </div>;
    })}
  </div></div>;
}

export function Conflicts({day}) {
  const {records,edit,save,profile}=useDesk(),{panels}=useLayout(),[look,setLook]=useState(false);
  const blocks=dayBlocks(records,day);
  const pairs=overlaps(blocks);
  if(!pairs.length)return null;
  const words=pairs.length===1?'Two things overlap':'Some things overlap',whole=panels==='open';
  const each=pairs.slice(0,whole?4:12).map(([a,b])=>{
    const loose=[b,a].find(block=>!block.fixed&&!block.entry.recurrence);
    const slot=loose&&freeSlots(blocks.filter(block=>block!==loose),Math.max(minutesOf(profile?.workHours?.from||'09:00'),0),minutesOf(profile?.workHours?.to||'18:00')).find(([start,end])=>end-start>=loose.minutes);
    return <div key={a.entry.id+b.entry.id}><p>{a.entry.title} and {b.entry.title}, around {timeOf(b.start)}.</p><div className="action-list">{slot&&<TextButton onClick={()=>save({...loose.entry,time:timeOf(slot[0])},true)}>Move {loose.entry.title} to {timeOf(slot[0])}</TextButton>}<TextButton onClick={()=>edit(b.entry.kind,b.entry)}>Change it myself</TextButton></div></div>;
  });
  return <div className="overlap"><strong>{words}</strong>{whole?each:<TextButton onClick={()=>setLook(true)}>Have a look</TextButton>}{look&&<PopUp file="overlap.txt" size="medium" title={words} close={()=>setLook(false)}><p>You can leave them like this. Nothing moves unless you ask.</p>{each}</PopUp>}</div>;
}
function Unscheduled({day}) {
  const {records,edit,save,toggle}=useDesk();
  const ranked=rankTasks(records,day).filter(({task})=>!task.time||task.date<day).slice(0,14);
  return <><p className="muted">Drag one onto the day, or give it a time.</p>{ranked.map(({task,reasons})=><article className="task-card" key={task.id} draggable onDragStart={event=>{event.dataTransfer.setData('text/everforward-task',task.id);event.dataTransfer.effectAllowed='move';}}><TaskRow entry={task} edit={edit} toggle={toggle}/><small className="muted">{reasons[0]}{task.estimate?' · '+task.estimate+' min':''}</small><label className="compact"><small>Place at</small><input type="time" step="900" aria-label={'Time for '+task.title} onBlur={event=>{if(event.target.value)save({...task,date:day,time:event.target.value,state:'planned'},true);}}/></label></article>)}{!ranked.length&&<Empty>Every open task has a place.</Empty>}</>;
}
/* One day, line by line: what is all day, what is due, and everything with an hour in the order it happens. */
export function DayList({day,feeds,empty='Nothing has a time yet.'}) {
  const {records,today,clock,edit,toggle,profile}=useDesk(),now=minutesOf(clock);
  const rows=[...dayBlocks(records,day),...feeds.filter(item=>item.date===day&&item.time).map(item=>({entry:item,feed:true,start:minutesOf(item.time),minutes:item.duration||30}))].sort((a,b)=>a.start-b.start),loose=allDay(records,feeds,day),due=dueOn(records,day,profile);
  // What is over stays above, and the list opens at what is still to come.
  const box=useRef();useEffect(()=>{const line=day===today&&[...box.current?.children||[]].find((item,at,all)=>at&&!item.matches('.past')&&all[at-1].matches('.past')),around=box.current?.closest('.list-scroll');if(line&&around)around.scrollTop=line.offsetTop-box.current.offsetTop;},[day]);
  if(!rows.length&&!loose.length&&!due.length)return <p className="muted day-open"><Pixel name="openCalendar" size={38}/>{empty}</p>;
  const line=(entry,feed)=>entry.kind==='task'?<TaskRow {...{entry,edit,toggle}}/>:feed?<span>{entry.title}<small> · {entry.feed}</small></span>:<button type="button" className="card-title" onClick={()=>edit(entry.kind,entry)}>{entry.title}</button>;
  return <div className="day-list" ref={box}>{loose.map(entry=><div key={entry.id+'all'} className="event"><time>all day</time>{line(entry,entry.feed)}</div>)}{due.map(entry=><div key={entry.id+'due'} className={dueKind(entry)}><time>{dueWord(entry).toLowerCase()}</time><button type="button" className="card-title" onClick={()=>edit(entry.kind,entry)}>{entry.title}</button></div>)}
    {rows.map(({entry,feed,start,minutes})=><div key={entry.id+start} className={(feed?'feed':entry.kind)+(day===today&&start+minutes<=now?' past':'')+(day===today&&start<=now&&start+minutes>now?' now':'')}><time>{timeOf(start)}</time>{line(entry,feed)}<small>{minutes} min</small></div>)}</div>;
}
export function HabitsToday({day}) {const {records}=useDesk(),habits=habitsOn(records,day);return habits.length?habits.map(entry=><HabitRow key={entry.id+day} entry={entry} day={day} detailed/>):<p className="muted">No habits are planned for this day.</p>;}
// A day looked at from the month or the year, without leaving either.
function DaySheet({day,feeds,close}) {
  const {records,edit,toggle,setPicked}=useDesk(),tasks=datedTasks(records,day,day).filter(entry=>entry.state!=='archived'&&!entry.time),habits=habitsOn(records,day);
  return <PopUp file="day.plan" size="medium" title={fullDate(localDate(day),undefined,{weekday:'long',day:'numeric',month:'long'})} close={close}>
    <div className="action-list"><button type="button" className="primary" onClick={()=>edit('event',null,{date:day})}><Plus size={14}/>Add an event</button><button type="button" className="button" onClick={()=>edit('task',null,{date:day})}>Add a task</button></div>
    <DayList {...{day,feeds}} empty="Nothing is set for this day."/>{!!tasks.length&&<section><h3>To do</h3>{tasks.map(entry=><TaskRow key={entry.id} {...{entry,edit,toggle}}/>)}</section>}{!!habits.length&&<Fold label="Habits" note={String(habits.length)}><HabitsToday day={day}/></Fold>}
    <TextButton onClick={()=>{setPicked(day);close();location.hash='planner/day';}}>Open this day hour by hour</TextButton></PopUp>;
}
// What a week or a month is for, written beside it instead of underneath.
function PeriodPlan({category,date,until,close}) {
  const {edit}=useDesk(),[note,keep]=usePlanNote(category,date,day=>day>=date&&day<=until),word=category==='Weekly'?'week':'month';
  return <PopUp file={word+'.plan'} title={'What this '+word+' is for'} close={close}><Scribble label={'This '+word+' is for'} rows={2} placeholder="A direction, not a target" value={note?.data?.intention||''} keep={intention=>keep({intention})}/><Scribble label="What matters" rows={3} placeholder="Two or three things" value={note?.data?.priorities||''} keep={priorities=>keep({priorities})}/><Scribble label="Looking back on it" rows={3} placeholder="At the end, or whenever" value={note?.data?.evening||''} keep={evening=>keep({evening})}/>{note&&<TextButton onClick={()=>edit('planNote',note)}>Open it as a planning note</TextButton>}</PopUp>;
}
// Planned minutes beside recorded ones, for one day.
function Compared({day,close}) {
  const {records}=useDesk(),rows=datedTasks(records,day,day).filter(entry=>entry.state!=='archived'&&(entry.estimate||taskMinutes(entry,records)));
  return <PopUp file="planned_and_actual.dat" size="medium" title="Planned and actual" close={close}>{rows.length?<><p>{rows.reduce((sum,entry)=>sum+(entry.estimate||0),0)} minutes planned and {rows.reduce((sum,entry)=>sum+taskMinutes(entry,records),0)} minutes recorded.</p><table className="simple-table"><thead><tr><th scope="col">Task</th><th scope="col">Planned</th><th scope="col">Actual</th></tr></thead><tbody>{rows.map(entry=><tr key={entry.id}><td>{entry.title}</td><td>{entry.estimate||'No data'}</td><td>{taskMinutes(entry,records)||'No data'}</td></tr>)}</tbody></table></>:<p className="muted">Give a task a length, or focus on it, and the two are compared here.</p>}</PopUp>;
}
const views={day:'Day',week:'Week',month:'Month',year:'Year',agenda:'Agenda'};
/* The same row on every calendar page: the date and its arrows, which view, and one way to add. */
export const CalendarKey=()=>{const {records,profile}=useDesk();return <span className="calendar-key" aria-label="What the colors mean"><i className="event">Appointment</i><i className="task">Task</i><i className="due">Deadline</i><i className="habit">Habit</i><i className="feed">Followed</i>{profile?.money?.calendar!==false&&records.some(entry=>entry.kind==='recurring'&&!entry.done)&&<i className="bill">Payment</i>}</span>;};
export function CalendarBar({view,title,jump,steps,now,extra,beside,options,date}) {
  const {edit,open,records,today,setPicked}=useDesk(),phone=usePhone(),[word,back,next]=steps||[];
  const head=<h3 className={phone&&!steps?'visually-hidden':undefined}>{title}</h3>;
  return <><div className="bar-group bar-date">{steps&&<><button type="button" className="square" aria-label={'Previous '+word} onClick={()=>setPicked(back)}><ChevronLeft size={14}/></button><button type="button" className="button to-now" disabled={now} hidden={phone&&now} onClick={()=>setPicked(today)}>Today</button><button type="button" className="square" aria-label={'Next '+word} onClick={()=>setPicked(next)}><ChevronRight size={14}/></button></>}{jump?<Drop bare stay className="jump" name="Turn to another day" label={head}>{close=><Calendar {...{today,selected:date,records}} onSelect={day=>{setPicked(day);close();}}/>}</Drop>:head}{!phone&&beside}</div>
    <Segments className="bar-views" label="Calendar view" items={views} value={view} onChange={id=>{location.hash='planner/'+id;}}/>
    <div className="bar-group bar-end">{!phone&&extra}<Drop stay className="calendar-options" label={phone?undefined:'Options'} icon={phone?ListChecks:undefined} arrow={!phone} name="Calendar options">{close=><>{phone&&(extra||beside)&&<span className="bar-extra">{extra||beside}</span>}{options?.(close)}<span className="sheet-title">Calendars and reminders</span><button type="button" onClick={()=>{close();location.hash='planner/calendars';}}><Rss size={15}/>Calendars I follow</button><button type="button" onClick={()=>{close();location.hash='planner/reminders';}}><Clock3 size={15}/>Reminders</button><button type="button" onClick={()=>{close();open('settings',{start:'notices'});}}><Bell size={15}/>Notice settings</button><button type="button" onClick={()=>{close();open('import');}}><Import size={15}/>Import a calendar</button><button type="button" onClick={()=>{close();downloadCalendar(records);}}><ArrowDownToLine size={15}/>Download my calendar</button>
      {phone&&<CalendarKey/>}</>}</Drop><button type="button" className={phone?'primary square':'primary'} aria-label={phone?'Add event':undefined} onClick={()=>edit('event',null,date?{date}:{})}><Plus size={phone?18:14}/>{!phone&&'Add event'}</button></div></>;
}
export function Day({selected:day,feeds}) {
  const {records,today,edit,open,profile}=useDesk(),hours=useHours('day','time'),phone=usePhone(),[tray,setTray]=useState(false),[sheet,setSheet]=useState(''),box=useRef();
  const whole=allDay(records,feeds.events,day),due=dueOn(records,day,profile),habits=habitsOn(records,day),repeats=datedTasks(records,day,day).filter(entry=>!entry.time&&entry.recurrence&&entry.state!=='archived'),logs=new Map(of(records,'habitLog').filter(entry=>entry.date===day).map(entry=>[entry.parent,entry]));
  const near=phone?fullDate(localDate(day),undefined,{weekday:'short',day:'numeric',month:'short'}):fullDate(localDate(day),undefined,{weekday:'short',day:'numeric',month:'long'});
  return <Page file="calendar.exe" foot={!phone&&<CalendarKey/>} fill bar={<CalendarBar view="day" date={day} title={near} jump steps={['day',addDays(day,-1),addDays(day,1)]} now={day===today}
      extra={<button type="button" className="button" aria-expanded={tray} onClick={()=>setTray(!tray)}>Tasks to place</button>}
      options={close=><><span className="sheet-title">This day</span><Segments label="Show the day as" items={{time:'Hours',list:'List'}} value={hours.view} onChange={hours.setView}/>{hours.view==='time'&&<HoursChoice hours={hours}/>}<button type="button" onClick={()=>{close();open('planDay',{day});}}>Help me plan this day</button><button type="button" onClick={()=>{close();setSheet('compare');}}>Planned and actual</button></>}/>}>
    {(!!whole.length||!!due.length||!!habits.length||!!repeats.length)&&<div className="day-strip">{whole.map(entry=><button type="button" className="chip event" key={entry.id} onClick={()=>!entry.feed&&edit('event',entry)}>{entry.title}{entry.feed?' · '+entry.feed:''}</button>)}{due.map(entry=><button type="button" className={'chip '+dueKind(entry)} key={entry.id} onClick={()=>edit(entry.kind,entry)}><small>{dueWord(entry)}</small> {entry.title}</button>)}{repeats.map(entry=><button type="button" className="chip task" key={entry.id} onClick={()=>edit('task',entry)}>{entry.title}</button>)}{!!habits.length&&<button type="button" className="chip habit" onClick={()=>setSheet('habits')}>Habits {habits.filter(entry=>habitMet(entry,logs.get(entry.id))).length} of {habits.length}</button>}</div>}
    <Conflicts day={day}/>
    <div className={'day-board'+(tray?' with-tray':'')} ref={box}>{hours.view==='list'?<div className="list-scroll"><DayList day={day} feeds={feeds.events}/></div>:<TimeGrid key={day+hours.range+hours.zoom} days={[day]} feeds={feeds.events} hours={hours}/>}
      {tray&&<aside className="place-tray" aria-label="Tasks to place"><header><h4>Tasks to place</h4><button type="button" className="square" aria-label="Put the tasks away" onClick={()=>setTray(false)}><X size={13}/></button></header><Unscheduled day={day}/><TextButton icon={Plus} onClick={()=>edit('task',null,{date:day})}>Add a task</TextButton></aside>}</div>
    {sheet==='compare'&&<Compared day={day} close={()=>setSheet('')}/>}{sheet==='habits'&&<PopUp file="little_habits.txt" icon="habits" size="medium" title="Habits" close={()=>setSheet('')}><HabitsToday day={day}/><TextButton onClick={()=>{location.hash='wellness/habits';}}>All my habits</TextButton></PopUp>}
  </Page>;
}
// The week's habits beside the week's plans. Blank means nothing logged, which isn't a verdict.
function WeekHabits({days}) {
  const {records,today}=useDesk();
  const habits=of(records,'habit').filter(entry=>entry.state!=='archived');
  if(!habits.length)return <p className="muted">No habits yet.</p>;
  const logs=new Map(of(records,'habitLog').map(entry=>[entry.parent+entry.date,entry]));
  const mark=(habit,day)=>{const log=logs.get(habit.id+day);if(log)return ['Rest day','Skipped'].includes(log.data?.status)?['–','Rest']:habitMet(habit,log)?['✓','Done']:['◐','Partly done'];return habitPlanned(habit,day)?[day<today?'·':'○',day<today?'Nothing logged':'Planned']:['','Not planned'];};
  return <div className="week-habits"><div className="tracker-table" role="region" aria-label="Habits this week" tabIndex={0}><table className="simple-table"><thead><tr><th scope="col">Habit</th>{days.map(day=><th scope="col" key={day}>{weekdays[weekday(day)].slice(0,3)}</th>)}</tr></thead><tbody>{habits.slice(0,20).map(habit=><tr key={habit.id}><th scope="row">{habit.title}</th>{days.map(day=>{const [sign,label]=mark(habit,day);return <td key={day}><span aria-hidden="true">{sign}</span><span className="visually-hidden">{label}</span></td>;})}</tr>)}</tbody></table></div><TextButton onClick={()=>{location.hash='wellness/habits';}}>Open habits</TextButton></div>;
}
// One day of the week as a short list, with a line to add to it.
function DayCard({day,feeds,open}) {
  const {records,today,edit,toggle,save,profile}=useDesk(),[text,setText]=useState('');
  const events=[...calendarEntries(records,day,day),...feeds.events.filter(entry=>entry.date===day)].sort((a,b)=>(a.time||'').localeCompare(b.time||'')),tasks=datedTasks(records,day,day).filter(entry=>entry.state!=='archived'),due=dueOn(records,day,profile);
  return <section className={'day-card'+(day===today?' today':'')} aria-label={fullDate(localDate(day))} onDragOver={event=>{if(event.dataTransfer.types.includes('text/everforward-task'))event.preventDefault();}} onDrop={event=>{const task=records.find(entry=>entry.id===event.dataTransfer.getData('text/everforward-task'));if(task&&!task.recurrence)save({...task,date:day,state:task.state==='inbox'?'planned':task.state},true);}}>
    <button type="button" className="day-name" onClick={open} title="Open this day"><strong>{Number(day.slice(8))}</strong><span>{weekdays[weekday(day)].slice(0,3)}<span className="visually-hidden">{weekdays[weekday(day)].slice(3)} {fullDate(localDate(day),undefined,{month:'long',year:'numeric'})}</span></span></button>
    {due.map(entry=><button type="button" className={'card-line '+dueKind(entry)} key={entry.id+'due'} onClick={()=>edit(entry.kind,entry)}><time>{dueWord(entry).toLowerCase()}</time>{entry.title}</button>)}{events.map(entry=><button type="button" className={'card-line'+(entry.feed?' feed':'')} key={entry.id+(entry.occurrence||entry.date)} onClick={()=>!entry.feed&&edit('event',entry)}><time>{entry.time||'all day'}</time>{entry.title}</button>)}
    {tasks.slice(0,7).map(entry=><div key={entry.id} draggable={!entry.recurrence} onDragStart={event=>event.dataTransfer.setData('text/everforward-task',entry.id)}><TaskRow entry={entry} edit={edit} toggle={toggle}/></div>)}{tasks.length>7&&<button type="button" className="text-button" onClick={open}>+{tasks.length-7} more</button>}
    <form onSubmit={async event=>{event.preventDefault();if(!text.trim())return;if(!profile){edit('task');return;}if(await save({kind:'task',title:text.trim(),date:day,state:'planned'},true,true))setText('');}}><input aria-label={'Add to '+weekdays[weekday(day)]} placeholder="+ Add" maxLength={500} value={text} onChange={event=>setText(event.target.value)}/></form></section>;
}
export function Week({selected,setPicked,feeds}) {
  const {records,today,profile}=useDesk(),monday=weekStart(selected),days=[...daysIn(monday,addDays(monday,6))],phone=usePhone(),hours=useHours(phone?'week-phone':'week',phone?'list':'time'),[sheet,setSheet]=useState(''),[hour,setHour]=useState(selected),shownDay=days.includes(hour)?hour:days.includes(today)?today:days[0];
  const go=day=>{setPicked(day);location.hash='planner/day';},planned=of(records,'planNote').some(entry=>/weekly/i.test(entry.category)&&entry.date>=monday&&entry.date<=days[6]);
  const close=()=>setSheet(''),start=localDate(monday),end=localDate(days[6]),same=monday.slice(0,7)===days[6].slice(0,7),title=fullDate(start,undefined,{day:'numeric',...(same&&!phone?{}:{month:'short'})})+' to '+fullDate(end,undefined,{day:'numeric',month:same&&!phone?'long':'short',...(phone&&[monday,days[6]].some(day=>day.slice(0,4)===today.slice(0,4))?{}:{year:'numeric'})});
  const lines=day=>[...allDay(records,feeds.events,day).map(entry=>[entry,'event']),...dueOn(records,day,profile).map(entry=>[entry,dueKind(entry)]),...datedTasks(records,day,day).filter(entry=>!entry.time&&isOpen(entry)).map(entry=>[entry,'task'])];
  return <Page file="calendar.exe" foot={!phone&&<CalendarKey/>} fill={!phone} bar={<CalendarBar view="week" date={days.includes(today)?today:monday} title={title} steps={['week',addDays(selected,-7),addDays(selected,7)]} now={days.includes(today)}
      extra={<Segments label="Show the week as" items={{time:'Hours',list:'List'}} value={hours.view} onChange={hours.setView}/>}
      options={shut=><><span className="sheet-title">This week</span><button type="button" onClick={()=>{shut();setSheet('plan');}}>{planned?'Weekly plan':'Write a weekly plan'}</button><button type="button" onClick={()=>{shut();setSheet('habits');}}>Habits this week</button><button type="button" onClick={()=>{shut();location.hash='planner/ideal';}}>My ideal week</button>{hours.view==='time'&&<HoursChoice hours={hours}/>}</>}/>}>
    {phone&&<><DayPick {...{days,today}} day={shownDay} onPick={setHour} count={day=>calendarEntries(records,day,day).length+datedTasks(records,day,day).length}/><div className="day-title"><h4>{fullDate(localDate(shownDay),undefined,{weekday:'long',day:'numeric',month:'long'})}</h4><Segments label="Show the day as" items={{list:'List',time:'Hours'}} value={hours.view} onChange={hours.setView}/></div></>}
    {hours.view==='list'?phone?<div className="pocket-day"><DayCard key={shownDay} day={shownDay} feeds={feeds} open={()=>go(shownDay)}/></div>:<div className="seven-leaves">{days.map(day=><DayCard key={day} day={day} feeds={feeds} open={()=>go(day)}/>)}</div>:
      phone?<TimeGrid key={shownDay+hours.range+hours.zoom} days={[shownDay]} feeds={feeds.events} hours={hours}/>:<div className="week-wrap"><div className="week-head">{days.map(day=>{const list=lines(day);return <button type="button" key={day} className={day===today?'today':''} title={fullDate(localDate(day),undefined,{weekday:'long',day:'numeric',month:'long'})} onClick={()=>go(day)}><span>{weekdays[weekday(day)].slice(0,3)}</span><strong>{Number(day.slice(8))}</strong>{list.slice(0,2).map(([entry,kind])=><em className={kind} key={entry.id}>{entry.title}</em>)}{list.length>2&&<em className="rest">+{list.length-2} more</em>}</button>;})}</div>
      <TimeGrid key={monday+hours.range+hours.zoom} days={days} feeds={feeds.events} hours={hours}/></div>}
    {sheet==='plan'&&<PeriodPlan category="Weekly" date={monday} until={days[6]} close={close}/>}{sheet==='habits'&&<PopUp file="little_habits.txt" icon="habits" size="medium" title="Habits this week" close={close}><WeekHabits days={days}/></PopUp>}
  </Page>;
}
export function Month({selected,setPicked,feeds}) {
  const {records,today,edit,save,profile}=useDesk(),month=selected.slice(0,7),first=month+'-01',last=monthEnd(month),start=weekStart(first),end=addDays(weekStart(last),6),weeks=(Math.round((localDate(end)-localDate(start))/864e5)+1)/7;
  const byDay=useMemo(()=>{const map=new Map(),put=(day,item)=>{if(!map.has(day))map.set(day,[]);map.get(day).push(item);};
    for(const day of daysIn(start,end))for(const entry of dueOn(records,day,profile))put(day,{entry,kind:dueKind(entry)});
    for(const entry of [...calendarEntries(records,start,end),...feeds.events.map(entry=>({...entry,occurrence:entry.date}))].sort((a,b)=>(a.time||'').localeCompare(b.time||'')))put(entry.occurrence,{entry,kind:entry.feed?'feed':'event'});
    for(const entry of datedTasks(records,start,end))if(entry.state!=='archived')put(entry.occurrence||entry.date,{entry,kind:'task'});return map;},[records,start,end,feeds.events]),on=day=>byDay.get(day)||[];
  const [sheet,setSheet]=useState(''),noted=of(records,'planNote').some(entry=>entry.date.startsWith(month)&&/monthly/i.test(entry.category)),jump=day=>{setPicked(day);location.hash='planner/day';};
  // A phone has no room for words in seven columns, so it shows how full each day is and lists the one you touch.
  const phone=usePhone(),[touched,setTouched]=useState(''),chosen=touched.startsWith(month)?touched:today.startsWith(month)?today:first;
  // As many lines as fit in a day. The month never grows past the screen, and the rest is a number you can press.
  const grid=useRef(),[fits,setFits]=useState(2);
  useLayoutEffect(()=>{if(!grid.current)return;const measure=()=>{const cell=(grid.current.clientHeight-27)/weeks;setFits(Math.max(1,Math.floor((cell-28)/24)));},watch=new ResizeObserver(measure);measure();watch.observe(grid.current);return()=>watch.disconnect();},[weeks,phone]);
  const plan=<button type="button" className="button" onClick={()=>setSheet('plan')}>{noted?'Monthly plan':'Plan the month'}</button>;
  return <Page file="calendar.exe" foot={!phone&&<CalendarKey/>} fill={!phone} bar={<CalendarBar view="month" date={selected} title={fullDate(localDate(first),undefined,{month:phone?'short':'long',year:'numeric'})} steps={['month',addMonths(first,-1),addMonths(first,1)]} now={today.startsWith(month)} extra={!phone&&plan} options={phone?close=><button type="button" onClick={()=>{close();setSheet('plan');}}>{noted?'Monthly plan':'Plan the month'}</button>:undefined}/>}>
    {phone?<><div className="phone-month">{weekdays.map(day=><span key={day} aria-hidden="true">{day.slice(0,3)}</span>)}{[...daysIn(start,end)].map(day=>{const list=on(day);return <button type="button" key={day} className={(day.startsWith(month)?'':'other-month ')+(day===today?'today':'')} aria-pressed={day===chosen} aria-label={fullDate(localDate(day))+(list.length?', '+list.length:'')} onClick={()=>day.startsWith(month)?setTouched(day):(setPicked(day),setTouched(day))}><strong>{Number(day.slice(8))}</strong><i aria-hidden="true">{list.slice(0,3).map(({kind},index)=><b key={index} className={kind}/>)}</i></button>;})}</div>
      <section className="phone-day" aria-label="The day you chose"><h4>{fullDate(localDate(chosen),undefined,{weekday:'long',day:'numeric',month:'long'})}</h4>{on(chosen).map(({entry,kind})=><button type="button" key={entry.id+kind+(entry.occurrence||'')} className={'phone-line'+(entry.done?' done':'')} onClick={()=>!entry.feed&&edit(entry.kind,entry)}><time>{['due','bill'].includes(kind)?dueWord(entry).toLowerCase():entry.time||''}</time><span>{entry.title}</span></button>)}{!on(chosen).length&&<p className="muted">Nothing on this day.</p>}<div className="action-list"><button type="button" className="button" onClick={()=>jump(chosen)}>Open this day</button></div></section></>:
    <div className="month-grid" ref={grid} style={{'--weeks':weeks}}>{weekdays.map(day=><strong key={day}>{day.slice(0,3)}</strong>)}{[...daysIn(start,end)].map(day=>{const list=on(day),shown=list.slice(0,fits);return <div key={day} className={(day.startsWith(month)?'':'other-month ')+(day===today?'today':'')} onClick={event=>{if(event.target===event.currentTarget)setSheet(day);}} onDragOver={event=>{if(event.dataTransfer.types.includes('text/everforward-task'))event.preventDefault();}} onDrop={event=>{const task=records.find(entry=>entry.id===event.dataTransfer.getData('text/everforward-task'));if(task&&!task.recurrence)save({...task,date:day},true);}}><button type="button" className="day-number" aria-label={'Open '+fullDate(localDate(day))} onClick={()=>setSheet(day)}>{Number(day.slice(8))}</button>{shown.map(({entry,kind})=><button type="button" className={'month-item '+kind+(entry.done?' done':'')} key={entry.id+kind+day} title={entry.title} draggable={kind==='task'&&!entry.recurrence} onDragStart={event=>event.dataTransfer.setData('text/everforward-task',entry.id)} onClick={()=>entry.feed?setSheet(day):edit(entry.kind,entry)}>{kind==='due'?<small>Due</small>:kind==='bill'?<span className="visually-hidden">{dueWord(entry)}: </span>:entry.time&&<small>{entry.time}</small>} {entry.title}</button>)}{list.length>shown.length&&<button type="button" className="more-here" aria-label={list.length-shown.length+' more on '+fullDate(localDate(day))} onClick={()=>setSheet(day)}>+{list.length-shown.length} more</button>}</div>;})}</div>}
    {sheet==='plan'?<PeriodPlan category="Monthly" date={first} until={last} close={()=>setSheet('')}/>:sheet&&<DaySheet day={sheet} feeds={feeds.events} close={()=>setSheet('')}/>}
  </Page>;
}
export { DaySheet };
export function Calendars({feeds}) {
  const {records,edit,open}=useDesk();
  return <Page file="calendar.exe" bar={<><div className="bar-group"><Back to="planner/month">Calendar</Back><h3>Calendars</h3></div><div className="bar-group bar-end">{!!feeds.feeds.length&&<button type="button" className="button" onClick={feeds.refresh}><RefreshCw size={14}/>Refresh</button>}<button type="button" className="primary" onClick={()=>edit('calendarFeed')}><Plus size={14}/>Follow a calendar</button></div></>}><div className="two-up">
    <section><h3>Calendars I follow</h3>{feeds.feeds.map(feed=>{const state=feeds.status(feed.id);return <button type="button" className="agenda-event" key={feed.id} onClick={()=>edit('calendarFeed',feed)}><span>{feed.title}</span><small>{state?.error||(state?.retrieved?'Updated '+new Date(state.retrieved).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'Loading…')}</small></button>;})}
      {!feeds.feeds.length&&<p>Birthdays from your phone, a school timetable or work, shown beside your own days. You need the private ICS address from Google, Apple or Outlook.</p>}<p className="muted">Followed events stay in that calendar and can’t be changed here.</p>
      <Fold label="Take your calendar elsewhere"><div className="action-list"><TextButton onClick={()=>open('settings',{start:'data'})}>Create a private address</TextButton><TextButton icon={ArrowDownToLine} onClick={()=>downloadCalendar(records)}>Download .ics</TextButton><TextButton icon={ArrowDownToLine} onClick={()=>downloadTable(of(records,'task').map(({title,date,time,state,estimate,actual,notes})=>({title,date,time,state,estimate,actual,notes})),'everforward-tasks.csv')}>Tasks as CSV</TextButton></div></Fold></section><CalendarPartner/></div></Page>;
}
export function RemindersList() {
  const {records,edit,today,clock,toggle}=useDesk();
  const list=of(records,'reminder').sort((a,b)=>Number(a.done)-Number(b.done)||(a.date+a.time).localeCompare(b.date+b.time));
  const waiting=list.filter(entry=>!entry.done),done=list.filter(entry=>entry.done),add=()=>edit('reminder',null,{date:today,time:clock});
  return <Page file="calendar.exe" bar={<><div className="bar-group"><Back to="planner/month">Calendar</Back><h3>Reminders</h3></div><div className="bar-group bar-end"><button type="button" className="primary" onClick={add}><Plus size={14}/>Add a reminder</button></div></>}>{waiting.length?<Pile entries={waiting} as="stickies">{note=><Slip key={note.id} entry={note} as="sticky"><small className="slip-label">{note.date===today?'Today':shortDate(note.date)} · {note.time}</small><Name entry={note}/><Extras entry={note}/><small>{[note.data?.topic,note.recurrence&&'repeats '+note.recurrence].filter(Boolean).join(' · ')}</small><button className="button" aria-label={'Done with '+note.title} onClick={()=>toggle({...note,done:true})}>Done</button></Slip>}</Pile>:<FirstStep icon="openCalendar" title="No reminders are waiting."><p>A reminder is a small nudge at a time you choose.</p><button type="button" className="button" onClick={add}>Set the first one</button></FirstStep>}{!!done.length&&<Fold label="Done" note={String(done.length)}><RecordList entries={done}/></Fold>}</Page>;
}
