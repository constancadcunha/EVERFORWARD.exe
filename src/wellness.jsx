import React,{ useState } from 'react';
import { ArrowRight,Check,Play,Plus,Settings } from './glyphs.js';
import { Friend,Pixel,PixelIcon } from './pixels';
import { useTab,FormEnd } from './components';
import { WellnessRoom } from './rooms';
import { useDesk } from './desk';
import { habitPlanned } from './engine';
import { Page,PopUp } from './page';
import { MoodFace,moodName } from './nightstand';
import { HabitRow,Habits } from './habits';
import { Vessel,Water } from './water';
import { Sleep } from './sleep';
import { Mood } from './mood';
import { Movement } from './movement';
import { Meals } from './meals';
import { Cycle } from './cycle';
import { HealthNotebook } from './health-notebook';
import { Screens } from './screens';
import { Calm } from './calm';
import { Challenges } from './challenges';
import { TrackerObject,TrackerSpot,Trackers } from './trackers';
import { appsOf } from './worlds';
import { Insights } from './noticed';
import { meanMood } from './pages';
import { choicesOf,hoursText,isPaused,nextSteps,nightOn,restWords,servingOf,todayParts,trackerPlanned,usualToday,waterEntry,waterOn } from './wellbeing';
import { DayBar,of,open } from './wellkit';

/* Today is one sheet with a small place for each thing. Each place does its one thing here, and its name opens the page
   behind it, so the same record is never written in two ways. */
const Spot=({id,name,to,children,picture})=><section className="day-spot" data-part={id} aria-label={name}>{picture&&<span className="spot-picture">{picture}</span>}<div><h3><a href={'#wellness/'+(to||id)}>{name}</a></h3>{children}</div></section>;
function MoodSpot({day}) {
  const {records,today,clock,profile,save,edit}=useDesk(),list=of(records,'checkin').filter(entry=>entry.date===day&&entry.rating),[busy,setBusy]=useState(false);
  const say=async rating=>{if(!profile){edit('checkin');return;}setBusy(true);await save({kind:'checkin',title:'Mood check-in',date:day,rating,data:day===today?{at:clock}:{}},true);setBusy(false);};
  return <Spot id="mood" name="How I feel" picture={list.length?<MoodFace value={meanMood(list)} size={56}/>:undefined}>{list.length?<p><strong>{moodName(meanMood(list))}</strong><button type="button" className="inline-link" onClick={()=>open('mood')}>Say more</button></p>:<div className="face-row small" role="group" aria-label="How you are">{[1,2,3,4,5].map(value=><button type="button" key={value} disabled={busy} aria-label={moodName(value)} title={moodName(value)} onClick={()=>say(value)}><MoodFace value={value} size={34} quiet/></button>)}</div>}</Spot>;
}
function WaterSpot({day}) {
  const {records,today,clock,profile,save,edit}=useDesk(),water=waterOn(records,day,profile),drink=()=>profile?save(waterEntry(servingOf(profile),day,profile,day===today?clock:''),true):edit('water');
  return <Spot id="water" name="Water" picture={<button type="button" className="glass-button" aria-label={'Drink a glass. '+water.text+(water.goal?' of '+water.goalText:'')+(day===today?' today':' that day')} onClick={drink}><Vessel kind={profile?.waterVessel} tint={profile?.waterTint} share={water.share} size={profile?.waterVessel&&profile.waterVessel!=='glass'?.62:.8}/></button>}><p><strong>{water.text}</strong>{water.goal>0&&<small>of {water.goalText}</small>}</p><button type="button" className="text-button" onClick={drink}>Add a glass<Plus size={14}/></button></Spot>;
}
function SleepSpot({day}) {
  const {records,today}=useDesk(),night=nightOn(records,day);
  return <Spot id="sleep" name={day===today?'Last night':'The night before'} picture={<Pixel name="moon" size={44}/>}>{night?<p><strong>{hoursText(night.amount)}</strong>{night.data?.quality>0&&<small>{restWords[night.data.quality-1]}</small>}</p>:<p className="muted">Not written down.</p>}<button type="button" className="text-button" onClick={()=>open('sleep')}>{night?'See the night':'Log the night'}<ArrowRight size={14}/></button></Spot>;
}
function HabitSpot({day,list,id,name,most=4}) {
  const {records,edit}=useDesk();
  return <Spot id={id} to="habits" name={name}>{list.length?<>{list.slice(0,most).map(entry=><HabitRow key={entry.id} entry={entry} day={day}/>)}{list.length>most&&<button type="button" className="text-button" onClick={()=>open('habits')}>{list.length-most} more<ArrowRight size={14}/></button>}</>:<><p className="muted">{of(records,'habit').length?'Nothing planned for this day.':'No habits yet, and that is fine.'}</p>{!of(records,'habit').length&&<button type="button" className="text-button" onClick={()=>edit('habit')}>Begin with one<Plus size={14}/></button>}</>}</Spot>;
}
function MoveSpot({day}) {
  const {records,today,save}=useDesk(),list=of(records,'workout').filter(entry=>entry.date===day),next=list.find(entry=>!entry.done);
  return <Spot id="movement" name="Movement">{list.slice(0,3).map(entry=><p key={entry.id} className="spot-line" data-done={entry.done||undefined}><strong>{entry.title}</strong><small>{entry.done?entry.data?.restDay?'rested':entry.amount?entry.amount+' min':'done':'planned'}</small></p>)}{!list.length&&<p className="muted">Nothing planned. Rest counts too.</p>}{next&&next.data?.restDay?<button type="button" className="text-button" onClick={()=>save({...next,done:true,state:'Completed'},true)}>I rested<Check size={14}/></button>:<button type="button" className="text-button" onClick={()=>open(next&&day===today?'movement/start':'movement')}>{next&&day===today?<>Start<Play size={14}/></>:<>Open movement<ArrowRight size={14}/></>}</button>}</Spot>;
}
function MealSpot({day}) {
  const {records,today,save}=useDesk(),order=['Breakfast','Lunch','Dinner','Snack'],typeOf=entry=>entry.data?.type||entry.category||'Dinner',list=of(records,'meal').filter(entry=>entry.date===day).sort((a,b)=>order.indexOf(typeOf(a))-order.indexOf(typeOf(b)));
  return <Spot id="meals" name="Meals">{list.slice(0,4).map(entry=><p key={entry.id} className="spot-line" data-done={entry.done||undefined}><strong>{entry.title}</strong><small>{typeOf(entry).toLowerCase()}{entry.done?', had it':''}</small>{!entry.done&&day<=today&&<button type="button" className="inline-link" aria-label={'I had '+entry.title} onClick={()=>save({...entry,done:true,state:'Completed'},true)}>Had it</button>}</p>)}{!list.length&&<p className="muted">Nothing planned yet.</p>}<button type="button" className="text-button" onClick={()=>open('meals')}>{list.length?'Open meals':'Plan something'}<ArrowRight size={14}/></button></Spot>;
}
function Choices({close}) {
  const {profile,saveSettings}=useDesk(),choices=choicesOf(profile),[shown,setShown]=useState(choices.today),[next,setNext]=useState(choices.next),[busy,setBusy]=useState(false);
  const flip=id=>setShown(shown.includes(id)?shown.filter(item=>item!==id):Object.keys(todayParts).filter(item=>item===id||shown.includes(item)));
  return <PopUp file="today.ini" title="What Today shows" close={close}><form className="form" onSubmit={async event=>{event.preventDefault();setBusy(true);const saved=await saveSettings({wellness:{...choices,today:shown,next}},'Today is set.');setBusy(false);if(saved)close();}}><p>Hiding something here keeps its page and everything in it.</p><fieldset className="check-list"><legend>On the page</legend>{Object.entries(todayParts).map(([id,name])=><label className="inline" key={id}><input type="checkbox" checked={shown.includes(id)} onChange={()=>flip(id)}/>{name}</label>)}</fieldset>
    <label className="inline"><input type="checkbox" checked={next} onChange={event=>setNext(event.target.checked)}/>{profile.mascot||'My companion'} may suggest one next step</label><p className="muted">Its words are written in advance and chosen from what is still open on this page. It never reads your period calendar or health notebook.</p><FormEnd><button className="primary" disabled={busy}>Save</button></FormEnd></form></PopUp>;
}
function NextStep({day,low}) {
  const {records,profile,quickWater}=useDesk(),[at,setAt]=useState(0),[gone,setGone]=useState(false),steps=nextSteps(records,day,profile,{low}),step=steps[at%steps.length];
  if(gone||!step)return null;
  return <aside className="next-step"><Friend kind={profile?.mascotKind} wears={profile?.mascotWears} mood="tea" size={54}/><p>{step.text}</p><div className="button-group"><button type="button" className="button" onClick={()=>step.id==='water'?quickWater():open(step.go.replace('wellness/',''))}>{step.action}</button>{steps.length>1&&<button type="button" className="text-button" onClick={()=>setAt(at+1)}>Something else</button>}<button type="button" className="text-button" onClick={()=>setGone(true)}>Not now</button></div></aside>;
}
function Today() {
  const {records,today,profile,edit,saveSettings}=useDesk(),[day,setDay]=useState(today),[sheet,setSheet]=useState(false),choices=choicesOf(profile),low=day===today&&choices.low===today;
  // A low day shows four things and nothing that is still open. Everything else waits, and comes back the next morning by itself.
  const shown=low?['mood','water','meals','sleep']:profile?choices.today:usualToday,habits=of(records,'habit').filter(entry=>entry.state!=='archived'&&!isPaused(entry,day)&&habitPlanned(entry,day)),routine=name=>habits.filter(entry=>entry.data?.routine===name),trackers=of(records,'collection').filter(entry=>entry.state!=='archived'&&entry.data?.onToday&&trackerPlanned(entry,day));
  const put={mood:()=><MoodSpot key="mood" day={day}/>,water:()=><WaterSpot key="water" day={day}/>,sleep:()=><SleepSpot key="sleep" day={day}/>,habits:()=><HabitSpot key="habits" id="habits" name="Habits" day={day} list={shown.includes('routines')?habits.filter(entry=>!['Morning','Evening'].includes(entry.data?.routine)):habits}/>,movement:()=><MoveSpot key="movement" day={day}/>,meals:()=><MealSpot key="meals" day={day}/>,
    routines:()=>['Morning','Evening'].filter(name=>routine(name).length).map(name=><HabitSpot key={name} id={name.toLowerCase()} name={name+' routine'} day={day} list={routine(name)}/>),trackers:()=>trackers.map(entry=><TrackerSpot key={entry.id} tracker={entry} day={day}/>)};
  return <Page file="today_and_you.log" className="wellness-today" bar={<><DayBar day={day} setDay={setDay}/><div className="bar-group bar-end">{day===today&&<button type="button" className="button" aria-pressed={low} title="Show only the essentials until tomorrow" onClick={()=>profile?saveSettings({wellness:{...choices,low:low?'':today}},low?'Everything is back.':'Only the essentials until tomorrow.'):edit('checkin')}>Low-energy day</button>}<button type="button" className="button" title="Choose what is shown" onClick={()=>profile?setSheet(true):edit('habit')}><Settings size={14}/><span>Options</span></button></div></>}>
    {low&&<aside className="low-note" role="status"><PixelIcon name="tea" size={48}/><p><strong>Low-energy day is on.</strong> Only mood, water, meals and sleep are shown. Habits, routines, movement and your own trackers are kept as they are, and come back tomorrow.</p><button type="button" className="button" onClick={()=>saveSettings({wellness:{...choices,low:''}},'Everything is back.')}>Show everything</button></aside>}<div className="day-spots" data-count={shown.length}>{shown.map(id=>put[id]?.())}</div>{!shown.length&&<p className="muted">You’ve put everything away. Options brings it back.</p>}{choices.next&&day===today&&<NextStep {...{day,low}}/>}{sheet&&<Choices close={()=>setSheet(false)}/>}</Page>;
}
/* Every tracker in one folder, as small programs, in the groups they are filed in. */
function Directory() {
  const {records,today,open:openDialog,profile,edit}=useDesk(),mine=of(records,'collection').filter(entry=>entry.state!=='archived'),entries=of(records,'collectionEntry'),make=()=>profile?openDialog('tracker'):edit('collection');
  return <Page file="trackers.folder" className="directory-page"><div className="app-groups">{appsOf('wellness').map(([name,list])=><section key={name}><h3>{name}</h3><ul className="app-icons">{list.map(({id,name:title,href,icon})=><li key={id}><a href={href}><PixelIcon name={icon} size={48}/><span>{title}</span></a></li>)}
    {name==='Made by you'&&<>{mine.map(entry=><li key={entry.id}><a href={'#wellness/trackers/'+entry.id}>{entry.data?.private?<span className="tracker-picture"><PixelIcon name="lock" size={32}/></span>:<TrackerObject tracker={entry} entries={entries} today={today} size={48}/>}<span>{entry.title}</span></a></li>)}<li><button type="button" onClick={make}><span className="app-new"><Plus size={20}/></span><span>New tracker</span></button></li></>}</ul></section>)}</div></Page>;
}
export function Wellness() {
  const [tab,setTab]=useTab('wellness');
  const Room={room:WellnessRoom,today:Today,all:Directory,habits:Habits,water:Water,sleep:Sleep,mood:Mood,movement:Movement,meals:Meals,cycle:Cycle,body:HealthNotebook,screens:Screens,calm:Calm,challenges:Challenges,trackers:Trackers,insights:Insights}[tab]||Today;
  return <div className="workbench"><Room go={setTab}/></div>;
}
