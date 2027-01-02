import React,{ useEffect,useState } from 'react';
import { Search, FolderClosed,Plus,Rows3,Timer } from './glyphs.js';
import { datedTasks,plural,shortDate } from './model';
import { Actions,Drop,TaskRow,TextButton,usePhone } from './components';
import { useDesk } from './desk';
import { addDays,monthEnd,weekStart } from './dates';
import { isOpen } from './engine';
import { TaskDesk } from './life-systems';
import { earlierTasks } from './guided';
import { initialFocus,isRunning,elapsedOf } from './focus';
import { FirstStep,Page,Segments,useSub } from './page';

// Takes a task to the focus room. A session that is still open is never thrown away for it.
export function useFocusOn() {
  const {focus,setFocus,say}=useDesk();
  return task=>{
    if(focus.started&&(isRunning(focus)||elapsedOf(focus)>0)&&!focus.rest)say('Your current session is still open. Save or reset it before starting another.');
    else setFocus({...initialFocus,...(task?{task:task.kind==='project'?'':task.id,choice:task.title,project:task.kind==='project'?task.id:task.project||''}:{})});
    location.hash='planner/focus';
  };
}
const plain={all:'All',inbox:'Inbox',today:'Today',upcoming:'Upcoming',done:'Completed'},expert={matrix:['Eisenhower','Urgent beside important'],board:['Kanban','Columns, from planned to done'],tree:['Subtasks','Big things with their steps'],batch:['Batches','Similar things together'],audit:['Time audit','Guessed and actual minutes'],archive:['Archived','What you let go of']};
// The same row on every task page: which list, other ways to look, and what each page adds at the end.
export function TaskBar({view,children}) {
  const phone=usePhone(),go=id=>{location.hash='planner/'+(id==='inbox'?'inbox':id==='all'?'tasks':'tasks/'+id);};
  return <><Segments className="bar-views" label="Task list" items={plain} value={view} onChange={go}/><div className="bar-group bar-end">{children}<Drop className={expert[view]?'chosen':''} icon={Rows3} label={phone?undefined:expert[view]?.[0]||'Other views'} arrow={!phone} name="Other ways to look at tasks">{Object.entries(expert).map(([id,[name,hint]])=><button type="button" key={id} className="become" aria-pressed={view===id} onClick={()=>go(id)}><strong>{name}</strong><small>{hint}</small></button>)}</Drop></div></>;
}
export function TaskLine({entry}) {
  const {records,today,edit,toggle,save,say}=useDesk(),focusOn=useFocusOn(),day=entry.occurrence||entry.date;
  const project=entry.project&&records.find(item=>item.id===entry.project)?.title,steps=records.filter(item=>item.kind==='task'&&item.parent===entry.id&&item.state!=='archived');
  const facts=[steps.length&&steps.filter(item=>item.done).length+' of '+plural(steps.length,'step'),project,entry.recurrence&&'repeats '+entry.recurrence,entry.estimate&&entry.estimate+' min',entry.data?.due&&entry.data.due!==day&&'due '+shortDate(entry.data.due),day&&day!==today&&(!entry.recurrence||entry.occurrence)&&(day===addDays(today,1)?'Tomorrow':shortDate(day)),entry.time].filter(Boolean).join(' · ');
  const put=async(values,words)=>{const kept=await save({...entry,...values},true,true);if(kept)say(words,()=>save({...entry,version:kept.version},true,true).then(Boolean));};
  return <article className="task-card plain-task" draggable={!entry.occurrence} onDragStart={event=>{event.dataTransfer.setData('text/everforward-task',entry.id);event.dataTransfer.effectAllowed='move';}}><TaskRow {...{entry,edit,toggle}}/>{facts&&<small>{facts}</small>}
    {!entry.done&&<span className="row-keys"><button type="button" className="square" aria-label={'Focus on '+entry.title} title="Focus on this" onClick={()=>focusOn(entry)}><Timer size={14}/></button>
    <Actions name={'More for '+entry.title}>{!entry.recurrence&&day!==today&&<TextButton onClick={()=>put({date:today,time:'',state:'planned'},'It’s on today’s list.')}>Do it today</TextButton>}{!entry.recurrence&&<TextButton onClick={()=>put({date:addDays(today,1),time:'',state:'planned'},'Moved to tomorrow.')}>Tomorrow</TextButton>}<TextButton onClick={()=>put({priority:!entry.priority},entry.priority?'No longer a priority.':'Marked as a priority.')}>{entry.priority?'Not a priority':'Make it a priority'}</TextButton><TextButton onClick={()=>edit('task',null,{parent:entry.id,project:entry.project,date:entry.date})}>Add a smaller step</TextButton><TextButton onClick={()=>put({state:'archived'},'Archived.')}>Archive</TextButton></Actions></span>}</article>;
}
function Add({date}) {
  const {profile,save,edit}=useDesk(),[text,setText]=useState('');
  return <form className="form-inline add-line" onSubmit={async event=>{event.preventDefault();if(!text.trim())return;if(!profile){edit('task');return;}if(await save({kind:'task',title:text.trim(),date,state:'planned'},true,true))setText('');}}><input aria-label={date?'Add a task for today':'Add a task'} placeholder={date?'Something for today':'Something to do'} maxLength={500} value={text} onChange={event=>setText(event.target.value)}/><button className="primary" disabled={!text.trim()}><Plus size={14}/>Add task</button></form>;
}
// Most of a long list waits behind a button.
function Some({entries,first=40}) {
  const [shown,setShown]=useState(first);
  return <>{entries.slice(0,shown).map(entry=><TaskLine key={entry.id+(entry.occurrence||'')} entry={entry}/>)}{entries.length>shown&&<TextButton icon={Plus} onClick={()=>setShown(shown+40)}>Show more ({entries.length-shown})</TextButton>}</>;
}
const quadrants=[['Urgent and important','Do these first',true,true],['Important and can wait','Give these a day',false,true],['Urgent and less important','Quick, or someone else’s',true,false],['Neither urgent nor important','Not sorted yet, or let them go',false,false]];
/* Four squares. A task is dragged to another one, or sent there from its menu, and only its two marks change. */
function Matrix({entries}) {
  const {records,edit,toggle,save}=useDesk(),put=(entry,urgent,important)=>save({...entry,urgent,important},true,true),within=quadrants.map(([, ,urgent,important])=>entries.filter(entry=>Boolean(entry.urgent)===urgent&&Boolean(entry.important)===important));
  return <div className="matrix">{quadrants.map(([name,hint,urgent,important],at)=><section className="matrix-block" key={name} aria-label={name} onDragOver={event=>{if(event.dataTransfer.types.includes('text/everforward-task'))event.preventDefault();}} onDrop={event=>{event.preventDefault();const entry=records.find(item=>item.id===event.dataTransfer.getData('text/everforward-task'));if(entry)put(entry,urgent,important);}}><header><h3>{name}</h3><small>{hint}</small></header><div>{within[at].map(entry=><article className="task-card plain-task" key={entry.id} draggable={!entry.occurrence} onDragStart={event=>{event.dataTransfer.setData('text/everforward-task',entry.id);event.dataTransfer.effectAllowed='move';}}><TaskRow {...{entry,edit,toggle}}/><Actions name={'Move '+entry.title}>{quadrants.filter((_,index)=>index!==at).map(([to, ,u,i])=><TextButton key={to} onClick={()=>put(entry,u,i)}>{to}</TextButton>)}</Actions></article>)}{!within[at].length&&<p className="muted">Nothing is on this list.</p>}</div></section>)}</div>;
}
const hints={all:['A blank sheet.','A task is one thing you can do, like “call the dentist”. Write one above and press Add task.'],tree:['Big things, in small steps.','Add a task above, then press Add a subtask under it, once for each step.'],batch:['Similar things, done together.','Open a task and give it a batch, like “calls” or “errands”. Tasks with the same one gather here.'],audit:['How long things take.','Open a task and write how many minutes you think it needs. After you finish it, the real minutes stand beside your guess.'],archive:['Nothing archived.','When you let go of a task without doing it, choose Archive in its menu. It waits here in case you want it back.']};
const sorts={day:'By day',priority:'Priorities first',name:'By name',newest:'Newest first'};
export function TaskPage() {
  const {records,today,edit,save,toggle,open}=useDesk(),[sub]=useSub('tasks'),view=plain[sub]||expert[sub]?sub:'all',[when,setWhen]=useState('all'),[project,setProject]=useState(''),[only,setOnly]=useState(false),[sort,setSort]=useState('day'),[needle,setNeedle]=useState('');
  useEffect(()=>{setWhen('all');},[view]);
  const until={day:today,week:addDays(weekStart(today),6),month:monthEnd(today)}[when],from={day:today,week:weekStart(today),month:today.slice(0,8)+'01'}[when],projects=records.filter(entry=>entry.kind==='project'&&entry.state!=='archived');
  const matches=entry=>(!project||entry.project===project)&&(!only||entry.priority)&&(!needle.trim()||[entry.title,entry.notes,...entry.tags||[]].some(text=>text?.toLowerCase().includes(needle.trim().toLowerCase())));
  const order=list=>sort==='day'?list:[...list].sort({priority:(a,b)=>Number(b.priority)-Number(a.priority),name:(a,b)=>a.title.localeCompare(b.title),newest:(a,b)=>(b.created||'').localeCompare(a.created||'')}[sort]);
  const every=records.filter(entry=>entry.kind==='task'),list=(when==='all'?every:datedTasks(records,from,until)).filter(matches),live=list.filter(isOpen),inside=entry=>when==='all'||(entry.occurrence||entry.date)&&(entry.occurrence||entry.date)>=from&&(entry.occurrence||entry.date)<=until;
  const now=datedTasks(records,today,today).filter(entry=>entry.state!=='archived'&&!entry.done&&matches(entry)).sort((a,b)=>Number(b.priority)-Number(a.priority)||(a.time||'99').localeCompare(b.time||'99')),inNow=new Set(now.map(entry=>entry.id));
  const earlier=earlierTasks(records,today).filter(matches),next=live.filter(entry=>!inNow.has(entry.id)&&(entry.date>today||entry.recurrence)).sort((a,b)=>Number(Boolean(a.recurrence))-Number(Boolean(b.recurrence))||a.date.localeCompare(b.date)),loose=live.filter(entry=>!entry.date&&!entry.recurrence),done=list.filter(entry=>entry.done&&entry.state!=='archived').sort((a,b)=>(b.updated||'').localeCompare(a.updated||''));
  const children=id=>records.filter(entry=>entry.kind==='task'&&entry.parent===id),nested=new Set(live.filter(entry=>records.some(item=>item.id===entry.parent&&item.kind==='task')).map(entry=>entry.id)),batches=[...new Set(live.map(entry=>entry.data?.context||''))].sort((a,b)=>Number(!a)-Number(!b)||a.localeCompare(b));
  const before=!!earlier.length&&<p className="earlier-line">{plural(earlier.length,'task')} from earlier {earlier.length===1?'is':'are'} still open. <TextButton onClick={()=>open('catchUp')}>Look at {earlier.length===1?'it':'them'} together</TextButton></p>;
  const group=(name,entries,empty,extra)=><section className="task-group" aria-label={name}>{name&&<h3>{name}{!!entries.length&&<small>{entries.length}</small>}</h3>}{extra}<Some entries={order(entries)}/>{!entries.length&&empty&&<p className="muted">{empty}</p>}</section>;
  const using=[project,only,when!=='all',sort!=='day'].filter(Boolean).length,nothing='Nothing matches. Try fewer words or filters.',asked=using>0||Boolean(needle.trim());
  const body=view==='all'?<>{(now.length>0||earlier.length>0||!asked)&&group('Today',now.filter(inside),asked?'':'Nothing for today yet.',before)}{!!next.length&&group('Upcoming',next)}{!!loose.length&&when==='all'&&group('Without a day',loose)}{asked&&!!done.length&&group('Completed',done)}{asked&&!now.length&&!next.length&&!loose.length&&!done.length&&<p className="muted">{nothing}</p>}</>:
    view==='today'?group('',now,'Nothing for today yet. Add one thing above.',before):view==='upcoming'?group('',next,'Nothing ahead has a day yet. Give a task a date and it shows up here.'):view==='done'?group('',done,'Finished tasks are kept here, out of the way.'):
    view==='batch'?batches.map(name=>{const part=live.filter(entry=>(entry.data?.context||'')===name);return <section className="tracker-card" key={name}><div className="widget-heading"><h3>{name||'No batch yet'}</h3><small>{plural(part.length,'task')}{part.some(entry=>entry.estimate)?' · '+part.reduce((sum,entry)=>sum+(entry.estimate||0),0)+' min':''}</small></div>{part.map(entry=><TaskRow key={entry.id+(entry.occurrence||'')} {...{entry,edit,toggle}}/>)}</section>;}):
    view==='tree'?live.filter(entry=>!nested.has(entry.id)).map(entry=><div className="tracker-card" key={entry.id+(entry.occurrence||'')}><TaskRow {...{entry,edit,toggle}}/><div className="goal-children">{children(entry.id).map(child=><TaskRow key={child.id} entry={child} {...{edit,toggle}}/>)}<TextButton icon={Plus} onClick={()=>edit('task',null,{parent:entry.id,project:entry.project,date:entry.date})}>Add a subtask</TextButton></div></div>):
    view==='matrix'?<Matrix entries={live}/>:<TaskDesk {...{entries:list,view,edit,toggle,save,today}}/>;
  const wide=['matrix','board'].includes(view);
  // Every list says what belongs on it, and what to press. The field for a new task is above it on every list that is still open.
  const shelf={all:every,today:[0],upcoming:[0],done:[0],matrix:[0],board:[0],tree:live,batch:live.filter(entry=>entry.data?.context),audit:list.filter(entry=>entry.estimate||entry.actual),archive:list.filter(entry=>entry.state==='archived')}[view]||[0],bare=!shelf.length&&!asked,hint=hints[view];
  return <Page file="tasks.folder" icon={FolderClosed} fill={wide} bar={<TaskBar view={view}>{every.length>0&&<><label className="find"><span className="visually-hidden">Find</span><Search size={15}/><input placeholder="Find" value={needle} onChange={event=>setNeedle(event.target.value)}/></label>
      <Drop stay className="filter-drop" label={'Filter'+(using?' ('+using+')':'')} name="Filter and sort"><label>Sort<select value={sort} onChange={event=>setSort(event.target.value)}>{Object.entries(sorts).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label><label>Dates<select value={when} onChange={event=>setWhen(event.target.value)}><option value="all">All dates</option><option value="day">Today</option><option value="week">This week</option><option value="month">This month</option></select></label>{!!projects.length&&<label>Project<select value={project} onChange={event=>setProject(event.target.value)}><option value="">All projects</option>{projects.map(entry=><option key={entry.id} value={entry.id}>{entry.title}</option>)}</select></label>}<label className="inline"><input type="checkbox" checked={only} onChange={event=>setOnly(event.target.checked)}/>Only priorities</label>{using>0&&<button type="button" onClick={()=>{setSort('day');setWhen('all');setProject('');setOnly(false);}}>Clear</button>}</Drop></>}</TaskBar>}>
    {!['done','archive'].includes(view)&&<Add key={view} date={view==='today'?today:''}/>}
    {bare&&hint?<FirstStep icon="blankSheet" title={hint[0]}><p>{hint[1]}</p>{view==='all'&&<div className="action-list"><TextButton onClick={()=>{location.hash='planner/inbox';}}>Get everything out of my head</TextButton><TextButton onClick={()=>open('import')}>Bring in a list</TextButton></div>}</FirstStep>:null}{(!bare||view==='batch'&&live.length>0)&&body}
  </Page>;
}
