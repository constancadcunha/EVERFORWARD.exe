import React,{ useMemo,useRef,useState } from 'react';
import { ChevronLeft,ChevronRight,NotebookPen,Plus } from './glyphs.js';
import { plural,shortDate } from './model';
import { Fold,TextButton,Window } from './components';
import { useDesk } from './desk';
import { addDays,addMonths,daysIn,monthEnd,weekStart } from './dates';
import { cents,reviewFacts,weekReview } from './engine';
import { useAmounts } from './moneykit';
import { Scribble } from './agenda';
import { Pixel } from './pixels';

const spans={week:['Week','Weekly review'],month:['Month','Monthly review'],year:['Year','Annual review']};
export function spanAt(span,day) {
  if(span==='week'){const start=weekStart(day);return [start,addDays(start,6)];}
  if(span==='month')return [day.slice(0,7)+'-01',monthEnd(day)];
  return [day.slice(0,4)+'-01-01',day.slice(0,4)+'-12-31'];
}
const back=(span,start,steps)=>span==='week'?addDays(start,steps*7):addMonths(start,steps*(span==='month'?1:12));
const nameOf=(span,start,end)=>span==='year'?start.slice(0,4):span==='month'?new Date(start+'T12:00').toLocaleDateString('en',{month:'long',year:'numeric'}):shortDate(start)+' to '+shortDate(end);
const questions=[['notes','What worked','A morning, a person, a habit that held.'],['difficult','What was difficult','You don’t have to solve it here.'],['learned','What you noticed','Anything the numbers can’t say.'],['attention','What you’d like to change','One thing is enough.']];

/* The answers are one reflection, kept as they are written. It lives with every other reflection in the journal. */
function Answers({type,start,end}) {
  const {records,today,save,profile,edit}=useDesk(),found=records.find(entry=>entry.kind==='reflection'&&entry.data?.type===type&&entry.date>=start&&entry.date<=end);
  const last=useRef(found),line=useRef(Promise.resolve());
  if(found&&(!last.current||found.id!==last.current.id||found.version>=last.current.version))last.current=found;
  const keep=(field,text)=>{
    if(!profile){edit('reflection');return;}
    line.current=line.current.then(async()=>{
      const now=last.current||{kind:'reflection',title:type+' · '+shortDate(start),date:today<end?today:end,data:{type}};
      const saved=await save(field==='notes'?{...now,notes:text}:{...now,data:{...now.data,[field]:text}},true,true);
      if(saved)last.current=saved;
    });
  };
  return <div className="review-answers">{questions.map(([field,label,placeholder])=><Scribble key={field} label={label} placeholder={placeholder} rows={field==='notes'?3:2} max={8000} value={(field==='notes'?found?.notes:found?.data?.[field])||''} keep={text=>keep(field,text)}/>)}
    {found&&<div className="action-list"><TextButton icon={NotebookPen} onClick={()=>edit('reflection',found)}>Open it as a journal page</TextButton></div>}</div>;
}
/* In the planner the row above chooses the period, so `fixed` and `frame` come from there. Elsewhere it has its own row. */
export function Review({fixed,frame}) {
  const {records,today,profile,edit,open}=useDesk(),currency=profile?.currency||'EUR',{cash}=useAmounts();
  const [own,setSpan]=useState('week'),span=fixed||own,[day,setDay]=useState(today);
  const [start,end]=spanAt(span,day),current=today>=start&&today<=end,[word,type]=spans[span];
  const view=useMemo(()=>{
    // An unfinished period is set beside the same number of days of the one before it.
    const before=back(span,start,-1),whole=addDays(start,-1),stop=current?[addDays(before,[...daysIn(start,today)].length-1),whole].sort()[0]:whole;
    return {now:weekReview(records,start,end),facts:reviewFacts(records,[start,end],[before,stop],currency),days:new Set(records.map(entry=>entry.date).filter(date=>date&&date>=start&&date<=end&&date<=today))};
  },[records,today,start,end,span,current,currency]);
  const show=(value,kind)=>value===null?'No data':kind==='money'?cash(cents(value),currency):kind==='hours'?(Math.round(value/6)/10)+' h':kind==='mean'?Math.round(value*10)/10:value;
  const {now,facts}=view,bright=[...now.finished.filter(entry=>entry.priority),...now.milestones,...now.enjoyed,...now.finished.filter(entry=>!entry.priority)].slice(0,6);
  const recorded=facts.filter(([, a,b])=>a!==null||b!==null);
  const arrows=<div className="bar-group"><button type="button" className="square" aria-label={'Earlier '+word.toLowerCase()} onClick={()=>setDay(back(span,start,-1))}><ChevronLeft size={14}/></button><button type="button" className="square" aria-label={'Later '+word.toLowerCase()} disabled={current} onClick={()=>setDay(back(span,start,1))}><ChevronRight size={14}/></button></div>;
  const inside=<div className="review-spread" aria-label={type}>
    <section className="review-page">{!fixed&&<div className="toolbar-fields"><div className="segmented" role="group" aria-label="Look back on">{Object.entries(spans).map(([id,[name]])=><button type="button" key={id} aria-pressed={span===id} onClick={()=>{setSpan(id);setDay(today);}}>{name}</button>)}</div>{arrows}</div>}
      {fixed?<div className="widget-heading"><h3>{nameOf(span,start,end)}</h3>{arrows}</div>:<h3>{nameOf(span,start,end)}</h3>}<p className="muted">{view.days.size?'You left something here on '+plural(view.days.size,'day')+'.':'Nothing is recorded here. That can be a rest, or just a stretch with little to write down.'}</p>
      {!!bright.length&&<ul className="bright-list">{bright.map(entry=><li key={entry.id}><Pixel name={entry.kind==='milestone'?'star':entry.kind==='task'?'leaf':['book','movie','series'].includes(entry.kind)?'books':'sun'} size={20}/><button type="button" className="card-title" onClick={()=>edit(entry.kind,entry)}>{entry.title}</button></li>)}</ul>}
      {!!recorded.length&&<Fold label={'Beside the '+word.toLowerCase()+' before'}><table className="review-table"><thead><tr><th scope="col">From your records</th><th scope="col">{current?'So far':'This '+word.toLowerCase()}</th><th scope="col">{current?'Same point before':'The one before'}</th></tr></thead><tbody>{recorded.map(([label,a,b,kind])=><tr key={label}><th scope="row">{label}</th><td>{show(a,kind)}</td><td>{show(b,kind)}</td></tr>)}</tbody></table><p className="muted">A dash means nothing was recorded, not zero.</p></Fold>}
      {current&&!!now.open.length&&<TextButton onClick={()=>open('reset')}>{plural(now.open.length,'task')} still open. Choose what comes with you</TextButton>}
    </section>
    <section className="review-page"><h3>In your own words</h3><Answers key={type+start} type={type} start={start} end={end}/><div className="action-list"><TextButton icon={Plus} onClick={()=>edit('task',null,{date:addDays([today,end].sort()[0],1),priority:true})}>One thing for what’s next</TextButton></div></section>
  </div>;
  return frame?frame(inside):<Window title="looking_back.txt" icon="notebook" collapsible={false}>{inside}</Window>;
}
