import React,{ useRef,useState } from 'react';
import { ChevronLeft,ChevronRight,Heart,Image,Plus } from 'lucide-react';
import { fileUrl,plural,shortDate } from './model';
import { Empty,TaskRow,TextButton } from './components';
import { useDesk } from './desk';
import { goalProgress,stepsTowardGoals } from './engine';
import { Scribble } from './agenda';
import { Pixel } from './pixels';

const of=(records,...kinds)=>records.filter(entry=>kinds.includes(entry.kind));
const yearOf=entry=>entry.year||Number((entry.date||entry.data?.due||entry.data?.until||'').slice(0,4))||null;
export const chapterBoard=year=>'The year '+year;
const seasons=[['Opening pages','January to March','envelope'],['Finding its pace','April to June','butterfly'],['The long middle','July to September','sun'],['Last pages','October to December','lamp']];
function Goal({goal}) {
  const {records,edit,toggle,today}=useDesk(),{done,total,unit}=goalProgress(goal,records);
  const steps=records.filter(entry=>entry.parent===goal.id&&['milestone','task'].includes(entry.kind)&&entry.state!=='archived').sort((a,b)=>Number(a.done)-Number(b.done)||(a.date||'9').localeCompare(b.date||'9'));
  return <article className={'chapter-goal'+(goal.done?' done':'')} data-record={goal.id}><div className="widget-heading"><button type="button" className="card-title" onClick={()=>edit('goal',goal)}>{goal.title}</button>{goal.done&&<span className="reached">Reached</span>}</div>{(goal.success||goal.notes)&&<p className="muted">{(goal.success||goal.notes).slice(0,180)}</p>}
    {!!total&&<div className="trail" role="img" aria-label={done+' of '+total+' '+unit}><i style={{width:Math.min(100,done/total*100)+'%'}}/><small>{done} of {total} {unit}</small></div>}
    {steps.slice(0,5).map(entry=>entry.kind==='task'?<TaskRow key={entry.id} entry={entry} edit={edit} toggle={toggle}/>:<label className="milestone-flag" key={entry.id}><input type="checkbox" checked={entry.done} onChange={()=>toggle({...entry,done:!entry.done})} aria-label={'Reached '+entry.title}/><button type="button" className="card-title" onClick={()=>edit('milestone',entry)}>{entry.title}</button>{entry.done?<TextButton icon={Heart} onClick={()=>edit('memory',null,{title:entry.title,date:entry.date&&entry.date<=today?entry.date:today,links:[entry.id],data:{type:'Achievement'}})}>Keep as a memory</TextButton>:entry.date&&<small>{shortDate(entry.date)}</small>}</label>)}
    <div className="action-list"><TextButton icon={Plus} onClick={()=>edit('milestone',null,{parent:goal.id})}>Milestone</TextButton><TextButton icon={Plus} onClick={()=>edit('task',null,{parent:goal.id})}>Next step</TextButton></div></article>;
}
/* The sentence a year is built around. It is a card of its own, so it can be found, shared and undone like everything else. */
function Statement({year}) {
  const {records,save,profile,edit}=useDesk(),found=records.find(entry=>entry.kind==='vision'&&entry.data?.statement&&entry.year===year),last=useRef(found),line=useRef(Promise.resolve());
  if(found&&(!last.current||found.version>=last.current.version))last.current=found;
  return <Scribble className="year-statement" label={'What '+year+' is for'} rows={2} max={8000} placeholder="In this year, I…" value={found?.notes||''} keep={notes=>{if(!profile){edit('vision');return;}line.current=line.current.then(async()=>{const now=last.current,title=notes.trim().split('\n')[0].slice(0,120)||'What '+year+' is for';const saved=await save(now?{...now,title,notes}:{kind:'vision',category:chapterBoard(year),year,title,notes,data:{statement:true}},true,true);if(saved)last.current=saved;});}}/>;
}
function Shelf({title,art,items,add,empty}) {
  const {edit}=useDesk();
  return <section className="chapter-shelf"><h4><Pixel name={art} size={24}/>{title}</h4>{items.slice(0,6).map(entry=><button type="button" className="shelf-line" key={entry.id} data-record={entry.id} onClick={()=>edit(entry.kind,entry)}><span>{entry.title}</span><small>{entry.done?'done':entry.date?shortDate(entry.date):entry.state||''}</small></button>)}{!items.length&&<p className="muted">{empty}</p>}<TextButton icon={Plus} onClick={add}>Add</TextButton></section>;
}
function Chapter({year}) {
  const {records,today,edit,open}=useDesk(),here=entry=>yearOf(entry)===year,goals=of(records,'goal').filter(entry=>here(entry)&&entry.goalPeriod!=='five-year');
  const areas=[...goals.reduce((map,goal)=>{const name=goal.data?.lifeArea||'Everything else';map.set(name,[...(map.get(name)||[]),goal]);return map;},new Map())];
  const pictures=records.filter(entry=>entry.kind==='vision'&&entry.asset&&(entry.year===year||entry.category===chapterBoard(year))),dated=[...of(records,'milestone').filter(entry=>entry.date?.startsWith(String(year))),...goals.filter(entry=>entry.date),...of(records,'trip').filter(entry=>entry.date?.startsWith(String(year)))].sort((a,b)=>a.date.localeCompare(b.date));
  const nowQuarter=Number(today.slice(0,4))===year?Math.floor((Number(today.slice(5,7))-1)/3):-1;
  return <article className="chapter" aria-label={'Chapter '+year}>
    <header><div className="chapter-number" aria-hidden="true">{year}</div><Statement key={year} year={year}/></header>
    <div className="chapter-pictures">{pictures.slice(0,6).map((entry,index)=><button type="button" className="polaroid" key={entry.id} style={{'--tilt':[-3,2,-1,3,-2,1][index]+'deg'}} onClick={()=>edit('vision',entry)}><img src={fileUrl(entry.asset)} alt=""/><span>{entry.title}</span></button>)}<button type="button" className="polaroid empty-frame" onClick={()=>open('visionPhoto',{category:chapterBoard(year)})}><Image size={22}/><span>A picture of {year}</span></button></div>
    <ol className="seasons">{seasons.map(([name,months,art],quarter)=><li key={name} className={quarter===nowQuarter?'now':''}><Pixel name={art} size={26}/><strong>{name}</strong><small>{months}{quarter===nowQuarter?' · now':''}</small>{dated.filter(entry=>Math.floor((Number(entry.date.slice(5,7))-1)/3)===quarter).slice(0,5).map(entry=><button type="button" key={entry.id} className={'season-line'+(entry.done?' done':'')} onClick={()=>edit(entry.kind,entry)}>{entry.title}</button>)}</li>)}</ol>
    <div className="widget-heading"><h3>Goals for {year}</h3><TextButton icon={Plus} onClick={()=>edit('goal',null,{year,goalPeriod:'annual'})}>Add goal</TextButton></div>
    {areas.map(([name,list])=><section className="chapter-area" key={name}>{(areas.length>1||name!=='Everything else')&&<h4>{name}</h4>}<div className="chapter-goals">{list.map(goal=><Goal key={goal.id} goal={goal}/>)}</div></section>)}{!goals.length&&<Empty>Give this year a goal when you’re ready.</Empty>}
    <div className="chapter-shelves"><Shelf title="Work and learning" art="books" items={of(records,'course','careerItem','careerRole','project').filter(here)} add={()=>edit('project',null,{data:{due:year+'-12-31'}})} empty="A course, a role or a project with a date in this year."/><Shelf title="Places and experiences" art="suitcase" items={of(records,'trip','bucket','event').filter(entry=>here(entry)&&(entry.kind!=='event'||entry.favorite))} add={()=>edit('trip',null,{date:year+(year===Number(today.slice(0,4))?today.slice(4):'-06-01')})} empty="Somewhere to go, something to try."/><Shelf title="Money put by" art="jar" items={of(records,'saving').filter(here)} add={()=>edit('saving',null,{data:{until:year+'-12-31'}})} empty="A savings goal meant for this year."/><Shelf title="Looking back" art="envelope" items={[...of(records,'reflection','evidence'),...of(records,'yearbook')].filter(here)} add={()=>edit('reflection',null,{date:year===Number(today.slice(0,4))?today:year+'-12-31',data:{type:'Annual review'}})} empty="What this year turned out to be, once you know."/></div>
  </article>;
}
export function Roadmap() {
  const {records,today,edit,open,toggle}=useDesk(),thisYear=Number(today.slice(0,4));
  const [start,setStart]=useState(thisYear);
  const [year,setYear]=useState(thisYear);
  const goals=of(records,'goal'),dates=Array.from({length:5},(_,index)=>start+index),steps=stepsTowardGoals(records,today),long=goals.filter(goal=>goal.goalPeriod==='five-year');
  const shift=amount=>{setStart(start+amount);setYear((year||start)+amount);};
  const stairs=[['This year','annual',goal=>yearOf(goal)===thisYear||!yearOf(goal)],['This quarter','quarterly'],['This month','monthly'],['This week','weekly']].map(([label,period,fits=()=>true])=>[label,period,goals.filter(goal=>goal.goalPeriod===period&&!goal.done&&fits(goal))]),now=records.filter(entry=>entry.kind==='task'&&!entry.done&&entry.date===today&&entry.state!=='archived');
  const loose=goals.filter(goal=>!yearOf(goal)&&goal.goalPeriod!=='five-year');
  return <div className="roadmap">
    <header className="horizon-sign"><div><small>Where the road goes</small>{long.map(goal=><button type="button" className="card-title" key={goal.id} onClick={()=>edit('goal',goal)}>{goal.title}</button>)}{!long.length&&<p>Nothing on the horizon yet. It can be one sentence.</p>}</div><div className="action-list"><TextButton icon={Plus} onClick={()=>edit('goal',null,{goalPeriod:'five-year',year:start+4})}>Add a long view</TextButton><TextButton onClick={()=>open('career',{year:start})}>Start a career roadmap</TextButton></div></header>
    <nav className="road" aria-label="Five years"><button type="button" className="square" aria-label="Earlier roadmap years" onClick={()=>shift(-1)}><ChevronLeft size={16}/></button><div className="road-stops"><svg viewBox="0 0 1000 190" preserveAspectRatio="none" aria-hidden="true"><path d="M-10 150C60 150 60 70 100 70S200 140 300 130 400 50 500 60 600 140 700 130 800 40 900 55 980 20 1010 10"/><path d="M-10 150C60 150 60 70 100 70S200 140 300 130 400 50 500 60 600 140 700 130 800 40 900 55 980 20 1010 10"/></svg>
      {dates.map((value,index)=>{const mine=goals.filter(goal=>yearOf(goal)===value),said=records.find(entry=>entry.kind==='vision'&&entry.data?.statement&&entry.year===value);return <button type="button" key={value} className={'road-stop'+(value===thisYear?' now':'')} aria-expanded={value===year} style={{'--drop':[8,62,0,62,-12][index]+'px'}} onClick={()=>setYear(value===year?null:value)}><Pixel name={['house','suitcase','tulip','globe','star'][index]} size={42}/><strong>{value}</strong><small>{said?.notes?said.notes.slice(0,38)+(said.notes.length>38?'…':''):mine.length?plural(mine.length,'goal')+(mine.some(goal=>goal.done)?', '+mine.filter(goal=>goal.done).length+' reached':''):'unwritten'}</small></button>;})}</div><button type="button" className="square" aria-label="Later roadmap years" onClick={()=>shift(1)}><ChevronRight size={16}/></button></nav>
    {year?<Chapter key={year} year={year}/>:<p className="folded-map">The map is folded. Choose a year to open its chapter.</p>}
    <section className="stairs" aria-label="From the long view to today"><h3>From the long view to today</h3><ol>{stairs.map(([label,period,list])=><li key={period}><small>{label}</small>{list.slice(0,3).map(goal=><button type="button" className="card-title" key={goal.id} onClick={()=>edit('goal',goal)}>{goal.title}</button>)}<button type="button" className="square" aria-label={'Add a goal for '+label.toLowerCase()} onClick={()=>edit('goal',null,{goalPeriod:period,year:thisYear})}><Plus size={13}/></button></li>)}<li className="today-step"><small>Today</small>{now.slice(0,3).map(task=><TaskRow key={task.id} entry={task} edit={edit} toggle={toggle}/>)}{!now.length&&steps.filter(step=>step.title).slice(0,2).map(step=><button type="button" className="card-title" key={step.goal.id} title={step.reason} onClick={()=>step.task?edit('task',step.task):edit('task',null,{title:step.title,parent:(step.under||step.goal).id,date:today})}>{step.title}</button>)}<button type="button" className="square" aria-label="Add a step for today" onClick={()=>edit('task',null,{date:today})}><Plus size={13}/></button></li></ol></section>
    {!!loose.length&&<section className="chapter"><h3>Goals without a year</h3><div className="chapter-goals">{loose.map(goal=><Goal key={goal.id} goal={goal}/>)}</div></section>}
  </div>;
}
