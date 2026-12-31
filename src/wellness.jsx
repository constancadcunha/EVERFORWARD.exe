import React,{ useEffect,useMemo,useRef,useState } from 'react';
import { ChevronLeft,ChevronRight,Check,Droplets,Dumbbell,Heart,Import,Moon,Play,Plus,ShoppingBasket,Sparkles,Star,Timer,Utensils } from 'lucide-react';
import { api,download,money,plural,shortDate } from './model';
import { drawCertificate } from './certificate';
import { canShareFiles,shareImage } from './pdf';
import { DayPick,Empty,Fold,Photo,RecordList,Tabs,TaskRow,TextButton,Waiting,Window,usePhone,useTab } from './components';
import { WellnessRoom } from './rooms';
import { useDesk } from './desk';
import { addDays,daysIn,weekday,weekStart } from './dates';
import { bucketsFor,challengeProgress,groceryNeeds,habitMet,habitPlanned,habitSummary,personalRecords,series } from './engine';
import { mealTypes,weekdays,challengeMeasures } from './catalogue';
import { DayGrid,Meter,TimeChart } from './charts';
import { Failure } from './forms';
import { Trackers } from './trackers';
import { chime } from './focus';
import { Mascot,Pixel } from './pixels';
import { WaterGlass } from './vessels';
import { CardFace,MoodMirror,NightWindow,RecipePages,StampCard } from './nightstand';

const of=(records,kind)=>records.filter(entry=>entry.kind===kind);
const tidy=value=>Math.round(value*10)/10;
export const mlOf=(entry,profile)=>entry.data?.ml??entry.amount*(profile?.waterServing||250);
export function waterText(glasses,profile,ml=glasses*(profile?.waterServing||250)) {
  const unit=profile?.waterUnit||'glasses';
  return unit==='ml'?Math.round(ml)+' ml':unit==='fl oz'?tidy(ml/29.5735)+' fl oz':plural(tidy(ml/(profile?.waterServing||250)),'glass','glasses');
}
const span=(today,days)=>bucketsFor(addDays(today,1-days),today);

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
  return {log,status,met,press,write,form,said};
}
const stampArt=['heart','star','flower','leaf','sun','moon','mug','butterfly','tulip','daisy','mushroom','cloud'];
export const artOf=entry=>stampArt[[...entry.id].reduce((sum,letter)=>sum+letter.charCodeAt(0),0)%stampArt.length];
// A rubber stamp. Pressing it leaves its picture on the page, and pressing again lifts it.
export function Stamp({entry,day,size=30}) {
  const {met,status,press,form,said}=useHabit(entry,day);
  return <span className="stamp-cell"><button type="button" className="stamp" data-state={met?'on':status?'rest':said?'part':'off'} aria-label={(met?'Undo ':'Log ')+entry.title} aria-pressed={met} onClick={press}><Pixel name={artOf(entry)} size={size}/></button><span>{entry.title}</span>{said&&<small>{said}</small>}{form}</span>;
}
export function HabitRow({entry,day,detailed}) {
  const {edit,open}=useDesk();
  const {log,met,press,write,form,said}=useHabit(entry,day);
  return <div className="habit-row"><div className="task-line" data-record={entry.id}><button className="checkbox" aria-label={(met?'Undo ':'Log ')+entry.title} aria-pressed={met} onClick={press}>{met&&<Check size={14}/>}</button><button className="task-name" onClick={()=>edit('habit',entry)}>{entry.title}</button>
    <small className="stat-label">{said}</small>
    {detailed&&!log&&<select aria-label={'Another option for '+entry.title} value="" onChange={event=>event.target.value&&write({data:{status:event.target.value}})}><option value="">…</option><option>Rest day</option><option>Skipped</option></select>}
    {entry.data?.measure==='Minutes'&&detailed&&<button className="square" aria-label={'Start a timer for '+entry.title} onClick={()=>open('focus',{seed:{choice:entry.title,minutes:Math.min(180,Math.max(1,Math.round(entry.data.target||15)))}})}><Timer size={13}/></button>}</div>
    {form}
  </div>;
}

export function waterToday(records,today,profile) {
  const drunk=of(records,'water').filter(entry=>entry.date===today).reduce((sum,entry)=>sum+mlOf(entry,profile),0),goal=(profile?.waterTarget||8)*(profile?.waterServing||250);
  return {drunk,goal,share:drunk/goal,text:waterText(0,profile,drunk),goalText:waterText(0,profile,goal)};
}
/* Today, in one look. Each card does its one thing here, and its name opens the page behind it. */
function Today() {
  const {records,today,profile,edit,quickWater}=useDesk(),water=waterToday(records,today,profile);
  const on=kind=>of(records,kind).filter(entry=>entry.date===today),night=on('sleep').find(entry=>!entry.data?.nap),check=on('checkin')[0];
  const habits=of(records,'habit').filter(entry=>entry.state!=='archived'&&habitPlanned(entry,today)),meals=on('meal'),moves=on('workout');
  const card=(page,name,children)=><section className="glance" key={page}><h3><a href={'#wellness/'+page}>{name}</a></h3>{children}</section>;
  return <Window title="today_and_you.log" icon={Heart} collapsible={false}><div className="window-body glances">
    {card('water','Water',<div className="glance-line"><button type="button" className="glass-button" aria-label={'Drink a glass. '+water.text+' of '+water.goalText+' today'} onClick={quickWater}><WaterGlass filled={water.share} unit={1}/></button><p><strong>{water.text}</strong><small>of {water.goalText}. Press the glass to add one.</small></p></div>)}
    {card('sleep','Sleep',<><p><strong>{night?night.amount+' h':'Not logged'}</strong></p><TextButton icon={night?undefined:Plus} onClick={()=>edit('sleep',night)}>{night?'Change it':'Log last night'}</TextButton></>)}
    {card('mood','Mood',<><p><strong>{check?'Mood '+check.rating+' of 5':'No check-in yet'}</strong></p><TextButton icon={check?undefined:Plus} onClick={()=>edit('checkin',check)}>{check?'Add to it':'Check in'}</TextButton></>)}
    {card('habits','Habits',habits.length?habits.slice(0,4).map(entry=><HabitRow key={entry.id} entry={entry} day={today}/>):<p className="muted">Nothing planned today.</p>)}
    {card('movement','Movement',moves.length?moves.slice(0,3).map(entry=><button className="card-title" key={entry.id} onClick={()=>edit('workout',entry)}>{entry.title}{entry.done?' · done':''}</button>):<TextButton icon={Plus} onClick={()=>edit('workout')}>Log a workout</TextButton>)}
    {card('meals','Meals',meals.length?meals.slice(0,4).map(entry=><button className="card-title" key={entry.id} onClick={()=>edit('meal',entry)}>{entry.title}</button>):<TextButton icon={Plus} onClick={()=>edit('meal')}>Add a meal</TextButton>)}
  </div></Window>;
}
function Water() {
  const {records,today,profile,save,edit}=useDesk();
  const [custom,setCustom]=useState('');
  const serving=profile?.waterServing||250;
  const logs=of(records,'water');
  const todays=logs.filter(entry=>entry.date===today);
  const drunk=todays.reduce((sum,entry)=>sum+mlOf(entry,profile),0);
  const goal=(profile?.waterTarget||8)*serving;
  const inUnit=ml=>profile?.waterUnit==='ml'?ml:profile?.waterUnit==='fl oz'?ml/29.5735:ml/serving;
  const add=ml=>profile?save({kind:'water',title:'Water log',date:today,amount:Math.min(40,Math.round(ml/serving*1000)/1000),data:{ml:Math.round(ml)}},true):edit('water');
  const buckets=span(today,14);
  return <><Window title="water.log" icon={Droplets} collapsible={false}><div className="window-body">
    <div className="widget-heading"><h3>{waterText(0,profile,drunk)} today</h3><span className="stat-label">of {waterText(0,profile,goal)}</span></div>
    <div className="water-table"><button type="button" className="glass-button" aria-label={'Drink a glass, '+serving+' ml'} onClick={()=>add(serving)}><WaterGlass filled={drunk/goal} unit={2.1}/></button><div><progress className="big-progress" aria-label="Water today" value={Math.min(drunk,goal)} max={goal}/>
    <div className="form-actions">{[serving/2,serving,serving*2].map((ml,index)=><button className={index===1?'primary':'button'} key={ml} onClick={()=>add(ml)}>{['Half a glass','A glass','Two glasses'][index]} · {Math.round(ml)} ml</button>)}<form className="form-inline" onSubmit={event=>{event.preventDefault();add(Number(custom));setCustom('');}}><input type="number" min="1" max="10000" required aria-label="Milliliters" placeholder="ml" value={custom} onChange={event=>setCustom(event.target.value)}/><button className="button">Add</button></form></div></div></div>
    <Fold label="Today’s log" note={todays.length||''}><RecordList entries={todays} empty="Your first glass of the day will show here."/><TextButton onClick={()=>edit('reminder',null,{title:'Have some water',date:today,recurrence:'daily',time:'11:00',data:{topic:'Water'}})}>Set a gentle water reminder</TextButton></Fold>
  </div></Window>
  <Window title="hydration.chart" icon={Droplets} fold="Water, last two weeks"><div className="window-body"><TimeChart title="Water, last two weeks" note={'In '+(profile?.waterUnit||'glasses')+'. Days without a log are left blank.'} labels={buckets.map(item=>item.label)} series={[{name:'Water',values:series(logs,buckets,entry=>inUnit(mlOf(entry,profile)))}]} target={{name:'Target',value:inUnit(goal)}}/>{!logs.length&&<Empty>A chart appears after your first log.</Empty>}</div></Window></>;
}
function Sleep() {
  const {records,today,edit}=useDesk();
  const logs=of(records,'sleep');
  const nights=logs.filter(entry=>!entry.data?.nap);
  const buckets=span(today,28);
  const recent=nights.filter(entry=>entry.date>addDays(today,-28)&&entry.date<=today);
  const mean=(list,pick)=>{const values=list.map(pick).filter(Boolean);return values.length?values.reduce((a,b)=>a+b,0)/values.length:null;};
  const hours=mean(recent,entry=>entry.amount),quality=mean(recent,entry=>entry.data?.quality),energy=mean(recent,entry=>entry.data?.morningEnergy);
  return <><Window title="sleep.log" icon={Moon} collapsible={false}><div className="window-body"><div className="widget-heading"><h3>Sleep</h3><div className="button-group"><button className="button" onClick={()=>edit('sleep',null,{data:{nap:true}})}>Log a nap</button><button className="button" onClick={()=>edit('sleep')}><Plus size={15}/>Another night</button></div></div><NightWindow nights={nights}/>
    <Fold label="Averages and every night" note={hours?tidy(hours)+' h a night':''}><div className="number-strip">{[['Average night',hours&&tidy(hours)+' h'],['Average quality',quality&&tidy(quality)+' of 5'],['Morning energy',energy&&tidy(energy)+' of 5']].map(([label,value])=><div key={label}><span>{label}</span><strong>{value||'—'}</strong></div>)}</div>
    <p className="muted">{recent.length?'From '+plural(recent.length,'night')+' logged in the last four weeks. Nights you didn’t log aren’t counted.':'Averages come only from nights you log.'}</p>
    <details><summary>Every night and nap ({logs.length})</summary><RecordList entries={logs} limit={10} empty="Log a night to start noticing what helps."/></details></Fold></div></Window>
  <Window title="sleep.chart" icon={Moon} fold="How your sleep has been"><div className="window-body"><TimeChart type="line" title="Hours slept" labels={buckets.map(item=>item.label)} series={[{name:'Hours',values:series(nights,buckets,entry=>entry.amount)}]}/><TimeChart type="line" title="Quality and morning energy" note="Out of 5" max={5} labels={buckets.map(item=>item.label)} series={[{name:'Quality',values:series(nights.filter(entry=>entry.data?.quality),buckets,entry=>entry.data.quality,'mean')},{name:'Morning energy',values:series(nights.filter(entry=>entry.data?.morningEnergy),buckets,entry=>entry.data.morningEnergy,'mean')}]}/>{!nights.length&&<Empty>Charts appear after your first night.</Empty>}</div></Window></>;
}
function Habits() {
  const {records,today,edit,save}=useDesk();
  const resting=of(records,'habit').filter(entry=>entry.state==='archived');
  const [day,setDay]=useState(today);
  const [open,setOpen]=useState('');
  const habits=of(records,'habit').filter(entry=>entry.state!=='archived');
  const groups=[['Morning','Morning routine'],['','Any time'],['Evening','Evening routine']];
  const planned=habits.filter(entry=>habitPlanned(entry,day));
  return <><Window title="little_habits.txt" icon={Heart} collapsible={false}><div className="window-body">
    <div className="widget-heading"><div className="button-group"><button className="square" aria-label="Previous day" onClick={()=>setDay(addDays(day,-1))}><ChevronLeft size={14}/></button><h3>{day===today?'Today':shortDate(day)}</h3><button className="square" aria-label="Next day" disabled={day>=today} onClick={()=>setDay(addDays(day,1))}><ChevronRight size={14}/></button></div></div>
    {groups.map(([id,label])=>{const list=planned.filter(entry=>(['Morning','Evening'].includes(entry.data?.routine)?entry.data.routine:'')===id);return !!list.length&&<section key={label}><h4>{label}</h4>{list.map(entry=><div key={entry.id}><HabitRow entry={entry} day={day} detailed/>{entry.data?.steps&&<details><summary>Steps</summary><ol className="plain-steps">{entry.data.steps.split('\n').filter(Boolean).map((step,index)=><li key={index}>{step}</li>)}</ol></details>}</div>)}</section>;})}
    {!planned.length&&(habits.length?<Empty>Nothing planned for this day.</Empty>:<Waiting as="stamps">Start with one small habit. It can be tiny.</Waiting>)}
    {resting.length>0&&<details><summary>Resting habits ({resting.length})</summary>{resting.map(entry=><div className="widget-heading" key={entry.id}><span>{entry.title}</span><TextButton onClick={()=>save({...entry,state:''},true)}>Bring back</TextButton></div>)}</details>}
  </div></Window>
  {!!habits.length&&<Window title="consistency.dat" icon={Sparkles} fold="How it’s going"><div className="window-body"><p className="muted">Rest days and skips leave the count alone. Missing a day never resets anything.</p>{habits.map(habit=>{
    const summary=habitSummary(habit,records,today);
    return <div className="habit-summary" key={habit.id}><button className="card-title" aria-expanded={open===habit.id} onClick={()=>setOpen(open===habit.id?'':habit.id)}>{habit.title}</button><small>{summary.week} of {summary.perWeek} this week · {summary.planned?`${summary.done} of ${summary.planned} in four weeks`:'Just beginning'} · {summary.total} in all</small><StampCard habit={habit} art={artOf(habit)} summary={summary} today={today}/>
      {open===habit.id&&<DayGrid title="Last half year" days={[...daysIn(addDays(today,-181),today)]} levelOf={key=>{const log=summary.logged.get(key);return !log?null:['Rest day','Skipped'].includes(log.data?.status)?'rest':habitMet(habit,log)?4:2;}} describe={key=>{const log=summary.logged.get(key);return shortDate(key)+' · '+(!log?'No record':log.data?.status&&log.data.status!=='Done'?log.data.status:habitMet(habit,log)?'Done':'Partly done');}} legend="Dark squares are done, light ones are partly done, striped ones are rest."/>}</div>;
  })}</div></Window>}</>;
}

/* ---------- Movement ---------- */
function WorkoutSession({plan,day,close}) {
  const {today,save,profile,say,records}=useDesk();
  const rows=(plan?.data?.days||[]).filter(row=>!day||row.day===day);
  const [sets,setSets]=useState(()=>rows.map(row=>({...row,done:0})));
  const [started]=useState(Date.now);
  const [now,setNow]=useState(Date.now);
  const [rest,setRest]=useState(0);
  const [length,setLength]=useState(60);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const best=useMemo(()=>new Map(personalRecords(records).map(row=>[row.name.toLowerCase(),row])),[]);
  const rung=useRef(true);
  useEffect(()=>{const timer=setInterval(()=>setNow(Date.now()),500);return()=>clearInterval(timer);},[]);
  const left=Math.max(0,Math.ceil((rest-now)/1000));
  useEffect(()=>{if(!left&&!rung.current){rung.current=true;chime(profile?.sounds);}},[left]);
  const change=(index,values)=>setSets(list=>list.map((row,i)=>i===index?{...row,...values}:row));
  const minutes=Math.max(1,Math.round((now-started)/60000));
  return <Window title="workout_in_progress.exe" icon={Dumbbell} collapsible={false}><div className="window-body">
    <div className="widget-heading"><h3>{rows[0]?.focus||plan?.title||'Workout'}</h3><strong role="timer" aria-label="Workout time">{Math.floor((now-started)/60000)}:{String(Math.floor((now-started)/1000)%60).padStart(2,'0')}</strong></div>
    <div className="toolbar-fields"><label>Rest between sets<select value={length} onChange={event=>setLength(Number(event.target.value))}>{[30,45,60,90,120,180].map(value=><option key={value} value={value}>{value} seconds</option>)}</select></label>{left>0&&<strong role="timer" className="rest-timer">Rest {left}s</strong>}</div>
    {sets.map((row,index)=><div className="set-line" key={index}><input aria-label={'Exercise '+(index+1)} value={row.exercise||''} placeholder="Exercise" onChange={event=>change(index,{exercise:event.target.value})}/>{[['sets','Sets'],['reps','Reps'],['weight','kg'],['minutes','Min']].map(([id,label])=><label key={id}><small>{label}</small><input type="number" min="0" step="any" value={row[id]??''} onChange={event=>change(index,{[id]:event.target.value===''?undefined:Number(event.target.value)})}/></label>)}
      <button className="button" onClick={()=>{change(index,{done:row.done+1});rung.current=false;setRest(Date.now()+length*1000);}}>Set done · {row.done}{row.sets?'/'+row.sets:''}</button>{best.get(row.exercise?.trim().toLowerCase())?.weight&&<small className="muted">Best {best.get(row.exercise.trim().toLowerCase()).weight.value} kg</small>}</div>)}
    <TextButton icon={Plus} onClick={()=>setSets([...sets,{done:0}])}>Add an exercise</TextButton><Failure text={error}/>
    <div className="form-actions"><button className="primary" disabled={busy} onClick={async()=>{
      setBusy(true);
      const exercises=sets.filter(row=>row.exercise?.trim()).map(({done,day:_day,focus:_focus,...row})=>({...row,sets:done||row.sets}));
      const saved=await save({kind:'workout',title:rows[0]?.focus||plan?.title||'Workout',date:today,done:true,state:'Completed',amount:minutes,data:{plan:plan?.id,exercises}},true);
      setBusy(false);
      if(saved){say('Workout saved.');close();}else setError('The workout could not be saved. Check your connection and try again.');
    }}>Finish and save</button><button className="button" onClick={close}>Leave without saving</button></div>
  </div></Window>;
}
function Movement() {
  const {records,today,edit,toggle}=useDesk();
  const [session,setSession]=useState(null);
  const [exercise,setExercise]=useState('');
  const plans=of(records,'workoutPlan'),workouts=of(records,'workout').sort((a,b)=>b.date.localeCompare(a.date));
  const best=useMemo(()=>personalRecords(records),[records]);
  const chosen=best.find(row=>row.name===exercise)||best[0];
  const todayName=weekdays[weekday(today)];
  if(session)return <WorkoutSession {...session} close={()=>setSession(null)}/>;
  const measure=chosen&&['weight','reps','distance','minutes'].find(id=>chosen[id]);
  const points=chosen?[...new Map(chosen.history.filter(row=>row[measure]).map(row=>[row.date,row])).values()].slice(-20):[];
  return <><Window title="training_week.plan" icon={Dumbbell} collapsible={false}><div className="window-body">
    <div className="widget-heading"><h3>My week</h3><div className="button-group"><button className="button" onClick={()=>setSession({})}><Play size={14}/>Start freely</button><button className="button" onClick={()=>edit('workoutPlan')}><Plus size={15}/>New plan</button></div></div>
    {plans.map(plan=><section className="tracker-card" key={plan.id}><div className="widget-heading"><button className="card-title" onClick={()=>edit('workoutPlan',plan)}>{plan.title}</button>{plan.data?.days?.some(row=>row.day===todayName)&&<button className="primary" onClick={()=>setSession({plan,day:todayName})}><Play size={14}/>Start today’s</button>}</div>
      <div className="week-strip">{weekdays.map(day=>{const rows=(plan.data?.days||[]).filter(row=>row.day===day);return <div key={day} className={day===todayName?'today':''}><strong>{day.slice(0,3)}</strong>{rows.length?<><small>{rows[0].focus||'Training'}</small>{rows.map((row,index)=><span key={index}>{row.exercise}{row.sets?` ${row.sets}×${row.reps||'?'}`:row.minutes?` ${row.minutes} min`:''}</span>)}<button className="text-button" onClick={()=>setSession({plan,day})}>Start</button></>:<small>Rest</small>}</div>;})}</div></section>)}
    {!plans.length&&<Waiting as="lines">Write a weekly plan, import one, or start a workout without a plan.</Waiting>}
  </div></Window>
  <div className="two-windows"><Window title="workouts.log" icon={Dumbbell} fold="Workout history"><div className="window-body"><div className="widget-heading"><div className="button-group"><TextButton onClick={()=>edit('workout',null,{title:'Recovery day',done:true,state:'Completed',data:{restDay:true}})}>Recovery day</TextButton><TextButton icon={Plus} onClick={()=>edit('workout')}>Log a workout</TextButton></div></div>{workouts.filter(entry=>!entry.done).slice(0,5).map(entry=><TaskRow key={entry.id} entry={entry} edit={edit} toggle={next=>toggle({...next,state:next.done?'Completed':'Planned'})}/>)}<RecordList entries={workouts.filter(entry=>entry.done)} limit={12} empty="Any movement counts."/></div></Window>
    <Window title="progress.chart" icon={Star} fold="Progress by exercise"><div className="window-body">{chosen?<><label className="compact">Exercise<select value={chosen.name} onChange={event=>setExercise(event.target.value)}>{best.map(row=><option key={row.name}>{row.name}</option>)}</select></label>
      <dl className="mini-ledger">{[['weight','Heaviest','kg'],['reps','Most reps',''],['distance','Farthest','km'],['minutes','Longest','min']].filter(([id])=>chosen[id]).map(([id,label,unit])=><React.Fragment key={id}><dt>{label}</dt><dd>{chosen[id].value} {unit} · {shortDate(chosen[id].date)}</dd></React.Fragment>)}</dl>
      {measure&&<TimeChart type="line" title={chosen.name} note={{weight:'Weight in kg',reps:'Repetitions',distance:'Distance in km',minutes:'Minutes'}[measure]} labels={points.map(row=>shortDate(row.date).slice(0,-5))} series={[{name:chosen.name,values:points.map(row=>row[measure])}]}/>}</>:<Empty>Log exercises in a workout to compare them over time.</Empty>}</div></Window></div>
  <Window title="exercise_library.folder" icon={Dumbbell} fold="Exercise library"><div className="window-body"><div className="widget-heading"><h3>Exercise library</h3><TextButton icon={Plus} onClick={()=>edit('exercise')}>Add an exercise</TextButton></div><RecordList entries={of(records,'exercise')} empty="Keep exercises you like, with your own notes on how to do them."/></div></Window></>;
}

/* ---------- Meals ---------- */
const words=text=>(text||'').toLowerCase().split(/[,;]/).map(item=>item.trim()).filter(Boolean);
function conflicts(recipe,allergies) {
  const holds=[...(recipe.data?.allergens||[]),...(recipe.data?.ingredients||[]).map(part=>part.item||'')].map(item=>item.toLowerCase());
  return words(allergies).filter(item=>holds.some(part=>part.includes(item)||item.endsWith('s')&&part.includes(item.slice(0,-1))));
}
function RecipeImport() {
  const {edit}=useDesk();
  const [url,setUrl]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  return <form className="form" onSubmit={async event=>{
    event.preventDefault();setBusy(true);setError('');
    try{const [{title,url:link,notes='',...data},{readIngredient}]=await Promise.all([api('recipe?'+new URLSearchParams({url})),import('./documents')]);edit('recipe',null,{title,url:link||url,notes,data:{...data,ingredients:(data.ingredients||[]).map(readIngredient)}});}
    catch(failure){setError(failure.message);}
    finally{setBusy(false);}
  }}><div className="form-inline"><input type="url" required aria-label="Recipe address" placeholder="Paste a recipe’s address" value={url} onChange={event=>setUrl(event.target.value)}/><button className="button" disabled={busy}>{busy?'Reading…':'Read recipe'}</button></div><Failure text={error}/></form>;
}
function Meals() {
  const {records,today,edit,save,remove,profile,open,toggle}=useDesk();
  const [monday,setMonday]=useState(weekStart(today));
  const [find,setFind]=useState('');
  const [reading,setReading]=useState('');
  const [busy,setBusy]=useState(false);
  const days=[...daysIn(monday,addDays(monday,6))];
  const phone=usePhone(),[plate,setPlate]=useState(today),shownDay=days.includes(plate)?plate:days[0];
  const meals=of(records,'meal'),recipes=of(records,'recipe'),groceries=of(records,'grocery');
  const needs=groceryNeeds(records,monday,addDays(monday,6)).filter(row=>!row.covered&&!groceries.some(item=>!item.done&&item.title.toLowerCase()===row.title.toLowerCase()));
  const slot=(day,type)=>meals.filter(entry=>entry.date===day&&(entry.data?.type||entry.category||'Dinner')===type);
  const prep=meals.filter(entry=>entry.data?.prepDate>=monday&&entry.data?.prepDate<=addDays(monday,6)).sort((a,b)=>a.data.prepDate.localeCompare(b.data.prepDate));
  const unbudgeted=meals.filter(entry=>entry.data?.cost&&!records.some(row=>row.kind==='transaction'&&row.data?.meal===entry.id)).slice(0,5);
  const shown=recipes.filter(recipe=>!find.trim()||[recipe.title,...recipe.tags||[],...recipe.data?.dietary||[],...(recipe.data?.ingredients||[]).map(part=>part.item)].some(text=>text?.toLowerCase().includes(find.trim().toLowerCase()))).sort((a,b)=>Number(Boolean(b.favorite))-Number(Boolean(a.favorite)));
  const book=recipes.find(recipe=>recipe.id===reading);
  const dish=(recipe,servings)=>edit('meal',null,{title:recipe.title,date:today,state:'Planned',data:{recipe:recipe.id,servings,type:'Dinner'}});
  return <>{book&&<RecipePages key={book.id} recipe={book} close={()=>setReading('')} plan={servings=>dish(book,servings)}/>}<Window title="meal_plan.week" icon={Utensils} collapsible={false}><div className="window-body">
    <div className="widget-heading"><div className="button-group"><button className="square" aria-label="Previous week" onClick={()=>setMonday(addDays(monday,-7))}><ChevronLeft size={14}/></button><h3>Week of {shortDate(monday)}</h3><button className="square" aria-label="Next week" onClick={()=>setMonday(addDays(monday,7))}><ChevronRight size={14}/></button></div><button className="button" onClick={()=>open('import',{seed:{format:'meals'}})}><Import size={14}/>Import a plan</button></div>
    {phone?<><DayPick {...{days,today}} day={shownDay} onPick={setPlate} count={day=>meals.filter(entry=>entry.date===day).length}/><div className="phone-meals">{mealTypes.map(type=><section key={type} aria-label={type}><h4>{type}</h4>{slot(shownDay,type).map(entry=><button key={entry.id} className={'meal-chip'+(entry.done?' done':'')} onClick={()=>edit('meal',entry)}>{entry.title}</button>)}<button className="add-meal" aria-label={'Add '+type.toLowerCase()+' on '+weekdays[weekday(shownDay)]} onClick={()=>edit('meal',null,{date:shownDay,state:'Planned',data:{type}})}>+</button></section>)}</div></>:
    <div className="meal-scroll"><table className="meal-grid"><thead><tr><th scope="col"><span className="visually-hidden">Meal</span></th>{days.map((day,index)=><th key={day} scope="col" className={day===today?'today':''}>{weekdays[index].slice(0,3)} {Number(day.slice(8))}</th>)}</tr></thead><tbody>{mealTypes.map(type=><tr key={type}><th scope="row">{type}</th>{days.map(day=><td key={day} onDragOver={event=>{if(event.dataTransfer.types.includes('text/everforward-recipe')||event.dataTransfer.types.includes('text/everforward-meal'))event.preventDefault();}} onDrop={event=>{
      event.preventDefault();
      const moved=meals.find(entry=>entry.id===event.dataTransfer.getData('text/everforward-meal'));
      const recipe=recipes.find(entry=>entry.id===event.dataTransfer.getData('text/everforward-recipe'));
      if(moved)save({...moved,date:day,data:{...moved.data,type}},true);
      else if(recipe)save({kind:'meal',title:recipe.title,date:day,state:'Planned',data:{type,recipe:recipe.id,servings:recipe.data?.servings}},true);
    }}>{slot(day,type).map(entry=><button key={entry.id} className={'meal-chip'+(entry.done?' done':'')} draggable onDragStart={event=>event.dataTransfer.setData('text/everforward-meal',entry.id)} onClick={()=>edit('meal',entry)}>{entry.title}</button>)}<button className="add-meal" aria-label={'Add '+type.toLowerCase()+' on '+weekdays[weekday(day)]} onClick={()=>edit('meal',null,{date:day,state:'Planned',data:{type}})}>+</button></td>)}</tr>)}</tbody></table></div>}
    {!!prep.length&&<><h4>To prepare</h4>{prep.map(entry=><p className="plan-line" key={entry.id}><small>{shortDate(entry.data.prepDate)}</small>{entry.title}</p>)}</>}
    {unbudgeted.map(entry=><p className="plan-line" key={entry.id}>{entry.title} cost {money(entry.data.cost,profile?.currency)}.<TextButton onClick={()=>edit('transaction',null,{title:entry.title,amount:-entry.data.cost,category:'Food',date:entry.date||today,data:{meal:entry.id}})}>Add it to my budget</TextButton></p>)}
  </div></Window>
  <div className="two-windows"><Window title="recipes.box" icon={Utensils} fold="Recipes"><div className="window-body"><div className="widget-heading"><h3>Recipes</h3><TextButton icon={Plus} onClick={()=>edit('recipe')}>Write a recipe</TextButton></div><RecipeImport/>
    {recipes.length>4&&<label className="search-field"><input aria-label="Find a recipe" placeholder="Find by name, ingredient or tag" value={find} onChange={event=>setFind(event.target.value)}/></label>}
    <div className="recipe-list">{shown.slice(0,40).map(recipe=>{const warn=conflicts(recipe,profile?.allergies);return <article key={recipe.id} draggable onDragStart={event=>event.dataTransfer.setData('text/everforward-recipe',recipe.id)}><Photo entry={recipe}/><div><button className="card-title" onClick={()=>setReading(recipe.id)}>{recipe.title}</button><small>{[recipe.data?.servings&&'Serves '+recipe.data.servings,(recipe.data?.prep||0)+(recipe.data?.cook||0)>0&&(recipe.data.prep||0)+(recipe.data.cook||0)+' min',...recipe.data?.dietary||[]].filter(Boolean).join(' · ')}</small>{!!warn.length&&<strong className="danger-text">Mentions {warn.join(', ')}</strong>}</div><button className="square" aria-label={(recipe.favorite?'Remove from':'Add to')+' favorite recipes'} aria-pressed={Boolean(recipe.favorite)} onClick={()=>save({...recipe,favorite:!recipe.favorite},true)}><Star size={13} fill={recipe.favorite?'currentColor':'none'}/></button><button className="button" onClick={()=>dish(recipe,recipe.data?.servings)}>Plan</button></article>;})}</div>{!recipes.length&&<Empty>Recipes you keep can be planned, scaled and turned into a shopping list.</Empty>}
  </div></Window>
  <div className="workbench"><Window title="groceries.txt" icon={ShoppingBasket} fold="Grocery list"><div className="window-body"><div className="widget-heading"><h3>Grocery list</h3><TextButton icon={Plus} onClick={()=>edit('grocery')}>Add an item</TextButton></div>
    {!!needs.length&&<div className="next-action"><p>This week’s recipes need {needs.slice(0,8).map(row=>row.title+(row.quantity?` (${row.quantity}${row.unit?' '+row.unit:''})`:'')).join(', ')}{needs.length>8?' and '+(needs.length-8)+' more':''}. Items in your pantry are left out.</p><button className="button" disabled={busy} onClick={async()=>{setBusy(true);for(const row of needs)await save({kind:'grocery',title:row.title,data:{quantity:row.quantity,unit:row.unit||undefined}},true,true);setBusy(false);}}>Add {plural(needs.length,'item')}</button></div>}
    {groceries.filter(entry=>!entry.done).map(entry=><div className="grocery-line" key={entry.id}><TaskRow entry={entry} edit={edit} toggle={toggle}/><small>{[entry.data?.quantity,entry.data?.unit].filter(Boolean).join(' ')}</small></div>)}
    {!groceries.some(entry=>!entry.done)&&!needs.length&&<Empty>Nothing to buy.</Empty>}
    {groceries.some(entry=>entry.done)&&<details><summary>In the basket ({groceries.filter(entry=>entry.done).length})</summary>{groceries.filter(entry=>entry.done).slice(0,40).map(entry=><TaskRow key={entry.id} entry={entry} edit={edit} toggle={toggle}/>)}<TextButton onClick={async()=>{for(const entry of groceries.filter(item=>item.done)){const have=of(records,'pantry').find(item=>item.title.toLowerCase()===entry.title.toLowerCase());if(!have)await save({kind:'pantry',title:entry.title,data:{quantity:entry.data?.quantity,unit:entry.data?.unit}},true,true);else await save({...have,data:{...have.data,low:undefined,quantity:have.data?.unit===entry.data?.unit&&entry.data?.quantity?(have.data?.quantity||0)+entry.data.quantity:have.data?.quantity}},true,true);await remove(entry,true);}}}>Put these in the pantry</TextButton></details>}
  </div></Window>
  <Window title="pantry.dat" icon={ShoppingBasket} fold="Pantry"><div className="window-body"><div className="widget-heading"><h3>Pantry</h3><TextButton icon={Plus} onClick={()=>edit('pantry')}>Add an item</TextButton></div>{of(records,'pantry').sort((a,b)=>(a.data?.expires||'9').localeCompare(b.data?.expires||'9')).map(entry=><button className="agenda-event" key={entry.id} onClick={()=>edit('pantry',entry)}><span>{entry.title}{entry.data?.low?' · running low':''}</span><small>{[entry.data?.quantity,entry.data?.unit].filter(Boolean).join(' ')}{entry.data?.expires?' · use by '+shortDate(entry.data.expires):''}</small></button>)}{!of(records,'pantry').length&&<Empty>What do you already have at home?</Empty>}</div></Window></div></div></>;
}

/* ---------- Calm ---------- */
const breaths={even:['Even breathing',[['Breathe in',4],['Breathe out',4]]],box:['Box breathing',[['Breathe in',4],['Hold',4],['Breathe out',4],['Hold',4]]],long:['Long exhale',[['Breathe in',4],['Breathe out',6]]]};
function Calm() {
  const {records,today,save,profile,edit}=useDesk();
  const [type,setType]=useState('Breathing');
  const [pattern,setPattern]=useState('even');
  const [minutes,setMinutes]=useState(3);
  const [run,setRun]=useState(null);
  const [now,setNow]=useState(Date.now);
  useEffect(()=>{if(!run)return;const timer=setInterval(()=>setNow(Date.now()),200);return()=>clearInterval(timer);},[Boolean(run)]);
  const elapsed=run?(now-run)/1000:0;
  const finish=async()=>{const spent=Math.min(minutes,Math.round(elapsed/6)/10);setRun(null);if(spent>=.2){chime(profile?.sounds);await save({kind:'calm',title:type,date:today,data:{type,minutes:spent}},true);}};
  useEffect(()=>{if(run&&elapsed>=minutes*60)finish();},[elapsed>=minutes*60]);
  const steps=breaths[pattern][1],cycle=steps.reduce((sum,step)=>sum+step[1],0);
  let at=elapsed%cycle,phase=steps[0];
  for(const step of steps){if(at<step[1]){phase=step;break;}at-=step[1];}
  const logs=of(records,'calm');
  return <><Window title="calm_corner.exe" icon={Heart} collapsible={false}><div className="window-body calm-corner">
    {run?<><div className="breath" data-phase={type==='Breathing'?phase[0]:'still'} style={{'--phase':phase[1]+'s'}}><Mascot kind={profile?.mascotKind} wears={profile?.mascotWears} mood="idle" size={64}/></div><p role="status">{type==='Breathing'?phase[0]:'Just be here for a while.'}</p><small className="muted">{Math.floor((minutes*60-elapsed)/60)}:{String(Math.max(0,Math.floor(minutes*60-elapsed)%60)).padStart(2,'0')} left</small><button className="button" onClick={finish}>Finish here</button></>:
      <><h3>A few quiet minutes</h3><Tabs items={{Breathing:'Breathing',Meditation:'Meditation'}} value={type} onChange={setType} label="Practice"/><div className="toolbar-fields">{type==='Breathing'&&<label>Rhythm<select value={pattern} onChange={event=>setPattern(event.target.value)}>{Object.entries(breaths).map(([id,[name]])=><option key={id} value={id}>{name}</option>)}</select></label>}<label>Minutes<select value={minutes} onChange={event=>setMinutes(Number(event.target.value))}>{[1,3,5,10,15,20,30].map(value=><option key={value}>{value}</option>)}</select></label></div><button className="primary" onClick={()=>{setNow(Date.now());setRun(Date.now());}}><Play size={15}/>Begin</button><p className="muted">Breathe at your own pace, and stop if it feels uncomfortable.</p></>}
  </div></Window><Window title="calm.log" icon={Heart} fold="Care you’ve given yourself"><div className="window-body"><div className="widget-heading"><h3>Care you’ve given yourself</h3><TextButton icon={Plus} onClick={()=>edit('calm',null,{date:today,data:{type:'Self-care'}})}>Log self-care</TextButton></div><RecordList entries={logs} limit={12} empty="Sessions and self-care you log will be here."/></div></Window></>;
}
function Body() {
  const {records,today,edit}=useDesk();
  const [show,setShow]=useState(false);
  const cycle=of(records,'cycleLog').sort((a,b)=>b.date.localeCompare(a.date));
  const starts=cycle.filter(entry=>entry.data?.phase==='Period started').map(entry=>entry.date).sort();
  const gaps=starts.slice(1).map((day,index)=>Math.round((Date.parse(day)-Date.parse(starts[index]))/86400000));
  const screens=of(records,'screenTime'),buckets=span(today,14);
  return <><Window title="body_notes.private" icon={Heart} collapsible={false}><div className="window-body"><p className="muted">Entirely optional and private. These notes are never used by the companion. They’re a record, not medical advice.</p>
    <div className="action-list"><TextButton icon={Plus} onClick={()=>edit('healthNote',null,{date:today})}>Health note</TextButton><TextButton icon={Plus} onClick={()=>edit('cycleLog',null,{date:today,title:'Cycle note'})}>Cycle note</TextButton><TextButton icon={Plus} onClick={()=>edit('event',null,{date:today,data:{type:'Appointment'}})}>Appointment</TextButton></div>
    {show?<><h4>Cycle</h4>{gaps.length>0&&<p>Your last {gaps.length>1?gaps.length+' cycles were ':'cycle was '}{gaps.slice(-6).join(', ')} days, counted between the start dates you logged.</p>}<RecordList entries={cycle} limit={12} empty="No cycle notes."/><h4>Health notes</h4><RecordList entries={of(records,'healthNote')} limit={12} empty="No health notes."/><button className="button" onClick={()=>setShow(false)}>Hide notes</button></>:<button className="button" onClick={()=>setShow(true)}>Show my notes ({cycle.length+of(records,'healthNote').length})</button>}</div></Window>
  <Window title="screen_time.log" icon={Timer} fold="Screen time"><div className="window-body"><div className="widget-heading"><h3>Screen time</h3><TextButton icon={Plus} onClick={()=>edit('screenTime',null,{date:today,title:'Screen time'})}>Log it</TextButton></div><p className="muted">Browsers can’t read your device’s screen-time report, so this uses what you enter.</p><TimeChart title="Minutes logged" labels={buckets.map(item=>item.label)} series={[{name:'Minutes',values:series(screens,buckets,entry=>entry.data?.minutes||0)}]}/><RecordList entries={screens} limit={8} empty="Nothing logged."/></div></Window></>;
}
function Challenges() {
  const {records,today,edit,save,say,profile}=useDesk();
  const list=of(records,'challenge');
  async function certificate(entry,state,share){
    try{
      const blob=drawCertificate({name:profile?.name||'',title:entry.title,detail:state.target?state.value+' of '+state.target+((entry.data?.measure||'manual')==='manual'?'':' · '+challengeMeasures[entry.data.measure]):'',date:shortDate(entry.data?.until||today)});
      if(share)await shareImage(blob,'certificate.png');else download(blob,'certificate.png');
    }catch(failure){say(failure.message);}
  }
  return <Window title="challenges.exe" icon={Sparkles} collapsible={false}><div className="window-body">
    <div className="card-binder">{list.map((entry,index)=>{const state=challengeProgress(entry,records,today);const manual=(entry.data?.measure||'manual')==='manual';return <div className="tracker-card collectible" key={entry.id}><CardFace entry={entry} number={list.length-1-index} complete={state.complete}/><button className="card-title" onClick={()=>edit('challenge',entry)}>{entry.title}</button><Meter label={challengeMeasures[entry.data?.measure||'manual']} value={state.value} max={state.target||1} text={state.target?state.value+' of '+state.target:'Set a target to see progress'}/><div className="action-list">{manual&&state.target>0&&!entry.done&&<TextButton icon={Plus} onClick={()=>save({...entry,data:{...entry.data,current:(entry.data.current||0)+1}},true)}>Add one</TextButton>}{state.complete&&!entry.done&&<button className="primary" onClick={()=>save({...entry,done:true,state:'Completed',data:{...entry.data,until:entry.data?.until||today}},true)}>Celebrate and finish</button>}{entry.done&&<><small>Completed ✦</small><TextButton onClick={()=>certificate(entry,state)}>Keep a certificate</TextButton>{canShareFiles()&&<TextButton onClick={()=>certificate(entry,state,true)}>Share it</TextButton>}</>}</div></div>;})}</div>
    {!list.length&&<Empty>Read ten books, walk every weekend, drink enough water for a week. Make it yours.</Empty>}</div></Window>;
}
export function Wellness() {
  const [tab,setTab]=useTab('wellness');
  const Room={room:WellnessRoom,today:Today,habits:Habits,water:Water,sleep:Sleep,mood:Mood,movement:Movement,meals:Meals,calm:Calm,challenges:Challenges,body:Body,trackers:Trackers}[tab];
  return <div className="workbench"><Room go={setTab}/></div>;
}
function Mood() {
  const {records,today,edit}=useDesk();
  const checks=of(records,'checkin');
  const buckets=span(today,28);
  return <><Window title="mood.log" icon={Heart} collapsible={false}><div className="window-body"><div className="widget-heading"><h3>How you’ve been</h3><button className="button" onClick={()=>edit('checkin')}><Plus size={15}/>Check in</button></div><MoodMirror checks={checks}/><Fold label="Mood and energy over time"><TimeChart type="line" title="Mood and energy" note="Out of 5. Days without a check-in are left blank." max={5} labels={buckets.map(item=>item.label)} series={[{name:'Mood',values:series(checks,buckets,entry=>entry.rating,'mean')},{name:'Energy',values:series(checks,buckets,entry=>entry.energy,'mean')}]}/></Fold><details><summary>Every check-in ({checks.length})</summary><RecordList entries={checks} limit={12} empty="A check-in takes ten seconds. There are no wrong answers."/></details></div></Window></>;
}
