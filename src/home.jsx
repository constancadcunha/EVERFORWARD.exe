import React,{ useEffect,useLayoutEffect,useMemo,useRef,useState } from 'react';
import { createPortal } from 'react-dom';
import { Skeleton } from './motion';
import { ArrowRight,Check,ClipboardList,Droplets,Heart,Inbox,LayoutDashboard,Moon,Pin,Plus,Settings,Star,Timer,X,Archive } from './glyphs.js';
import { api,calendarEntries,datedTasks,fileUrl,fullDate,isWide,kinds,localDate,plural,shortDate } from './model';
import { Calendar,Dialog,Drop,Empty,Fold,Photo,TaskRow,TextButton,useLayout,usePhone } from './components';
import { Panels,Surface,Window,useFrame } from './desk-window';
import { Customize,QuickLaunch,Shortcut } from './desktop-tools';
import { calmDesktop,deskForHour,deskSizes,leadOf,desktopsOf,firstWindows,greetingFor,littleNote,shortcutsOf,sizeOf,untouchedDesktop } from './desktop.js';
import { useDesk } from './desk';
import { countdownText,elapsedOf,isRunning,remainingOf } from './focus';
import { skyAt } from './daylight';
import { addDays,daysBetween } from './dates';
import { horoscopeFor,signOf,signShapes,signs } from './horoscope.js';
import { dayModes,habitPlanned,monthSummary,occasions,onThisDay,planDay,stepsTowardGoals,upcomingBills } from './engine';
import { useAmounts } from './moneykit';
import { Room,moods,PixelIcon } from './pixels';
import { fewerQuick,quickChoices,quickDefaults,widgets as widgetNames } from './settings';
import { keepPanel,panelKept,worlds } from './worlds';
import { mayNote,quietNotes } from './corner';
import { Scribble,usePlanNote } from './agenda';
import { MoodFace } from './nightstand';
import { Pixel } from './pixels';
import { HabitRow } from './habits';
import { HomeTrackers } from './trackers';
import { waterOn } from './wellbeing';
import { MemoryJar } from './archive';
import { kindIcon } from './icons';

const go=space=>{location.hash=space;};
export function roomMood(profile,clock,focus) {
  if(focus&&isRunning(focus))return focus.rest?'tea':focus.subject?'studying':'typing';
  if(clock>='23:00'||clock<'06:30')return 'sleeping';
  return ['watering','tea','reading','window','idle','reading','thinking','tea'][Math.floor(Number(clock.slice(0,2))/2)%8];
}
function QuickInbox() {
  const {save,records}=useDesk();
  const [text,setText]=useState('');
  const waiting=records.filter(entry=>entry.kind==='task'&&!entry.done&&(entry.state==='inbox'||!entry.state&&!entry.date));
  return <><form className="form-inline" onSubmit={async event=>{event.preventDefault();if(await save({kind:'task',title:text.trim(),state:'inbox'},true))setText('');}}><input aria-label="Quick capture" placeholder="Set something down" maxLength={500} value={text} onChange={event=>setText(event.target.value)}/><button className="primary" disabled={!text.trim()}>Keep</button></form><TextButton onClick={()=>go('planner/inbox')}>{waiting.length?plural(waiting.length,'thing')+' to sort':'Inbox is clear'}</TextButton></>;
}
// One press for the things people note down most. A glass of water is saved straight away, and the rest open a short form.
const short={water:'Water',journal:'Journal',focus:'Focus',transaction:'Expense',event:'Event',checkin:'Mood',grocery:'Grocery',book:'Book'};
const someOf=(size,count)=>size==='compact'?Math.ceil(count/2):size==='expanded'?count*2:count;
export function QuickAdd() {
  const {profile,edit,open,quickWater}=useDesk(),chosen=fewerQuick(profile).filter(action=>quickChoices[action]);
  return <section className={'quick-add'+(chosen.length>6?' many':'')} aria-label="Quick add"><span className="quick-word" aria-hidden="true">Add</span>{chosen.map(action=>{const full=quickChoices[action],brief=short[action]||full;return <button type="button" key={action} aria-label={full.toLowerCase().includes(brief.toLowerCase())?full:brief} title={quickChoices[action]} onClick={()=>action==='water'?quickWater():['focus','photobooth'].includes(action)?open(action):edit(action)}><PixelIcon name={action==='photobooth'?'photobooth':kindIcon(action)}/><span>{short[action]||quickChoices[action]}</span></button>;})}</section>;
}
function MoodWidget({plain}) {
  const {save,today,records,edit}=useDesk();
  const [mood,setMood]=useState(0);
  const latest=records.find(entry=>entry.kind==='checkin'&&entry.date===today);
  if(latest)return <><p>Mood {latest.rating} of 5 · Energy {latest.energy} of 5</p><TextButton onClick={()=>edit('checkin',latest)}>Add to it</TextButton></>;
  const faces=['Heavy','Low','Okay','Good','Bright'];
  return <>{(!plain||mood>0)&&<p className="muted">{mood?'And your energy?':'How is today feeling?'}</p>}<div className="mood-row">{(mood?['Empty','Low','Some','Good','Full']:faces).map((label,index)=><button key={label} className="button" onClick={async()=>{if(!mood){setMood(index+1);return;}await save({kind:'checkin',title:'Mood check-in',date:today,rating:mood,energy:index+1},true);}}>{!mood&&<MoodFace value={index+1} size={34} quiet/>}{label}</button>)}</div></>;
}
// One line for the day. It is the same line that waits in the evening corner of the agenda.
function ReflectionWidget() {
  const {today,clock}=useDesk(),[note,keep]=usePlanNote('Daily',today,day=>day===today),late=clock>='16:00',id=late?'evening':'intention';
  return <><Scribble key={today+id} label={late?'How it went':'Today is for'} rows={2} placeholder={late?'One line is plenty':'One line, if you like'} value={note?.data?.[id]||''} keep={text=>keep({[id]:text})}/><TextButton onClick={()=>go('planner/day')}>Open today’s page</TextButton></>;
}
function RandomMemory() {
  const {records,profile,edit,today}=useDesk(),all=records.filter(entry=>['memory','photostrip'].includes(entry.kind)&&!entry.data?.private),[pick,setPick]=useState(()=>Math.random()),[more,setMore]=useState(false);
  // Something with a picture comes first. After that, anything may turn up.
  const pictured=all.filter(entry=>entry.assets?.length||entry.asset),kept=!more&&pictured.length?pictured:all;
  if(profile?.resurfacing===false)return <Empty>Old memories stay in the Archive until you turn them back on in Settings.</Empty>;
  const entry=kept[Math.floor(pick*kept.length)];
  return entry?<><button className="polaroid home-polaroid" onClick={()=>edit(entry.kind,entry)}><Photo entry={entry}/><span>{entry.title}</span><small>{shortDate(entry.date)}</small></button>{all.length>1&&<TextButton onClick={()=>{setMore(true);setPick(Math.random());}}>Another one</TextButton>}</>:<><p className="muted">Memories you keep will turn up here by surprise.</p><button type="button" className="button" onClick={()=>edit('memory',null,{date:today})}><Plus size={13}/>Keep a memory</button></>;
}
function NewsWidget() {
  const {size,low}=useFrame(),count=low?1:size==='compact'?2:3,[lines,setLines]=useState(null);
  useEffect(()=>{let active=true;api('gazette').then(edition=>{if(active)setLines(edition.sources.filter(source=>source.articles.length).slice(0,3).map(source=>source.articles[0]));}).catch(()=>{if(active)setLines([]);});return()=>{active=false;};},[]);
  if(!lines)return <Skeleton lines={3}>Unfolding the paper…</Skeleton>;
  return <>{lines.slice(0,count).map(article=><a className="headline" key={article.url} href={article.url} target="_blank" rel="noreferrer"><span>{article.title}</span><small>{article.source}</small></a>)}{!lines.length&&<Empty>The headlines are unavailable right now.</Empty>}<TextButton onClick={()=>go('gazette')}>Open the Gazette</TextButton></>;
}
function PlanWidget() {
  const {records,today,clock,profile,open,saveSettings}=useDesk();
  const mode=profile?.dayMode?.date===today?profile.dayMode.mode:'standard';
  const plan=useMemo(()=>planDay(records,today,{today,clock,from:profile?.workHours?.from,to:profile?.workHours?.to,mode}),[records,today,clock.slice(0,4),mode]);
  return <><div className="widget-heading"><h3>{dayModes[mode][0]}</h3>{profile&&<select aria-label="Kind of day" value={mode} onChange={event=>saveSettings({dayMode:{date:today,mode:event.target.value}})}>{Object.entries(dayModes).map(([id,[label]])=><option key={id} value={id}>{label}</option>)}</select>}</div>
    {plan.existing.filter(block=>block.start+block.minutes>=0).slice(0,4).map(block=><p className="plan-line" key={block.entry.id}><small>{block.entry.time}</small>{block.entry.title}</p>)}
    {!!plan.proposals.length&&<p className="muted">There’s room for {plural(Math.min(3,plan.proposals.length),'more thing')}: {plan.proposals.slice(0,3).map(item=>item.task.title).join(', ')}.</p>}
    {!plan.existing.length&&!plan.proposals.length&&<Empty>The day is open.</Empty>}
    <TextButton onClick={()=>open('planDay')}>Plan my day</TextButton></>;
}

// The small things that hold a day together, in one window: water, habits and sleep.
function Rituals() {
  const {size}=useFrame(),some=someOf(size,3);
  const {records,profile,today,edit,quickWater}=useDesk();
  const water=waterOn(records,today,profile),drops=Math.max(1,Math.min(Math.ceil(profile?.waterTarget||8),size==='expanded'?10:8));
  const sleep=records.find(entry=>entry.kind==='sleep'&&entry.date===today&&!entry.data?.nap),all=records.filter(entry=>entry.kind==='habit'&&entry.state!=='archived'),habits=all.filter(entry=>habitPlanned(entry,today));
  return <div className="rituals"><div className="ritual on-water"><button type="button" className="water-drops" aria-label="Log a glass" title="Log a glass of water" onClick={quickWater}>{Array.from({length:drops},(_,index)=><Droplets key={index} size={17} className={index<Math.ceil(water.share*drops)?'filled':''}/>)}<span className="drop-add"><Plus size={11}/>Glass</span></button><span className="stat-label">{water.goal?<>{water.text.split(' ')[0]} / {water.goalText.split(' ')[0]}<span className="unit"> {water.goalText.split(' ').slice(1).join(' ')}</span></>:water.text}</span></div>
    {habits.slice(0,some).map(entry=><HabitRow key={entry.id} entry={entry} day={today}/>)}
    {habits.length>some&&<TextButton onClick={()=>go('wellness/habits')}>{plural(habits.length-some,'more habit')}</TextButton>}
    {!habits.length&&<div className="ritual"><span className="muted">{all.length?'No habits planned today.':'One small habit'}</span>{!all.length&&<TextButton icon={Plus} onClick={()=>edit('habit')}>Add a habit</TextButton>}</div>}
    <HomeTrackers/>
    <div className="ritual on-sleep"><Moon size={16}/><span>{sleep?`${sleep.amount} h sleep`:'Sleep'}</span><TextButton onClick={()=>edit('sleep',sleep)}>{sleep?'Edit':'Log sleep'}</TextButton></div></div>;
}
function FocusWidget() {
  const {open,focus,setFocus,records}=useDesk(),[,tick]=useState(0),running=isRunning(focus);
  useEffect(()=>{if(!running)return;const timer=setInterval(()=>tick(now=>now+1),1000);return()=>clearInterval(timer);},[running]);
  const next=records.filter(entry=>entry.kind==='task'&&!entry.done&&entry.priority&&!entry.data?.outcome&&entry.state!=='archived')[0];
  if(focus?.started)return <div className="timer-line"><strong role="timer">{countdownText(focus.up?elapsedOf(focus):remainingOf(focus))}</strong><span><small>{focus.rest?'Resting':focus.choice||(running?'Under way':'Paused')}</small><span className="button-group">{running&&!focus.up&&<button type="button" className="button" onClick={()=>setFocus(now=>({...now,deadline:null,remaining:remainingOf(now)}))}>Pause</button>}<button type="button" className="button" onClick={()=>open('focus')}>{running?'Open':'Carry on'}</button></span></span></div>;
  return <>{next&&<p className="muted timer-for">For: {next.title}</p>}<div className="timer-start">{[15,25,45].map(minutes=><button type="button" className={minutes===25?'primary':'button'} key={minutes} aria-label={'Start '+minutes+' minutes of focus'} onClick={()=>open('focus',{seed:{minutes,autoStart:true,...(next&&{task:next.id,choice:next.title,project:next.project||''})}})}>{minutes===25&&<Timer size={14}/>}{minutes} min</button>)}</div></>;
}
// What is on today, in order. The next one is marked.
function dayEntries(records,today) {return calendarEntries(records,today,today).sort((a,b)=>(a.time||'').localeCompare(b.time||''));}
function ScheduleLines({count}) {
  const {records,today,clock,edit,upcoming}=useDesk(),all=dayEntries(records,today),next=all.find(entry=>entry.time>=clock),from=all.length>count&&next?Math.min(all.indexOf(next),all.length-count):0,later=!all.length&&upcoming.find(entry=>entry.occurrence>today);
  return <div className="schedule">{all.slice(from,from+count).map(entry=><button type="button" className="schedule-line" data-next={entry===next||undefined} key={entry.id+entry.occurrence} onClick={()=>edit('event',entry)}><small>{entry.time||'All day'}</small><span>{entry.title}</span></button>)}{all.length>count&&<TextButton onClick={()=>go('planner/day')}>All {all.length}</TextButton>}{!all.length&&<p className="muted">Nothing on today.</p>}{later&&<button type="button" className="schedule-line" onClick={()=>edit('event',later)}><small>{shortDate(later.occurrence)}</small><span>{later.title}</span></button>}</div>;
}
function ScheduleWidget() {
  const {edit,today}=useDesk(),count=someOf(useFrame().size,3);
  return <><ScheduleLines count={count}/><TextButton icon={Plus} onClick={()=>edit('event',null,{date:today})}>Add an appointment</TextButton></>;
}
const openTasks=(records,today)=>[...datedTasks(records,today,today),...records.filter(entry=>entry.kind==='task'&&!entry.date)].filter(entry=>entry.state!=='archived'&&entry.state!=='inbox'&&!entry.data?.outcome);
function PriorityList() {
  const {records,today,edit,toggle}=useDesk(),priorities=openTasks(records,today).filter(entry=>entry.priority).slice(0,3);
  return <div className="priority-list">{Array.from({length:3},(_,index)=>priorities[index]?<TaskRow key={priorities[index].id} entry={priorities[index]} edit={edit} toggle={toggle}/>:<button className="priority-placeholder" key={index} onClick={()=>edit('task',null,{date:today,priority:true})}><span className="checkbox" aria-hidden="true"/>{['Choose your first priority','Add a second priority','Add a third priority'][index]}</button>)}</div>;
}
// The day in a sentence, under the priorities.
function DayLine({left}) {
  const {records,today,clock}=useDesk(),all=dayEntries(records,today),next=all.find(entry=>!entry.time||entry.time>=clock);
  return <p className="day-line">{next?<>{next.title}{next.time&&' at '+next.time}</>:all.length?'No more appointments today':'Nothing booked today'}{left>0&&' · '+left+' on your list'}</p>;
}
// The morning on one page: what today is for, what matters, and who is expecting you.
function MorningPage() {
  const {today,open}=useDesk(),{size}=useFrame(),[note,keep]=usePlanNote('Daily',today,day=>day===today);
  return <div className="day-page morning-page"><Scribble key={today} label="Today is for" rows={1} placeholder="One line, if you like" value={note?.data?.intention||''} keep={intention=>keep({intention})}/>
    <div className="page-halves"><section><h3>Today’s priorities</h3><PriorityList/></section><section><h3>On today</h3><ScheduleLines count={size==='compact'?1:3}/><button type="button" className="primary plan-day" onClick={()=>open('planDay')}><ClipboardList size={14}/>Plan my day</button></section></div></div>;
}
// The evening in a notebook: how it went, how it felt, and something for tomorrow.
function EveningPage() {
  const {records,today,edit}=useDesk(),[note,keep]=usePlanNote('Daily',today,day=>day===today),tomorrow=addDays(today,1),[line,setLine]=useState(''),{save}=useDesk(),[busy,setBusy]=useState(false);
  const waiting=records.filter(entry=>entry.kind==='task'&&!entry.done&&entry.date===tomorrow&&entry.state!=='archived').length+calendarEntries(records,tomorrow,tomorrow).length;
  const add=async event=>{event.preventDefault();if(!line.trim()||busy)return;setBusy(true);if(await save({kind:'task',title:line.trim(),date:tomorrow},true))setLine('');setBusy(false);};
  return <div className="day-page evening-page"><Scribble key={today} label="How it went" rows={2} placeholder="One line is plenty" value={note?.data?.evening||''} keep={evening=>keep({evening})}/>
    <TextButton onClick={()=>edit('journal')}>Write a longer page</TextButton>
    <section><h3>How it felt</h3><MoodWidget plain/></section>
    <form className="for-tomorrow" onSubmit={add}><label><span>For tomorrow</span><input placeholder={waiting?plural(waiting,'thing')+' waiting already':'Something to begin with'} maxLength={500} value={line} onChange={event=>setLine(event.target.value)}/></label><button className="button" disabled={!line.trim()||busy}>Keep</button></form></div>;
}
function DayMemory() {
  const {records,today,edit,open}=useDesk(),found=records.filter(entry=>['memory','photostrip'].includes(entry.kind)&&entry.date===today&&!entry.data?.private),entry=found.find(item=>item.assets?.length||item.asset)||found[0];
  if(entry)return <><button className="polaroid home-polaroid" onClick={()=>edit(entry.kind,entry)}><Photo entry={entry}/><span>{entry.title}</span><small>Today</small></button><TextButton icon={Plus} onClick={()=>edit('memory',null,{date:today})}>Another memory</TextButton></>;
  return <><p className="muted">One thing worth keeping from today?</p><div className="button-group"><button type="button" className="button" onClick={()=>edit('memory',null,{date:today})}><Plus size={13}/>A memory</button><button type="button" className="button" onClick={()=>open('photobooth')}>Photobooth</button></div></>;
}
const lastHeard=records=>{const heard=entry=>entry.data?.listens?.at(-1)?.when||'';return records.filter(entry=>entry.kind==='album').sort((a,b)=>heard(b).localeCompare(heard(a))||(b.updated||'').localeCompare(a.updated||''))[0];};
// What is being watched now. Without that, the last film watched, and then the first one waiting to be.
const onScreen=records=>{const all=records.filter(entry=>['movie','series'].includes(entry.kind)),recent=list=>[...list].sort((a,b)=>(b.date||'').localeCompare(a.date||''))[0],now=recent(all.filter(entry=>entry.state==='Watching')),seen=recent(all.filter(entry=>entry.done&&entry.date)),next=all.find(entry=>!entry.done&&entry.state==='Watchlist');return now?[now,'Watching']:seen?[seen,'Last watched']:[next,next?'To watch':'Watching'];};
const episodeOf=entry=>entry?.kind==='series'&&entry.data?.episode?'Season '+(entry.data.season||1)+', episode '+entry.data.episode:'';
// The book, the record and the film of the moment, side by side, in their own covers.
function ShelfWidget() {
  const {records,edit}=useDesk(),book=records.find(entry=>entry.kind==='book'&&entry.state==='Reading'),album=lastHeard(records),[film,when]=onScreen(records);
  const cover=(entry,drawing,word,act,empty)=><button type="button" className="cover" onClick={act}><span className="cover-art">{entry?.assets?.length?<Photo entry={entry}/>:<Pixel name={drawing} size={52}/>}</span><small>{word}</small><strong>{entry?.title||empty}</strong>{(episodeOf(entry)||entry?.creator)&&<span>{episodeOf(entry)||entry.creator}</span>}{!!entry?.data?.pages&&<><progress aria-label={'Progress in '+entry.title} value={entry.data.page||0} max={entry.data.pages}/><small className="cover-page">Page {entry.data.page||0} of {entry.data.pages}</small></>}</button>;
  return <div className="covers">{cover(book,'books','Reading',()=>book?edit('book',book):go('library/books'),'Choose a book')}{cover(album,'cassette','Listening',()=>album?edit('album',album):go('library/music'),'Choose a record')}{cover(film,'ticket',when,()=>film?edit(film.kind,film):go('library/screen'),'Choose a film')}</div>;
}
const comingDates=(records,today)=>[...occasions(records,today,120).map(item=>({...item})),...records.filter(entry=>entry.kind==='event'&&entry.data?.countdown&&entry.date>=today||entry.kind==='trip'&&!entry.done&&entry.date>=today).map(entry=>({entry,title:entry.title,date:entry.date}))].sort((a,b)=>a.date.localeCompare(b.date));
const farGoal=records=>records.find(entry=>entry.kind==='goal'&&entry.goalPeriod==='five-year'&&!entry.done)||records.find(entry=>entry.kind==='goal'&&!entry.done);
function AheadWidget() {
  const {low}=useFrame();
  const {records,today,edit,progress}=useDesk(),next=comingDates(records,today)[0],goal=farGoal(records),steps=goal&&progress(goal.id);
  return <div className="ahead">{next?<button type="button" className="ahead-date" onClick={()=>edit(next.entry.kind,next.entry)}><strong>{next.date===today?'Today':daysBetween(today,next.date)}</strong>{next.entry.assets?.length>0&&<Photo entry={next.entry}/>}<span>{next.date!==today&&<small>{daysBetween(today,next.date)===1?'day until':'days until'}</small>}{next.title}</span></button>:<button type="button" className="ahead-date" onClick={()=>edit('trip')}><Pixel name="suitcase" size={34}/><span>Something to look forward to</span></button>}
    {!(low&&next)&&<button type="button" className="ahead-goal" onClick={()=>goal?edit('goal',goal):edit('goal',null,{goalPeriod:'five-year'})}>{goal?.assets?.length?<Photo entry={goal}/>:<Pixel name="star" size={26}/>}<span><small>{goal?.goalPeriod==='five-year'||!goal?'In five years':'A goal'}</small>{goal?.title||'What would you love to be working toward?'}{!!steps?.total&&<progress aria-label={'Completed '+steps.unit} value={steps.done} max={steps.total}/>}{!!steps?.total&&<small>{steps.done} of {steps.total} {steps.unit}</small>}</span></button>}</div>;
}
const SignMark=({id,size=22})=>{const rows=signShapes[id].split(' ');return <svg className="sign-mark" width={size} height={size} viewBox={`0 ${(rows.length-9)/2} 9 9`} shapeRendering="crispEdges" aria-hidden="true">{rows.flatMap((row,y)=>[...row].map((cell,x)=>cell==='#'&&<rect key={x+'-'+y} x={x} y={y} width="1.02" height="1.02" fill="currentColor"/>))}</svg>;};
// A few lines for someone's sign. They choose it themselves. A birthday in Settings only marks the one that goes with it.
function HoroscopeWidget() {
  const {low}=useFrame(),{profile,today,saveSettings}=useDesk(),[choosing,setChoosing]=useState(false),likely=signOf(profile?.about?.birthday),sign=profile?.sign,day=!choosing&&horoscopeFor(sign,today);
  if(low&&!sign&&!choosing)return <><p className="muted">A few lines for the day, just for fun.</p><button type="button" className="button" onClick={()=>setChoosing(true)}><Moon size={13}/>Choose your sign</button></>;
  if(!day)return <><p className="muted">{likely&&!sign?'Your birthday goes with '+signs[likely][0]+'. Which sign is yours?':'Which sign is yours?'}</p><div className="sign-choices" role="group" aria-label="Your sign">{Object.entries(signs).map(([id,[name]])=><button type="button" key={id} aria-pressed={(sign||likely)===id} onClick={()=>{saveSettings({sign:id});setChoosing(false);}}><SignMark id={id}/><span>{name}</span></button>)}</div></>;
  return <><div className="horoscope-head"><span className="sign-badge"><SignMark id={sign} size={26}/></span><span><h3>{day.name}</h3><small>{day.phase}, moon in {day.moon}. Just for fun.</small></span><TextButton onClick={()=>setChoosing(true)}>Change sign</TextButton></div><p className="horoscope-text">{day.text}{!low&&' '+day.line}</p></>;
}
function WeatherWidget() {
  const {profile,saveSettings}=useDesk(),place=profile?.news?.weatherPlace||'';
  const [weather,setWeather]=useState(null),[text,setText]=useState('');
  useEffect(()=>{let active=true;setWeather(null);if(place)api('weather?'+new URLSearchParams({place})).then(value=>{if(active)setWeather(value||{failed:true});}).catch(()=>{if(active)setWeather({failed:true});});return()=>{active=false;};},[place]);
  if(!place)return <><form className="form-inline" onSubmit={event=>{event.preventDefault();if(text.trim())saveSettings({news:{...profile?.news,weatherPlace:text.trim()}});}}><input aria-label="City for the weather" placeholder="Your city" maxLength={80} value={text} onChange={event=>setText(event.target.value)}/><button className="button" disabled={!text.trim()}>Show</button></form><p className="muted">Only the city name is sent to Open-Meteo.</p></>;
  if(!weather)return <p className="muted">Looking out of the window…</p>;
  if(weather.failed)return <Empty>The weather is unavailable right now.</Empty>;
  return <div className="weather"><strong>{degrees(weather.now,profile.temperature)}</strong><span>{weather.condition}<small>{weather.place} · {degrees(weather.low,profile.temperature)} to {degrees(weather.high,profile.temperature)}{weather.rain!==undefined&&weather.rain!==null&&' · rain '+weather.rain+'%'}</small><small>Open-Meteo</small></span></div>;
}
function VisionWidget() {
  const {records,edit}=useDesk(),cards=records.filter(entry=>entry.kind==='vision'&&!entry.data?.statement).slice(0,4);
  return <>{cards.length>0&&<div className="vision-strip">{cards.map(entry=><button type="button" key={entry.id} onClick={()=>edit('vision',entry)}><Photo entry={entry}/><span>{entry.title}</span></button>)}</div>}{!cards.length&&<Empty>Pin something you’re growing toward.</Empty>}<TextButton onClick={()=>go('future/board')}>Open the board</TextButton></>;
}
function Welcome({start,enter,example}) {
  return <Window title="welcome.txt" icon="home"><div className="window-body"><p>Plans, memories, and the person you’re becoming, on a little computer of your own.</p><div className="hello-keys"><button type="button" className="primary" onClick={start}>Make it yours <ArrowRight size={14}/></button><button type="button" className="button" onClick={enter}>Sign in</button></div><button type="button" className="text-button" onClick={example}>Look around a fictional example</button></div></Window>;
}

function Widget({id}) {
  const desk=useDesk(),{cash}=useAmounts();
  const {records,profile,progress,today,selected,setPicked,upcoming,edit,toggle,open,save,clock,focus,quickWater}=desk,phone=usePhone(),{size,full,lead,ample,desk:on}=useFrame(),some=count=>someOf(size,count);
  const icon={today:'tasks',wellness:'wellness',future:'future',journal:'journal',calendar:'calendar',companion:'wellness',habits:'habits',inbox:'tray',plan:'calendar',mood:'mood',reading:'library',memory:'photos',jar:'jar',news:'gazette',countdown:'calendar',quick:'directory',money:'wallet',goalsteps:'goals',quote:'quote',favorites:'goals',grocery:'groceries',pinned:'corkboard',projects:'projects',listening:'music',reflection:'notebook',random:'archive',rituals:'habits',horoscope:'evening',focus:'focus',weather:'weather',vision:'corkboard',morning:'morning',schedule:'calendar',evening:'evening',daymemory:'photos',shelf:'library',ahead:'goals'}[id];
  const title={today:'today.txt',wellness:'wellness.log',future:'future.folder',journal:'journal.txt',calendar:'calendar.exe',companion:'companion.room',habits:'little_habits.txt',inbox:'inbox.tmp',plan:'plan_my_day.exe',mood:'mood.log',reading:'on_the_nightstand.txt',memory:'on_this_day.jpg',jar:'memory_jar.exe',news:'morning_edition.press',countdown:'looking_forward.dat',quick:'shortcuts.lnk',money:'this_month.xls',goalsteps:'next_steps.txt',quote:'kept_words.txt',favorites:'right_now.html',grocery:'groceries.txt',pinned:'pinboard.lnk',projects:'projects.folder',listening:'turntable.exe',reflection:'dear_today.txt',random:'found_in_a_drawer.jpg',rituals:'little_rituals.log',horoscope:'stars_today.txt',focus:'focus.exe',weather:'outside.exe',vision:'someday.canvas',morning:'good_morning.txt',schedule:'today.cal',evening:'tonight.notebook',daymemory:'today.jpg',shelf:'on_repeat.html',ahead:'looking_forward.url'}[id];
  const body=content=><Window title={title} icon={icon}><div className="window-body">{content}</div></Window>;
  if(id==='today'){
    const tasks=openTasks(records,today),priorities=tasks.filter(entry=>entry.priority).slice(0,3),rest=tasks.filter(entry=>!priorities.includes(entry));
    return <Window title={title} icon={icon}><div className="window-body today-panel"><div className="widget-heading"><h3>Today’s priorities</h3><span className="button-group"><button type="button" className="square" aria-label="Add a task" title="Add a task" onClick={()=>edit('task',null,{date:today})}><Plus size={14}/></button>{lead&&size!=='compact'&&<button type="button" className="primary" onClick={()=>open('planDay')}><ClipboardList size={14}/>Plan my day</button>}</span></div>
      {lead&&on==='mine'&&<DayLine left={tasks.filter(entry=>!entry.done).length}/>}
      <PriorityList/>
      {rest.length>0&&size!=='compact'&&<Fold key={size+ample+full} open={Boolean(full||ample&&size==='expanded')} label="To-do list" note={tasks.filter(entry=>entry.done).length+'/'+tasks.length+' done'}>{rest.slice(0,5).map(entry=><TaskRow key={entry.id} entry={entry} edit={edit} toggle={toggle}/>)}<div className="action-list">{rest.length>5&&<TextButton onClick={()=>go('planner/tasks')}>View all</TextButton>}<TextButton onClick={()=>open('getStarted')}>Help me get started</TextButton></div></Fold>}</div></Window>;
  }
  if(id==='rituals')return body(<Rituals/>);
  if(id==='focus')return body(<FocusWidget/>);
  if(id==='morning')return body(<MorningPage/>);
  if(id==='schedule')return body(<ScheduleWidget/>);
  if(id==='evening')return body(<EveningPage/>);
  if(id==='daymemory')return body(<DayMemory/>);
  if(id==='shelf')return body(<ShelfWidget/>);
  if(id==='horoscope')return body(<HoroscopeWidget/>);
  if(id==='ahead')return body(<AheadWidget/>);
  if(id==='weather')return body(<WeatherWidget/>);
  if(id==='vision')return body(<VisionWidget/>);
  if(id==='wellness'){
    const water=waterOn(records,today,profile),drops=Math.max(1,Math.min(Math.ceil(profile?.waterTarget||8),10));
    const sleep=records.find(entry=>entry.kind==='sleep'&&entry.date===today&&!entry.data?.nap);
    return body(<><div className="widget-heading"><h3>Water</h3><span className="stat-label">{water.goal?water.text+' / '+water.goalText:water.text}</span></div><div className="water-drops" aria-hidden="true">{Array.from({length:drops},(_,index)=><Droplets key={index} size={19} className={index<Math.ceil(water.share*drops)?'filled':''}/>)}</div><TextButton icon={Plus} onClick={quickWater}>Log a glass</TextButton><div className="sleep-row"><Moon size={16}/><span>{sleep?`${sleep.amount} h sleep`:'Sleep'}</span><TextButton onClick={()=>edit('sleep',sleep)}> {sleep?'Edit':'Log sleep'}</TextButton></div></>);
  }
  if(id==='future'){
    const goal=farGoal(records);
    return body(<div className="future-widget"><span className="future-emblem"><Star size={20}/></span><h3>{goal?.title||'My five-year plan'}</h3>{goal&&progress(goal.id).total?<progress aria-label={'Completed '+progress(goal.id).unit} value={progress(goal.id).done} max={progress(goal.id).total}/>:<p>{profile?.ambition||'What would you love to be working toward?'}</p>}<TextButton onClick={()=>go('future')}>Open Future</TextButton></div>);
  }
  if(id==='journal'){
    const journal=records.find(entry=>entry.kind==='journal'&&entry.data?.format!=='Private letter'&&!entry.data?.archived);
    return body(<><div className="widget-heading"><h3>{journal?.title||'A moment to reflect'}</h3><TextButton icon={Plus} onClick={()=>edit('journal')}>New entry</TextButton></div>{journal?<p className="journal-preview">{journal.notes}</p>:<p className="muted">What do you want to remember about today?</p>}</>);
  }
  if(id==='calendar'){
    const onDay=calendarEntries(records,selected,selected);
    const showsUpcoming=selected===today&&!onDay.length;
    const list=showsUpcoming?upcoming:onDay,ahead=selected===today&&!showsUpcoming?onDay.findIndex(entry=>!entry.time||entry.time>=clock):0,from=Math.max(0,Math.min(ahead<0?list.length:ahead,list.length-some(2)));
    const month=<Calendar {...{today,selected,records}} onSelect={setPicked}/>;
    const agenda=<div className="agenda"><div className="widget-heading"><h3>{showsUpcoming?'Coming up':fullDate(localDate(selected),undefined,{day:'numeric',month:'long'})}</h3><button className="square" aria-label="Add event" onClick={()=>edit('event',null,{date:selected})}><Plus size={14}/></button></div>{list.slice(from,from+some(2)).map(entry=><button className="agenda-event" key={entry.id+entry.occurrence} onClick={()=>edit('event',entry)}><span>{entry.title}</span><small>{entry.occurrence===today?(entry.time||'All day'):shortDate(entry.occurrence)+(entry.time?' · '+entry.time:'')}</small></button>)}{!list.length&&<Empty>No events scheduled.</Empty>}</div>;
    // A phone shows what is next, and unfolds the month when it is wanted.
    return <Window title={title} icon={icon}>{phone||size==='compact'?<>{agenda}<div className="month-fold"><Fold label="Month">{month}</Fold></div></>:<>{month}{agenda}</>}</Window>;
  }
  if(id==='companion'){
    const mood=roomMood(profile,clock,focus);
    return <Window title={title} icon={icon}><button className="room-button" onClick={()=>open('companion')} aria-label="Open companion room"><Room profile={profile} mood={mood}/></button><div className="room-caption"><strong>{profile?.mascot||'Mochi'}</strong><span>{moods[mood]}.</span><TextButton icon={Heart} onClick={()=>dispatchEvent(new Event('everforward-talk'))}>Talk</TextButton></div></Window>;
  }
  if(id==='habits'){
    const all=records.filter(entry=>entry.kind==='habit'&&entry.state!=='archived');
    const habits=all.filter(entry=>habitPlanned(entry,today)).slice(0,some(5));
    return body(<>{habits.map(entry=><HabitRow key={entry.id} entry={entry} day={today}/>)}{!habits.length&&<Empty>{all.length?'Nothing planned today. Enjoy the space.':'Pick one habit to make time for.'}</Empty>}<HomeTrackers/><TextButton icon={Plus} onClick={()=>edit('habit')}>Add a habit</TextButton></>);
  }
  if(id==='inbox')return body(<QuickInbox/>);
  if(id==='plan')return body(<PlanWidget/>);
  if(id==='mood')return body(<MoodWidget/>);
  if(id==='news')return body(<NewsWidget/>);
  if(id==='reflection')return body(<ReflectionWidget/>);
  if(id==='random')return body(<RandomMemory/>);
  if(id==='projects'){
    const list=records.filter(entry=>entry.kind==='project'&&!entry.done&&entry.state!=='archived'),shown=list.slice(0,full?12:size==='compact'?1:2);
    return body(<>{shown.length>0&&<div className="little-folders">{shown.map(project=>{const tasks=records.filter(entry=>entry.kind==='task'&&entry.project===project.id&&entry.state!=='archived'),next=tasks.find(entry=>!entry.done);return <button key={project.id} onClick={()=>go('planner/projects')}><strong>{project.title}</strong><small>{next?'Next: '+next.title:tasks.length?'Every task is done':'No tasks yet'}</small>{!!tasks.length&&<progress aria-label={project.title+' progress'} value={tasks.filter(entry=>entry.done).length} max={tasks.length}/>}{!!tasks.length&&<small className="done-of">{tasks.filter(entry=>entry.done).length} of {tasks.length} done</small>}</button>;})}</div>}{list.length>shown.length&&<TextButton onClick={()=>go('planner/projects')}>All {list.length} projects</TextButton>}{!list.length&&<><p className="muted">A project gets its own folder here, with its next step on the front.</p><button type="button" className="button" onClick={()=>edit('project')}><Plus size={13}/>Start a project</button></>}</>);
  }
  if(id==='listening'){
    const heard=entry=>entry.data?.listens?.at(-1)?.when||'',last=lastHeard(records);
    return body(last?<div className="turntable-line"><Photo entry={last}/>{!last.assets?.length&&<Pixel name="cassette" size={62}/>}<span><strong>{last.title}</strong><small>{[last.creator,heard(last)&&'last played '+shortDate(heard(last))].filter(Boolean).join(' · ')}</small><TextButton onClick={()=>go('library/music')}>Put it on</TextButton></span></div>:<><Empty>No records on the shelf yet.</Empty><TextButton onClick={()=>go('library/music')}>Open the record room</TextButton></>);
  }
  if(id==='jar')return body(<MemoryJar small/>);
  if(id==='reading'){
    const books=records.filter(entry=>entry.kind==='book'&&entry.state==='Reading').slice(0,some(2));
    return body(<>{books.map(book=><button className="reading-line" key={book.id} onClick={()=>edit('book',book)}><Photo entry={book}/><span><strong>{book.title}</strong><small>{book.creator}</small>{!!book.data?.pages&&<progress aria-label={'Progress in '+book.title} value={book.data.page||0} max={book.data.pages}/>}</span></button>)}{!books.length&&<Empty>No book on the go.</Empty>}<TextButton onClick={()=>go('library/books')}>Open the bookshelf</TextButton></>);
  }
  if(id==='memory'){
    const found=profile?.resurfacing===false?[]:onThisDay(records,today);
    return body(found.length?found.slice(0,2).map(entry=><button className="reading-line" key={entry.id} onClick={()=>edit(entry.kind,entry)}><Photo entry={entry}/><span><strong>{entry.title}</strong><small>{plural(Number(today.slice(0,4))-Number(entry.date.slice(0,4)),'year')} ago</small></span></button>):<><Empty>Nothing saved from this day in other years yet.</Empty><TextButton icon={Plus} onClick={()=>edit('memory')}>Save something from today</TextButton></>);
  }
  if(id==='countdown'){
    const dates=comingDates(records,today).slice(0,some(4));
    return body(<>{dates.map(item=><button className="agenda-event" key={item.entry.id+item.date} onClick={()=>edit(item.entry.kind,item.entry)}><span>{item.title}</span><small>{item.date===today?'Today':plural(daysBetween(today,item.date),'day')}</small></button>)}{!dates.length&&<><Empty>Add a trip, a birthday or an event to look forward to.</Empty><TextButton icon={Plus} onClick={()=>edit('trip')}>Add a trip</TextButton></>}</>);
  }
  if(id==='money'){
    const currency=profile?.currency||'EUR';
    const month=monthSummary(records,today.slice(0,7),currency),soon=upcomingBills(records,today,7).filter(item=>!item.recorded&&item.entry.data?.type!=='Income');
    return body(<>{month.rows.length?<dl className="mini-ledger"><dt>In</dt><dd>{cash(month.income,currency)}</dd><dt>Out</dt><dd>{cash(month.expenses,currency)}</dd></dl>:<Empty>No transactions this month.</Empty>}{soon.length>0&&<p className="muted">{plural(soon.length,'payment')} in the next week</p>}<TextButton onClick={()=>go('budget')}>Open Budget</TextButton></>);
  }
  if(id==='goalsteps'){
    const steps=stepsTowardGoals(records,today).slice(0,some(3));
    return body(<>{steps.map(step=><div className="step-line" key={step.goal.id}><small>{step.goal.title}</small><button className="card-title" onClick={()=>step.task?edit('task',step.task):step.title?edit('task',null,{title:step.title,parent:(step.under||step.goal).id,date:today}):edit('goal',step.goal)}>{step.title||step.reason}</button></div>)}{!steps.length&&<><Empty>Goals you add will show their next small step here.</Empty><TextButton icon={Plus} onClick={()=>edit('goal')}>Add a goal</TextButton></>}</>);
  }
  if(id==='quote'){
    const kept=records.filter(entry=>['passage','affirmation'].includes(entry.kind));
    const chosen=kept[Number(today.replaceAll('-',''))%Math.max(1,kept.length)];
    return body(chosen?<button className="quote-button" onClick={()=>edit(chosen.kind,chosen)}><blockquote>{(chosen.kind==='passage'&&chosen.notes||chosen.title).slice(0,280)}</blockquote></button>:<><Empty>Passages and intentions you keep will take turns here.</Empty><TextButton icon={Plus} onClick={()=>edit('passage')}>Keep a passage</TextButton></>);
  }
  if(id==='pinned'){
    const pinned=records.filter(entry=>entry.pinned&&!entry.done&&entry.state!=='archived').slice(0,some(5));
    return body(<>{pinned.map(entry=><button className="agenda-event" key={entry.id} onClick={()=>edit(entry.kind,entry)}><span><PixelIcon name={kindIcon(entry.kind)} size={20}/> {entry.title}</span><small>{kinds[entry.kind][0]}</small></button>)}{!pinned.length&&<Empty>Pin any record from its “Files, tags and connections” section to keep it here.</Empty>}</>);
  }
  if(id==='favorites'){
    const current=records.filter(entry=>entry.kind==='favorite'&&!entry.data?.until).slice(0,full?12:size==='compact'?2:4),add=<button type="button" className={current.length?'text-button':'button'} onClick={()=>edit('favorite',null,{date:today})}><Plus size={13}/>Add a favorite</button>;
    return body(<>{current.length>0&&<div className="favorite-strip">{current.map(entry=><button key={entry.id} onClick={()=>edit('favorite',entry)}><Photo entry={entry}/><small>{entry.data?.topic||'Favorite'}</small><strong>{entry.title}</strong></button>)}</div>}{!current.length&&<p className="muted">What are you loving lately? A song, a place, a small obsession.</p>}<div className="action-list">{current.length>0&&<TextButton onClick={()=>go('library/favorites')}>My favorites right now</TextButton>}{add}</div></>);
  }
  const items=records.filter(entry=>entry.kind==='grocery'&&!entry.done);
  return body(<>{items.slice(0,some(5)).map(entry=><TaskRow key={entry.id} entry={entry} edit={edit} toggle={next=>save(next,true)}/>)}{!items.length&&<Empty>The list is empty.</Empty>}<TextButton onClick={()=>go('wellness/meals')}>Open meals and groceries</TextButton></>);
}

const degrees=(celsius,unit)=>Math.round(unit==='F'?celsius*9/5+32:celsius)+'°';
const nameFor={...widgetNames,welcome:'Welcome'};
function Note({phone}) {
  const {profile,clock,today,upcoming}=useDesk(),[line,setLine]=useState('');
  useEffect(()=>{if(!profile||!mayNote())return;let end;const begin=setTimeout(()=>{if(document.querySelector('dialog[open],.companion-window'))return;quietNotes();setLine(littleNote({profile,clock,today,upcoming}));end=setTimeout(()=>setLine(''),16000);},2500);return()=>{clearTimeout(begin);clearTimeout(end);};},[Boolean(profile)]);
  return line?<p className={'friend-note'+(phone?' on-phone':'')} role="status"><span>{line}</span><button type="button" aria-label="Thanks. Put the note away" onClick={()=>setLine('')}><X size={12}/></button></p>:null;
}
const device=(key,value)=>{try{if(value===undefined)return localStorage.getItem(key)||'';if(value)localStorage.setItem(key,value);else localStorage.removeItem(key);}catch{/* Storage may be turned off. */}return '';};
// On a phone the desktops open from the title at the top, like the pages of every other section.
const Pocketed=({into,children})=>into?createPortal(children,into):into===null?null:<div className="desktop-tools">{children}</div>;
export function Dashboard({date,time,away,guest,start,enter,example,setSpot,menuSpot,ownPicture}) {
  const {profile,saveSettings,open,clock,today,say}=useDesk(),{mode,look}=useLayout(),phone=usePhone();
  const [picked,setPicked]=useState(()=>device('everforward-home')||'mine'),[auto,setAutoState]=useState(()=>device('everforward-home-auto')==='on'),[hand,setHand]=useState(()=>device('everforward-home-hand'));
  const [custom,setCustom]=useState(''),[editing,setEditing]=useState(false),[tidied,setTidied]=useState(0),[folds,setFolds]=useState({}),[loose,setLoose]=useState({}),[width,setWidth]=useState(phone?0:1000),box=useRef();
  useLayoutEffect(()=>{const measure=()=>setWidth(box.current.clientWidth);measure();const watch=new ResizeObserver(measure);watch.observe(box.current);return()=>watch.disconnect();},[mode]);
  const roomy=!phone&&width>=640,desktops=desktopsOf(profile),byHour=auto&&hand!==today&&!guest;
  // A desktop someone opened themselves stays open. The hour only chooses when it was asked to.
  const desk=!guest&&(byHour&&desktops.find(item=>item.key===deskForHour(clock,today))||desktops.find(item=>item.key===picked))||desktops[0],key=desk.key,mine=key==='mine';
  const show=next=>{setPicked(next);device('everforward-home',next);if(auto){setHand(today);device('everforward-home-hand',today);}setTidied(0);};
  const setAuto=on=>{setAutoState(on);device('everforward-home-auto',on?'on':'');setHand('');device('everforward-home-hand','');};
  const focused=mode==='focus',calm=untouchedDesktop(profile?.desktopWidgets,profile?.widgetSizes),base=calm?calmDesktop:profile?.desktopWidgets||calmDesktop,quick=base.includes('quick');
  const ids=focused?['today']:guest?['welcome','today','calendar']:[...(quick?['quick']:[]),...(mine?base:profile?.viewWidgets?.[key]||firstWindows(key)).filter(id=>id!=='quick'&&nameFor[id])],windows=ids.filter(id=>id!=='quick');
  const sizes=deskSizes(key,mine&&!calm&&profile?.widgetSizes||{}),spots=(guest?loose:profile?.desk||{})[key]||{},sizeIn=id=>sizeOf(id,spots[id],sizes),wide=id=>sizeIn(id)==='expanded';
  const restart=()=>{if(profile&&!('launcher' in profile))say('EVERFORWARD.exe was updated. Stop it and start it again on your computer, so the desktop is remembered.');};
  const listed=next=>mine?{desktopWidgets:[...(quick?['quick']:[]),...next]}:{viewWidgets:{...profile?.viewWidgets,[key]:next}};
  const change=({ids:next,sizes:chosen,quick:strip})=>{
    if(strip!==undefined)saveSettings({desktopWidgets:strip?['quick',...base.filter(id=>id!=='quick')]:base.filter(id=>id!=='quick')});
    else saveSettings({...(next&&listed(next.filter(id=>id!=='quick'))),...(chosen&&{desk:{...profile?.desk,[key]:{...spots,...Object.fromEntries(Object.entries(chosen).map(([id,size])=>[id,{...spots[id],w:0,h:0,size}]))}}})});
    restart();
  };
  const keep=next=>{if(guest){setLoose({...loose,[key]:next});return;}saveSettings({desk:{...profile.desk,[key]:next}});restart();};
  // Tidying up forgets where the windows were moved, and keeps how large they are and which ones are minimized.
  const tidy=()=>{const was=spots;keep(Object.fromEntries(Object.entries(was).filter(([,spot])=>spot.size||spot.min).map(([id,{size,min}])=>[id,{x:0,y:0,w:0,h:0,min,placed:false,...(size&&{size})}])));setTidied(now=>now+1);};
  const back=(words,...fields)=>{const before=Object.fromEntries(fields.map(field=>[field,profile?.[field]]));say(words,()=>{saveSettings(before);setTidied(now=>now+1);});};
  const reset=()=>{const {[key]:_,...rest}=profile?.viewWidgets||{},{[key]:__,...places}=profile?.desk||{};back(desk.name+' is back to how it began.','viewWidgets','desk','desktopWidgets','widgetSizes');saveSettings(mine?{desktopWidgets:quick?calmDesktop:calmDesktop.slice(1),widgetSizes:{},desk:places}:{viewWidgets:rest,desk:places});setTidied(now=>now+1);};
  const make=()=>{const id='my-'+Math.random().toString(36).slice(2,8),named=desktops.filter(item=>item.own).length+1;saveSettings({desktops:[...profile?.desktops||[],{id,name:'Desktop '+named}],viewWidgets:{...profile?.viewWidgets,[id]:windows},...(profile?.deskLooks?.[key]&&{deskLooks:{...profile.deskLooks,[id]:profile.deskLooks[key]}}),desk:{...profile?.desk,[id]:Object.fromEntries(windows.map(id=>[id,{x:0,y:0,w:0,h:0,min:false,placed:false,...spots[id],size:sizeIn(id)}]))}});show(id);};
  const drop=item=>{const without=field=>{const {[item.key]:_,...rest}=profile?.[field]||{};return rest;};back(item.name+' was deleted. Its records are all still here.','desktops','viewWidgets','desk','deskNames','deskLooks');saveSettings({desktops:profile.desktops.filter(other=>other.id!==item.key),viewWidgets:without('viewWidgets'),desk:without('desk'),deskNames:without('deskNames'),deskLooks:without('deskLooks')});if(key===item.key)show('mine');};
  const wear=layout=>{if(!layout)return;saveSettings({...listed(layout.widgets.filter(id=>id!=='quick')),desk:{...profile?.desk,[key]:{...Object.fromEntries(layout.widgets.filter(id=>layout.sizes?.[id]).map(id=>[id,{size:sizeOf(id,null,layout.sizes)}])),...layout.spots}},...(mine&&{widgetSizes:{}})});setTidied(now=>now+1);};
  const putAway=id=>{if(id==='welcome'||guest){start();return;}const before=windows;change({ids:before.filter(item=>item!==id)});say(widgetNames[id]+' put away.',()=>saveSettings(listed(before)));};
  const render=id=>id==='welcome'?<Welcome {...{start,enter,example}}/>:<Widget id={id}/>;
  const folded=id=>id in folds?folds[id]:panelKept('home '+id)==='folded',fold=(id,next)=>{setFolds({...folds,[id]:next});keepPanel('home '+id,!next);};
  if(focused)return <div ref={box}><Panels {...{ids,names:nameFor,render,folded,fold,wide}}/></div>;
  const personal=guest?'A place that’s only yours.':profile?.chapter,bar=(quick||guest)&&<QuickAdd/>;
  const launcher=guest?'bar':profile?.launcher||'bar',icons=launcher==='icons'&&roomy,launch=launcher!=='hidden'&&<QuickLaunch bare={icons} arrange={()=>setCustom('shortcuts')}/>;
  // The names stand side by side when they fit beside the greeting. Otherwise they wait in the menu, which says which one is open.
  const tabs=!guest&&roomy&&width>=430+desktops.reduce((sum,item)=>sum+item.name.length*7+24,0),pick=item=><button type="button" key={item.key} aria-pressed={item.key===key} onClick={()=>show(item.key)}>{item.name}</button>;
  // A desktop may have a wallpaper and a light of its own. Otherwise it shares the one the others have.
  const dress=!guest&&profile?.deskLooks?.[key]||{},scene=dress.scenery||(ownPicture?'mine':profile?.scenery||'countryside'),fixed=['day','dusk','night'].includes(scene)&&scene,picture=scene==='mine'&&profile?.wallpaper;
  const sky=dress.light&&dress.light!=='hour'?dress.light:fixed||(!dress.light&&key==='evening'&&profile?.eveningLight!==false&&skyAt(clock)==='day'?'dusk':skyAt(clock)),lit=dress.light&&dress.light!=='hour'||fixed||scene==='countryside'?sky:'day';
  const alone=windows.includes('companion')&&!profile?.companionBoth;
  return <>
    {look!=='os'&&mode==='room'&&(!ownPicture||dress.scenery||dress.light)&&<div className="home-view" aria-hidden="true" data-scenery={scene} data-sky={sky} data-light={lit} style={picture?{backgroundImage:`url("${fileUrl(picture)}")`}:undefined}><i className="dusk"/><i className="night"/></div>}
    <header className="home-heading"><div className="nameplate"><h1>{greetingFor(profile?.name,clock)}</h1><p><span className="date-stamp">{date} · {time}</span>{personal&&!away&&width>1300&&<span className="intention">{personal}</span>}{away&&<button type="button" className="text-button" onClick={()=>open('reset')}>It’s good to see you. Start fresh from today<ArrowRight size={13}/></button>}</p></div>{phone&&<div className="friend-spot" ref={setSpot}/>}
      {phone&&bar}
      {editing&&roomy?<div className="edit-keys" role="toolbar" aria-label={'Editing '+desk.name}><strong>Editing {desk.name}</strong><button type="button" className="button" onClick={()=>setCustom('widgets')}><Plus size={14}/>Widget library</button><button type="button" className="button" onClick={tidy}><LayoutDashboard size={14}/>Tidy up</button><button type="button" className="button" onClick={reset}>Reset</button><button type="button" className="primary" onClick={()=>setEditing(false)}><Check size={14}/>Done</button></div>
      :<>{tabs&&<div className="desk-tabs" role="group" aria-label="Desktops">{desktops.map(pick)}</div>}
      {!guest&&<Pocketed into={phone&&menuSpot}><Drop className="desktop-menu" bare={phone} name={tabs?'Customize this desktop':'Choose a desktop'} icon={phone?undefined:LayoutDashboard} label={phone?<span><small>EVERFORWARD.exe</small><strong>{desk.name}</strong></span>:tabs?'Customize':desk.name}>{!tabs&&<><span className="sheet-title">Desktops</span><span className="view-keys" role="group" aria-label="Desktops">{desktops.map(pick)}</span><span className="menu-rule"/></>}
        {roomy&&<button type="button" onClick={()=>setEditing(true)}><Settings size={14}/>Edit this desktop</button>}<button type="button" onClick={()=>setCustom('widgets')}><Plus size={14}/>Widget library</button><button type="button" onClick={()=>setCustom('shortcuts')}><Pin size={14}/>Shortcuts</button><button type="button" onClick={()=>setCustom('wallpaper')}><Star size={14}/>Wallpaper</button><button type="button" onClick={()=>setCustom('desktops')}><LayoutDashboard size={14}/>Desktops and names</button></Drop></Pocketed>}</>}</header>
    {!phone&&(launch||bar)&&<div className="desk-bar">{launch}{bar}</div>}
    {phone&&<Note phone/>}
    <div className={'desk-space'+(alone?' with-company':'')} ref={box}>{roomy?<Surface key={key+guest} {...{desk:key,lead:leadOf(key,windows,wide),ids:windows,names:nameFor,render,sizes,saved:spots,keep,away:putAway,tidied,editing:editing&&!guest,icons:icons?shortcutsOf(profile,worlds):[],drawIcon:item=><Shortcut item={item}/>,keepIcons:shortcuts=>{saveSettings({shortcuts});restart();},note:<Note/>}}/>:<Panels {...{desk:key,lead:leadOf(key,windows,wide),ids:windows,names:nameFor,render,folded,fold,wide}}/>}</div>
    {phone&&launch&&<div className="desk-bar">{launch}</div>}
    {custom&&<Customize {...{start:custom,close:()=>setCustom(''),desk,desktops,ids,sizes:sizeIn,change,render,show,reset,tidy,auto,setAuto,make,drop,wear}}/>}
  </>;
}
