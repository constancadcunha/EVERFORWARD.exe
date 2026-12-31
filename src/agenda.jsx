import React,{ useEffect,useRef,useState } from 'react';
import { ChevronLeft,ChevronRight,Plus,Sparkles } from 'lucide-react';
import { datedTasks,fullDate,localDate } from './model';
import { Fold,TaskRow,TextButton,Window } from './components';
import { useDesk } from './desk';
import { addDays,minutesOf } from './dates';
import { dayBlocks,habitPlanned } from './engine';
import { Stamp,waterToday } from './wellness';
import { WaterGlass } from './vessels';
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
const daily=date=>day=>day===date;
const first=(text='')=>text.length>42?text.slice(0,40).trim()+'…':text;
function Priorities({day}) {
  const {records,save,edit,toggle,profile}=useDesk();
  const [text,setText]=useState('');
  const chosen=datedTasks(records,day,day).filter(entry=>entry.priority&&entry.state!=='archived').slice(0,3);
  return <ol className="top-three">{[0,1,2].map(slot=>{const entry=chosen[slot];return <li key={slot}><i aria-hidden="true">{slot+1}</i>{entry?<TaskRow entry={entry} edit={edit} toggle={toggle}/>:slot===chosen.length?<form onSubmit={async event=>{event.preventDefault();if(!text.trim())return;if(!profile){edit('task');return;}if(await save({kind:'task',title:text.trim(),date:day,state:'planned',priority:true},true,true))setText('');}}><input aria-label={'Priority '+(slot+1)} placeholder={slot?'and then…':'What matters most?'} maxLength={500} value={text} onChange={event=>setText(event.target.value)}/>{text.trim()&&<button className="text-button">Keep</button>}</form>:<span className="blank-line"/>}</li>;})}</ol>;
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
/* The left page of the agenda: the date, what the day is for, three things that matter, and how it went. */
export function DayLeaf({day,setPicked}) {
  const {records,today,clock,profile,quickWater}=useDesk();
  const [note,keep]=usePlanNote('Daily',day,daily(day)),date=localDate(day);
  const habits=records.filter(entry=>entry.kind==='habit'&&entry.state!=='archived'&&habitPlanned(entry,day)).slice(0,8),water=waterToday(records,day,profile);
  return <Window title="day.plan" collapsible={false} className="leaf left-leaf"><div className="window-body">
    <header className="date-plate" data-sky={day===today?skyAt(clock):'day'}><span className="plate-sky" aria-hidden="true" style={{'--hour':minutesOf(clock)/1440}}>{day===today&&<i/>}</span><button className="square" aria-label="Previous day" onClick={()=>setPicked(addDays(day,-1))}><ChevronLeft size={15}/></button><strong aria-hidden="true">{Number(day.slice(8))}</strong><div><h3>{day===today?'Today':fullDate(date,undefined,{weekday:'long'})}</h3><small>{fullDate(date,undefined,{...(day===today?{weekday:'long'}:{}),day:'numeric',month:'long',year:'numeric'})}</small></div><button className="square" aria-label="Next day" onClick={()=>setPicked(addDays(day,1))}><ChevronRight size={15}/></button></header>
    {day!==today&&<TextButton onClick={()=>setPicked(today)}>Turn back to today</TextButton>}
    <Scribble key={day+'intention'} label="Today is for" className="intention" rows={1} placeholder="One line, if you like" value={note?.data?.intention||''} keep={intention=>keep({intention})}/>
    <h4>Three things that matter</h4><Priorities key={day} day={day}/>
    {!!habits.length&&<><h4>Little habits</h4><div className="stamp-row">{habits.map(entry=><Stamp key={entry.id+day} entry={entry} day={day}/>)}</div></>}
    <div className="leaf-foot">{day===today&&<button type="button" className="glass-button" aria-label={'Drink a glass. '+water.text+' of '+water.goalText+' today'} onClick={quickWater}><WaterGlass filled={water.share} unit={.62}/><small>{water.text}</small></button>}</div>
    <Fold key={day+'d'} label="On my mind" note={first(note?.data?.brainDump)}><Scribble key={day+'dump'} label="On my mind" rows={3} placeholder="Anything loose" value={note?.data?.brainDump||''} keep={brainDump=>keep({brainDump})}/></Fold>
    <Fold key={day+'e'} label="How it went" note={first(note?.data?.evening)} open={day===today&&clock>='17:00'}><Scribble key={day+'evening'} label="How it went" rows={3} placeholder="For this evening, or never" value={note?.data?.evening||''} keep={evening=>keep({evening})}/></Fold>
  </div></Window>;
}
