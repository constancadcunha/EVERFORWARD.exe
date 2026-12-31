import React,{ useEffect,useMemo,useRef,useState } from 'react';
import { ArrowDownToLine,ArrowRight,CalendarDays,ChevronLeft,ChevronRight,Clock3,Folder,FolderClosed,NotebookPen,Plus,RefreshCw,Rss,Sparkles } from 'lucide-react';
import { api,calendarEntries,datedTasks,downloadCalendar,downloadTable,fileUrl,fullDate,localDate,plural,shortDate } from './model';
import { Calendar,DayPick,Empty,Fold,RecordList,Tabs,TaskRow,TextButton,Window,useTab,Waiting,usePhone } from './components';
import { PlannerRoom } from './rooms';
import { Extras,Name,Pile,Slip } from './slips';
import { useDesk } from './desk';
import { addDays,addMonths,daysBetween,daysIn,minutesOf,monthEnd,timeOf,weekday,weekStart } from './dates';
import { dayBlocks,dayEvents,dayModes,freeSlots,isOpen,overlaps,planDay,rankTasks,series,taskMinutes,habitMet,habitPlanned } from './engine';
import { weekdays } from './catalogue';
import { expandCalendar } from './calendar-import';
import { BarList,TimeChart } from './charts';
import { TaskDesk,TaskViews } from './life-systems';
import { Failure } from './forms';
import { Mascot } from './pixels';
import { Attachments } from './fields';
import { Agenda,Year } from './horizon';
import { CalendarPartner } from './connections';
import { DayLeaf,DayWeight,Scribble,usePlanNote } from './agenda';
import { FocusHall } from './focus';

const of=(records,kind)=>records.filter(entry=>entry.kind===kind);
const photoOf=entry=>entry.assets?.[0]||'';
const clamp=(value,low,high)=>Math.min(high,Math.max(low,value));
const feedText=new Map();
// Subscribed calendars are read when the planner opens and kept in memory only.
function useFeeds(from,to) {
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

const hourHeight=44;
function TimeGrid({days,feeds}) {
  const {records,today,clock,edit,save,profile}=useDesk();
  const area=useRef();
  const drag=useRef(null);
  const [preview,setPreview]=useState(null);
  const from=Math.min(7,Math.floor(minutesOf(profile?.workHours?.from||'09:00')/60));
  const first=from*60,last=1440;
  const y=minutes=>(minutes-first)/60*hourHeight;
  const ideal=of(records,'idealBlock');
  useEffect(()=>{if(days.includes(today)&&area.current)area.current.parentElement.scrollTop=Math.max(0,y(minutesOf(clock))-120);},[]);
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
    {Array.from({length:24-from},(_,index)=><span className="hour-label" key={index} style={{top:index*hourHeight}}>{timeOf((from+index)*60)}</span>)}
    {days.map((day,column)=>{
      const blocks=[...dayBlocks(records,day),...feeds.filter(item=>item.date===day&&item.time).map(item=>({entry:item,feed:true,start:minutesOf(item.time),minutes:item.duration||30,fixed:true}))].sort((a,b)=>a.start-b.start).map(block=>preview?.id===block.entry.id?{...block,...preview}:block);
      const shown=[...blocks.filter(block=>!preview||preview.id!==block.entry.id||preview.day===day)];
      if(preview?.day===day&&!shown.some(block=>block.entry.id===preview.id)){const entry=records.find(item=>item.id===preview.id);if(entry)shown.push({entry,...preview});}
      // Blocks that overlap share the width of the day.
      const lanes=[];
      const placed=shown.sort((a,b)=>a.start-b.start).map(block=>{let lane=lanes.findIndex(until=>until<=block.start);if(lane<0)lane=lanes.push(0)-1;lanes[lane]=block.start+block.minutes;return {...block,lane};});
      return <div className={'day-column'+(day===today?' today':'')} key={day} role="group" aria-label={fullDate(localDate(day))} style={{gridColumn:column+1}} onDragOver={event=>{if(event.dataTransfer.types.includes('text/everforward-task'))event.preventDefault();}} onDrop={event=>{
        event.preventDefault();
        const task=records.find(entry=>entry.id===event.dataTransfer.getData('text/everforward-task'));
        if(task)place(task,day,first+(event.clientY-event.currentTarget.getBoundingClientRect().top)/hourHeight*60,task.estimate||30);
      }} onDoubleClick={event=>{if(event.target===event.currentTarget)edit('event',null,{date:day,time:timeOf(clamp(Math.floor((first+(event.clientY-event.currentTarget.getBoundingClientRect().top)/hourHeight*60)/30)*30,0,1410)),duration:60});}}>
        {ideal.filter(block=>weekdays.indexOf(block.data.day)===weekday(day)).map(block=><span className="ideal-ghost" key={block.id} style={{top:y(minutesOf(block.data.start)),height:block.data.minutes/60*hourHeight}}>{block.title}</span>)}
        {day===today&&minutesOf(clock)>=first&&<span className="now-line" style={{top:y(minutesOf(clock))}}/>}
        {placed.map(block=>{const width=100/Math.max(1,lanes.length);const entry=block.entry;return <div key={entry.id+(entry.occurrence||'')} role="button" tabIndex={0} className={'time-block '+(block.feed?'feed':entry.kind)+(block.done?' done':'')+(block.fixed?' fixed':'')} style={{top:Math.max(0,y(block.start)),height:Math.max(18,block.minutes/60*hourHeight-2),left:block.lane*width+'%',width:`calc(${width}% - 3px)`}}
          aria-label={entry.title+', '+timeOf(block.start)+', '+block.minutes+' minutes'+(block.feed?', from '+entry.feed:movable(entry)?'. Arrow keys move it, plus and minus change its length, Enter opens it.':', repeating')}
          onPointerDown={block.feed?undefined:event=>begin(event,{...block,day},'move')} onPointerMove={move} onPointerUp={end} onPointerCancel={()=>{drag.current=null;setPreview(null);}}
          onClick={block.feed||movable(entry)?undefined:()=>edit(entry.kind,entry)} onKeyDown={block.feed?undefined:event=>{if(event.key==='Enter'){event.preventDefault();edit(entry.kind,entry);}else keys(event,{...block,day});}}>
          <strong>{entry.title}</strong>{' '}<small>{timeOf(block.start)}{block.feed?' · '+entry.feed:''}</small>{!block.feed&&movable(entry)&&<span className="stretch" aria-hidden="true" onPointerDown={event=>begin(event,{...block,day},'stretch')} onPointerMove={move} onPointerUp={end}/>}</div>;})}
      </div>;
    })}
  </div></div>;
}
const allDay=(records,feeds,day)=>[...dayEvents(records,day).filter(entry=>!entry.time),...feeds.filter(entry=>entry.date===day&&!entry.time)];

function Conflicts({day}) {
  const {records,edit,save,profile}=useDesk();
  const blocks=dayBlocks(records,day);
  const pairs=overlaps(blocks);
  if(!pairs.length)return null;
  return <div className="next-action"><h3>{pairs.length===1?'Two things overlap':plural(pairs.length,'overlap')}</h3>{pairs.slice(0,4).map(([a,b])=>{
    const loose=[b,a].find(block=>!block.fixed&&!block.entry.recurrence);
    const slot=loose&&freeSlots(blocks.filter(block=>block!==loose),Math.max(minutesOf(profile?.workHours?.from||'09:00'),0),minutesOf(profile?.workHours?.to||'18:00')).find(([start,end])=>end-start>=loose.minutes);
    return <div key={a.entry.id+b.entry.id}><p>{a.entry.title} and {b.entry.title}, around {timeOf(b.start)}.</p><div className="action-list">{slot&&<TextButton onClick={()=>save({...loose.entry,time:timeOf(slot[0])},true)}>Move {loose.entry.title} to {timeOf(slot[0])}</TextButton>}<TextButton onClick={()=>edit(b.entry.kind,b.entry)}>Change it myself</TextButton></div></div>;
  })}</div>;
}
function Unscheduled({day}) {
  const {records,edit,save,toggle}=useDesk();
  const ranked=rankTasks(records,day).filter(({task})=>!task.time||task.date<day).slice(0,14);
  return <><p className="muted">Drag a task onto the day, or choose a time.</p>{ranked.map(({task,reasons})=><article className="task-card" key={task.id} draggable onDragStart={event=>{event.dataTransfer.setData('text/everforward-task',task.id);event.dataTransfer.effectAllowed='move';}}><TaskRow entry={task} edit={edit} toggle={toggle}/><small className="muted">{reasons[0]}{task.estimate?' · '+task.estimate+' min':''}</small><label className="compact"><small>Place at</small><input type="time" step="900" aria-label={'Time for '+task.title} onBlur={event=>{if(event.target.value)save({...task,date:day,time:event.target.value,state:'planned'},true);}}/></label></article>)}{!ranked.length&&<Empty>Every open task has a place.</Empty>}</>;
}
function Day({selected,setPicked,feeds}) {
  const {records,today,edit,open}=useDesk();
  const rows=datedTasks(records,selected,selected).filter(entry=>entry.state!=='archived');
  const untimed=rows.filter(entry=>!entry.time);
  const planned=rows.reduce((sum,entry)=>sum+(entry.estimate||0),0),actual=rows.reduce((sum,entry)=>sum+taskMinutes(entry,records),0);
  const whole=allDay(records,feeds.events,selected);
  return <div className="agenda-spread"><div className="spread"><DayLeaf day={selected} setPicked={setPicked}/>
    <Window title="hours.plan" icon={Clock3} collapsible={false} className="leaf right-leaf"><div className="window-body">
      <div className="widget-heading"><button className="button" onClick={()=>open('getStarted')}>Help me get started</button><button className="primary" onClick={()=>open('planDay',{day:selected})}><Sparkles size={14}/>Plan this day</button></div>
      <DayWeight day={selected}/><Conflicts day={selected}/>
      {!!whole.length&&<div className="tag-list">{whole.map(entry=><button className="tag" key={entry.id} onClick={()=>!entry.feed&&edit('event',entry)}>{entry.title}{entry.feed?' · '+entry.feed:''}</button>)}</div>}
      <TimeGrid key={selected} days={[selected]} feeds={feeds.events}/>
    </div></Window></div>
    <div className="tucked"><Window title="unscheduled.txt" icon={FolderClosed} fold="Tasks without a time"><div className="window-body slips"><Unscheduled day={selected}/><TextButton icon={Plus} onClick={()=>edit('task',null,{date:selected})}>Add a task</TextButton></div></Window>
      <SideCalendar {...{selected,setPicked}}/>
      <Window title="planned_and_actual.dat" icon={Clock3} fold="Planned and actual"><div className="window-body">{untimed.map(entry=><TaskRowLine key={entry.id} entry={entry}/>)}{(planned>0||actual>0)?<><p>{planned} minutes planned and {actual} minutes recorded.</p><table className="simple-table"><thead><tr><th scope="col">Task</th><th scope="col">Planned</th><th scope="col">Actual</th></tr></thead><tbody>{rows.filter(entry=>entry.estimate||taskMinutes(entry,records)).map(entry=><tr key={entry.id}><td>{entry.title}</td><td>{entry.estimate||'—'}</td><td>{taskMinutes(entry,records)||'—'}</td></tr>)}</tbody></table></>:<p className="muted">Add estimates and focus sessions to compare what you planned with what happened.</p>}</div></Window></div></div>;
}
function TaskRowLine({entry}) {const {edit,toggle}=useDesk();return <TaskRow entry={entry} edit={edit} toggle={toggle}/>;}
function SideCalendar({selected,setPicked}) {
  const {records,today,edit,save}=useDesk();
  return <Window title="calendar.exe" icon={CalendarDays} fold="Turn to another day"><Calendar {...{today,selected,records}} onSelect={setPicked} onSchedule={(id,date)=>{const task=records.find(record=>record.id===id&&record.kind==='task');if(task)save({...task,date,state:task.state==='inbox'?'planned':task.state},true);}}/><div className="agenda"><TextButton icon={Plus} onClick={()=>edit('event',null,{date:selected})}>Add an event</TextButton></div></Window>;
}
// The week's habits beside the week's plans. Blank means nothing logged, which isn't a verdict.
function WeekHabits({days}) {
  const {records,today}=useDesk();
  const habits=of(records,'habit').filter(entry=>entry.state!=='archived');
  if(!habits.length)return null;
  const logs=new Map(of(records,'habitLog').map(entry=>[entry.parent+entry.date,entry]));
  const mark=(habit,day)=>{const log=logs.get(habit.id+day);if(log)return ['Rest day','Skipped'].includes(log.data?.status)?['–','Rest']:habitMet(habit,log)?['✓','Done']:['◐','Partly done'];return habitPlanned(habit,day)?[day<today?'·':'○',day<today?'Nothing logged':'Planned']:['','Not planned'];};
  return <Fold className="week-habits" label="Habits this week"><div className="tracker-table" role="region" aria-label="Habits this week" tabIndex={0}><table className="simple-table"><thead><tr><th scope="col">Habit</th>{days.map(day=><th scope="col" key={day}>{weekdays[weekday(day)].slice(0,3)}</th>)}</tr></thead><tbody>{habits.slice(0,20).map(habit=><tr key={habit.id}><th scope="row">{habit.title}</th>{days.map(day=>{const [sign,label]=mark(habit,day);return <td key={day}><span aria-hidden="true">{sign}</span><span className="visually-hidden">{label}</span></td>;})}</tr>)}</tbody></table></div><TextButton onClick={()=>{location.hash='wellness/habits';}}>Open habits</TextButton></Fold>;
}
// One day of the weekly spread, small enough to hold and big enough to write on.
function DayCard({day,feeds,open}) {
  const {records,today,edit,toggle,save,profile}=useDesk();
  const [text,setText]=useState('');
  const events=[...calendarEntries(records,day,day),...feeds.events.filter(entry=>entry.date===day)].sort((a,b)=>(a.time||'').localeCompare(b.time||'')),tasks=datedTasks(records,day,day).filter(entry=>entry.state!=='archived');
  return <section className={'day-card'+(day===today?' today':'')} aria-label={fullDate(localDate(day))} onDragOver={event=>{if(event.dataTransfer.types.includes('text/everforward-task'))event.preventDefault();}} onDrop={event=>{const task=records.find(entry=>entry.id===event.dataTransfer.getData('text/everforward-task'));if(task&&!task.recurrence)save({...task,date:day,state:task.state==='inbox'?'planned':task.state},true);}}>
    <button type="button" className="day-name" onClick={open} title="Open this day"><strong>{Number(day.slice(8))}</strong><span>{weekdays[weekday(day)]}<span className="visually-hidden"> {fullDate(localDate(day),undefined,{month:'long',year:'numeric'})}</span></span></button><DayWeight day={day}/>
    {events.map(entry=><button type="button" className="card-line" key={entry.id+(entry.occurrence||entry.date)} onClick={()=>!entry.feed&&edit('event',entry)}><time>{entry.time||'all day'}</time>{entry.title}</button>)}
    {tasks.slice(0,7).map(entry=><div key={entry.id} draggable={!entry.recurrence} onDragStart={event=>event.dataTransfer.setData('text/everforward-task',entry.id)}><TaskRow entry={entry} edit={edit} toggle={toggle}/></div>)}{tasks.length>7&&<button type="button" className="text-button" onClick={open}>{tasks.length-7} more</button>}
    <form onSubmit={async event=>{event.preventDefault();if(!text.trim())return;if(!profile){edit('task');return;}if(await save({kind:'task',title:text.trim(),date:day,state:'planned'},true,true))setText('');}}><input aria-label={'Add to '+weekdays[weekday(day)]} placeholder="+" maxLength={500} value={text} onChange={event=>setText(event.target.value)}/></form></section>;
}
function Week({selected,setPicked,feeds}) {
  const {records,today,edit,profile}=useDesk();
  const monday=weekStart(selected),days=[...daysIn(monday,addDays(monday,6))];
  const [note,keep]=usePlanNote('Weekly',monday,date=>date>=monday&&date<=days[6]);
  const range=minutesOf(profile?.workHours?.to||'18:00')-minutesOf(profile?.workHours?.from||'09:00');
  const phone=usePhone(),[hour,setHour]=useState(selected),shownDay=days.includes(hour)?hour:days[0];
  return <Window title="week.plan" icon={CalendarDays} collapsible={false}><div className="window-body">
    <div className="widget-heading"><div className="button-group"><button className="square" aria-label="Previous week" onClick={()=>setPicked(addDays(selected,-7))}><ChevronLeft size={14}/></button><h3>{shortDate(monday)} to {shortDate(days[6])}</h3><button className="square" aria-label="Next week" onClick={()=>setPicked(addDays(selected,7))}><ChevronRight size={14}/></button></div><TextButton onClick={()=>edit('planNote',note,note?{}:{title:'Weekly plan',category:'Weekly',date:monday})}>{note?'Weekly plan':'Write a weekly plan'}</TextButton></div>
    <div className="seven-leaves">{days.map(day=><DayCard key={day} day={day} feeds={feeds} open={()=>{setPicked(day);location.hash='planner/day';}}/>)}</div>
    <Fold label="What this week is for" note={note?.data?.intention?.slice(0,60)}><div className="week-notes"><Scribble key={monday+'i'} label="This week is for" rows={2} placeholder="A direction, not a target" value={note?.data?.intention||''} keep={intention=>keep({intention})}/><Scribble key={monday+'p'} label="What matters" rows={2} placeholder="Two or three things" value={note?.data?.priorities||''} keep={priorities=>keep({priorities})}/><Scribble key={monday+'e'} label="Looking back on it" rows={2} placeholder="On Sunday, or whenever" value={note?.data?.evening||''} keep={evening=>keep({evening})}/></div></Fold>
    <Fold className="hour-view" label="Hour by hour">{phone?<><DayPick {...{days,today}} day={shownDay} onPick={setHour} count={day=>calendarEntries(records,day,day).length}/><TimeGrid key={shownDay} days={[shownDay]} feeds={feeds.events}/></>:<div className="week-wrap"><div className="week-head">{days.map(day=>{const blocks=dayBlocks(records,day),busy=blocks.reduce((sum,block)=>sum+block.minutes,0);return <button key={day} className={day===today?'today':''} onClick={()=>{setPicked(day);location.hash='planner/day';}}><strong>{weekdays[weekday(day)].slice(0,3)} {Number(day.slice(8))}</strong><small>{busy?Math.round(busy/6)/10+' h'+(busy>range?' · full':''):'Open'}</small>{[...allDay(records,feeds.events,day),...datedTasks(records,day,day).filter(entry=>!entry.time&&isOpen(entry))].map((entry,index,list)=>index<3?<em key={entry.id}>{entry.title}</em>:index===3?<em key="more">{list.length-3} more</em>:null)}</button>;})}</div>
      <TimeGrid key={monday} days={days} feeds={feeds.events}/></div>}</Fold>
    <WeekHabits days={days}/>
  </div></Window>;
}
function Month({selected,setPicked,feeds}) {
  const {records,today,edit,save}=useDesk();
  const month=selected.slice(0,7),first=month+'-01',start=weekStart(first),end=addDays(weekStart(monthEnd(month)),6);
  const events=useMemo(()=>[...calendarEntries(records,start,end),...feeds.events.map(entry=>({...entry,occurrence:entry.date}))],[records,start,end,feeds.events]);
  const tasks=useMemo(()=>datedTasks(records,start,end),[records,start,end]);
  const note=of(records,'planNote').find(entry=>entry.date.startsWith(month)&&/monthly/i.test(entry.category));
  const jump=day=>{setPicked(day);location.hash='planner/day';};
  // A phone has no room for words in seven columns, so it shows how full each day is and lists the one you touch.
  const phone=usePhone(),[touched,setTouched]=useState(''),chosen=touched.startsWith(month)?touched:today.startsWith(month)?today:first;
  const on=day=>[...events.filter(entry=>entry.occurrence===day),...tasks.filter(entry=>(entry.occurrence||entry.date)===day&&entry.state!=='archived')];
  return <Window title="month.plan" icon={CalendarDays} collapsible={false}><div className="window-body">
    <div className="widget-heading"><div className="button-group"><button className="square" aria-label="Previous month" onClick={()=>setPicked(addMonths(first,-1))}><ChevronLeft size={14}/></button><h3>{fullDate(localDate(first),undefined,{month:'long',year:'numeric'})}</h3><button className="square" aria-label="Next month" onClick={()=>setPicked(addMonths(first,1))}><ChevronRight size={14}/></button></div><TextButton onClick={()=>edit('planNote',note,note?{}:{title:'Monthly plan',category:'Monthly',date:first})}>{note?'Monthly plan':'Write a monthly plan'}</TextButton></div>
    {phone?<><div className="phone-month">{weekdays.map(day=><span key={day} aria-hidden="true">{day.slice(0,3)}</span>)}{[...daysIn(start,end)].map(day=>{const list=on(day);return <button type="button" key={day} className={(day.startsWith(month)?'':'other-month ')+(day===today?'today':'')} aria-pressed={day===chosen} aria-label={fullDate(localDate(day))+(list.length?', '+list.length:'')} onClick={()=>day.startsWith(month)?setTouched(day):(setPicked(day),setTouched(day))}><strong>{Number(day.slice(8))}</strong><i aria-hidden="true">{list.slice(0,3).map((entry,index)=><b key={index} className={entry.feed?'feed':entry.kind}/>)}</i></button>;})}</div>
      <section className="phone-day" aria-label="The day you chose"><h4>{fullDate(localDate(chosen),undefined,{weekday:'long',day:'numeric',month:'long'})}</h4>{on(chosen).map(entry=><button type="button" key={entry.id+(entry.occurrence||'')} className={'phone-line'+(entry.done?' done':'')} onClick={()=>!entry.feed&&edit(entry.kind,entry)}><time>{entry.time||''}</time><span>{entry.title}</span></button>)}{!on(chosen).length&&<p className="muted">Nothing on this day.</p>}<div className="action-list"><button type="button" className="button" onClick={()=>jump(chosen)}>Open this day</button><TextButton icon={Plus} onClick={()=>edit('event',null,{date:chosen})}>Add an event</TextButton></div></section></>:
    <div className="month-scroll"><div className="month-grid">{weekdays.map(day=><strong key={day}>{day.slice(0,3)}</strong>)}{[...daysIn(start,end)].map(day=>{const list=[...events.filter(entry=>entry.occurrence===day),...tasks.filter(entry=>(entry.occurrence||entry.date)===day&&entry.state!=='archived')];return <div key={day} className={(day.startsWith(month)?'':'other-month ')+(day===today?'today':'')} onDragOver={event=>{if(event.dataTransfer.types.includes('text/everforward-task'))event.preventDefault();}} onDrop={event=>{const task=records.find(entry=>entry.id===event.dataTransfer.getData('text/everforward-task'));if(task&&!task.recurrence)save({...task,date:day},true);}}><button className="day-number" aria-label={'Open '+fullDate(localDate(day))} onClick={()=>jump(day)}>{Number(day.slice(8))}</button>{list.slice(0,3).map(entry=><button className={'month-item '+(entry.feed?'feed':entry.kind)+(entry.done?' done':'')} key={entry.id+day} draggable={entry.kind==='task'&&!entry.recurrence} onDragStart={event=>event.dataTransfer.setData('text/everforward-task',entry.id)} onClick={()=>!entry.feed&&edit(entry.kind,entry)}>{entry.title}</button>)}{list.length>3&&<button className="text-button" onClick={()=>jump(day)}>{list.length-3} more</button>}</div>;})}</div></div>}
  </div></Window>;
}

function Tasks({start='list'}) {
  const {records,today,edit,save,toggle}=useDesk();
  const [view,setView]=useState(start);
  const [when,setWhen]=useState('all');
  const [needle,setNeedle]=useState('');
  const until={day:today,week:addDays(weekStart(today),6),month:monthEnd(today)}[when];
  const from={day:today,week:weekStart(today),month:today.slice(0,8)+'01'}[when];
  const list=(when==='all'?of(records,'task'):datedTasks(records,from,until)).filter(entry=>!needle.trim()||[entry.title,entry.notes,...entry.tags||[]].some(text=>text?.toLowerCase().includes(needle.trim().toLowerCase())));
  const open=list.filter(entry=>isOpen(entry));
  const batches=[...new Set(open.map(entry=>entry.data?.context||''))].sort((a,b)=>Number(!a)-Number(!b)||a.localeCompare(b));
  const children=id=>records.filter(entry=>entry.kind==='task'&&entry.parent===id);
  const nested=new Set(open.filter(entry=>records.some(item=>item.id===entry.parent&&item.kind==='task')).map(entry=>entry.id));
  return <Window title="tasks.folder" icon={FolderClosed} collapsible={false}><div className="window-body module-body">
    <div className="toolbar-fields"><label>Dates<select value={when} onChange={event=>setWhen(event.target.value)}><option value="all">All dates</option><option value="day">Today</option><option value="week">This week</option><option value="month">This month</option></select></label><label>Find<input value={needle} onChange={event=>setNeedle(event.target.value)}/></label><TaskViews {...{view,setView}}/></div>
    {view==='batch'?<><p className="muted">Similar tasks done together take less effort to begin.</p>{batches.map(name=>{const group=open.filter(entry=>(entry.data?.context||'')===name);return <section className="tracker-card" key={name}><div className="widget-heading"><h3>{name||'No batch yet'}</h3><small>{plural(group.length,'task')}{group.some(entry=>entry.estimate)?' · '+group.reduce((sum,entry)=>sum+(entry.estimate||0),0)+' min':''}</small></div>{group.map(entry=><TaskRow key={entry.id} {...{entry,edit,toggle}}/>)}</section>;})}</>:
      view==='tree'?open.filter(entry=>!nested.has(entry.id)).map(entry=><div className="tracker-card" key={entry.id}><TaskRow {...{entry,edit,toggle}}/><div className="goal-children">{children(entry.id).map(child=><TaskRow key={child.id} entry={child} {...{edit,toggle}}/>)}<TextButton icon={Plus} onClick={()=>edit('task',null,{parent:entry.id,project:entry.project,date:entry.date})}>Add a subtask</TextButton></div></div>):
      <TaskDesk {...{entries:list,view,setView,edit,toggle,save,today}}/>}
    {!list.length&&<Waiting as="lines">{needle.trim()||when!=='all'?'No tasks here.':'A clean sheet. Write down the first thing that comes to mind, even a small one.'}</Waiting>}
  </div></Window>;
}

function Projects() {
  const {records,today,edit,toggle,open}=useDesk();
  const [chosen,setChosen]=useState('');
  const projects=of(records,'project').filter(entry=>entry.state!=='archived');
  const dated=projects.filter(entry=>entry.data?.start||entry.data?.due||entry.date);
  const startOf=entry=>entry.data?.start||entry.date||entry.created?.slice(0,10)||today,endOf=entry=>entry.data?.due||entry.date||today;
  const first=dated.map(startOf).sort()[0],last=dated.map(endOf).sort().at(-1);
  const total=dated.length?Math.max(14,daysBetween(first,last)):1;
  const at=day=>clamp(daysBetween(first,day)/total*100,0,100);
  const goalNames=new Map(of(records,'goal').map(goal=>[goal.id,goal.title]));
  return <><Window title="projects.folder" icon={Folder} collapsible={false}><div className="window-body">{chosen&&<TextButton icon={ChevronLeft} onClick={()=>setChosen('')}>All projects</TextButton>}
      {!!projects.length&&!chosen&&<div className="folder-shelf">{projects.map(project=>{const tasks=records.filter(entry=>entry.project===project.id&&entry.kind==='task'),done=tasks.filter(entry=>entry.done).length,photo=photoOf(project);return <button type="button" key={project.id} data-record={project.id} className={'manila'+(chosen===project.id?' open':'')} aria-expanded={chosen===project.id} onClick={()=>setChosen(chosen===project.id?'':project.id)}><span className="manila-back" aria-hidden="true"/><span className="manila-sheet" aria-hidden="true">{photo&&<img src={fileUrl(photo)} alt="" loading="lazy"/>}</span><span className="manila-front"><strong>{project.title}</strong>{' '}<small>{project.state||'Not started'}</small>{' '}<span className="thread" aria-hidden="true"><i style={{width:(tasks.length?done/tasks.length*100:0)+'%'}}/></span><small>{tasks.length?done+' of '+plural(tasks.length,'task'):'No tasks yet'}</small></span></button>;})}</div>}
      {projects.filter(project=>project.id===chosen).map(project=>{
        const linked=records.filter(entry=>entry.project===project.id),tasks=linked.filter(entry=>entry.kind==='task'),milestones=linked.filter(entry=>entry.kind==='milestone').sort((a,b)=>(a.date||'9').localeCompare(b.date||'9'));
        const minutes=linked.filter(entry=>entry.kind==='focus').reduce((sum,entry)=>sum+entry.amount,0),next=tasks.filter(isOpen).sort((a,b)=>Number(b.priority)-Number(a.priority)||(a.date||'9').localeCompare(b.date||'9'))[0],others=linked.filter(entry=>!['task','milestone'].includes(entry.kind));
        return <article className="open-folder" key={project.id} aria-label={project.title}><header><h3>{project.title}</h3><p>{[project.state||'Not started',project.data?.type,project.data?.due&&'Due '+shortDate(project.data.due),minutes>0&&Math.round(minutes/6)/10+' h of focus',goalNames.has(project.parent)&&'Toward '+goalNames.get(project.parent)].filter(Boolean).join(' · ')}</p>{!!tasks.length&&<progress aria-label={project.title+' progress'} value={tasks.filter(entry=>entry.done).length} max={tasks.length}/>}</header>
          <div className="folder-papers"><section className="paper-next"><h4>Next</h4>{next?<><p><strong>{next.title}</strong></p><div className="action-list"><button className="primary" onClick={()=>open('focus',{seed:{task:next.id,project:project.id,choice:next.title}})}>Start on it</button><TextButton onClick={()=>edit('task',next)}>Open</TextButton></div></>:<p className="muted">{tasks.length?'Every task here is done.':'What’s the smallest way in?'}</p>}</section>
            {(project.data?.purpose||project.data?.outcome||project.notes)&&<section><h4>Why, and what done looks like</h4>{project.data?.purpose&&<p>{project.data.purpose}</p>}{project.data?.outcome&&<p className="muted">Done looks like: {project.data.outcome}</p>}{project.notes&&<p>{project.notes.slice(0,600)}</p>}</section>}
            <section><h4>Milestones</h4>{milestones.length?<ol className="string-line">{milestones.map(entry=><li key={entry.id} className={entry.done?'done':''}><button type="button" className="checkbox" aria-label={(entry.done?'Reopen ':'Reach ')+entry.title} aria-pressed={entry.done} onClick={()=>toggle({...entry,done:!entry.done})}/><button type="button" className="card-title" onClick={()=>edit('milestone',entry)}>{entry.title}</button><small>{entry.date?shortDate(entry.date):''}</small></li>)}</ol>:<p className="muted">No milestones yet.</p>}</section>
            <section><h4>Tasks</h4>{tasks.map(entry=><TaskRow key={entry.id} {...{entry,edit,toggle}}/>)}{!tasks.length&&<p className="muted">No tasks yet.</p>}</section>
            {others.length>0&&<section><h4>Notes, files and sessions</h4><RecordList entries={others} limit={8}/></section>}{!!project.assets?.length&&<section><h4>Attached</h4><Attachments ids={project.assets}/></section>}</div>
          <div className="action-list"><TextButton icon={Plus} onClick={()=>edit('task',null,{project:project.id})}>Task</TextButton><TextButton icon={Plus} onClick={()=>edit('milestone',null,{project:project.id})}>Milestone</TextButton><TextButton onClick={()=>open('focus',{seed:{project:project.id,choice:project.title}})}>Focus on it</TextButton><TextButton onClick={()=>edit('project',project)}>Edit project</TextButton>{project.done&&<TextButton onClick={()=>edit('reflection',null,{title:'Looking back on '+project.title,date:today,data:{type:'Project completion'},links:[project.id]})}>Reflect on it</TextButton>}</div></article>;
      })}{!projects.length&&<Waiting as="folders">A project holds a goal’s tasks, milestones, notes and focus time in one place.</Waiting>}</div></Window>
    {!!dated.length&&<Window title="project_timeline.dat" icon={CalendarDays} fold="Projects on a timeline"><div className="window-body"><div className="timeline" role="list">{dated.map(entry=>{const left=at(startOf(entry)),right=at(endOf(entry));return <div role="listitem" key={entry.id}><button className="card-title" onClick={()=>setChosen(entry.id)}>{entry.title}</button><span className="timeline-track"><i style={{left:left+'%',width:Math.max(1.5,right-left)+'%'}}/>{records.filter(item=>item.project===entry.id&&item.kind==='milestone'&&item.date).map(item=><b key={item.id} className={item.done?'done':''} title={item.title+' · '+item.date} style={{left:at(item.date)+'%'}}/>)}{today>=first&&today<=last&&<em style={{left:at(today)+'%'}}/>}</span><small>{shortDate(startOf(entry))} to {shortDate(endOf(entry))}</small></div>;})}</div></div></Window>}</>;
}
/* A week in pencil. Hours run down the page, and each block sits where it would happen. */
function Timetable({blocks}) {
  const {edit}=useDesk(),span=blocks.map(entry=>{const start=minutesOf(entry.data.start);return [start,Math.min(1440,start+entry.data.minutes)];});
  const from=Math.floor(Math.min(480,...span.map(([start])=>start))/60),to=Math.ceil(Math.max(1200,...span.map(([,end])=>end))/60),hours=Array.from({length:to-from},(_,index)=>from+index),areas=[...new Set(blocks.map(entry=>entry.data.area||'Other'))].sort();
  return <div className="timetable" style={{'--hours':hours.length}}><div className="timetable-hours" aria-hidden="true">{hours.map(hour=><span key={hour}>{String(hour).padStart(2,'0')}:00</span>)}</div>{weekdays.map(day=>{const list=blocks.filter(entry=>entry.data.day===day).sort((a,b)=>a.data.start.localeCompare(b.data.start));return <section key={day} aria-label={day}><header><strong>{day.slice(0,3)}</strong><button className="square" aria-label={'Add a block on '+day} onClick={()=>edit('idealBlock',null,{data:{day,start:'09:00',minutes:60}})}><Plus size={12}/></button></header><div>{list.map((entry,index)=>{const start=minutesOf(entry.data.start),lane=list.slice(0,index).filter(other=>minutesOf(other.data.start)+other.data.minutes>start).length;return <button key={entry.id} data-record={entry.id} data-tone={areas.indexOf(entry.data.area||'Other')%10} style={{'--at':(start-from*60)/60,'--long':Math.min(entry.data.minutes,1440-start)/60,'--lane':lane}} onClick={()=>edit('idealBlock',entry)}><b>{entry.title}</b><small>{entry.data.start}</small></button>;})}</div></section>;})}</div>;
}
function Ideal() {
  const {records,today,edit}=useDesk();
  const blocks=of(records,'idealBlock');
  const monday=weekStart(today),days=[...daysIn(monday,addDays(monday,6))];
  const areas=[...new Set(blocks.map(entry=>entry.data.area||'Other'))];
  return <Window title="ideal_week.txt" icon={Sparkles} collapsible={false}><div className="window-body"><p className="muted">A picture of a good week, shown faintly behind your real one.</p>
    <Timetable blocks={blocks}/>
    {!!blocks.length&&<Fold label="Hours in your ideal week"><BarList title="By life area" items={areas.map(area=>({name:area,value:blocks.filter(entry=>(entry.data.area||'Other')===area).reduce((sum,entry)=>sum+entry.data.minutes/60,0)})).sort((a,b)=>b.value-a.value)}/><p className="muted">This week holds {Math.round(days.flatMap(day=>dayBlocks(records,day)).reduce((sum,block)=>sum+block.minutes,0)/6)/10} scheduled hours.</p></Fold>}
  </div></Window>;
}
function FocusLog() {
  const {records,today,open}=useDesk();
  const sessions=of(records,'focus');
  const buckets=[...daysIn(addDays(today,-13),today)].map(day=>({start:day,end:day,label:shortDate(day).slice(0,-5)}));
  const pulls=sessions.flatMap(entry=>(entry.data?.distractions||[]).map(item=>item.text?.trim().toLowerCase())).filter(Boolean);
  const counts=[...new Set(pulls)].map(name=>({name,value:pulls.filter(item=>item===name).length})).sort((a,b)=>b.value-a.value);
  const planned=sessions.filter(entry=>entry.data?.planned);
  return <><FocusHall/><Window title="focus.log" icon={Clock3} fold="Earlier sessions"><div className="window-body">
    <TimeChart title="Focus minutes" note="Last two weeks" labels={buckets.map(item=>item.label)} series={[{name:'Minutes',values:series(sessions,buckets,entry=>entry.amount)}]}/>
    {planned.length>2&&<p className="muted">Across {planned.length} sessions you planned {Math.round(planned.reduce((sum,entry)=>sum+entry.data.planned,0))} minutes and focused for {Math.round(planned.reduce((sum,entry)=>sum+entry.amount,0))}.</p>}
    <BarList title="What pulls you away" items={counts} limit={6}/><RecordList entries={sessions} limit={15} empty="Finish a session to see it here."/></div></Window></>;
}
function Calendars({feeds}) {
  const {records,edit,open}=useDesk();
  return <><Window title="calendars.folder" icon={Rss} collapsible={false}><div className="window-body"><div className="widget-heading"><h3>Calendars I follow</h3><div className="button-group">{!!feeds.feeds.length&&<button className="button" onClick={feeds.refresh}><RefreshCw size={14}/>Refresh</button>}<button className="primary" onClick={()=>edit('calendarFeed')}><Plus size={15}/>Subscribe</button></div></div>
    <p className="muted">Paste the private ICS address from Google, Apple or Outlook to see those events beside your own. They stay in that calendar and can’t be changed here.</p>
    {feeds.feeds.map(feed=>{const state=feeds.status(feed.id);return <button className="agenda-event" key={feed.id} onClick={()=>edit('calendarFeed',feed)}><span>{feed.title}</span><small>{state?.error||(state?.retrieved?'Updated '+new Date(state.retrieved).toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'}):'Loading…')}</small></button>;})}
    {!feeds.feeds.length&&<Waiting as="leaves">Birthdays from your phone, a school timetable, a football season. Bring one in.</Waiting>}
    <Fold label="Take your calendar elsewhere"><div className="action-list"><TextButton onClick={()=>open('settings',{start:'data'})}>Create a private address</TextButton><TextButton icon={ArrowDownToLine} onClick={()=>downloadCalendar(records)}>Download .ics</TextButton><TextButton icon={ArrowDownToLine} onClick={()=>downloadTable(of(records,'task').map(({title,date,time,state,estimate,actual,notes})=>({title,date,time,state,estimate,actual,notes})),'everforward-tasks.csv')}>Tasks as CSV</TextButton></div></Fold></div></Window><CalendarPartner/></>;
}
function Notes({selected}) {
  const {records,edit}=useDesk();
  return <Window title="plans_and_notes.folder" icon={NotebookPen} collapsible={false}><div className="window-body"><div className="action-list">{['Daily','Weekly','Monthly'].map(period=><TextButton key={period} icon={Plus} onClick={()=>edit('planNote',null,{title:period+' plan',category:period,date:selected})}>{period} plan</TextButton>)}</div><Pile entries={of(records,'planNote')} as="pages">{note=><Slip key={note.id} entry={note} as="page"><small className="slip-label">{[note.category,note.date&&shortDate(note.date)].filter(Boolean).join(' · ')||'Note'}</small><Name entry={note}/>{note.data?.intention&&<p className="handwritten">{note.data.intention}</p>}{note.data?.priorities&&<p className="slip-notes">{note.data.priorities.slice(0,300)}</p>}<Extras entry={note}/>{note.data?.evening&&<small>In the evening: {note.data.evening.slice(0,160)}</small>}</Slip>}</Pile>{!of(records,'planNote').length&&<Waiting as="spread">Plans you write for a day, a week or a month.</Waiting>}</div></Window>;
}
function Resets() {
  const {records,open}=useDesk();
  const resets=of(records,'reset');
  return <Window title="reset_history.log" icon={Sparkles} collapsible={false}><div className="window-body"><div className="action-list"><button className="primary" onClick={()=>open('reset')}>Start a reset</button></div>{resets.map(entry=><details className="reset-letter" key={entry.id} data-record={entry.id}><summary>{entry.title} · {shortDate(entry.date)}</summary>{entry.notes&&<p className="handwritten">{entry.notes}</p>}<ul>{entry.resetChanges?.map(item=><li key={item.id}>{item.title} · previously {item.date||'undated'}</li>)}</ul></details>)}{!resets.length&&<Waiting as="letters">Begin again whenever you like. What came before stays here.</Waiting>}</div></Window>;
}
function RemindersList() {
  const {records,edit,today,clock,toggle}=useDesk();
  const list=of(records,'reminder').sort((a,b)=>Number(a.done)-Number(b.done)||(a.date+a.time).localeCompare(b.date+b.time));
  return <Window title="reminders.exe" icon={Clock3} collapsible={false}><div className="window-body"><Pile entries={list.filter(entry=>!entry.done)} as="stickies">{note=><Slip key={note.id} entry={note} as="sticky"><small className="slip-label">{note.date===today?'Today':shortDate(note.date)} · {note.time}</small><Name entry={note}/><Extras entry={note}/><small>{[note.data?.topic,note.recurrence&&'repeats '+note.recurrence].filter(Boolean).join(' · ')}</small><button className="button" aria-label={'Done with '+note.title} onClick={()=>toggle({...note,done:true})}>Done</button></Slip>}</Pile>{!list.some(entry=>!entry.done)&&<Waiting as="notes">Nothing stuck here. Add a note for later.</Waiting>}{list.some(entry=>entry.done)&&<details><summary>Done</summary><RecordList entries={list.filter(entry=>entry.done)}/></details>}</div></Window>;
}
export function Planner() {
  const {selected,setPicked,today}=useDesk();
  const [tab,setTab]=useTab('planner');
  const month=(tab==='agenda'?today:selected).slice(0,7)+'-01';
  const feeds=useFeeds(addDays(month,-8),addDays(month,tab==='agenda'?80:45));
  const Room={room:PlannerRoom,day:Day,week:Week,month:Month,year:Year,agenda:Agenda,projects:Projects,ideal:Ideal,focus:FocusLog,notes:Notes,reminders:RemindersList,calendars:Calendars,resets:Resets}[tab];
  return <div className="workbench">{Room?<Room {...{selected,setPicked,feeds,go:setTab}}/>:<Tasks key={tab} start={tab==='inbox'?'inbox':'list'}/>}</div>;
}

/* ---------- Dialogs ---------- */
export function PlanDay({day,close}) {
  const {records,today,clock,profile,save,saveSettings,say,edit}=useDesk();
  const target=day||today;
  const [mode,setMode]=useState(profile?.dayMode?.date===target?profile.dayMode.mode:'standard');
  const [energy,setEnergy]=useState(records.find(entry=>entry.kind==='checkin'&&entry.date===target)?.energy<=2?'low':'');
  const [hours,setHours]=useState({from:profile?.workHours?.from||'09:00',to:profile?.workHours?.to||'18:00'});
  const [changes,setChanges]=useState({});
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const plan=useMemo(()=>planDay(records,target,{today,clock,...hours,mode,energy}),[records,target,mode,energy,hours.from,hours.to]);
  const rows=plan.proposals.map(item=>({...item,...changes[item.task.id]}));
  const kept=rows.filter(item=>!item.skip);
  const clash=overlaps([...plan.existing,...kept.map(item=>({entry:item.task,start:minutesOf(item.start),minutes:item.minutes}))]).filter(([a,b])=>kept.some(item=>[a.entry.id,b.entry.id].includes(item.task.id)));
  const change=(id,values)=>setChanges(current=>({...current,[id]:{...current[id],...values}}));
  return <div className="form"><h2>{target===today?'Plan today':'Plan '+fullDate(localDate(target),undefined,{weekday:'long',day:'numeric',month:'long'})}</h2>
    <div className="form-grid"><label>What kind of day is it?<select value={mode} onChange={event=>{setMode(event.target.value);setChanges({});}}>{Object.entries(dayModes).map(([id,[label]])=><option key={id} value={id}>{label}</option>)}</select></label><label>Energy<select value={energy} onChange={event=>setEnergy(event.target.value)}><option value="">Not sure</option><option value="low">Low</option><option value="medium">Medium</option><option value="high">High</option></select></label><label>From<input type="time" value={hours.from} onChange={event=>event.target.value&&setHours({...hours,from:event.target.value})}/></label><label>Until<input type="time" value={hours.to} onChange={event=>event.target.value&&setHours({...hours,to:event.target.value})}/></label></div>
    <p>{mode==='rest'?'A rest day. Nothing needs a time.':`${Math.round(plan.free/6)/10} open hours, and this plan leaves some of them empty on purpose.`}</p>
    {!!plan.existing.length&&<><h3>Already set</h3>{plan.existing.map(block=><p className="plan-line" key={block.entry.id}><small>{timeOf(block.start)}</small>{block.entry.title}</p>)}</>}
    {!!rows.length&&<><h3>Suggested</h3><ul className="proposal-list">{rows.map(item=><li key={item.task.id} className={item.skip?'skipped':''}><label className="inline"><input type="checkbox" checked={!item.skip} onChange={event=>change(item.task.id,{skip:!event.target.checked})}/>{item.task.title}</label><input type="time" aria-label={'Start time for '+item.task.title} value={item.start} disabled={item.skip} onChange={event=>event.target.value&&change(item.task.id,{start:event.target.value})}/><input type="number" min="5" max="480" aria-label={'Minutes for '+item.task.title} value={item.minutes} disabled={item.skip} onChange={event=>change(item.task.id,{minutes:Number(event.target.value)||30})}/><small>{item.reasons[0]}{item.assumed?' · No estimate, so 30 minutes is assumed':''}</small></li>)}</ul></>}
    {!rows.length&&mode!=='rest'&&<Empty>{plan.later.length?'There isn’t room for more in these hours.':'No open tasks to place.'}</Empty>}
    {!!clash.length&&<p role="status">{clash[0][0].entry.title} and {clash[0][1].entry.title} overlap.</p>}
    {!!plan.later.length&&<details><summary>Left for another day ({plan.later.length})</summary><ul>{plan.later.slice(0,20).map(item=><li key={item.task.id}>{item.task.title}</li>)}</ul></details>}
    <Failure text={error}/>
    <div className="form-actions"><button className="primary" disabled={busy} onClick={async()=>{
      setBusy(true);setError('');
      if(target===today&&profile)await saveSettings({dayMode:{date:today,mode}});
      let failed=0;
      for(const item of kept)if(!await save({...item.task,date:target,time:item.start,estimate:item.minutes,state:'planned'},true,true))failed++;
      setBusy(false);
      if(failed){setError(plural(failed,'task')+' could not be placed. Refresh and try again.');return;}
      say(kept.length?plural(kept.length,'task')+' placed in your day.':'Your day is set.');close();
    }}>{kept.length?'Use this plan':'Keep the day open'}</button><button className="button" onClick={()=>edit('task',null,{date:target})}>Add something</button></div>
  </div>;
}

const obstacles={
  overload:['There’s too much','Only one thing matters for the next few minutes. The rest is written down and will wait.'],
  unclear:['I don’t know where to begin','Name the very first visible action: a file to open, a person to ask, a question to look up.'],
  energy:['My energy is low','Pick the gentlest version. Reading the first page counts.'],
  distraction:['I keep drifting','Put one thing on screen and the phone out of reach. Five minutes is enough to settle.'],
  pressure:['It has to be good','Aim for a rough first pass that nobody else will see.'],
  avoidance:['I’m avoiding it','Notice what feels uncomfortable about it. Then do the part that comes just before that.'],
};
export function GetStarted() {
  const {records,today,save,open,profile,edit}=useDesk();
  const [why,setWhy]=useState('');
  const [minutes,setMinutes]=useState(5);
  const [skipped,setSkipped]=useState([]);
  const [picked,setPicked]=useState('');
  const [step,setStep]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const ranked=rankTasks(records,today,{energy:why==='energy'?'low':'',minutes:Math.max(15,minutes)}).filter(item=>!skipped.includes(item.task.id));
  const choice=(picked&&ranked.find(item=>item.task.id===picked))||ranked[0];
  useEffect(()=>{setStep(choice?.task.nextAction||'');},[choice?.task.id]);
  if(!why)return <div className="form"><h2>Let’s begin small.</h2><div className="companion-line"><Mascot kind={profile?.mascotKind} wears={profile?.mascotWears} size={54}/><p>What’s in the way right now?</p></div><div className="choice-buttons">{Object.entries(obstacles).map(([id,[label]])=><button className="button" key={id} onClick={()=>setWhy(id)}>{label}</button>)}</div></div>;
  return <form className="form" onSubmit={async event=>{
    event.preventDefault();setBusy(true);setError('');
    try{
      let task=choice?.task;
      if(!task)task=await save({kind:'task',title:step.trim(),date:today,state:'in progress',estimate:minutes},true,true);
      else{const saved=await save({...task,nextAction:step.trim(),state:'in progress'},true,true);task=saved||task;}
      if(!task)throw new Error('This could not be saved. Check your connection and try again.');
      open('focus',{seed:{choice:step.trim()||task.title,task:task.id,minutes,project:task.project||'',autoStart:true}});
    }catch(failure){setError(failure.message);setBusy(false);}
  }}><h2>One small start</h2><p>{obstacles[why][1]}</p>
    {choice?<div className="next-action"><small>How about</small><h3>{choice.task.title}</h3><p className="muted">{choice.reasons.join('. ')}.</p><div className="action-list">{ranked.length>1&&<TextButton onClick={()=>{setPicked('');setSkipped([...skipped,choice.task.id]);}}>Something else</TextButton>}{why==='overload'&&!choice.task.recurrence&&<TextButton onClick={()=>save({...choice.task,date:addDays(today,1),time:''},true)}>Not today</TextButton>}<TextButton onClick={()=>edit('task',null,{parent:choice.task.id,project:choice.task.project,title:'',date:today})}>Break it down</TextButton></div></div>:<p>No open tasks. What would you like to begin?</p>}
    {ranked.length>1&&<label>Or choose one<select value={choice?.task.id||''} onChange={event=>setPicked(event.target.value)}>{ranked.slice(0,40).map(item=><option key={item.task.id} value={item.task.id}>{item.task.title}</option>)}</select></label>}
    <label>The first tiny step<input required maxLength={500} value={step} placeholder="Open the document and read the last paragraph" onChange={event=>setStep(event.target.value)}/></label>
    <div className="tag-list">{[2,5,10,15,25].map(value=><button type="button" className="button" key={value} aria-pressed={minutes===value} onClick={()=>setMinutes(value)}>{value} min</button>)}</div>
    <Failure text={error}/><div className="form-actions"><button className="primary" disabled={busy||!step.trim()}>Start {minutes} minutes<ArrowRight size={16}/></button><button type="button" className="button" onClick={()=>setWhy('')}>Back</button></div>
  </form>;
}
