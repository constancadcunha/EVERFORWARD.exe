import React,{ useEffect,useRef,useState,useSyncExternalStore } from 'react';
import { Pause,Play,Plus,Square,Volume2 } from './glyphs.js';
import { plural,shortDate } from './model';
import { Empty,TextButton } from './components';
import { useDesk } from './desk';
import { ambienceStore,ambiences,playAmbience,stopAmbience } from './ambience';
import { Daylight,skyAt } from './daylight';
import { Page,Segments,useKept,useSub } from './page';
import { Friend,PixelIcon } from './pixels';
import { chime } from './focus';
import { quietly } from './scene';
import { addDays } from './dates';
import { choicesOf,hoursText } from './wellbeing';
import { Line,of } from './wellkit';

const breaths={even:['Even breathing',[['Breathe in',4],['Breathe out',4]]],box:['Box breathing',[['Breathe in',4],['Hold',4],['Breathe out',4],['Hold',4]]],long:['Long exhale',[['Breathe in',4],['Breathe out',6]]]};
// Something to do with each minute. None of it is counted or checked.
const practices={Breathing:['Breathing','Follow the light as it opens and closes.'],Meditation:['Meditation','A bell at the end, and a few words now and then.'],Grounding:['Grounding','Five senses, one at a time, at your own pace.'],Reflection:['A question','One question to turn over. You can write, or only think.'],'A timer':['Just sit','Time by the window, and nothing to follow.']};
const notes=['Notice where you are sitting.','Let your shoulders come down a little.','If you wandered off, that is part of it.','Notice one sound that is far away.','Let the next breath be as it is.'];
const senses=[['Five things you can see','Look for something small you hadn’t noticed.'],['Four things you can touch','The chair, your sleeve, the floor under your feet.'],['Three things you can hear','One near, one far, one in between.'],['Two things you can smell','Or two smells you like to remember.'],['One thing you can taste','Or one slow sip of water.']];
const questions=['What has been loud lately, and what would make it softer?','What did I do today that nobody saw?','What can wait until tomorrow?','What would I tell a friend who had my day?','Where in my body do I feel this, and what does it need?','What do I already have that once I only hoped for?'];
const clockText=seconds=>Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0');

/* The corner itself: the armchair by the window. The sky keeps the hour outside, the rain falls while it is heard, and the lamp is on after dark. */
function Corner({phase,length,weather,children}) {
  const {profile,clock}=useDesk();
  return <div className="calm-room" data-sky={skyAt(clock)} data-still={quietly(profile)||undefined}><div className="calm-scene"><img src="/rooms/companion.png" alt="" draggable="false"/><Daylight room="companion" weather={weather}/><span className="calm-breath" data-phase={phase||'rest'} style={{'--phase':(length||4)+'s'}} aria-hidden="true"><i/><i/><i/></span><span className="calm-candle" aria-hidden="true"><PixelIcon name="calm" size={48}/></span><span className="calm-friend" aria-hidden="true"><Friend kind={profile?.mascotKind} wears={profile?.mascotWears} mood="idle" size={64}/></span></div>{children}</div>;
}
function Sound() {
  const playing=useSyncExternalStore(ambienceStore.subscribe,ambienceStore.read);
  return <label className="calm-sound"><Volume2 size={14}/><select aria-label="Sound" value={playing} onChange={event=>event.target.value?playAmbience(event.target.value):stopAmbience()}><option value="">No sound</option>{Object.entries(ambiences).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>;
}
function Session({type,pattern,minutes,finish}) {
  const {profile,save,say}=useDesk(),[spent,setSpent]=useState(0),[on,setOn]=useState(true),[step,setStep]=useState(0),[question,setQuestion]=useState(()=>new Date().getDate()%questions.length),[text,setText]=useState(''),[busy,setBusy]=useState(false),begun=useRef(Date.now()),before=useRef(0),ended=useRef(false),open=!minutes;
  useEffect(()=>{if(!on)return;begun.current=Date.now();const timer=setInterval(()=>setSpent(before.current+(Date.now()-begun.current)/1000),200);return()=>clearInterval(timer);},[on]);
  const pause=()=>{if(on){before.current+=(Date.now()-begun.current)/1000;setSpent(before.current);}setOn(!on);};
  const end=rang=>{if(ended.current)return;ended.current=true;if(rang)chime(profile?.sounds);finish({minutes:Math.round(Math.min(open?1e6:minutes*60,spent)/6)/10});};
  useEffect(()=>{if(!open&&spent>=minutes*60)end(true);},[!open&&spent>=minutes*60]);
  const steps=breaths[pattern][1],cycle=steps.reduce((sum,item)=>sum+item[1],0);let at=spent%cycle,phase=steps[0],left=steps[0][1];
  for(const item of steps){if(at<item[1]){phase=item;left=Math.ceil(item[1]-at);break;}at-=item[1];}
  const breathing=type==='Breathing',keep=async()=>{if(!text.trim())return end(false);setBusy(true);const saved=await save({kind:'reflection',title:'By the window',data:{type:'Self-discovery',answers:[{q:questions[question],a:text.trim()}]}},true,true);setBusy(false);if(saved){say('Kept with your reflections.');end(false);}};
  return <><Corner phase={breathing?on?phase[0]:'rest':'still'} length={phase[1]} weather=""/>
    <div className="calm-words" aria-live={breathing?'off':'polite'}>{breathing&&<><strong>{on?phase[0]:'Paused'}</strong><small>{on?left:'Carry on when you like.'}</small></>}{type==='Meditation'&&<strong>{on?notes[Math.floor(spent/40)%notes.length]:'Paused'}</strong>}{type==='A timer'&&<strong>{on?'You don’t have to do anything.':'Paused'}</strong>}{type==='Grounding'&&<><strong>{senses[step][0]}</strong><small>{senses[step][1]}</small></>}
      {type==='Reflection'&&<><strong>{questions[question]}</strong><label className="visually-hidden" htmlFor="calm-answer">Your answer</label><textarea id="calm-answer" rows={3} maxLength={8000} placeholder="Write, if you’d like to" value={text} onChange={event=>setText(event.target.value)}/></>}</div>
    <div className="calm-tools">{type==='Grounding'?<>{step>0&&<button type="button" className="button" onClick={()=>setStep(step-1)}>Back</button>}<button type="button" className="primary" onClick={()=>step<4?setStep(step+1):end(true)}>{step<4?'Next':'Finish'}</button>{step<4&&<button type="button" className="button" onClick={()=>end(false)}>Stop here</button>}</>:
      type==='Reflection'?<><button type="button" className="primary" disabled={busy} onClick={keep}>{text.trim()?'Keep it':'Finish'}</button><button type="button" className="button" onClick={()=>setQuestion((question+1)%questions.length)}>Another question</button>{text.trim()&&<button type="button" className="button" onClick={()=>end(false)}>Leave without keeping</button>}</>:
      <><button type="button" className="primary" onClick={pause}>{on?<Pause size={14}/>:<Play size={14}/>}{on?'Pause':'Carry on'}</button><button type="button" className="button" onClick={()=>end(false)}><Square size={14}/>Finish here</button><span className="calm-left">{clockText(Math.max(0,minutes*60-spent))} left</span></>}<Sound/></div></>;
}
function Earlier() {
  const {records,today,edit,remove}=useDesk(),logs=of(records,'calm').sort((a,b)=>b.date.localeCompare(a.date)),recent=logs.filter(entry=>entry.date>addDays(today,-28)),minutes=recent.reduce((sum,entry)=>sum+(entry.data?.minutes||0),0);
  return <div className="calm-earlier">{recent.length>0&&<p>{plural(recent.length,'time')} in the last four weeks{minutes?', '+hoursText(minutes/60)+' in all':''}.</p>}{logs.length?<div className="log-list">{logs.slice(0,40).map(entry=><Line key={entry.id} id={entry.id} title={entry.title} note={[shortDate(entry.date),entry.data?.minutes&&entry.data.minutes+' min'].filter(Boolean).join(' · ')} name={entry.title+' on '+shortDate(entry.date)} onEdit={()=>edit('calm',entry)} onRemove={()=>remove(entry,true)}/>)}</div>:<Empty>Time you spend here can be kept, if you’d like.</Empty>}<TextButton icon={Plus} onClick={()=>edit('calm',null,{date:today,data:{type:'Self-care'}})}>Log self-care</TextButton></div>;
}
export function Calm() {
  const {today,save,profile,saveSettings}=useDesk(),[sub,go]=useSub('calm'),[type,setType]=useKept('calm-type','Breathing'),[pattern,setPattern]=useKept('calm-pattern','even'),[minutes,setMinutes]=useKept('calm-minutes','3'),[running,setRunning]=useState(false),[done,setDone]=useState(''),choices=choicesOf(profile),kind=practices[type]?type:'Breathing',timed=['Breathing','Meditation','A timer'].includes(kind);
  const finish=async({minutes:spent})=>{setRunning(false);stopAmbience();setDone(spent>=.2?'That was '+(spent<1?'less than a minute':hoursText(spent/60))+'. Any length is enough.':'Any length is enough.');if(spent>=.2&&choices.keepCalm&&profile)await save({kind:'calm',title:kind==='A timer'?'Sitting by the window':practices[kind][0],date:today,data:{type:kind,minutes:spent}},true,true);};
  return <Page file="calm_corner.exe" className={'calm-page'+(running?' immersed':'')} bar={running?undefined:<><Segments className="bar-views" label="Calm Corner" items={{corner:'The corner',earlier:'Earlier'}} value={sub==='earlier'?'earlier':'corner'} onChange={id=>go(id==='earlier'?id:'')}/>{profile&&<label className="inline bar-end"><input type="checkbox" checked={choices.keepCalm} onChange={event=>saveSettings({wellness:{...choices,keepCalm:event.target.checked}},event.target.checked?'Sessions will be kept.':'Sessions are no longer kept.')}/>Keep my sessions</label>}</>}>
    {sub==='earlier'&&!running?<Earlier/>:running?<Session {...{type:kind,pattern:breaths[pattern]?pattern:'even',minutes:timed?Number(minutes):0,finish}}/>:<div className="calm-start"><Corner/>
      <div className="calm-choose"><div className="practice-list" role="group" aria-label="Practice">{Object.entries(practices).map(([id,[name]])=><button type="button" key={id} aria-pressed={kind===id} onClick={()=>{setType(id);setDone('');}}>{name}</button>)}</div><p role="status">{done||practices[kind][1]}</p>
        <div className="calm-tools">{kind==='Breathing'&&<label>Rhythm<select value={pattern} onChange={event=>setPattern(event.target.value)}>{Object.entries(breaths).map(([id,[name]])=><option key={id} value={id}>{name}</option>)}</select></label>}{timed&&<label>Minutes<select value={minutes} onChange={event=>setMinutes(event.target.value)}>{[1,2,3,5,10,15,20,30,45].map(value=><option key={value}>{value}</option>)}</select></label>}<Sound/><button type="button" className="primary" onClick={()=>{setDone('');setRunning(true);}}><Play size={14}/>Begin</button></div><p className="muted">Breathe at your own pace, and stop if it feels uncomfortable.</p></div></div>}</Page>;
}
