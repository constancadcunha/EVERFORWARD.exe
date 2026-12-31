import React,{ useMemo,useState } from 'react';
import { CalendarDays,ChevronLeft,ChevronRight,Heart,Mail,MailOpen,NotebookPen,Plus,Sparkles,Star } from 'lucide-react';
import { fullDate,localDate,plural,shortDate } from './model';
import { Empty,RecordList,Tabs,TextButton,Window,useTab,Waiting } from './components';
import { JournalRoom } from './rooms';
import { Extras,Name,Pile,Slip } from './slips';
import { useDesk } from './desk';
import { addMonths,daysIn,monthEnd } from './dates';
import { reviewTypes } from './catalogue';
import { DayGrid } from './charts';
import { Attachments } from './fields';
import { Pixel } from './pixels';
import { Notebook } from './notebook';

const of=(records,kind)=>records.filter(entry=>entry.kind===kind);
function CalendarView() {
  const {records,today,edit}=useDesk();
  const [month,setMonth]=useState(today.slice(0,7)+'-01');
  const [year,setYear]=useState(Number(today.slice(0,4)));
  const [day,setDay]=useState(today);
  const kinds=['journal','reflection','intention','checkin'];
  const byDay=useMemo(()=>{const map=new Map();for(const entry of records)if(kinds.includes(entry.kind)&&entry.date)map.set(entry.date,[...map.get(entry.date)||[],entry]);return map;},[records]);
  const mood=key=>{const checks=(byDay.get(key)||[]).filter(entry=>entry.kind==='checkin');return checks.length?Math.round(checks.reduce((sum,entry)=>sum+entry.rating,0)/checks.length):null;};
  const days=[...daysIn(month,monthEnd(month))];
  return <><div className="two-windows"><Window title="journal_calendar.exe" icon={CalendarDays}><div className="window-body"><div className="widget-heading"><button className="square" aria-label="Previous month" onClick={()=>setMonth(addMonths(month,-1))}><ChevronLeft size={14}/></button><button className="square" aria-label="Next month" onClick={()=>setMonth(addMonths(month,1))}><ChevronRight size={14}/></button></div><DayGrid month title={fullDate(localDate(month),undefined,{month:'long',year:'numeric'})} days={days} levelOf={key=>{const count=(byDay.get(key)||[]).filter(entry=>entry.kind!=='checkin').length;return count?Math.min(4,count+1):null;}} describe={key=>shortDate(key)+' · '+plural((byDay.get(key)||[]).length,'entry','entries')} onPick={setDay} legend="Choose a day to read it."/></div></Window>
    <Window title={day+'.txt'} icon={NotebookPen}><div className="window-body"><RecordList entries={byDay.get(day)||[]} empty="Nothing written on this day."/><TextButton icon={Plus} onClick={()=>edit('journal',null,{date:day})}>Write for this day</TextButton></div></Window></div>
    <Window title="year_in_pixels.png" icon={Heart}><div className="window-body"><div className="widget-heading"><h3>A year in pixels</h3><div className="button-group"><button className="square" aria-label="Previous year" onClick={()=>setYear(year-1)}><ChevronLeft size={14}/></button><strong>{year}</strong><button className="square" aria-label="Next year" onClick={()=>setYear(year+1)}><ChevronRight size={14}/></button></div></div><div className="mood-pixels"><DayGrid title="Mood from your check-ins" days={[...daysIn(year+'-01-01',year+'-12-31')]} levelOf={mood} describe={key=>shortDate(key)+(mood(key)?' · mood '+mood(key)+' of 5':' · no check-in')} onPick={setDay} legend="Darker squares are brighter days. Empty squares simply have no check-in."/></div></div></Window></>;
}
function Letters() {
  const {records,today,edit,save}=useDesk();
  const [open,setOpen]=useState('');
  const letters=of(records,'letter').sort((a,b)=>a.data.opens.localeCompare(b.data.opens));
  return <Window title="letters_to_the_future.box" icon={Mail} collapsible={false}><div className="window-body"><div className="widget-heading"><h3>Letters and time capsules</h3><div className="button-group"><button className="button" onClick={()=>edit('letter',null,{title:'Time capsule '+today.slice(0,4),date:today,data:{type:'Annual time capsule',opens:(Number(today.slice(0,4))+1)+today.slice(4).replace('02-29','02-28')}})}>Annual capsule</button><button className="primary" onClick={()=>edit('letter',null,{date:today,data:{type:'Letter to future me'}})}><Plus size={15}/>Write a letter</button></div></div>
    <p className="muted">A sealed letter stays closed until its date. The seal is a promise to yourself, so you can still export or delete it.</p>
    <div className="letter-shelf">{letters.map(entry=>{const ready=entry.data.opens<=today,opened=entry.data.opened;return <article key={entry.id} className={ready?'ready':''}><button disabled={!ready} onClick={async()=>{setOpen(open===entry.id?'':entry.id);if(!opened)await save({...entry,data:{...entry.data,opened:today}},true,true);}}><Pixel name="envelope" size={72}/><strong>{ready||opened?entry.title:'Sealed letter'}</strong><small>{opened?'Opened '+shortDate(opened):ready?'Ready to open':'Opens '+shortDate(entry.data.opens)}</small></button></article>;})}</div>
    {letters.filter(entry=>entry.id===open).map(entry=><article className="opened-letter" key={entry.id}><MailOpen size={18}/><small>Written {shortDate(entry.date||entry.created?.slice(0,10))}</small><h3>{entry.title}</h3><p style={{whiteSpace:'pre-wrap'}}>{entry.notes}</p><Attachments ids={entry.assets}/><div className="action-list"><TextButton onClick={()=>edit('journal',null,{title:'Reply to “'+entry.title+'”',date:today,links:[entry.id]})}>Write back</TextButton><TextButton onClick={()=>edit('letter',entry)}>Edit or delete</TextButton></div></article>)}
    {!letters.length&&<Waiting as="letters">What would you like to tell yourself a year from now?</Waiting>}</div></Window>;
}
function Reflections() {
  const {records,today,edit,profile}=useDesk();
  const list=of(records,'reflection').sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const birthday=profile?.about?.birthday?.slice(5)===today.slice(5);
  return <Window title="reflections.folder" icon={Sparkles} collapsible={false}><div className="window-body">{birthday&&<div className="next-action"><h3>Happy birthday.</h3><TextButton onClick={()=>edit('reflection',null,{title:'Birthday reflection '+today.slice(0,4),date:today,data:{type:'Birthday reflection'}})}>Write a birthday reflection</TextButton></div>}<h3>Look back</h3><TextButton onClick={()=>{location.hash='stats';}}>Open this week’s review, beside your records</TextButton><div className="tag-list">{reviewTypes.map(type=><button className="button" key={type} onClick={()=>edit('reflection',null,{title:type+' · '+shortDate(today),date:today,data:{type}})}>{type}</button>)}</div><Pile entries={list} as="pages">{entry=><Slip key={entry.id} entry={entry} as="page"><small className="slip-label">{[entry.data?.type,entry.date&&shortDate(entry.date)].filter(Boolean).join(' · ')}</small><Name entry={entry}/><Extras entry={entry}/><dl>{[['proud','Proud of'],['difficult','Difficult'],['learned','Learned'],['attention','Needs attention']].map(([id,label])=>entry.data?.[id]&&<React.Fragment key={id}><dt>{label}</dt><dd>{entry.data[id].slice(0,300)}</dd></React.Fragment>)}</dl></Slip>}</Pile>{!list.length&&<Waiting as="spread">Reflections are prompts, not homework. Answer one question or none.</Waiting>}</div></Window>;
}
function Intentions() {
  const {records,today,edit,save}=useDesk();
  const notes=of(records,'affirmation'),collections=[...new Set(notes.map(entry=>entry.data?.collection).filter(Boolean))].sort();
  const [collection,setCollection]=useState('');
  const evidence=of(records,'evidence');
  const visible=notes.filter(entry=>!collection||entry.data?.collection===collection);
  return <><Window title="intentions.folder" icon={Sparkles} collapsible={false}><div className="window-body"><div className="widget-heading"><h3>Intentions</h3><button className="primary" onClick={()=>edit('intention',null,{date:today})}><Plus size={15}/>Intention for today</button></div><RecordList entries={of(records,'intention')} limit={6} empty="How would you like to move through today?"/></div></Window>
    <Window title="becoming.notes" icon={Heart}><div className="window-body"><div className="toolbar-fields">{['Affirmation','Gratitude','Future-self script','Visualization','Reframe','Personal intention'].map(type=><button className="button" key={type} onClick={()=>edit('affirmation',null,{date:today,data:{type,collection:collection||undefined}})}>+ {type}</button>)}{!!collections.length&&<label>Collection<select value={collection} onChange={event=>setCollection(event.target.value)}><option value="">All</option>{collections.map(name=><option key={name}>{name}</option>)}</select></label>}</div>
      <p className="muted">Picturing something can help you notice what you want. The next step you attach is what moves it.</p>
      <div className="note-wall">{visible.map(entry=><article key={entry.id}><button className="card-title" onClick={()=>edit('affirmation',entry)}>{entry.title}</button>{entry.data?.oldThought&&<p className="muted">Instead of: {entry.data.oldThought}</p>}{entry.notes&&<p>{entry.notes.slice(0,220)}</p>}<small>{entry.data?.type}</small>{entry.data?.step?<TextButton onClick={()=>save({kind:'task',title:entry.data.step,parent:entry.data.goal||'',date:today,state:'planned'},true)}>Do today: {entry.data.step}</TextButton>:<TextButton onClick={()=>edit('affirmation',entry)}>Add a practical step</TextButton>}</article>)}</div>{!visible.length&&<Empty>Words you want near you.</Empty>}</div></Window>
    <Window title="evidence.log" icon={Star}><div className="window-body"><div className="widget-heading"><h3>Evidence of progress</h3><TextButton icon={Plus} onClick={()=>edit('evidence',null,{date:today})}>Something that happened</TextButton></div><RecordList entries={evidence} empty="Real moments that show you’re getting closer."/></div></Window></>;
}
export function Journal() {
  const [tab,setTab]=useTab('journal');
  const Room={room:JournalRoom,entries:Notebook,calendar:CalendarView,letters:Letters,reflections:Reflections,intentions:Intentions}[tab];
  return <div className="workbench"><Room go={setTab}/></div>;
}
