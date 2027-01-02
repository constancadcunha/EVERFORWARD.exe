import React,{ useMemo,useState } from 'react';
import { ArrowRight,Plus,Star } from './glyphs.js';
import { datedTasks,fullDate,localDate,plural,shortDate } from './model';
import { Fold,TextButton } from './components';
import { useDesk } from './desk';
import { addDays,minutesOf,timeOf } from './dates';
import { dayBlocks,dayModes,isOpen,overlaps,planDay,rankTasks } from './engine';
import { Failure } from './forms';
import { Mascot } from './pixels';
import { thoughtsIn } from './capture';

const nameOf=(day,today)=>day===today?'today':day===addDays(today,1)?'tomorrow':fullDate(localDate(day),undefined,{weekday:'long',day:'numeric',month:'long'});
export const earlierTasks=(records,today)=>records.filter(entry=>entry.kind==='task'&&isOpen(entry)&&!entry.recurrence&&entry.date&&entry.date<today).sort((a,b)=>b.date.localeCompare(a.date));

/* Planning a day, one question at a time. What is written along the way is only in this window: nothing is saved before
   the last button, and what is already in the calendar is never moved. */
const questions=['What’s on your mind?','What’s already set?','What is most important?','How much time and energy do you have?','Shall we make it a realistic day?'];
export function PlanDay({day,close}) {
  const {records,today,clock,profile,save,saveSettings,say,open}=useDesk(),target=day||today;
  const [step,setStep]=useState(0),[mode,setMode]=useState(profile?.dayMode?.date===target?profile.dayMode.mode:'standard'),[energy,setEnergy]=useState(records.find(entry=>entry.kind==='checkin'&&entry.date===target)?.energy<=2?'low':'');
  const [hours,setHours]=useState({from:profile?.workHours?.from||'09:00',to:profile?.workHours?.to||'18:00'}),[changes,setChanges]=useState({}),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const [starting]=useState(()=>({day:datedTasks(records,target,target).filter(entry=>isOpen(entry)&&!entry.recurrence).map(entry=>entry.id)}));
  const [chosen,setChosen]=useState(()=>[...new Set([...starting.day,...records.filter(entry=>entry.kind==='task'&&isOpen(entry)&&!entry.recurrence&&entry.data?.due&&entry.data.due<=target).map(entry=>entry.id)])]);
  const [three,setThree]=useState(()=>datedTasks(records,target,target).filter(entry=>entry.priority&&isOpen(entry)&&!entry.recurrence).slice(0,3).map(entry=>entry.id));
  const [mind,setMind]=useState(''),[added,setAdded]=useState([]),[fresh,setFresh]=useState(''),[more,setMore]=useState(false),[event,setEvent]=useState({title:'',time:''}),[move,setMove]=useState(false),[done,setDone]=useState([]);
  // A line that says when becomes a reminder or an appointment. The rest can be chosen for the day, or wait in the inbox.
  const thoughts=useMemo(()=>thoughtsIn([mind,...added].join('\n'),today,records),[mind,added,today,records]),timed=thoughts.filter(item=>item.kind!=='inbox'),known=new Set(records.filter(entry=>entry.kind==='task'&&isOpen(entry)).map(entry=>entry.title.trim().toLowerCase()));
  const written=thoughts.filter(item=>item.kind==='inbox'&&!known.has(item.title.toLowerCase())).map(item=>({id:'new:'+item.title.toLowerCase(),kind:'task',title:item.title,date:'',time:'',state:'inbox',done:false,data:{},created:''}));
  const pool=[...written,...records],byId=new Map(pool.map(entry=>[entry.id,entry])),tasks=pool.filter(entry=>entry.kind==='task'&&isOpen(entry)&&!entry.recurrence),picked=chosen.filter(id=>byId.has(id)),stars=three.filter(id=>byId.has(id));
  const existing=dayBlocks(records,target),clashes=overlaps(existing),soon=addDays(target,7);
  const groups=[['Just written down',written],['Planned for '+nameOf(target,today),tasks.filter(entry=>entry.date===target)],['Deadline coming up',tasks.filter(entry=>entry.date!==target&&entry.data?.due&&entry.data.due<=soon)],['Still open from earlier',tasks.filter(entry=>entry.date&&entry.date<target&&!(entry.data?.due&&entry.data.due<=soon))],['Without a day',tasks.filter(entry=>!entry.date&&!written.includes(entry)&&!(entry.data?.due&&entry.data.due<=soon))]].filter(([,list])=>list.length);
  const pick=id=>{const on=picked.includes(id);setChosen(on?picked.filter(item=>item!==id):[...picked,id]);if(on)setThree(stars.filter(item=>item!==id));};
  const star=id=>{if(stars.includes(id)){setThree(stars.filter(item=>item!==id));return;}if(stars.length>=3)return;setThree([...stars,id]);if(!picked.includes(id))setChosen([...picked,id]);};
  const plan=useMemo(()=>planDay(pool,target,{today,clock,...hours,mode,energy,chosen:picked,first:stars}),[records,mind,added,target,mode,energy,hours.from,hours.to,chosen,three,today,clock]);
  const rows=plan.proposals.map(item=>({...item,...changes[item.task.id]})),kept=rows.filter(item=>!item.skip);
  const clash=overlaps([...plan.existing,...kept.map(item=>({entry:item.task,start:minutesOf(item.start),minutes:item.minutes}))]).filter(([a,b])=>kept.some(item=>[a.entry.id,b.entry.id].includes(item.task.id)));
  const change=(id,values)=>setChanges(current=>({...current,[id]:{...current[id],...values}})),change0=Object.keys(changes).length>0;
  const used=kept.reduce((sum,item)=>sum+item.minutes,0),left=starting.day.filter(id=>!picked.includes(id)&&byId.get(id)&&isOpen(byId.get(id)));
  const lines=[...plan.existing.map(block=>({at:block.start,key:block.entry.id,block})),...rows.map(item=>({at:minutesOf(item.start),key:item.task.id,item})),...(change0?[]:plan.breaks.map((pause,index)=>({at:minutesOf(pause.start),key:'pause'+index,pause})))].sort((a,b)=>a.at-b.at);
  const write=()=>{const title=fresh.trim(),same=tasks.find(entry=>entry.title.trim().toLowerCase()===title.toLowerCase()),id=same?.id||'new:'+title.toLowerCase();if(!same)setAdded([...added,title]);if(!chosen.includes(id))setChosen([...chosen,id]);setFresh('');};
  async function finish() {
    setBusy(true);setError('');let failed=0;const saved=[...done];
    if(target===today&&profile)await saveSettings({dayMode:{date:today,mode}});
    const placed=new Map(kept.map(item=>[item.task.id,item]));
    // Something already saved by a try that stopped halfway isn't saved twice.
    const once=async(key,record)=>{if(saved.includes(key))return;if(await save(record,true,true))saved.push(key);else failed++;};
    for(const item of timed)await once(item.title,{kind:item.kind,title:item.title,date:item.date,time:item.time,...(item.kind==='event'?{duration:60}:{})});
    for(const task of written)if(!picked.includes(task.id))await once(task.id,{kind:'task',title:task.title,state:'inbox'});
    for(const id of picked){
      const task=byId.get(id),item=placed.get(id);if(!task)continue;
      const fields={date:target,priority:stars.includes(id),state:task.state==='in progress'?task.state:'planned',time:item?item.start:task.date===target?task.time:'',...(item&&(!item.assumed||changes[id]?.minutes)?{estimate:item.minutes}:{})};
      if(id.startsWith('new:')){await once(id,{kind:'task',title:task.title,...fields});continue;}
      // A guessed length stays a guess, unless someone typed one.
      const next={...task,...fields};
      if(['date','time','priority','state','estimate'].some(field=>(next[field]||'')!==(task[field]||''))&&!await save(next,true,true))failed++;
    }
    if(move)for(const id of left){const task=byId.get(id);if(!await save({...task,date:addDays(target,1),time:'',priority:false},true,true))failed++;}
    setDone(saved);setBusy(false);
    if(failed){setError(plural(failed,'thing')+' could not be saved. Your plan is still here, so try again.');return;}
    say(picked.length?'Your plan is in the day. Change it whenever you like.':'The day stays open.');close();
  }
  const last=step===4,same=plan.later.length>1&&plan.later.every(item=>item.why===plan.later[0].why),on=nameOf(target,today);
  return <form className="form guided" onSubmit={event=>{event.preventDefault();if(last)finish();else{setChanges({});setStep(step+1);}}}><header className="guided-head"><ol aria-label="Steps">{questions.map((name,index)=><li key={name} aria-current={index===step?'step':undefined} className={index<step?'past':''}><button type="button" aria-label={'Step '+(index+1)+': '+name} disabled={index>step} onClick={()=>setStep(index)}/></li>)}</ol><div className="companion-line"><Mascot kind={profile?.mascotKind} wears={profile?.mascotWears} size={54}/><div><small>Planning {on}</small><h2>{questions[step]}</h2></div></div></header>
    {step===0&&<><p>Write it all down, one thing to a line. It doesn’t have to be for {on}, and it can stay empty.</p><textarea aria-label="What’s on your mind?" autoFocus rows={5} maxLength={20000} value={mind} onChange={event=>setMind(event.target.value)}/></>}
    {step===1&&<><p>{existing.length?'These stay where they are. The plan goes around them.':'Nothing has a time yet, so the day is open.'}</p>
      {!!existing.length&&<ul className="set-list">{existing.map(block=><li key={block.entry.id+block.start}><time>{timeOf(block.start)}</time><span>{block.entry.title}</span><small>{block.minutes} min</small></li>)}</ul>}
      {clashes.map(([a,b])=><p key={a.entry.id+b.entry.id} className="gentle" role="status">{a.entry.title} and {b.entry.title} are at the same time. Nothing is moved for you: change either one in the calendar if you need to.</p>)}
      <div className="when-line"><label>Anything missing?<input aria-label="Appointment" placeholder="Dentist, a call" maxLength={500} value={event.title} onChange={change=>setEvent({...event,title:change.target.value})}/></label><label>Time<input type="time" aria-label="Time of the appointment" value={event.time} onChange={change=>setEvent({...event,time:change.target.value})}/></label><button type="button" className="button" disabled={!event.title.trim()||!event.time} onClick={async()=>{if(await save({kind:'event',title:event.title.trim(),date:target,time:event.time,duration:60},true,true))setEvent({title:'',time:''});}}>Add</button></div></>}
    {step===2&&<><p>Tick what {on} could hold, and give a star to three at most. The rest can wait.</p>
      {groups.map(([name,list])=>{const shown=more?list:list.slice(0,5);return <fieldset className="wait-group" key={name}><legend>{name}</legend>{shown.map(task=>{const starred=stars.includes(task.id);return <div key={task.id}><label className="inline"><input type="checkbox" checked={picked.includes(task.id)} onChange={()=>pick(task.id)}/><span>{task.title}</span><small>{[task.data?.due&&'due '+shortDate(task.data.due),task.estimate&&task.estimate+' min'].filter(Boolean).join(' · ')}</small></label><button type="button" className="star" aria-label={'Star '+task.title} aria-pressed={starred} disabled={!starred&&stars.length>=3} onClick={()=>star(task.id)}><Star size={16}/></button></div>;})}</fieldset>;})}
      {!more&&groups.some(([,list])=>list.length>5)&&<TextButton icon={Plus} onClick={()=>setMore(true)}>Show everything that’s waiting</TextButton>}
      <div className="form-inline"><input aria-label="Something else for the day" placeholder="Something else" maxLength={500} value={fresh} onChange={event=>setFresh(event.target.value)} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();if(fresh.trim())write();}}}/><button type="button" className="button" disabled={!fresh.trim()} onClick={write}>Add</button></div></>}
    {step===3&&<><Choice label="Energy" value={energy} set={setEnergy} options={[['low','Low'],['medium','Some'],['high','Plenty'],['','Not sure']]}/><div className="form-grid"><label>From<input type="time" value={hours.from} onChange={event=>event.target.value&&setHours({...hours,from:event.target.value})}/></label><label>Until<input type="time" value={hours.to} onChange={event=>event.target.value&&setHours({...hours,to:event.target.value})}/></label></div>
      <Fold label="What kind of day is it?" note={dayModes[mode][0]}><select aria-label="What kind of day is it?" value={mode} onChange={event=>setMode(event.target.value)}>{Object.entries(dayModes).map(([id,[label]])=><option key={id} value={id}>{label}</option>)}</select></Fold></>}
    {last&&<><p>{mode==='rest'?'A rest day. Nothing needs a time.':kept.length?`${hoursText(used)} placed, with about ${hoursText(Math.max(0,plan.free-used))} left open on purpose.`:'Nothing needs a time. The day stays open.'} Nothing changes until you save.</p>
      {!!lines.length&&<ul className="plan-lines">{lines.map(({key,block,item,pause})=>block?<li key={key} className="set"><time>{timeOf(block.start)}</time><span>{block.entry.title}</span><small>{block.minutes} min, already set</small></li>:pause?<li key={key} className="pause"><time>{pause.start}</time><span>{pause.minutes>=15?'A proper break':'A breather'}</span><small>{pause.minutes} min</small></li>:
        <li key={key} className={item.skip?'skipped':''}><input type="time" aria-label={'Start time for '+item.task.title} value={item.start} disabled={item.skip} onChange={event=>event.target.value&&change(key,{start:event.target.value})}/><span>{stars.includes(key)&&<Star size={13}/>}{item.task.title}{item.assumed&&!changes[key]?.minutes&&<small>No length given, so this is a guess</small>}</span><label className="minutes"><input type="number" min="5" max="480" aria-label={'Minutes for '+item.task.title} value={item.minutes} disabled={item.skip} onChange={event=>change(key,{minutes:Number(event.target.value)||30})}/>min</label><button type="button" className="text-button" aria-pressed={Boolean(item.skip)} onClick={()=>change(key,{skip:!item.skip})}>{item.skip?'Give it a time':'No time'}</button></li>)}</ul>}
      {clash.slice(0,3).map(([a,b])=><p key={a.entry.id+b.entry.id} className="gentle" role="status">{a.entry.title} and {b.entry.title} overlap around {timeOf(Math.max(a.start,b.start))}. Change one of the times, or leave it if that’s what you want.</p>)}
      {plan.later.length>0&&<section className="unplaced"><h3>In the day, without a time</h3>{same&&<p className="muted">{plan.later[0].why}</p>}<ul>{plan.later.map(item=><li key={item.task.id}><strong>{item.task.title}</strong><small>{item.task.data?.due&&item.task.data.due<=target?'Its deadline is '+(item.task.data.due===target?'this day':shortDate(item.task.data.due))+'. ':''}{!same&&item.why}</small></li>)}</ul></section>}
      {(timed.length>0||written.some(task=>!picked.includes(task.id)))&&<p className="muted">{[...timed.map(item=>item.title+', as '+(item.kind==='event'?'an appointment':'a reminder')+' on '+shortDate(item.date)+' at '+item.time),written.some(task=>!picked.includes(task.id))&&plural(written.filter(task=>!picked.includes(task.id)).length,'other thought')+' kept in the inbox'].filter(Boolean).join('. ')}.</p>}
      {!!left.length&&<label className="inline"><input type="checkbox" checked={move} onChange={event=>setMove(event.target.checked)}/>Move {left.length===1?'“'+byId.get(left[0]).title+'”':left.length+' tasks I didn’t tick'} to the day after</label>}</>}
    <Failure text={error}/>
    <div className="form-actions guided-keys">{step>0&&<button type="button" className="button" disabled={busy} onClick={()=>setStep(step-1)}>Back</button>}<button className="primary" disabled={busy}>{last?'Save this plan':<>Next<ArrowRight size={15}/></>}</button><button type="button" className="button plain" onClick={()=>open('getStarted')}>I’m overwhelmed</button></div>
  </form>;
}
const hoursText=minutes=>minutes<60?minutes+' min':Math.round(minutes/6)/10+' h';
const Choice=({label,value,set,options})=><div className="choice-line" role="group" aria-label={label}><span>{label}</span><div className="segmented">{options.map(([id,name])=><button type="button" key={id} aria-pressed={value===id} onClick={()=>set(id)}>{name}</button>)}</div></div>;

const obstacles={
  overload:['There’s too much','Only one thing matters for the next few minutes. The rest is written down and will wait.'],
  unclear:['I don’t know where to begin','Name the very first visible action: a file to open, a person to ask, a question to look up.'],
  energy:['My energy is low','Pick the gentlest version. Reading the first page counts.'],
  distraction:['I keep drifting','Put one thing on screen and the phone out of reach. Five minutes is enough to settle.'],
  pressure:['It has to be good','Aim for a rough first pass that nobody else will see.'],
  avoidance:['I’m avoiding it','Notice what feels uncomfortable about it. Then do the part that comes just before that.'],
};
/* For a day that is too much. It asks how much there is to give, offers one thing, and everything else is a button away. */
export function GetStarted() {
  const {records,today,save,open,profile,say}=useDesk();
  const [asked,setAsked]=useState(false),[minutes,setMinutes]=useState(15),[energy,setEnergy]=useState(''),[why,setWhy]=useState('');
  const [skipped,setSkipped]=useState([]),[picked,setPicked]=useState(''),[step,setStep]=useState({}),[way,setWay]=useState(''),[pieces,setPieces]=useState(''),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const ranked=rankTasks(records,today,{energy:energy==='low'||why==='energy'?'low':'',minutes:Math.max(15,minutes)}).filter(item=>!skipped.includes(item.task.id));
  const choice=(picked&&ranked.find(item=>item.task.id===picked))||ranked[0],task=choice?.task,words=step[task?.id||'new']??task?.nextAction??'';
  const write=value=>setStep({...step,[task?.id||'new']:value});
  const rest=()=>open('focus',{seed:{rest:true,minutes:minutes<15?5:10,autoStart:true}});
  if(!asked)return <form className="form" onSubmit={event=>{event.preventDefault();setAsked(true);}}><div className="companion-line"><Mascot kind={profile?.mascotKind} wears={profile?.mascotWears} size={54}/><div><h2>Let’s find one small thing.</h2><p>You don’t have to sort everything out first.</p></div></div>
    <Choice label="How long have you got?" value={minutes} set={setMinutes} options={[[5,'5 min'],[15,'15 min'],[30,'30 min'],[60,'An hour']]}/><Choice label="How’s your energy?" value={energy} set={setEnergy} options={[['low','Low'],['medium','Some'],['high','Plenty'],['','Not sure']]}/>
    <Fold label="Something in the way?" note={why&&obstacles[why][0]}><div className="tag-list">{Object.entries(obstacles).map(([id,[label]])=><button type="button" className="button" key={id} aria-pressed={why===id} onClick={()=>setWhy(why===id?'':id)}>{label}</button>)}</div></Fold>
    <div className="form-actions"><button className="primary">Show me one thing<ArrowRight size={15}/></button><button type="button" className="button" onClick={rest}>I need a break first</button></div></form>;
  async function start(event) {
    event.preventDefault();setBusy(true);setError('');
    try{
      const words0=words.trim();
      const kept=task?await save({...task,nextAction:words0||task.nextAction||'',state:'in progress'},true,true):await save({kind:'task',title:words0,date:today,state:'in progress',estimate:minutes},true,true);
      if(!kept)throw new Error('This could not be saved. Check your connection and try again.');
      open('focus',{seed:{choice:words0||kept.title,task:kept.id,minutes,project:kept.project||'',autoStart:true}});
    }catch(failure){setError(failure.message);setBusy(false);}
  }
  async function split() {
    setBusy(true);setError('');let ok=true,first='';
    for(const title of pieces.split('\n').map(line=>line.trim()).filter(Boolean).slice(0,12)){const kept=await save({kind:'task',title:title.slice(0,500),parent:task.id,project:task.project,date:task.date&&task.date>=today?task.date:today,state:'planned'},true,true);first||=kept?.id||'';ok=Boolean(kept)&&ok;}
    setBusy(false);if(!ok){setError('Some steps could not be saved. They may need another try.');return;}setPieces('');setWay('');setPicked(first);say('Broken into smaller steps.');
  }
  async function later(date) {if(await save({...task,date,time:''},true,true)){setWay('');setPicked('');say('Moved to '+nameOf(date,today)+'.');setSkipped([...skipped,task.id]);}}
  // Appointments and deadlines stay. The other tasks of today go back to the list, and one button brings them all back.
  const others=datedTasks(records,today,today).filter(entry=>isOpen(entry)&&!entry.recurrence&&entry.id!==task?.id&&!(entry.data?.due&&entry.data.due<=today));
  async function lighten() {
    setBusy(true);const moved=[];for(const entry of others){const kept=await save({...entry,date:'',time:'',priority:false,state:'planned'},true,true);if(kept)moved.push({...entry,version:kept.version});}
    setBusy(false);setWay('');say(plural(moved.length,'task')+' can wait now.',async()=>{for(const entry of moved)await save(entry,true,true);return true;});
  }
  return <form className="form" onSubmit={start}><h2>One small start</h2>{why&&<p>{obstacles[why][1]}</p>}
    {task?<section className="one-thing"><small>How about</small><h3>{task.title}</h3><p className="muted">{choice.reasons.join('. ')||'It’s on your list'}.</p>
      <div className="action-list">{ranked.length>1&&<TextButton onClick={()=>{setPicked('');setSkipped([...skipped,task.id]);}}>Something else</TextButton>}<TextButton onClick={()=>setWay(way==='split'?'':'split')}>Break it into smaller steps</TextButton>{!task.recurrence&&<TextButton onClick={()=>setWay(way==='later'?'':'later')}>Another day</TextButton>}</div>
      {way==='split'&&<div className="way"><label>Small steps, one to a line<textarea rows={3} value={pieces} placeholder={'Find the file\nRead the last page\nWrite one sentence'} onChange={event=>setPieces(event.target.value)}/></label><button type="button" className="button" disabled={busy||!pieces.trim()} onClick={split}>Make these steps</button></div>}
      {way==='later'&&<div className="way action-list"><button type="button" className="button" onClick={()=>later(addDays(today,1))}>Tomorrow</button><button type="button" className="button" onClick={()=>later(addDays(today,7))}>Next week</button><label className="inline">Or <input type="date" aria-label="Another day" min={today} onChange={event=>event.target.value&&later(event.target.value)}/></label></div>}</section>:<p>Nothing is waiting. What would you like to begin?</p>}
    <label>{task?'The first tiny step, if it helps':'One small thing'}<input required={!task} maxLength={500} value={words} placeholder="Open the document and read the last paragraph" onChange={event=>write(event.target.value)}/></label>
    {others.length>0&&(way==='lighter'?<div className="gentle lighter"><p>{others.slice(0,4).map(entry=>entry.title).join(', ')}{others.length>4?' and '+(others.length-4)+' more':''} would go back to your list without a day. Appointments and deadlines stay.</p><button type="button" className="button" disabled={busy} onClick={lighten}>Yes, they can wait</button></div>:<TextButton onClick={()=>setWay('lighter')}>Make today lighter. Let the other {plural(others.length,'task')} wait</TextButton>)}
    <Failure text={error}/><div className="form-actions"><button className="primary" disabled={busy||!task&&!words.trim()}>Start {minutes} minutes<ArrowRight size={16}/></button><button type="button" className="button" onClick={()=>setAsked(false)}>Back</button></div>
    <div className="action-list quiet"><TextButton onClick={rest}>Take a break</TextButton><TextButton onClick={()=>open('planDay')}>Replan today</TextButton>{ranked.length>1&&<label className="inline">Choose another<select aria-label="Choose another task" value={task?.id||''} onChange={event=>setPicked(event.target.value)}>{ranked.slice(0,40).map(item=><option key={item.task.id} value={item.task.id}>{item.task.title}</option>)}</select></label>}</div>
  </form>;
}

/* What was left open earlier, a few at a time. Leaving something as it is counts as an answer. */
export function CatchUp({close}) {
  const {records,today,save,say,open}=useDesk(),[seen,setSeen]=useState([]),[busy,setBusy]=useState('');
  const all=earlierTasks(records,today),list=all.filter(entry=>!seen.includes(entry.id)),now=list.slice(0,4);
  async function put(entry,values,words) {
    setBusy(entry.id);const kept=await save({...entry,...values},true,true);setBusy('');
    if(kept)say(words,()=>save({...entry,version:kept.version},true,true).then(Boolean));
  }
  if(!now.length)return <div className="form"><h2>That’s everything for now.</h2><p>{all.length?'What you left as it is stays exactly where it was.':'Nothing from earlier is waiting.'}</p><div className="form-actions"><button type="button" className="primary" onClick={()=>open('planDay')}>Plan today</button><button type="button" className="button" onClick={()=>close()}>Close</button></div></div>;
  return <div className="form"><h2>From earlier</h2><p>A few at a time. Keep what still matters and let the rest wait or go. Nothing is deleted.</p>
    <ul className="earlier">{now.map(entry=><li key={entry.id} data-record={entry.id}><div><strong>{entry.title}</strong><small>{shortDate(entry.date)}{entry.data?.due?' · deadline '+shortDate(entry.data.due):''}</small></div><div className="button-group"><button type="button" className="button" disabled={busy===entry.id} aria-label={entry.title+': today'} onClick={()=>put(entry,{date:today,time:''},'It’s on today’s list.')}>Today</button><label className="day-button">Another day<input type="date" min={today} aria-label={'Another day for '+entry.title} onChange={event=>event.target.value&&put(entry,{date:event.target.value,time:''},'Moved to '+shortDate(event.target.value)+'.')}/></label><button type="button" className="button" aria-label={entry.title+': no day yet'} onClick={()=>put(entry,{date:'',time:'',state:'planned'},'Kept, without a day.')}>No day yet</button><button type="button" className="button plain" aria-label={entry.title+': let go'} onClick={()=>put(entry,{state:'archived'},'Let go. It’s under Archived.')}>Let go</button><button type="button" className="button plain" aria-label={entry.title+': leave it as it is'} onClick={()=>setSeen([...seen,entry.id])}>Leave it</button></div></li>)}</ul>
    <div className="form-actions">{list.length>now.length&&<button type="button" className="button" onClick={()=>setSeen([...seen,...now.map(entry=>entry.id)])}>Leave these, show the next</button>}<button type="button" className="button plain" onClick={()=>close()}>That’s enough for today</button><small className="muted">{list.length>now.length?list.length-now.length+' more after these':''}</small></div>
  </div>;
}
