import React,{ useEffect,useRef,useState } from 'react';
import { ChevronLeft,ChevronRight,ListChecks,X } from './glyphs.js';
import { datedTasks,fullDate,localDate } from './model';
import { Drop,Floating,TaskRow } from './components';
import { useDesk } from './desk';
import { addDays,minutesOf } from './dates';
import { dayBlocks,rankTasks } from './engine';
import { skyAt } from './daylight';

/* A line you write straight onto the page. It keeps itself a moment after you stop, and when you leave it. */
export function Scribble({label,value='',keep,rows=2,placeholder,max=20000,className=''}) {
  const [text,setText]=useState(value);
  const sent=useRef(value),timer=useRef(),latest=useRef();
  latest.current=()=>{clearTimeout(timer.current);if(text===sent.current)return;sent.current=text;keep(text);};
  // Something saved elsewhere shows up here, unless this line is being written on.
  useEffect(()=>{if(text===sent.current&&value!==sent.current){sent.current=value;setText(value);}},[value]);
  useEffect(()=>()=>latest.current(),[]);
  return <label className={'scribble '+className}><span>{label}</span><textarea rows={rows} maxLength={max} placeholder={placeholder} value={text} onChange={event=>{setText(event.target.value);clearTimeout(timer.current);timer.current=setTimeout(()=>latest.current(),1400);}} onBlur={()=>latest.current()}/></label>;
}
// One planning note for a day, a week or a month. Saves wait for each other, so quick writing never makes two.
export function usePlanNote(category,date,matches) {
  const {records,save,profile,edit}=useDesk();
  const found=records.find(entry=>entry.kind==='planNote'&&new RegExp(category,'i').test(entry.category)&&matches(entry.date));
  const last=useRef(found),line=useRef(Promise.resolve());
  if(!found||!last.current||found.id!==last.current.id||found.version>=last.current.version)last.current=found||(last.current?.date===date?last.current:undefined);
  const keep=values=>{
    if(!profile){edit('planNote');return;}
    line.current=line.current.then(async()=>{const now=last.current;const saved=await save(now?{...now,data:{...now.data,...values}}:{kind:'planNote',title:category+' plan',category,date,data:values},true,true);if(saved)last.current=saved;});
  };
  return [found,keep];
}
/* Three places, and each can be written in. Typing finds a task that is already there, so nothing is written down twice. */
export const prioritiesOf=(records,day)=>datedTasks(records,day,day).filter(entry=>entry.priority&&entry.state!=='archived').slice(0,3);
function EmptySlot({slot,day,choices}) {
  const {save,edit,profile}=useDesk(),[text,setText]=useState(''),[away,setAway]=useState(false),field=useRef();
  const words=text.trim().toLowerCase(),found=words.length>1?choices.filter(({task})=>task.title.toLowerCase().includes(words)).slice(0,4):[];
  const choose=async task=>{if(await save({...task,date:day,time:task.date===day?task.time:'',priority:true,state:task.state==='in progress'?task.state:'planned'},true,true))setText('');};
  return <form className="slot" onSubmit={async event=>{event.preventDefault();if(!text.trim())return;if(!profile){edit('task');return;}const same=choices.find(({task})=>task.title.trim().toLowerCase()===words);if(same){choose(same.task);return;}if(await save({kind:'task',title:text.trim(),date:day,state:'planned',priority:true},true,true))setText('');}}>
    <input aria-label={'Priority '+(slot+1)} placeholder={['What matters most?','And then?','And maybe'][slot]} maxLength={500} autoComplete="off" ref={field} value={text} onChange={event=>{setText(event.target.value);setAway(false);}}/>{text.trim()?<button className="text-button">Keep</button>:choices.length>0&&<Drop arrow={false} icon={ListChecks} className="from-tasks" name={'Choose priority '+(slot+1)+' from my tasks'}><span className="sheet-title">From my tasks</span>{choices.slice(0,12).map(({task})=><button type="button" key={task.id} onClick={()=>choose(task)}>{task.title}</button>)}</Drop>}
    {!!found.length&&!away&&<Floating anchor={field} close={()=>setAway(true)} className="slot-found" label="Already in your tasks" match><small>Already in your tasks</small>{found.map(({task})=><button type="button" key={task.id} onClick={()=>choose(task)}>{task.title}</button>)}</Floating>}</form>;
}
export function Priorities({day}) {
  const {records,save,edit,toggle}=useDesk(),chosen=prioritiesOf(records,day),taken=new Set(chosen.map(entry=>entry.id)),choices=rankTasks(records,day).filter(({task})=>!taken.has(task.id));
  return <ol className="top-three">{[0,1,2].map(slot=>{const entry=chosen[slot];return <li key={entry?entry.id:'slot'+slot}><i aria-hidden="true">{slot+1}</i>{entry?<><TaskRow entry={entry} edit={edit} toggle={toggle}/>{!entry.done&&<button type="button" className="icon-button off" aria-label={'Not one of the three: '+entry.title} title="Not one of the three" onClick={()=>save({...entry,priority:false},true,true)}><X size={12}/></button>}</>:<EmptySlot {...{slot,day,choices}}/>}</li>;})}</ol>;
}
// How full the day is against the hours someone set aside. It describes the day and never scolds.
export function DayWeight({day}) {
  const {records,profile}=useDesk();
  const room=Math.max(60,minutesOf(profile?.workHours?.to||'18:00')-minutesOf(profile?.workHours?.from||'09:00'));
  const loose=datedTasks(records,day,day).filter(entry=>!entry.time&&!entry.done&&entry.state!=='archived').reduce((sum,entry)=>sum+(entry.estimate||0),0);
  const placed=dayBlocks(records,day).reduce((sum,block)=>sum+block.minutes,0),total=placed+loose,share=total/room;
  const hours=minutes=>Math.round(minutes/6)/10+' h';
  return <div className="day-weight" data-full={share>1||undefined}><span className="weight-bar" aria-hidden="true"><i style={{width:Math.min(100,placed/room*100)+'%'}}/><i style={{width:Math.min(100-Math.min(100,placed/room*100),loose/room*100)+'%'}}/></span><small>{total?hours(placed)+' with a time'+(loose?', '+hours(loose)+' loose':'')+', of about '+hours(room)+(share>1?'. Something could move to another day.':''):'Nothing scheduled. The day is yours.'}</small></div>;
}
// The date across the top of the page, under the sky of that hour.
export function DatePlate({day,setPicked}) {
  const {today,clock}=useDesk(),date=localDate(day);
  return <header className="date-plate" data-sky={day===today?skyAt(clock):'day'}><span className="plate-sky" aria-hidden="true" style={{'--hour':minutesOf(clock)/1440}}>{day===today&&<i/>}</span><button className="square" aria-label="Previous day" onClick={()=>setPicked(addDays(day,-1))}><ChevronLeft size={15}/></button><strong aria-hidden="true">{Number(day.slice(8))}</strong><div><h3>{day===today?'Today':fullDate(date,undefined,{weekday:'long'})}</h3><small>{fullDate(date,undefined,{...(day===today?{weekday:'long'}:{}),day:'numeric',month:'long',year:'numeric'})}</small></div><button className="square" aria-label="Next day" onClick={()=>setPicked(addDays(day,1))}><ChevronRight size={15}/></button></header>;
}
