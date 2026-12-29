import React,{useEffect,useState} from 'react';
import { ArrowRight, BookOpen, Check, Folder, Heart, Plus, Sparkles } from 'lucide-react';
import { api,careerCategories,fullDate,identityTopics,kinds,lifeAreas,localDate,planningPeriods,taskStates } from './model';
import { Empty,RecordList,TaskRow,TextButton,Window } from './components';
import { Failure } from './forms';

export function RevisionHistory({entry,edit}) {
  const [values,setValues]=useState(null);
  const [error,setError]=useState('');
  useEffect(()=>{
    let active=true;
    api('revisions/'+entry.id).then(result=>{if(active)setValues(result);}).catch(error=>{if(active)setError(error.message);});
    return()=>{active=false;};
  },[entry.id]);
  return <div className="form"><h2>Revision history</h2><p>{entry.title}</p>
    <Failure text={error}/>
    {!error&&!values&&<p>Loading revisions…</p>}
    {!!values&&!values.length&&<Empty>No previous versions yet.</Empty>}
    {values?.map(revision=><details key={revision.version} className="revision"><summary>Version {revision.version} · {new Date(revision.edited).toLocaleString()}</summary>
      <dl><dt>Title</dt><dd>{revision.record.title}</dd>{revision.record.category&&<><dt>Category</dt><dd>{revision.record.category}</dd></>}{revision.record.level!==undefined&&entry.kind==='lifeArea'&&<><dt>Rating</dt><dd>{revision.record.level}/10</dd></>}{revision.record.date&&<><dt>Date</dt><dd>{revision.record.date}</dd></>}{revision.record.success&&<><dt>Success criteria</dt><dd>{revision.record.success}</dd></>}{revision.record.nextAction&&<><dt>Next action</dt><dd>{revision.record.nextAction}</dd></>}{revision.record.notes&&<><dt>Notes</dt><dd>{revision.record.notes}</dd></>}</dl>
      <TextButton onClick={()=>edit(entry.kind,{...entry,...revision.record,id:entry.id,version:entry.version})}>Review and restore this version</TextButton>
    </details>)}
  </div>;
}

export function Identity({records,edit,open,today,...opts}) {
  const [tab,setTab]=useState('topics');
  const [topic,setTopic]=useState('');
  const entries=records.filter(entry=>entry.kind==='identity'&&(!topic||entry.category===topic));
  const ratings=records.filter(entry=>entry.kind==='lifeArea');
  const areaNames=[...new Set([...lifeAreas,...ratings.map(entry=>entry.category)])];
  const latest=areaNames.map(name=>({name,entry:ratings.find(entry=>entry.category===name)}));
  const visible=latest.filter(item=>item.entry);
  const step=Math.PI*2/Math.max(1,visible.length);
  const points=visible.map(({entry},index)=>{
    const angle=index*step-Math.PI/2;
    return [100+Math.cos(angle)*entry.level*7.7,100+Math.sin(angle)*entry.level*7.7];
  });
  return <div className="workbench"><div className="tabs module-tabs"><button className={tab==='topics'?'active':''} aria-pressed={tab==='topics'} onClick={()=>setTab('topics')}>Personal encyclopedia</button><button className={tab==='wheel'?'active':''} aria-pressed={tab==='wheel'} onClick={()=>setTab('wheel')}>Life Wheel</button></div>
    {tab==='topics'?<Window title="who_i_am.index" icon={BookOpen} collapsible={false}><div className="window-body">
      <div className="toolbar-fields"><label>Topic<select value={topic} aria-label="Personal topic filter" onChange={event=>setTopic(event.target.value)}><option value="">All topics</option>{identityTopics.map(value=><option key={value}>{value}</option>)}</select></label><button className="primary" onClick={()=>edit('identity',null,{category:topic,date:today})}><Plus size={16}/>Add personal entry</button></div>
      <RecordList entries={entries} edit={edit} {...opts} empty="Choose a topic or add a blank entry about something you want to understand or remember."/>
    </div></Window>:<Window title="life_wheel.dat" icon={Heart} collapsible={false}><div className="window-body">
      <div className="widget-heading"><h3>Your Life Wheel</h3><TextButton icon={Plus} onClick={()=>edit('lifeArea',null,{date:today})}>Add a custom area</TextButton></div>
      <p className="muted">Choose your own ratings. Unrated areas stay blank. Log a new rating to keep earlier check-ins in your history.</p>
      <div className="two-windows wheel-layout">
        {visible.length>0&&<svg className="life-wheel" viewBox="0 0 200 200" role="img" aria-label="Life Wheel of the areas you rated">
          {[19,38,57,77].map(radius=><circle key={radius} cx="100" cy="100" r={radius} className="wheel-grid"/>)}
          {points.map(([x,y],index)=><line key={index} x1="100" y1="100" x2={100+Math.cos(index*step-Math.PI/2)*77} y2={100+Math.sin(index*step-Math.PI/2)*77} className="wheel-grid"/>)}
          {points.length>=3&&<polygon points={points.map(point=>point.join(',')).join(' ')} className="wheel-shape"/>}
          {points.map(([x,y],index)=><circle key={index} cx={x} cy={y} r="4" className="wheel-dot"><title>{visible[index].name}: {visible[index].entry.level} of 10</title></circle>)}
        </svg>}
        <div className="life-area-list">{latest.map(({name,entry})=><div key={name}><span>{name}</span><strong>{entry?entry.level+'/10':'—'}</strong><TextButton icon={Plus} onClick={()=>edit('lifeArea',null,{category:name,title:name,date:today,level:entry?.level||0})}>Log rating</TextButton></div>)}</div>
      </div>
      {!!ratings.length&&<details><summary>Rating history</summary><RecordList entries={ratings} edit={edit} {...opts}/></details>}
    </div></Window>}
  </div>;
}

export function CareerDesk({records,edit,today,...opts}) {
  const [tab,setTab]=useState('skill');
  const [category,setCategory]=useState('');
  const skills=records.filter(record=>record.kind==='skill');
  const items=records.filter(record=>record.kind==='careerItem');
  return <Window title="career_development.folder" icon={Folder} collapsible={false}><div className="window-body">
    <div className="tabs">{[['skill','Skills gap'],['careerRole','Target roles'],['careerItem','Research and applications']].map(([id,label])=><button key={id} className={tab===id?'active':''} aria-pressed={tab===id} onClick={()=>setTab(id)}>{label}</button>)}</div>
    {tab==='skill'?<><div className="widget-heading"><h3>Current and target skills</h3><TextButton icon={Plus} onClick={()=>edit('skill')}>Add skill</TextButton></div>
      {!skills.length&&<Empty>Add a skill from a role you’re considering. Rate its current and target levels on a scale of 0–10.</Empty>}
      <div className="skill-list">{skills.map(skill=>{
        const linked=items.filter(entry=>entry.skill===skill.id);
        const learning=linked.filter(entry=>['Course','Certification','Learning resource'].includes(entry.category));
        return <article key={skill.id}><div className="widget-heading"><button className="card-title" onClick={()=>edit('skill',skill)}>{skill.title}</button><span>Gap {Math.max(0,skill.target-skill.level)}</span></div>
          <div className="budget-line"><span>Current {skill.level} · target {skill.target}</span><progress aria-label={skill.title+' current level'} value={skill.level} max="10"/><span>{learning.filter(entry=>entry.done).length}/{learning.length} learning records complete</span></div>
          {linked.length>0&&<details><summary>Linked learning and evidence</summary><RecordList entries={linked} edit={edit} {...opts}/></details>}
          <TextButton icon={Plus} onClick={()=>edit('careerItem',null,{category:'Course',skill:skill.id,parent:skill.parent})}>Link a course</TextButton>
        </article>;
      })}</div>
    </>:tab==='careerRole'?<><div className="widget-heading"><h3>Companies and roles to explore</h3><TextButton icon={Plus} onClick={()=>edit('careerRole')}>Add target role</TextButton></div><RecordList entries={records.filter(entry=>entry.kind==='careerRole')} edit={edit} {...opts} empty="Save a title, company, job description link, and what you want to learn about it."/></>:
      <><div className="toolbar-fields"><label>Collection<select aria-label="Career collection" value={category} onChange={event=>setCategory(event.target.value)}><option value="">All records</option>{careerCategories.map(item=><option key={item}>{item}</option>)}</select></label><button className="primary" onClick={()=>edit('careerItem',null,{category,date:today})}><Plus size={16}/>Add career record</button></div>
        <RecordList entries={items.filter(entry=>!category||entry.category===category)} edit={edit} {...opts} empty="Save research, applications, CV notes, interviews, or other career evidence here."/></>}
  </div></Window>;
}

export function GoalHierarchy({goals,records,today,edit,...opts}) {
  const [filter,setFilter]=useState('');
  const ids=new Set(goals.map(goal=>goal.id));
  const roots=goals.filter(goal=>!ids.has(goal.parent));
  const openTasks=records.filter(entry=>entry.kind==='task'&&!entry.done&&entry.state!=='archived');
  const next=goals.flatMap(goal=>{
    if(goal.dependencies?.some(id=>!records.find(record=>record.id===id)?.done))return [];
    const task=openTasks.find(task=>task.parent===goal.id&&task.nextAction&&!task.dependencies?.some(id=>!records.find(record=>record.id===id)?.done));
    return task||goal.nextAction?[{goal,action:task?.nextAction||goal.nextAction,task}]:[];
  });
  function branch(goal,seen=new Set()){
    if(seen.has(goal.id))return null;
    const visited=new Set([...seen,goal.id]);
    const children=goals.filter(child=>child.parent===goal.id&&!visited.has(child.id));
    if(filter&&goal.goalPeriod!==filter)return children.flatMap(child=>branch(child,visited)||[]);
    const later=Object.keys(planningPeriods).slice(Object.keys(planningPeriods).indexOf(goal.goalPeriod)+1);
    const blockers=records.filter(record=>goal.dependencies?.includes(record.id)&&!record.done);
    return <article className="goal-branch" key={goal.id}>
      <div className="widget-heading"><button className="card-title" onClick={()=>edit('goal',goal)}>{goal.title}</button><small>{planningPeriods[goal.goalPeriod]||'Unassigned period'}</small></div>
      {goal.success&&<p className="muted">{goal.success}</p>}
      {blockers.length>0&&<p className="muted">Waiting for {blockers.map(record=>record.title).join(', ')}.</p>}
      <div className="action-list">{later.length>0&&<TextButton icon={Plus} onClick={()=>edit('goal',null,{parent:goal.id,goalPeriod:later[0],year:goal.year})}>Add {planningPeriods[later[0]].toLowerCase()} goal</TextButton>}
        <TextButton icon={Plus} onClick={()=>edit('milestone',null,{parent:goal.id})}>Milestone</TextButton>
        <TextButton icon={Plus} onClick={()=>edit('task',null,{parent:goal.id,date:today})}>Task</TextButton></div>
      {!!children.length&&<div className="goal-children">{children.map(child=>branch(child,visited))}</div>}
    </article>;
  }
  return <Window title="goal_hierarchy.tree" icon={Sparkles} collapsible={false}><div className="window-body">
    <div className="toolbar-fields"><label>Planning period<select aria-label="Planning period filter" value={filter} onChange={event=>setFilter(event.target.value)}><option value="">All periods</option>{Object.entries(planningPeriods).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><button className="primary" onClick={()=>edit('goal',null,{goalPeriod:filter||'five-year'})}><Plus size={16}/>Add top-level goal</button></div>
    {!!next.length&&<aside className="next-action"><h3>Possible next actions</h3>{next.slice(0,4).map(({goal,task,action})=><TextButton key={goal.id} onClick={()=>task?edit('task',task):edit('task',null,{parent:goal.id,title:action,date:today})}>{action}</TextButton>)}</aside>}
    {roots.length?roots.map(goal=>branch(goal)):<Empty>Start with a five-year goal and break it into smaller commitments.</Empty>}
  </div></Window>;
}

export function ResetPanel({records,today,complete}) {
  const [label,setLabel]=useState('Today');
  const [date,setDate]=useState(today);
  const [moves,setMoves]=useState({});
  const [actions,setActions]=useState({essential:'',future:'',rest:''});
  const [reflection,setReflection]=useState('');
  const [confirm,setConfirm]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const candidates=records.filter(record=>record.kind==='task'&&!record.done&&record.state!=='archived').slice(0,100);
  const chosen=candidates.filter(record=>moves[record.id]);
  return <form className="form" onSubmit={async event=>{
    event.preventDefault();
    if(!confirm){setConfirm(true);return;}
    setBusy(true);setError('');
    try{
      await api('reset','POST',{label,date,reflection,actions,moves:chosen.map(record=>({id:record.id,version:record.version,action:moves[record.id],date}))});
      await complete();
    }catch(error){setError(error.message);}
    finally{setBusy(false);}
  }}><h2>Falling Forward</h2>
    <p>Review unfinished work and choose a manageable day. Previous changes stay in your reset history.</p>
    {confirm?<><p>Confirm {chosen.length} task {chosen.length===1?'change':'changes'} and {Object.values(actions).filter(value=>value.trim()).length} new actions for {fullDate(localDate(date))}.</p>
      {chosen.length>0&&<ul>{chosen.map(record=><li key={record.id}>{record.title} · {moves[record.id]==='archive'?'Archive':'Reschedule'}</li>)}</ul>}</>:
      <>
        <div className="form-grid"><label>Reset type<select aria-label="Reset type" value={label} onChange={event=>setLabel(event.target.value)}>{['Today','Sunday','Monthly','Annual','Study','Career','Financial','Home','Custom'].map(value=><option key={value}>{value}</option>)}</select></label><label>New plan date<input type="date" required value={date} onChange={event=>setDate(event.target.value)}/></label></div>
        <details open><summary>Review unfinished tasks</summary><div className="dependency-list">{candidates.map(record=><label key={record.id}>{record.title}<select aria-label={'Reset action for '+record.title} value={moves[record.id]||''} onChange={event=>setMoves({...moves,[record.id]:event.target.value})}><option value="">Keep</option>{!record.recurrence&&<option value="reschedule">Reschedule</option>}<option value="archive">Archive</option></select></label>)}</div></details>
        {Object.entries({essential:'One essential action',future:'One future-oriented action',rest:'One restorative action'}).map(([id,title])=><label key={id}>{title}<input value={actions[id]} maxLength={500} onChange={event=>setActions({...actions,[id]:event.target.value})}/></label>)}
        <label>Reflection<textarea aria-label="Reset reflection" value={reflection} maxLength={30000} onChange={event=>setReflection(event.target.value)}/></label>
      </>}
    <Failure text={error}/><div className="form-actions"><button className="primary" disabled={busy}>{confirm?'Confirm reset':'Review reset'}</button>{confirm&&<button type="button" className="button" disabled={busy} onClick={()=>setConfirm(false)}>Back to review</button>}</div>
  </form>;
}

export function GetStarted({records,today,save,open}) {
  const obstacles={overload:'Choose one task you can set aside. Write a first step that takes five minutes.',unclear:'Write down the question blocking you. Your first step can be finding one answer.',energy:'Make the first step smaller. Opening the right document is a valid start.',distraction:'Pick a single, visible action and turn away from the distractions you can control.',pressure:'Name what would count as a rough first pass. Give yourself permission to start there.'};
  const [why,setWhy]=useState('overload');
  const [task,setTask]=useState('');
  const [step,setStep]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  return <form className="form" onSubmit={async event=>{
    event.preventDefault();setBusy(true);setError('');
    try{
      const item=await save({kind:'task',title:step.trim(),date:today,parent:task,state:'planned',estimate:5},false);
      open('focus',{seed:{choice:item?.title||step.trim(),minutes:5,project:item?.project||''}});
    }catch(error){setError(error.message);}
    finally{setBusy(false);}
  }}><h2>Help me get started</h2><label>What’s getting in the way?<select aria-label="Getting started obstacle" value={why} onChange={event=>setWhy(event.target.value)}>{Object.entries({overload:'Too much to do',unclear:'Unclear next step',energy:'Low energy',distraction:'Distraction',pressure:'Pressure to get it right'}).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
    <p>{obstacles[why]}</p>
    <label>Work on a task<select aria-label="Parent task" value={task} onChange={event=>setTask(event.target.value)}><option value="">Start something new</option>{records.filter(record=>record.kind==='task'&&!record.done&&record.state!=='archived').map(record=><option key={record.id} value={record.id}>{record.title}</option>)}</select></label>
    <label>My first step<input required maxLength={500} value={step} onChange={event=>setStep(event.target.value)}/></label>
    <Failure text={error}/><button className="primary" disabled={busy||!step.trim()}>Save step and open a five-minute timer <ArrowRight size={16}/></button>
  </form>;
}

export function TaskDesk({entries,view,setView,edit,toggle,save,today}) {
  const backlog=(entry)=>entry.state||(!entry.date&&!entry.done?'inbox':entry.done?'done':'planned');
  const sections=[['inbox','Inbox'],['planned','Planned'],['in progress','In progress'],['waiting','Waiting'],['done','Done']];
  const quadrants=[
    ['Urgent and important',entry=>entry.urgent&&entry.important],
    ['Important and can wait',entry=>!entry.urgent&&entry.important],
    ['Urgent and less important',entry=>entry.urgent&&!entry.important],
    ['Neither urgent nor important',entry=>!entry.urgent&&!entry.important],
  ];
  const planned=entries.reduce((sum,item)=>sum+(item.estimate||0),0);
  const actual=entries.reduce((sum,item)=>sum+(item.actual||0),0);
  function card(entry,statusControl=true) {
    return <article className="task-card" key={entry.id+(entry.occurrence||'')} draggable={!entry.occurrence} onDragStart={event=>{event.dataTransfer.setData('text/everforward-task',entry.id);event.dataTransfer.effectAllowed='move';}}>
      <TaskRow entry={entry} edit={edit} toggle={toggle}/>
      {entry.nextAction&&<p className="muted">{entry.nextAction}</p>}
      <div className="task-card-controls">
        {statusControl&&!entry.occurrence&&<select aria-label={'Move '+entry.title+' to status'} value={backlog(entry)} onChange={event=>save({...entry,state:event.target.value,done:event.target.value==='done'},true)}>{Object.entries(taskStates).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select>}
        {!!entry.estimate&&<small>{entry.estimate} min planned</small>}{!!entry.actual&&<small>{entry.actual} min actual</small>}
        {entry.date&&<small>{entry.occurrence||entry.date}{entry.time?' · '+entry.time:''}</small>}
      </div>
    </article>;
  }
  return <div className="task-desk">
    <div className="filters task-views">{[['list','Task list'],['inbox','Inbox'],['board','Kanban'],['matrix','Eisenhower'],['audit','Time audit'],['archive','Archived']].map(([id,label])=><button key={id} className="button" aria-pressed={view===id} onClick={()=>setView(id)}>{label}</button>)}</div>
    {view==='board'?<div className="kanban-wrap"><div className="kanban">{sections.map(([status,label])=><section key={status} aria-label={label+' column'} onDragOver={event=>{if(event.dataTransfer.types.includes('text/everforward-task'))event.preventDefault();}} onDrop={event=>{
      event.preventDefault();
      const id=event.dataTransfer.getData('text/everforward-task');
      const entry=entries.find(record=>record.id===id);
      if(entry)save({...entry,state:status,done:status==='done'},true);
    }}><h3>{label}</h3>{entries.filter(entry=>backlog(entry)===status).map(entry=>card(entry))}</section>)}</div></div>:
      view==='matrix'?<div className="two-windows">{quadrants.map(([title,filter])=><section className="matrix-block" key={title}><h3>{title}</h3>{entries.filter(entry=>!entry.done&&entry.state!=='archived'&&filter(entry)).map(entry=>card(entry,false))}</section>)}</div>:
      view==='audit'?<><div className="number-strip"><div><span>Estimated minutes</span><strong>{entries.some(entry=>entry.estimate)?planned:'—'}</strong></div><div><span>Actual minutes</span><strong>{entries.some(entry=>entry.actual)?actual:'—'}</strong></div><div><span>Tasks with both</span><strong>{entries.filter(entry=>entry.estimate&&entry.actual).length}</strong></div></div>{entries.filter(entry=>entry.estimate||entry.actual).map(entry=>card(entry,false))}</>:
      <div className="record-list">{entries.filter(entry=>view==='archive'?entry.state==='archived':entry.state!=='archived'&&(view!=='inbox'||backlog(entry)==='inbox')).map(entry=>card(entry,view==='archive'))}</div>}
    {view==='inbox'&&<TextButton icon={Plus} onClick={()=>edit('task',null,{state:'inbox',date:''})}>Capture an idea or task</TextButton>}
  </div>;
}
