import React,{ useState } from 'react';
import { Check,ChevronLeft,ChevronRight,Pencil,Plus,Timer } from './glyphs.js';
import { fullDate,localDate,plural,shortDate } from './model';
import { Drop,Fold,TextButton,usePhone,FormEnd } from './components';
import { useDesk } from './desk';
import { addDays,daysIn,monthEnd,weekStart } from './dates';
import { habitMet,habitPlanned,habitSummary } from './engine';
import { weekdays } from './catalogue';
import { growthOf,habitDay,habitIdeas,isPaused,logsOf,monthBy,oftenText,routineIdeas } from './wellbeing';
import { DayGrid } from './charts';
import { Failure } from './forms';
import { Choose,FirstStep,Page,Segments,PopUp,useKept,useSub } from './page';
import { Pixel } from './pixels';
import { DayBar,PicturePick,drawn,of,tidy,tints } from './wellkit';

// One habit on one day, however it is shown.
function useHabit(entry,day) {
  const {records,save,remove,edit,profile}=useDesk();
  const [asking,setAsking]=useState(false);
  const [amount,setAmount]=useState('');
  const log=records.find(record=>record.kind==='habitLog'&&record.parent===entry.id&&record.date===day),status=log?.data?.status;
  const measured=['Quantity','Minutes'].includes(entry.data?.measure),met=habitMet(entry,log),unit=entry.data?.measure==='Minutes'?'min':entry.data?.unit||'';
  const write=(values={})=>save(log?{...log,...values,data:{...log.data,...values.data}}:{kind:'habitLog',title:entry.title,parent:entry.id,date:day,amount:0,...values},true);
  const press=()=>{if(!profile){edit('habit');return;}if(log&&(met||status))remove(log,true);else if(measured)setAsking(!asking);else write({data:{status:'Done'}});};
  const form=asking&&<form className="form-inline" onSubmit={async event=>{event.preventDefault();await write({amount:Number(amount),data:{status:'Done'}});setAsking(false);setAmount('');}}><input autoFocus type="number" min="0" step="any" required aria-label={'Amount for '+entry.title} placeholder={entry.data?.target?`Target ${entry.data.target} ${unit}`:unit||'Amount'} value={amount} onChange={event=>setAmount(event.target.value)}/><button className="button">Log</button></form>;
  const said=status&&status!=='Done'?status:measured&&log?`${tidy(log.amount)}${entry.data?.target?' / '+entry.data.target:''} ${unit}`:'';
  return {log,status,met,press,write,form,said,measured};
}
const stampArt=['heart','star','flower','leaf','sun','moon','mug','butterfly','tulip','daisy','mushroom','cloud'];
export const artOf=entry=>drawn(entry,stampArt[[...entry.id].reduce((sum,letter)=>sum+letter.charCodeAt(0),0)%stampArt.length]);
const otherOptions=(entry,write)=><select className="habit-other" aria-label={'Another option for '+entry.title} value="" onChange={event=>event.target.value&&write({data:{status:event.target.value}})}><option value="">Skip</option><option>Rest day</option><option>Skipped</option></select>;
// The short form, for a list on another page.
export function HabitRow({entry,day,detailed}) {
  const {edit,open}=useDesk();
  const {log,met,press,write,form,said}=useHabit(entry,day);
  return <div className="habit-row"><div className="task-line" data-record={entry.id}><button className="checkbox" aria-label={(met?'Undo ':'Log ')+entry.title} aria-pressed={met} onClick={press}>{met&&<Check size={14}/>}</button><button className="task-name" onClick={()=>edit('habit',entry)}>{entry.title}</button>
    <small className="stat-label">{said}</small>
    {detailed&&!log&&otherOptions(entry,write)}
    {entry.data?.measure==='Minutes'&&detailed&&<button className="square" aria-label={'Start a timer for '+entry.title} onClick={()=>open('focus',{seed:{choice:entry.title,minutes:Math.min(180,Math.max(1,Math.round(entry.data.target||15)))}})}><Timer size={13}/></button>}</div>
    {form}
  </div>;
}
/* A rubber stamp beside the name. Pressing it leaves its picture on the page, and pressing again lifts it. */
function StampRow({entry,day,change}) {
  const {open}=useDesk(),{log,met,press,write,form,said}=useHabit(entry,day),[steps,setSteps]=useState(false),list=(entry.data?.steps||'').split('\n').filter(line=>line.trim());
  return <li className="stamp-row" data-record={entry.id}><button type="button" className="stamp-pad" data-state={met?'on':log?.data?.status&&log.data.status!=='Done'?'rest':said?'part':'off'} style={{'--tint':entry.data?.color||tints[0]}} aria-label={(met?'Undo ':'Log ')+entry.title} aria-pressed={met} onClick={press}><Pixel name={artOf(entry)} size={28}/></button>
    <span className="stamp-words"><button type="button" className="card-title" onClick={()=>change(entry)}>{entry.title}</button><small>{said||(met?'Done':oftenText(entry,weekdays))}{list.length>0&&<> · <button type="button" className="inline-link" aria-expanded={steps} onClick={()=>setSteps(!steps)}>{plural(list.length,'step')}</button></>}</small>{steps&&<ol className="plain-steps">{list.map((step,index)=><li key={index}>{step}</li>)}</ol>}{form}</span>
    {entry.data?.measure==='Minutes'&&!met&&<button type="button" className="square plain" title="Start a timer" aria-label={'Start a timer for '+entry.title} onClick={()=>open('focus',{seed:{choice:entry.title,minutes:Math.min(180,Math.max(1,Math.round(entry.data.target||15)))}})}><Timer size={14}/></button>}
    {!log&&otherOptions(entry,write)}{log&&!met&&log.data?.status&&log.data.status!=='Done'&&<button type="button" className="text-button" onClick={press}>Undo</button>}</li>;
}
/* ---------- Making and changing one ---------- */
const frequencies={daily:'Every day',weekdays:'Weekdays',days:'Chosen days',times:'Times a week',every:'Every few days'};
const whenOf=({frequency='Every day',days=[]})=>frequency==='Times per week'?'times':frequency==='Every few days'?'every':frequency==='Chosen days'?[...days].sort().join()==='0,1,2,3,4'?'weekdays':'days':'daily';
export function HabitSheet({entry,seed,close}) {
  const {records,save,remove,today,say}=useDesk(),first=entry?.data||{frequency:'Every day',measure:'Done or not',...seed?.data};
  const [title,setTitle]=useState(entry?.title||seed?.title||''),[data,setData]=useState(first),[notes,setNotes]=useState(entry?.notes||''),[when,setWhen]=useState(whenOf(first)),[busy,setBusy]=useState(false),[error,setError]=useState(''),set=values=>setData(now=>({...now,...values}));
  const names=[...new Set(['Morning','Evening',...of(records,'habit').map(item=>item.data?.routine).filter(name=>name&&name!=='Anytime')])];
  const keep=async event=>{
    event.preventDefault();if(when==='days'&&!data.days?.length){setError('Choose at least one day.');return;}setBusy(true);setError('');
    const schedule={daily:{frequency:'Every day'},weekdays:{frequency:'Chosen days',days:[0,1,2,3,4]},days:{frequency:'Chosen days',days:[...data.days||[]].sort()},times:{frequency:'Times per week',times:data.times||3},every:{frequency:'Every few days',every:data.every||2}}[when];
    const measured=data.measure!=='Done or not',saved=await save({...entry,kind:'habit',title:title.trim(),notes,...(when==='every'&&!entry?.date?{date:today}:{}),data:{...data,days:undefined,times:undefined,every:undefined,...schedule,target:measured&&data.target?Number(data.target):undefined,unit:data.measure==='Quantity'?data.unit:undefined}},true);
    setBusy(false);if(saved)close();else setError('This could not be saved. What you wrote is still here.');
  };
  const put=async values=>{setBusy(true);const saved=await save({...entry,...values,data:{...entry.data,...values.data}},true,true);setBusy(false);if(saved){say(values.state==='paused'?'Paused. Its stamps stay.':values.state==='archived'?'Put away. Its stamps stay.':'Back on the page.');close();}};
  return <PopUp file="habit.card" size="medium" title={entry?'Change this habit':'A new habit'} close={close}><form className="form" onSubmit={keep}>
    <label>What is it?<input autoFocus={!entry} required maxLength={200} placeholder="Something small" value={title} onChange={event=>setTitle(event.target.value)}/></label>
    <label>How often<select value={when} onChange={event=>setWhen(event.target.value)}>{Object.entries(frequencies).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
    {when==='days'&&<div className="day-toggles" role="group" aria-label="On these days">{weekdays.map((day,index)=><button type="button" key={day} aria-label={day} aria-pressed={Boolean(data.days?.includes(index))} onClick={()=>set({days:data.days?.includes(index)?data.days.filter(item=>item!==index):[...data.days||[],index]})}>{day.slice(0,2)}</button>)}</div>}
    {when==='times'&&<label>Times a week<input type="number" min="1" max="7" required value={data.times||3} onChange={event=>set({times:Number(event.target.value)})}/></label>}
    {when==='every'&&<label>Every how many days<input type="number" min="2" max="60" required value={data.every||2} onChange={event=>set({every:Number(event.target.value)})}/></label>}
    <div className="form-grid"><label>What counts<select value={data.measure||'Done or not'} onChange={event=>set({measure:event.target.value})}><option>Done or not</option><option>Quantity</option><option>Minutes</option></select></label>
      <label>Routine<input list="routine-names" maxLength={60} placeholder="Any time" value={data.routine==='Anytime'?'':data.routine||''} onChange={event=>set({routine:event.target.value})}/></label><datalist id="routine-names">{names.map(name=><option key={name} value={name}/>)}</datalist></div>
    {data.measure&&data.measure!=='Done or not'&&<div className="form-grid"><label>Target (optional)<input type="number" min="0" step="any" value={data.target??''} onChange={event=>set({target:event.target.value})}/></label>{data.measure==='Quantity'&&<label>Counted in<input maxLength={30} placeholder="pages" value={data.unit||''} onChange={event=>set({unit:event.target.value})}/></label>}</div>}
    <Fold label="Picture and color"><PicturePick icon={data.icon} color={data.color} onChange={set}/></Fold>
    <Fold label="Reminder, steps and a note"><label>Remind me at<input type="time" value={data.remindAt||''} onChange={event=>set({remindAt:event.target.value})}/></label><label>Steps, one on each line<textarea rows={3} maxLength={2000} value={data.steps||''} onChange={event=>set({steps:event.target.value})}/></label><label>Note<textarea rows={2} maxLength={2000} value={notes} onChange={event=>setNotes(event.target.value)}/></label></Fold>
    <Failure text={error}/><FormEnd><button className="primary" disabled={busy||!title.trim()}>{entry?'Save':'Add this habit'}</button>{entry&&<Drop label="Rest or remove" name="Pause, put away or delete">{isPaused(entry,today)?<button type="button" onClick={()=>put({state:'',data:{pausedUntil:undefined}})}>Start again</button>:<><button type="button" onClick={()=>put({state:'paused',data:{pausedUntil:addDays(today,7)}})}>Pause for a week</button><button type="button" onClick={()=>put({state:'paused',data:{pausedUntil:undefined}})}>Pause until I say</button></>}{entry.state==='archived'?<button type="button" onClick={()=>put({state:''})}>Bring it back</button>:<button type="button" onClick={()=>put({state:'archived'})}>Put it away, keep the stamps</button>}<button type="button" className="danger-text" onClick={async()=>{if(await remove(entry))close();}}>Delete it and its stamps</button></Drop>}</FormEnd></form></PopUp>;
}
function RoutineSheet({name,close}) {
  const {save,say}=useDesk(),[routine,steps]=routineIdeas[name],[chosen,setChosen]=useState(steps.map(([step])=>step)),[busy,setBusy]=useState(false);
  const add=async()=>{setBusy(true);let count=0;for(const [order,[step,icon]] of steps.entries())if(chosen.includes(step)&&await save({kind:'habit',title:step,data:{frequency:'Every day',measure:'Done or not',routine,order,icon}},true,true))count++;setBusy(false);say(plural(count,'habit')+' added.');close();};
  return <PopUp file="routine.template" icon="habits" size="medium" title={name} close={close}><div className="form"><p>Keep the ones you’d like. Each one becomes a habit you can change, pause or remove.</p>{steps.map(([step,icon])=><label className="inline idea-line" key={step}><input type="checkbox" checked={chosen.includes(step)} onChange={()=>setChosen(chosen.includes(step)?chosen.filter(item=>item!==step):[...chosen,step])}/><Pixel name={icon} size={22}/>{step}</label>)}<FormEnd><button type="button" className="primary" disabled={busy||!chosen.length} onClick={add}>Add {plural(chosen.length,'habit')}</button></FormEnd></div></PopUp>;
}
/* ---------- The garden. A pot for each habit. What grew stays, whatever happens next. ---------- */
const growth=['','M15 24v-4M15 21l-3-2M15 20l3-2','M15 24V14M15 20l-5-3M15 18l5-3M15 15l-3-3','M15 24V10M15 20l-6-3M15 18l6-3M15 14l-5-3M15 13l5-3','M15 24V7M15 20l-7-3M15 18l7-3M15 14l-6-4M15 13l6-4M15 9l-3-3M15 8l3-3','M15 24V6M15 20l-7-3M15 18l7-3M15 14l-7-4M15 13l7-4M15 9l-4-4M15 8l4-4'];
function Pot({habit,total}) {
  const step=growthOf(total),tint=habit.data?.color||tints[0];
  return <figure className="pot"><svg viewBox="0 0 30 36" width="60" height="72" shapeRendering="crispEdges" aria-hidden="true"><path d={growth[step]} fill="none" stroke="#5f7f55" strokeWidth="2"/>{step>0&&<g fill="#7fa070">{[[11,17],[18,16],...(step>1?[[8,15],[20,13],[11,10]]:[]),...(step>2?[[7,15],[21,13],[9,9],[20,8]]:[])].map(([x,y],index)=><path key={index} d={`M${x} ${y}h3v1h1v2h-5v-2h1z`}/>)}</g>}{step>3&&<g fill={tint}><path d="M13 2h4v1h1v4h-1v1h-4V7h-1V3h1z"/><path fill="#fff8e6" d="M14 4h2v2h-2z"/></g>}{step>4&&<g fill={tint}><path d="M4 7h3v3H4zM23 6h3v3h-3z"/></g>}<path fill="#b5684f" d="M8 24h14v3H8zM9 27h12v6H9zM10 33h10v2H10z"/><path fill="#cd8468" d="M9 24h3v3H9zM10 27h2v7h-2z"/></svg><figcaption><span title={habit.title}>{habit.title.length>40?habit.title.slice(0,38).trimEnd()+'…':habit.title}</span><small>{total?plural(total,'time'):'Planted'}</small></figcaption></figure>;
}
function Garden({habits,records,day}) {
  const [all,setAll]=useState(false),shown=all?habits:habits.slice(0,6);
  return <div className="garden" aria-label="Your garden" role="group"><div className="garden-shelf">{shown.map(habit=><Pot key={habit.id} habit={habit} total={habitSummary(habit,records,day).total}/>)}</div>{habits.length>6&&<TextButton icon={Plus} onClick={()=>setAll(!all)}>{all?'Show fewer':habits.length-6+' more'}</TextButton>}<p className="muted">A leaf for what you did. Nothing here ever wilts.</p></div>;
}
/* ---------- The page ---------- */
const views={day:'Day',week:'Week',month:'Month',all:'All habits'};
const order=(a,b)=>(a.data?.order??999)-(b.data?.order??999)||(a.created||'').localeCompare(b.created||'');
const routineOf=entry=>entry.data?.routine&&entry.data.routine!=='Anytime'?entry.data.routine:'';
const states={done:'Done',part:'Partly done',rest:'Rest day',skipped:'Skipped',paused:'Paused',open:'Nothing noted',free:'Not planned'};
function DayView({habits,day,change}) {
  const {records}=useDesk(),[garden,keepGarden]=useKept('garden','on'),logs=new Set(of(records,'habitLog').filter(entry=>entry.date===day).map(entry=>entry.parent)),planned=habits.filter(entry=>habitPlanned(entry,day)||logs.has(entry.id)),names=[...new Set(['Morning','',...planned.map(routineOf).filter(name=>name!=='Evening'),'Evening'])],paused=habits.filter(entry=>isPaused(entry,day));
  return <div className={'habit-day'+(garden==='on'?'':' alone')}><section>{names.map(name=>{const list=planned.filter(entry=>routineOf(entry)===name);return list.length>0&&<section key={name||'any'}><h4>{['Morning','Evening'].includes(name)?name+' routine':name||'Any time'}</h4><ul className="stamp-list">{list.map(entry=><StampRow key={entry.id} {...{entry,day,change}}/>)}</ul></section>;})}{!planned.length&&<p className="muted">Nothing planned for this day.</p>}{paused.length>0&&<p className="muted">{plural(paused.length,'habit')} paused: {paused.map(entry=>entry.title).join(', ')}.</p>}</section>
    {garden==='on'?<aside><div className="widget-heading"><h4>Your garden</h4><button type="button" className="text-button" onClick={()=>keepGarden('')}>Hide</button></div><Garden {...{habits,records,day}}/></aside>:<p><button type="button" className="text-button" onClick={()=>keepGarden('on')}>Show the garden</button></p>}</div>;
}
function WeekView({habits,monday,change}) {
  const {records,today,save,remove}=useDesk(),days=[...daysIn(monday,addDays(monday,6))],[busy,setBusy]=useState('');
  const press=async(entry,day,log)=>{setBusy(entry.id+day);if(log)await remove(log,true);else await save({kind:'habitLog',title:entry.title,parent:entry.id,date:day,amount:entry.data?.measure&&entry.data.measure!=='Done or not'?entry.data?.target||1:0,data:{status:'Done'}},true,true);setBusy('');};
  return <><div className="habit-week" role="region" aria-label="Habits this week" tabIndex={0}><table><thead><tr><th scope="col">Habit</th>{days.map(day=><th scope="col" key={day} className={day===today?'today':''}>{fullDate(localDate(day),undefined,{weekday:'short'})}<small>{Number(day.slice(8))}</small></th>)}<th scope="col">This week</th></tr></thead><tbody>{habits.map(entry=>{const logs=logsOf(records,entry),summary=habitSummary(entry,records,addDays(monday,6));return <tr key={entry.id}><th scope="row"><button type="button" className="card-title" onClick={()=>change(entry)}>{entry.title}</button><small>{oftenText(entry,weekdays)}</small></th>{days.map(day=>{const log=logs.get(day),state=habitDay(entry,log,day);return <td key={day} className={day===today?'today':''}><button type="button" className="stamp-cell" data-state={state} style={{'--tint':entry.data?.color||tints[0]}} disabled={day>today||busy===entry.id+day} aria-label={entry.title+', '+shortDate(day)+'. '+states[state]} title={states[state]} aria-pressed={state==='done'} onClick={()=>press(entry,day,log)}>{['done','part'].includes(state)&&<Pixel name={artOf(entry)} size={22}/>}{state==='rest'&&'z'}{state==='skipped'&&'–'}</button></td>;})}<td className="week-count">{summary.week} of {summary.perWeek}</td></tr>;})}</tbody></table></div><p className="muted stamp-key"><span data-state="done"/>Done<span data-state="part"/>Partly<span data-state="rest">z</span>Rest day<span data-state="skipped">–</span>Skipped<span data-state="open"/>Nothing noted</p></>;
}
function MonthView({habits,month,chosen,setChosen,change}) {
  const {records,today}=useDesk(),phone=usePhone(),habit=habits.find(entry=>entry.id===chosen)||habits[0],logs=logsOf(records,habit),summary=habitSummary(habit,records,today),[half,setHalf]=useState(false),days=[...daysIn(weekStart(month+'-01'),addDays(weekStart(monthEnd(month+'-01')),6))],history=[...logs.values()].sort((a,b)=>b.date.localeCompare(a.date));
  return <div className="habit-month">{phone?<select aria-label="Choose a habit" value={habit.id} onChange={event=>setChosen(event.target.value)}>{habits.map(entry=><option key={entry.id} value={entry.id}>{entry.title}</option>)}</select>:<nav aria-label="Choose a habit">{habits.map(entry=><button type="button" key={entry.id} aria-pressed={entry.id===habit.id} onClick={()=>setChosen(entry.id)}><Pixel name={artOf(entry)} size={20}/><span>{entry.title}</span></button>)}</nav>}
    <section><div className="stamp-month" style={{'--tint':habit.data?.color||tints[0]}}>{weekdays.map(day=><span key={day} aria-hidden="true">{day.slice(0,2)}</span>)}{days.map(day=>{const state=day>today?'ahead':habitDay(habit,logs.get(day),day);return <i key={day} data-state={state} className={day.startsWith(month)?'':'other-month'} title={shortDate(day)+(states[state]?' · '+states[state]:'')}><small>{Number(day.slice(8))}</small>{['done','part'].includes(state)&&<Pixel name={artOf(habit)} size={22}/>}<span className="visually-hidden">{states[state]||''}</span></i>;})}</div></section>
    <section className="habit-summary"><h3>{habit.title}</h3><dl className="plain-facts"><div><dt>This week</dt><dd>{summary.week} of {summary.perWeek}</dd></div><div><dt>Last four weeks</dt><dd>{summary.planned?summary.done+' of '+summary.planned:'Just beginning'}</dd></div><div><dt>In all</dt><dd>{plural(summary.total,'time')}</dd></div></dl><p className="muted">Rest days, skips and pauses leave these numbers alone.</p>
      <div className="button-group"><button type="button" className="button" onClick={()=>change(habit)}><Pencil size={14}/>Change</button><button type="button" className="button" aria-expanded={half} onClick={()=>setHalf(!half)}>Half a year</button></div></section>
    {half&&<section className="half-year"><DayGrid title="Last half year" days={[...daysIn(addDays(today,-181),today)]} levelOf={key=>{const log=logs.get(key);return !log?null:['Rest day','Skipped'].includes(log.data?.status)?'rest':habitMet(habit,log)?4:2;}} describe={key=>shortDate(key)+' · '+(logs.get(key)?states[habitDay(habit,logs.get(key),key)]:'No record')} legend="Dark squares are done, light ones are partly done, striped ones are rest."/>{history.length>0&&<Fold label="Every stamp" note={history.length}><ul className="stamp-history">{history.slice(0,120).map(entry=><li key={entry.id}><span>{shortDate(entry.date)}</span><small>{states[habitDay(habit,entry,entry.date)]}{entry.amount?' · '+tidy(entry.amount):''}</small></li>)}</ul></Fold>}</section>}</div>;
}
function AllView({everything,change}) {
  const {save,today}=useDesk(),groups=[['On the page',everything.filter(entry=>entry.state!=='archived'&&!isPaused(entry,today))],['Paused',everything.filter(entry=>isPaused(entry,today))],['Put away',everything.filter(entry=>entry.state==='archived')]];
  return <>{groups.map(([name,list])=>list.length>0&&<section key={name}><h4>{name}</h4><ul className="habit-all">{list.map(entry=><li key={entry.id} data-record={entry.id}><Pixel name={artOf(entry)} size={24}/><span><strong>{entry.title}</strong><small>{[oftenText(entry,weekdays),routineOf(entry),entry.data?.remindAt&&'reminder at '+entry.data.remindAt,entry.state==='paused'&&entry.data?.pausedUntil&&'back on '+shortDate(entry.data.pausedUntil)].filter(Boolean).join(' · ')}</small></span>{name!=='On the page'&&<TextButton onClick={()=>save({...entry,state:'',data:{...entry.data,pausedUntil:undefined}},true)}>Bring back</TextButton>}<button type="button" className="square plain" aria-label={'Change '+entry.title} onClick={()=>change(entry)}><Pencil size={14}/></button></li>)}</ul></section>)}</>;
}
export function Habits() {
  const {records,today,open:openDialog,profile,edit}=useDesk(),[sub,go]=useSub('habits'),view=views[sub]?sub:'day',[day,setDay]=useState(today),[sheet,setSheet]=useState(null),[idea,setIdea]=useState(''),[chosen,setChosen]=useState('');
  const everything=of(records,'habit').sort(order),habits=everything.filter(entry=>entry.state!=='archived'),monday=weekStart(day),month=day.slice(0,7);
  const add=seed=>profile?setSheet({seed}):edit('habit'),change=entry=>setSheet({entry});
  const step=by=>{const next=view==='week'?addDays(day,by*7):monthBy(day,by);setDay(next>today?today:next);};
  const spanNav=<div className="bar-group day-bar"><button type="button" className="square" aria-label={'Earlier '+view} onClick={()=>step(-1)}><ChevronLeft size={14}/></button><strong>{view==='week'?'Week of '+fullDate(localDate(monday),undefined,{day:'numeric',month:'long'}):fullDate(localDate(month+'-01'),undefined,{month:'long',year:'numeric'})}</strong><button type="button" className="square" aria-label={'Later '+view} disabled={view==='week'?monday>=weekStart(today):month>=today.slice(0,7)} onClick={()=>step(1)}><ChevronRight size={14}/></button></div>;
  const dayNav=habits.length>0&&view!=='all'&&(view==='day'?<DayBar day={day} setDay={setDay}/>:spanNav);
  return <Page file="little_habits.txt" className="habits-page" bar={<>{everything.length>0&&<Choose className="bar-views" label="Habits by" items={views} value={view} onChange={id=>go(id==='day'?'':id)}/>}{dayNav}<div className="bar-group bar-end"><Drop label="Routines" name="Begin with a routine"><span className="sheet-title">Begin with a routine</span>{Object.entries(routineIdeas).map(([name,[,steps]])=><button type="button" className="become" key={name} onClick={()=>setIdea(name)}><strong>{name}</strong><small>{plural(steps.length,'step')} to choose from</small></button>)}<button type="button" className="become" onClick={()=>{location.hash='planner/reviews/routines';}}><strong>Arrange my routines</strong><small>Names and order, in the Planner</small></button><button type="button" className="become" onClick={()=>openDialog('import',{seed:{format:'tasks'}})}><strong>Import a list</strong><small>From a file or pasted text</small></button></Drop>{everything.length>0&&<button type="button" className="primary" onClick={()=>add()}><Plus size={14}/>Habit</button>}</div></>}>
    {!everything.length?<FirstStep title="A small thing, now and then."><p>It can be tiny, and it doesn’t have to be every day.</p><button type="button" className="primary" onClick={()=>add()}>Create your first habit</button><div className="idea-list" role="group" aria-label="Or begin with one of these">{habitIdeas.map(([title,routine,icon])=><button type="button" key={title} className="button" onClick={()=>add({title,data:{routine,icon}})}><Pixel name={icon} size={20}/>{title}</button>)}</div></FirstStep>:
      view==='all'?<AllView {...{everything,change}}/>:!habits.length?<FirstStep title="All your habits are put away."><button type="button" className="button" onClick={()=>go('all')}>See them</button></FirstStep>:view==='week'?<WeekView {...{habits,monday,change}}/>:view==='month'?<MonthView {...{habits,month,chosen,setChosen,change}}/>:<DayView {...{habits,day,change}}/>}
    {sheet&&<HabitSheet key={sheet.entry?.id||'new'} {...sheet} close={()=>setSheet(null)}/>}{idea&&<RoutineSheet name={idea} close={()=>setIdea('')}/>}</Page>;
}
