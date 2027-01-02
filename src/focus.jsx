import React,{ useEffect,useRef,useState } from 'react';
import { BellRing,Maximize2,Plus,X } from './glyphs.js';
import { Drop,Empty,Fold,RecordList,TextButton,useLayout } from './components';
import { BarList,TimeChart } from './charts';
import { PopUp } from './page';
import { shortDate } from './model';
import { Failure } from './forms';
import { useDesk } from './desk';
import { Friend } from './pixels';
import { Scene,WallClock,useArt } from './scene';
import { ambiences,nowPlaying,playAmbience,stopAmbience } from './ambience';
import { isOpen,series } from './engine';
import { clockKey,timeOf,minutesOf,addDays,daysIn } from './dates';

export const initialFocus={minutes:25,choice:'',task:'',project:'',subject:'',skill:'',deadline:null,remaining:1500,started:false,startedAt:'',notes:'',distractions:[],rest:false,up:false,since:null,counted:0};
export const remainingOf=session=>session.deadline?Math.max(0,Math.ceil((session.deadline-Date.now())/1000)):session.remaining;
// A stopwatch counts up from `since`, on top of what it `counted` before a pause.
export const elapsedOf=session=>session.up?session.counted+(session.since?Math.max(0,Math.floor((Date.now()-session.since)/1000)):0):Math.max(0,session.minutes*60-remainingOf(session));
export const isRunning=session=>Boolean(session.up?session.since:session.deadline);
export const countdownText=seconds=>(seconds>=3600?Math.floor(seconds/3600)+':':'')+String(Math.floor(seconds/60)%(seconds>=3600?60:1000)).padStart(2,'0')+':'+String(seconds%60).padStart(2,'0');
export function chime(enabled) {
  if(!enabled)return;
  try{
    const audio=new AudioContext();
    [523,659,784].forEach((frequency,index)=>{const tone=audio.createOscillator(),level=audio.createGain(),at=audio.currentTime+index*.16;tone.frequency.value=frequency;level.gain.setValueAtTime(.06,at);level.gain.exponentialRampToValueAtTime(.0001,at+.5);tone.connect(level).connect(audio.destination);tone.start(at);tone.stop(at+.5);});
    setTimeout(()=>audio.close(),1200);
  }catch{}
}
// Lives in the status bar, so a session keeps running on every page and after a reload.
export function FocusStatus({session,setSession,finished,pause}) {
  const {open,profile}=useDesk();
  const every=session.rest?0:profile?.breakAfter||0;
  const reminded=useRef(null);
  const [,tick]=useState(0);
  useEffect(()=>{
    if(!isRunning(session))return;
    const update=()=>{
      // One reminder each time another stretch goes by. A reload never repeats an old one.
      const stretch=every?Math.floor(elapsedOf(session)/60/every):0;
      if(reminded.current!==null&&stretch>reminded.current)pause(stretch*every);
      reminded.current=stretch;
      if(session.up||remainingOf(session)>0){tick(value=>value+1);return;}
      setSession(current=>current.deadline===session.deadline?{...current,remaining:0,deadline:null}:current);
      finished();
    };
    const timer=setInterval(update,1000);update();
    return()=>clearInterval(timer);
  },[session.deadline,session.since,every]);
  return <button className="focus-status" onClick={()=>open('focus')}>{session.rest?'Rest':'Focus'} {countdownText(session.up?elapsedOf(session):remainingOf(session))}{!isRunning(session)&&(!session.up&&session.remaining===0?' · Finished':' · Paused')}</button>;
}

/* A kitchen timer. Turn it to choose how long, and it winds itself back down while you work. */
export function TimerDial({session,setSession}) {
  const face=useRef(),turning=useRef(false);
  const {up,started,minutes,rest}=session,seconds=up?elapsedOf(session):remainingOf(session),free=!started&&!up;
  const shown=up?seconds/60%60:seconds/60,turn=Math.min(1,shown/(up?60:minutes>60?180:60));
  const set=value=>{const next=Math.max(1,Math.min(180,Math.round(value)));setSession(current=>({...current,minutes:next,remaining:next*60}));};
  const point=event=>{const box=face.current.getBoundingClientRect(),angle=(Math.atan2(event.clientX-box.left-box.width/2,-(event.clientY-box.top-box.height/2))/Math.PI/2+1)%1;set(Math.max(1,Math.round(angle*12)*5||60));};
  return <div className="dial" ref={face} data-rest={rest||undefined} style={{'--turn':turn}} role={free?'slider':undefined} aria-label={free?'Minutes to focus. Turn the dial or use the arrow keys.':undefined} aria-valuemin={free?1:undefined} aria-valuemax={free?180:undefined} aria-valuenow={free?minutes:undefined} aria-valuetext={free?minutes+' minutes':undefined} tabIndex={free?0:undefined}
    onKeyDown={event=>{const step={ArrowUp:5,ArrowRight:1,ArrowDown:-5,ArrowLeft:-1,PageUp:15,PageDown:-15}[event.key];if(free&&step){event.preventDefault();set(minutes+step);}}}
    onPointerDown={event=>{if(!free)return;turning.current=true;event.currentTarget.setPointerCapture(event.pointerId);point(event);}} onPointerMove={event=>{if(turning.current)point(event);}} onPointerUp={()=>{turning.current=false;}} onPointerCancel={()=>{turning.current=false;}}>
    <span className="dial-marks" aria-hidden="true">{Array.from({length:12},(_,index)=><i key={index} style={{transform:`rotate(${index*30}deg)`}}><b>{index*5}</b></i>)}</span><span className="dial-knob" aria-hidden="true" style={{transform:`rotate(${turn*360}deg)`}}/></div>;
}
// What pressing the big button does to the timer: begin, pause or go on.
function pressTimer(session,zone) {
  const running=isRunning(session),remaining=remainingOf(session),begun={started:true,startedAt:session.startedAt||clockKey(new Date(),zone)};
  if(session.up)return running?{since:null,counted:elapsedOf(session)}:{...begun,since:Date.now()};
  return running?{deadline:null,remaining}:{...begun,deadline:Date.now()+remaining*1000};
}
// What came before, for whoever wants to look. It never shows up by itself.
function Sessions({close}) {
  const {records,today}=useDesk(),sessions=records.filter(entry=>entry.kind==='focus'),buckets=[...daysIn(addDays(today,-13),today)].map(day=>({start:day,end:day,label:shortDate(day).slice(0,-5)}));
  const pulls=sessions.flatMap(entry=>(entry.data?.distractions||[]).map(item=>item.text?.trim().toLowerCase())).filter(Boolean),counts=[...new Set(pulls)].map(name=>({name,value:pulls.filter(item=>item===name).length})).sort((a,b)=>b.value-a.value),planned=sessions.filter(entry=>entry.data?.planned);
  return <PopUp file="focus.log" icon="focus" size="medium" title="Earlier sessions" close={close}>{!sessions.length?<p className="muted">Your sessions gather here after the first one.</p>:<><RecordList entries={sessions} limit={8}/><Fold label="The last two weeks"><TimeChart title="Focus minutes" note="Last two weeks" labels={buckets.map(item=>item.label)} series={[{name:'Minutes',values:series(sessions,buckets,entry=>entry.amount)}]}/>{planned.length>2&&<p className="muted">Across {planned.length} sessions you planned {Math.round(planned.reduce((sum,entry)=>sum+entry.data.planned,0))} minutes and focused for {Math.round(planned.reduce((sum,entry)=>sum+entry.amount,0))}.</p>}{!!counts.length&&<BarList title="What pulls you away" items={counts} limit={6}/>}</Fold></>}</PopUp>;
}
/* The Focus page is the focus room: what you are on, the timer, and the button that starts it. How long, the sounds,
   the desk with everything on it and the earlier sessions are behind one button. */
export function FocusHall() {
  const {focus,setFocus,clock,zone,records}=useDesk(),running=isRunning(focus),over=focus.started&&!running&&!focus.up&&remainingOf(focus)===0,mood=focus.rest?'tea':running?(focus.subject?'studying':'typing'):'reading';
  const whole=useLayout().panels==='open',[setup,setSetup]=useState(false),[finishing,setFinishing]=useState(false),[log,setLog]=useState(false),desk=whole||setup||focus.started&&!running&&(finishing||over);
  // The clock on the wall of the room moves by itself, like the small one in the corner.
  const [,tick]=useState(0);
  useEffect(()=>{if(!running)return;const timer=setInterval(()=>tick(value=>value+1),500);return()=>clearInterval(timer);},[running]);
  useEffect(()=>{if(!focus.started||running)setFinishing(false);if(running)setSetup(false);},[focus.started,running]);
  const open=records.filter(entry=>entry.kind==='task'&&isOpen(entry)&&!entry.recurrence),chosen=open.find(entry=>entry.id===focus.task),[sound,setSound]=useState(nowPlaying);
  const take=id=>{const next=open.find(entry=>entry.id===id);setFocus(current=>({...current,task:id,choice:next?.title||'',project:next?.project||''}));};
  const press=()=>setFocus(current=>({...current,...pressTimer(current,zone)})),clear=()=>setFocus({...initialFocus,minutes:focus.rest?25:focus.minutes,remaining:(focus.rest?25:focus.minutes)*60,up:focus.up});
  const finish=()=>{setFocus(current=>isRunning(current)?{...current,...pressTimer(current,zone)}:current);setFinishing(true);};
  const below=!desk&&<div className="scene-tools hall-keys">{focus.started?<span className="hall-task">{focus.rest?'A little rest':focus.choice||'No task, only time'}</span>:<label><span className="visually-hidden">Working on</span><select aria-label="What to focus on" value={chosen?focus.task:''} onChange={event=>take(event.target.value)}><option value="">{focus.choice&&!focus.task?focus.choice:'No task, only time'}</option>{open.slice(0,100).map(entry=><option key={entry.id} value={entry.id}>{entry.title}</option>)}</select></label>}
    <span className="machine-keys"><button type="button" className="primary" onClick={press}>{running?'Pause':focus.started?'Resume':'Start'}</button>{focus.started?<button type="button" className="button" onClick={focus.rest?clear:finish}>{focus.rest?'Back to focus':'Finish'}</button>:<button type="button" className="button" onClick={()=>setFocus(current=>({...current,rest:true,up:false,started:true,minutes:5,remaining:300,deadline:Date.now()+300000}))}>Take a break</button>}</span>
    <Drop stay className="up hall-options" label="Options" name="Timer, sound and earlier sessions">{close=><>{!focus.started&&<><span className="sheet-title">How long</span><span className="segmented" role="group" aria-label="How long">{[15,25,45].map(value=><button type="button" key={value} aria-pressed={!focus.up&&focus.minutes===value} onClick={()=>setFocus(current=>({...current,up:false,minutes:value,remaining:value*60}))}>{value} min</button>)}<button type="button" aria-pressed={focus.up} onClick={()=>setFocus(current=>({...current,up:true}))}>Open</button></span></>}
      <label>Sound<select aria-label="Background sound" value={sound} onChange={event=>{setSound(event.target.value);playAmbience(event.target.value);}}><option value="">No sound</option>{Object.entries(ambiences).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>{focus.started&&!focus.rest&&<button type="button" onClick={()=>{close();clear();}}>Put the timer back</button>}<button type="button" onClick={()=>{close();setSetup(true);}}>More choices</button><button type="button" onClick={()=>{close();setLog(true);}}>Earlier sessions</button></>}</Drop></div>;
  const timer=<div className="hall-timer"><TimerDial session={focus} setSession={setFocus}/><strong role="timer" aria-label={focus.up?'Time focused':'Remaining focus time'}>{countdownText(focus.up?elapsedOf(focus):remainingOf(focus))}</strong></div>;
  const art=useArt('focus'),tall=art!=='focus';
  return <div className="hall"><Scene room="focus" face={timer} label="Focus room" below={below} friend={{place:tall?[6,194,46,46]:[104,200,44,44],mood}} className={running?'is-working':''}>{!tall&&<WallClock room="focus" place="clock" clock={clock}/>}{timer}</Scene>
    {desk&&<section className={'window hall-desk beside'+(whole?' always':'')} aria-label="At the desk"><div className="window-body">{!whole&&!over&&<button type="button" className="square close-desk" aria-label="Put this away" onClick={()=>{setSetup(false);setFinishing(false);}}><X size={14}/></button>}<FocusRoom session={focus} setSession={setFocus} here/>{whole&&<TextButton onClick={()=>setLog(true)}>Earlier sessions</TextButton>}</div></section>}{log&&<Sessions close={()=>setLog(false)}/>}</div>;
}
export function FocusRoom({session,setSession,here}) {
  const {today,records,save,profile,zone,say}=useDesk();
  const {minutes,choice,task,project,subject,skill,started,startedAt,notes,distractions,rest,up}=session;
  const running=isRunning(session);
  const stage=useRef();
  const [sound,setSound]=useState(nowPlaying);
  const [length,setLengthText]=useState('');
  const [distraction,setDistraction]=useState('');
  const [rating,setRating]=useState('');
  const [done,setDone]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [worked,setWorked]=useState(0);
  const [,tick]=useState(0);
  const change=fields=>setSession(current=>({...current,...fields}));
  useEffect(()=>{if(!running)return;const timer=setInterval(()=>tick(value=>value+1),500);return()=>clearInterval(timer);},[running]);
  const remaining=remainingOf(session);
  const elapsed=elapsedOf(session);
  const over=!up&&remaining===0;
  const spent=up&&Number(length)>0?Math.min(1440,Number(length)):elapsed/60;
  const tasks=records.filter(entry=>entry.kind==='task'&&!entry.done&&entry.state!=='archived');
  const picker=(label,kind,value,field)=>{const items=records.filter(entry=>entry.kind===kind);return items.length>0&&<label>{label}<select aria-label={'Focus '+label.toLowerCase()} value={value} onChange={event=>change({[field]:event.target.value})}><option value="">None</option>{items.map(entry=><option key={entry.id} value={entry.id}>{entry.title}</option>)}</select></label>;};
  const setLength=value=>{if(Number.isInteger(value)&&value>=1&&value<=180)change({minutes:value,remaining:value*60});};
  const mood=rest?'tea':running?(subject?'studying':'typing'):started&&over?'celebrating':'idle';
  const reset=()=>{setSession({...initialFocus,minutes,up,remaining:minutes*60});stopAmbience();setSound('');setLengthText('');};
  const press=()=>change(pressTimer(session,zone));
  async function finish(){
    setBusy(true);setError('');
    try{
      const saved=await save({kind:'focus',title:choice.trim()||tasks.find(entry=>entry.id===task)?.title||'Focus session',date:today,amount:Number(spent.toFixed(2)),notes,project,done:true,data:{task:task||undefined,subject:subject||undefined,skill:skill||undefined,planned:up?undefined:minutes,startedAt:startedAt||undefined,rating:rating?Number(rating):undefined,distractions:distractions.map(text=>({text}))}},true);
      if(!saved)throw new Error('The session could not be saved. Your timer is still here.');
      const linked=records.find(entry=>entry.id===task);
      if(done&&linked)await save({...linked,done:true,state:'done'},true);
      reset();setWorked(Math.max(1,Math.round(spent)));say('Focus session saved.');
    }catch(failure){setError(failure.message);}
    finally{setBusy(false);}
  }
  const relax=length=>{setWorked(0);change({rest:true,up:false,started:true,minutes:length,remaining:length*60,deadline:Date.now()+length*60000});};
  const suggested=worked>=80?15:worked>=45?10:5;
  const closing=here&&started&&!running&&!rest,details=<><label>Background sound<select value={sound} onChange={event=>{setSound(event.target.value);playAmbience(event.target.value);}}><option value="">No sound</option>{Object.entries(ambiences).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
    {!rest&&<><div className="form-grid"><label>Task<select aria-label="Focus task" value={task} onChange={event=>{const next=records.find(entry=>entry.id===event.target.value);change({task:event.target.value,choice:next?.title||choice,project:next?.project||project});}}><option value="">None</option>{tasks.map(entry=><option key={entry.id} value={entry.id}>{entry.title}</option>)}</select></label>
      {picker('Project','project',project,'project')}{picker('Subject','subject',subject,'subject')}{picker('Skill','skill',skill,'skill')}</div>
      <label>What are you working on?<input value={choice} onChange={event=>change({choice:event.target.value})} maxLength={400}/></label></>}</>;
  return <div className="form"><h2>{rest?'A little rest':closing?'How did it go?':here?'At the desk':'Focus room'}</h2>
    {worked>0&&!started&&<div className="next-action" role="status"><p>That was {worked} minutes. Look out of a window, stretch, or get some water.</p><div className="button-group"><button className="primary" onClick={()=>relax(suggested)}>Take {suggested} minutes</button><button className="button" onClick={()=>setWorked(0)}>Not now</button></div></div>}
    {!here&&<div className="focus-stage" ref={stage}><div className="focus-room" data-rest={rest||undefined}><Friend kind={profile?.mascotKind} wears={profile?.mascotWears} mood={mood}/><i className="focus-glow"/>{sound==='rain'&&<i className="focus-rain"/>}
      <div className="focus-display" role="timer" aria-label={up?'Time focused':'Remaining focus time'}>{countdownText(up?elapsed:remaining)}</div>{choice&&<p>{choice}</p>}</div></div>}
    {!here&&<TimerDial session={session} setSession={setSession}/>}
    {!started&&<div className="tabs" role="group" aria-label="Timer type"><button type="button" aria-pressed={!up} className={up?'':'active'} onClick={()=>change({up:false})}>Countdown</button><button type="button" aria-pressed={up} className={up?'active':''} onClick={()=>change({up:true})}>Stopwatch</button></div>}
    {!started&&!up&&<><div className="tag-list">{[5,15,25,45,60,90].map(value=><button type="button" key={value} className="button" aria-pressed={minutes===value} onClick={()=>setLength(value)}>{value} min</button>)}</div>
      <label>Custom interval in minutes<input key={'interval-'+minutes} type="number" min="1" max="180" defaultValue={minutes} onBlur={event=>setLength(Number(event.target.value))}/></label></>}
    <div className="form-actions"><button className="primary" disabled={over||busy} onClick={press}>{running?'Pause':started?'Resume':'Start'}</button>
    {started&&<button className="button" disabled={busy} onClick={reset}>Reset timer</button>}
    {!started&&<button className="button" onClick={()=>relax(5)}>Take a five-minute rest</button>}
    {!here&&document.fullscreenEnabled&&<button className="button" onClick={()=>stage.current.requestFullscreen().catch(()=>{})}><Maximize2 size={14}/>Full screen</button>}</div>
    {!closing&&details}
    {started&&!rest&&<label>Something pulled you away?<div className="form-inline"><input aria-label="Distraction" placeholder="Write it down and let it go" value={distraction} maxLength={500} onChange={event=>setDistraction(event.target.value)}/><button type="button" className="button" disabled={!distraction.trim()||distractions.length>=30} onClick={()=>{change({distractions:[...distractions,distraction.trim()]});setDistraction('');}}>Set aside</button></div></label>}
    {!!distractions.length&&<ul className="muted">{distractions.map((text,index)=><li key={index}>{text} <button type="button" className="text-button" onClick={()=>save({kind:'task',title:text,state:'inbox'},true)}>Add to inbox</button></li>)}</ul>}
    {started&&!running&&(rest?<button className="button" onClick={reset}>Back to focus</button>:<><label>What did you accomplish?<textarea aria-label="Focus session notes" value={notes} onChange={event=>change({notes:event.target.value})} maxLength={22000}/></label>
      <label>How focused did it feel?<select value={rating} onChange={event=>setRating(event.target.value)}><option value="">Not sure</option>{[[1,'1 · Scattered'],[2,'2'],[3,'3 · Steady'],[4,'4'],[5,'5 · Absorbed']].map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
      {task&&<label className="inline"><input type="checkbox" checked={done} onChange={event=>setDone(event.target.checked)}/>I finished this task</label>}
      {up&&<label>Minutes to save<input type="number" min="1" max="1440" value={length} placeholder={String(Math.max(1,Math.round(elapsed/60)))} onChange={event=>setLengthText(event.target.value)}/><small>Change this if the stopwatch kept going after you stopped.</small></label>}
      {closing&&<Fold label="Task, project and sound">{details}</Fold>}
      <button className="primary" disabled={!elapsed||busy} onClick={finish}>Save {Math.max(1,Math.round(spent))} min session</button></>)}
    <Failure text={error}/>
  </div>;
}

export function Notices({notices,dismiss}) {
  const {today,clock,edit,toggle,save,open,records}=useDesk();
  const snooze=(entry,minutes)=>{
    const total=minutesOf(clock)+minutes;
    save({...entry,date:total>=1440?addDays(today,1):today,time:timeOf(total%1440),data:{...entry.data,snoozed:(entry.data?.snoozed||0)+1}},true);
  };
  // Summaries and nudges aren't records, so each says where it leads.
  const follow=notice=>{
    const {go,edit:kind,defaults,open:panel,record}=notice.topic==='digest'?{go:'planner/agenda'}:notice.action||{};
    if(go){location.hash=go;open('');}
    else if(panel)open(panel);
    else if(kind)edit(kind,null,defaults);
    else{const entry=record?records.find(item=>item.id===record):notice.entry;if(entry)edit(entry.kind,entry);}
  };
  return <div className="form"><h2>Notices</h2>
    <div className="form-actions"><button className="primary" onClick={()=>edit('reminder',null,{date:today,time:clock})}><Plus size={16}/>New reminder</button><button className="button" onClick={()=>open('settings',{start:'notices'})}><BellRing size={15}/>Notice settings</button></div>
    {!notices.length&&<Empty>Nothing is waiting for you.</Empty>}
    <ul className="notice-list">{notices.map(notice=><li key={notice.key}><button className="card-title" onClick={()=>follow(notice)}>{notice.title}</button><small>{notice.detail}</small>
      <div className="button-group">{notice.entry?.kind==='reminder'?<><button className="button" onClick={()=>toggle({...notice.entry,done:true})}>Done</button>{[[10,'10 min'],[60,'1 hour'],[1440,'Tomorrow']].map(([value,label])=><button key={value} className="button" aria-label={'Remind me in '+label} onClick={()=>snooze(notice.entry,value)}>{label}</button>)}</>:<button className="square" aria-label={'Dismiss '+notice.title} onClick={()=>dismiss(notice.key)}><X size={13}/></button>}</div></li>)}</ul>
    <TextButton onClick={()=>{location.hash='planner/reminders';open('');}}>All reminders</TextButton>
  </div>;
}
