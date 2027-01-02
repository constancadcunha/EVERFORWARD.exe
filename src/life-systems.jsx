import React,{useEffect,useState} from 'react';
import { ArrowDownToLine,BookOpen,Folder,Heart,Plus,Layers } from './glyphs.js';
import { api,careerCategories,download,fullDate,identityTopics,lifeAreas,localDate,planningPeriods,plural,shortDate,taskStates } from './model';
import { Actions,Empty,Fold,RecordList,Tabs,TaskRow,TextButton,Waiting,Window,useLayout,useTab } from './components';
import { Insights } from './insights';
import { Failure } from './forms';
import { IdentityRoom } from './rooms';
import { Extras,Name,Pile,Slip } from './slips';
import { useDesk } from './desk';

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
  const {profile}=useDesk();
  const [tab,setTab]=useTab('identity');
  const [topic,setTopic]=useState('');
  const personal=records.filter(entry=>entry.kind==='identity');
  const entries=personal.filter(entry=>!topic||entry.category===topic);
  const ratings=records.filter(entry=>entry.kind==='lifeArea').sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const areaNames=[...new Set([...(profile?.lifeAreas?.length?profile.lifeAreas:lifeAreas),...ratings.map(entry=>entry.category)])];
  const latest=areaNames.map(name=>{const history=ratings.filter(entry=>entry.category===name);return {name,entry:history[0],before:history.find(entry=>entry.date<history[0]?.date)};});
  const visible=latest.filter(item=>item.entry);
  const step=Math.PI*2/Math.max(1,visible.length);
  const at=(level,index)=>{const angle=index*step-Math.PI/2;return [100+Math.cos(angle)*level*7.7,100+Math.sin(angle)*level*7.7];};
  const points=visible.map(({entry},index)=>at(entry.level,index));
  const earlier=visible.map(({entry,before},index)=>at((before||entry).level,index));
  const years=[...new Set(personal.map(entry=>(entry.date||entry.created||'').slice(0,4)).filter(Boolean))].sort().reverse();
  return <div className="workbench">
    {tab==='room'&&<IdentityRoom go={setTab}/>}{tab==='insights'&&<Insights/>}
    {tab==='timeline'&&<Window title="becoming.log" icon={BookOpen} collapsible={false}><div className="window-body"><p className="muted">Everything you’ve written about yourself, newest first. Open an entry to see its earlier versions.</p>{years.map(year=><section key={year}><h3>{year}</h3>{personal.filter(entry=>(entry.date||entry.created).startsWith(year)).sort((a,b)=>(b.date||b.created).localeCompare(a.date||a.created)).map(entry=><article className="becoming-line" key={entry.id}><small>{shortDate(entry.date||entry.created.slice(0,10))} · {entry.category||'General'}</small><button className="card-title" onClick={()=>edit('identity',entry)}>{entry.title}</button>{entry.notes&&<p>{entry.notes.slice(0,240)}</p>}{entry.data?.changed&&<p className="handwritten">{entry.data.changed}</p>}{entry.version>1&&<TextButton onClick={()=>open('history',{entry})}>Compare earlier versions</TextButton>}</article>)}</section>)}{!years.length&&<Waiting as="photos">Your entries will gather here over the years.</Waiting>}</div></Window>}
    {tab==='topics'&&<Window title="who_i_am.index" icon={BookOpen} collapsible={false}><div className="window-body">
      <div className="topic-index volumes" role="group" aria-label="Topics">{identityTopics.map(value=>{const count=personal.filter(entry=>entry.category===value).length;return <button className="button" key={value} aria-pressed={topic===value} onClick={()=>setTopic(topic===value?'':value)}>{value}{count>0&&<small> {count}</small>}</button>;})}</div>
      <div className="widget-heading"><h3>{topic||'Everything'}</h3><TextButton icon={Plus} onClick={()=>edit('identity',null,{category:topic,date:today})}>{topic?'Add to '+topic:'Add personal entry'}</TextButton></div>
      <Pile key={topic} size={topic?48:6} entries={entries} as="lexicon">{entry=><Slip key={entry.id} entry={entry} as="definition"><Name entry={entry}/><small>{[entry.category,entry.date&&shortDate(entry.date)].filter(Boolean).join(', ')}</small><Extras entry={entry}/>{entry.data?.changed&&<p className="handwritten">{entry.data.changed}</p>}</Slip>}</Pile>{!entries.length&&<Waiting as="spread">Add something you know, wonder about, or want to remember about yourself.</Waiting>}
    </div></Window>}
    {tab==='wheel'&&<Window title="life_wheel.dat" icon={Heart} collapsible={false}><div className="window-body">
      <div className="widget-heading"><p className="muted">Your own ratings. Unrated areas stay blank.</p><div className="action-list"><TextButton icon={Plus} onClick={()=>edit('lifeArea',null,{date:today})}>Add a custom area</TextButton>{profile&&<TextButton onClick={()=>open('settings',{start:'you'})}>Edit my areas</TextButton>}</div></div>
      <div className="two-windows wheel-layout">
        {visible.length>0&&<svg className="life-wheel" viewBox="0 0 200 200" role="img" aria-label={'Life Wheel. '+visible.map(({name,entry})=>name+' '+entry.level+' of 10').join(', ')}>
          {[19,38,57,77].map(radius=><circle key={radius} cx="100" cy="100" r={radius} className="wheel-grid"/>)}
          {points.map((point,index)=>{const [x,y]=at(10,index);return <line key={index} x1="100" y1="100" x2={x} y2={y} className="wheel-grid"/>;})}
          {points.length>=3&&visible.some(item=>item.before)&&<polygon points={earlier.map(point=>point.join(',')).join(' ')} className="wheel-before"/>}
          {points.length>=3&&<polygon points={points.map(point=>point.join(',')).join(' ')} className="wheel-shape"/>}
          {points.map(([x,y],index)=><circle key={index} cx={x} cy={y} r="4" className="wheel-dot"><title>{visible[index].name}: {visible[index].entry.level} of 10</title></circle>)}
        </svg>}
        <div className="life-area-list">{latest.map(({name,entry,before})=><div key={name}><span>{name}</span><strong>{entry?entry.level+'/10':'Not rated'}{before?<small className="muted"> was {before.level}</small>:null}</strong><TextButton icon={Plus} onClick={()=>edit('lifeArea',null,{category:name,title:name,date:today,level:entry?.level||0})}>Log rating</TextButton></div>)}</div>
      </div>
      {!!ratings.length&&<details><summary>Rating history</summary><RecordList entries={ratings} edit={edit} {...opts}/></details>}
    </div></Window>}
  </div>;
}

const stages=['Researching','To apply','Applied','Interviewing','Offer','Accepted','Declined','Closed'];
export function CareerDesk({records,edit,today,...opts}) {
  const {save,profile}=useDesk();
  const [tab,setTab]=useState('skill');
  const [category,setCategory]=useState('');
  const skills=records.filter(record=>record.kind==='skill');
  const items=records.filter(record=>record.kind==='careerItem');
  const roles=records.filter(record=>record.kind==='careerRole');
  const known=new Set(skills.map(skill=>skill.title.toLowerCase()));
  const applications=items.filter(entry=>['Internship','Job application','Interview'].includes(entry.category));
  const people=items.filter(entry=>['Networking','Mentor'].includes(entry.category));
  const work=items.filter(entry=>['Portfolio','Accomplishment','CV','Certification'].includes(entry.category));
  const roadmap=[...items.filter(entry=>['Course','Certification','Learning resource'].includes(entry.category)),...records.filter(entry=>entry.kind==='course')];
  const add=(value,extra={})=>edit('careerItem',null,{category:value,date:today,...extra});
  function exportCv(){
    const section=(name,list)=>list.length?name.toUpperCase()+'\n'+list.map(entry=>'• '+entry.title+(entry.data?.organization?', '+entry.data.organization:'')+(entry.date?' ('+entry.date.slice(0,7)+')':'')+(entry.data?.evidence||entry.notes?'\n  '+(entry.data?.evidence||entry.notes).replaceAll('\n','\n  '):'')).join('\n')+'\n\n':'';
    download((profile?.name||'')+'\n\n'+section('Accomplishments',items.filter(entry=>entry.category==='Accomplishment'))+section('Portfolio',items.filter(entry=>entry.category==='Portfolio'))+section('Certifications',[...items.filter(entry=>entry.category==='Certification'&&entry.done),...records.filter(entry=>entry.kind==='course'&&entry.done&&entry.data?.certificate)])+(skills.length?'SKILLS\n'+skills.filter(skill=>skill.level>0).map(skill=>'• '+skill.title).join('\n')+'\n':''),'career-notes.txt','text/plain');
  }
  return <Window title="career_development.folder" icon={Folder} collapsible={false}><div className="window-body">
    <Tabs items={{skill:'Skills gap',careerRole:'Target roles',learning:'Learning roadmap',applications:'Applications',people:'Network and mentors',work:'Portfolio and CV',careerItem:'All career records'}} value={tab} onChange={setTab} label="Career sections"/>
    {tab==='skill'&&<><div className="widget-heading"><h3>Current and target skills</h3><TextButton icon={Plus} onClick={()=>edit('skill')}>Add skill</TextButton></div>
      {!skills.length&&<Waiting as="folders">Add a skill from a role you’re considering. Rate its current and target levels on a scale of 0–10.</Waiting>}
      <div className="skill-list">{[...skills].sort((a,b)=>(b.target-b.level)-(a.target-a.level)).map(skill=>{
        const linked=[...items.filter(entry=>entry.skill===skill.id),...records.filter(entry=>['course','focus'].includes(entry.kind)&&entry.data?.skill===skill.id)];
        const learning=linked.filter(entry=>entry.kind==='course'||['Course','Certification','Learning resource'].includes(entry.category));
        const practiced=linked.filter(entry=>entry.kind==='focus').reduce((sum,entry)=>sum+entry.amount,0);
        const wanted=roles.filter(role=>(role.data?.requirements||[]).some(item=>item.toLowerCase()===skill.title.toLowerCase()));
        return <article key={skill.id}><div className="widget-heading"><button className="card-title" onClick={()=>edit('skill',skill)}>{skill.title}</button><span>{skill.target>skill.level?'Gap '+(skill.target-skill.level):'Target reached'}</span></div>
          <div className="budget-line"><span>Current {skill.level} · target {skill.target}</span><progress aria-label={skill.title+' current level'} value={skill.level} max="10"/><span>{[learning.length&&learning.filter(entry=>entry.done).length+'/'+learning.length+' learning records complete',practiced&&Math.round(practiced/6)/10+' h practiced',wanted.length&&'asked for by '+wanted.map(role=>role.title).join(', ')].filter(Boolean).join(' · ')}</span></div>
          {linked.length>0&&<details><summary>Linked learning and evidence</summary><RecordList entries={linked} edit={edit} {...opts}/></details>}
          <div className="action-list"><TextButton icon={Plus} onClick={()=>edit('careerItem',null,{category:'Course',skill:skill.id,parent:skill.parent})}>Link a course</TextButton><TextButton icon={Plus} onClick={()=>edit('task',null,{title:'Practice '+skill.title,date:today,parent:skill.parent})}>Plan practice</TextButton></div>
        </article>;
      })}</div></>}
    {tab==='careerRole'&&<><div className="widget-heading"><h3>Companies and roles to explore</h3><TextButton icon={Plus} onClick={()=>edit('careerRole')}>Add target role</TextButton></div>
      {roles.map(role=>{const asks=role.data?.requirements||[];const missing=asks.filter(item=>!known.has(item.toLowerCase()));return asks.length?<details className="tracker-card" key={role.id}><summary>{role.title}{role.company?' at '+role.company:''} · {asks.length-missing.length} of {asks.length} skills tracked</summary>{missing.length?<><p className="muted">Asked for, and not in your skills yet:</p><div className="tag-list">{missing.map(item=><button className="button" key={item} onClick={()=>edit('skill',null,{title:item,level:0,target:7,parent:role.parent})}>+ {item}</button>)}</div></>:<p>Every skill it asks for is on your list.</p>}</details>:null;})}
      <RecordList entries={roles} edit={edit} {...opts} empty="Save a title, company, job description link, and what you want to learn about it."/></>}
    {tab==='learning'&&<><div className="widget-heading"><h3>Learning roadmap</h3><TextButton icon={Plus} onClick={()=>edit('course',null,{state:'Planned'})}>Add course</TextButton></div><ol className="learning-path">{roadmap.sort((a,b)=>Number(a.done)-Number(b.done)||(a.data?.due||a.date||'9').localeCompare(b.data?.due||b.date||'9')).map(entry=>{const skill=skills.find(item=>item.id===(entry.skill||entry.data?.skill));return <li key={entry.id} className={entry.done?'complete':''}><button className="card-title" onClick={()=>edit(entry.kind,entry)}>{entry.title}</button><small>{[entry.state||entry.data?.stage,skill&&'builds '+skill.title,entry.data?.due||entry.date].filter(Boolean).join(' · ')}</small></li>;})}</ol>{!roadmap.length&&<Waiting as="lines">Courses, certifications and resources line up here in date order.</Waiting>}</>}
    {tab==='applications'&&<><div className="widget-heading"><h3>Applications</h3><div className="action-list"><TextButton icon={Plus} onClick={()=>add('Job application',{data:{stage:'To apply'}})}>Application</TextButton><TextButton icon={Plus} onClick={()=>add('Interview',{data:{stage:'Interviewing'}})}>Interview preparation</TextButton></div></div>{stages.map(stage=>{const list=applications.filter(entry=>(entry.data?.stage||'Researching')===stage);return list.length?<section key={stage}><h4>{stage} ({list.length})</h4>{list.map(entry=><div className="trip-line" key={entry.id}><button className="card-title" onClick={()=>edit('careerItem',entry)}>{entry.title}</button><small>{[entry.data?.organization,entry.data?.due&&'due '+shortDate(entry.data.due),entry.data?.followUp&&'follow up '+entry.data.followUp,entry.data?.questions?.length&&entry.data.questions.length+' prepared answers'].filter(Boolean).join(' · ')}</small><select aria-label={'Stage of '+entry.title} value={stage} onChange={event=>save({...entry,data:{...entry.data,stage:event.target.value}},true)}>{stages.map(value=><option key={value}>{value}</option>)}</select></div>)}</section>:null;})}{!applications.length&&<Waiting as="folders">Track a role from first look to final answer.</Waiting>}</>}
    {tab==='people'&&<><div className="widget-heading"><h3>Network and mentors</h3><div className="action-list"><TextButton icon={Plus} onClick={()=>add('Networking')}>Conversation</TextButton><TextButton icon={Plus} onClick={()=>add('Mentor')}>Mentor</TextButton></div></div><RecordList entries={people} edit={edit} {...opts} empty="Note who you met, what you talked about, and when to follow up."/></>}
    {tab==='work'&&<><div className="widget-heading"><h3>Portfolio, accomplishments and CV</h3><div className="action-list">{['Portfolio','Accomplishment','CV'].map(value=><TextButton key={value} icon={Plus} onClick={()=>add(value)}>{value}</TextButton>)}{!!work.length&&<TextButton icon={ArrowDownToLine} onClick={exportCv}>Export as text</TextButton>}</div></div><RecordList entries={work} edit={edit} {...opts} empty="Keep proof of your work here, so it’s ready when someone asks."/></>}
    {tab==='careerItem'&&<><div className="toolbar-fields"><label>Collection<select aria-label="Career collection" value={category} onChange={event=>setCategory(event.target.value)}><option value="">All records</option>{careerCategories.map(item=><option key={item}>{item}</option>)}</select></label><button className="primary" onClick={()=>add(category)}><Plus size={16}/>Add career record</button></div>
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
      <Actions name={'Add under '+goal.title}>{later.length>0&&<TextButton icon={Plus} onClick={()=>edit('goal',null,{parent:goal.id,goalPeriod:later[0],year:goal.year})}>Add {planningPeriods[later[0]].toLowerCase()} goal</TextButton>}
        <TextButton icon={Plus} onClick={()=>edit('milestone',null,{parent:goal.id})}>Milestone</TextButton>
        <TextButton icon={Plus} onClick={()=>edit('task',null,{parent:goal.id,date:today})}>Task</TextButton></Actions>
      {!!children.length&&<div className="goal-children">{children.map(child=>branch(child,visited))}</div>}
    </article>;
  }
  return <Window title="goal_hierarchy.tree" icon={Layers} collapsible={false}><div className="window-body">
    <div className="toolbar-fields"><label>Planning period<select aria-label="Planning period filter" value={filter} onChange={event=>setFilter(event.target.value)}><option value="">All periods</option>{Object.entries(planningPeriods).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><button className="primary" onClick={()=>edit('goal',null,{goalPeriod:filter||'five-year'})}><Plus size={16}/>Add top-level goal</button></div>
    {!!next.length&&<aside className="next-action"><h3>Possible next actions</h3>{next.slice(0,4).map(({goal,task,action})=><TextButton key={goal.id} onClick={()=>task?edit('task',task):edit('task',null,{parent:goal.id,title:action,date:today})}>{action}</TextButton>)}</aside>}
    {roots.length?roots.map(goal=>branch(goal)):<Empty>Start with a five-year goal and break it into smaller commitments.</Empty>}
  </div></Window>;
}

const resetGuides={
  Today:['What is actually needed today?','One necessary thing is enough.'],Sunday:['How was the week, and what would make the next one lighter?','Look at your calendar, food, clothes and rest.'],
  Monthly:['What do you want to carry into this month, and what can stay behind?','Check your goals, your money and your commitments.'],Annual:['What did this year teach you? What do you want more of?','Your yearbook and goals can help you remember.'],
  Study:['Which subject needs care first?','Start with one page or five flashcards.'],Career:['What is the next honest step in your work?','One message or one hour of practice counts.'],
  Financial:['What do you need to know about your money right now?','Knowing the number is already a step.'],Home:['Which corner would feel best to clear?','Ten minutes, one surface.'],Custom:['What are you beginning again?',''],
};
export function ResetPanel({records,today,complete}) {
  const {save}=useDesk();
  const [label,setLabel]=useState('Today');
  const [date,setDate]=useState(today);
  const [moves,setMoves]=useState({});
  const [actions,setActions]=useState({essential:'',future:'',rest:''});
  const [reflection,setReflection]=useState('');
  const [routine,setRoutine]=useState({});
  const [later,setLater]=useState([]);
  const [confirm,setConfirm]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const open=records.filter(record=>record.kind==='task'&&!record.done&&record.state!=='archived');
  const late=open.filter(record=>record.date&&record.date<today&&!record.recurrence);
  const candidates=[...late,...open.filter(record=>!late.includes(record))].slice(0,100);
  const chosen=candidates.filter(record=>moves[record.id]);
  const habits=records.filter(record=>record.kind==='habit'),goals=records.filter(record=>record.kind==='goal'&&!record.done),thisYear=Number(today.slice(0,4));
  const still=[[records.filter(record=>record.kind==='journal').length,'page','pages'],[records.filter(record=>record.kind==='task'&&record.done).length,'finished task','finished tasks'],[records.filter(record=>record.kind==='memory').length,'memory','memories'],[records.filter(record=>record.kind==='habitLog').length,'habit day','habit days']].filter(([count])=>count);
  // One question on the screen at a time, unless someone likes everything in view.
  const whole=useLayout().panels==='open',steps=['weigh',...(candidates.length?['matters','wait','letgo']:habits.length||goals.length?['wait']:[]),'next'],[step,setStep]=useState(0),[more,setMore]=useState(false);
  // Each answer takes its tasks off the next question, so nothing has to be decided twice.
  const turn=(record,action)=>setMoves({...moves,[record.id]:moves[record.id]===action?'':action});
  const choices=(action,list)=>{const mine=list.filter(record=>!moves[record.id]||moves[record.id]===action),shown=whole||more?mine:mine.slice(0,7);return <div className="reset-list" role="group" aria-label={{reschedule:'What still matters',wait:'What can wait',archive:'What you let go of'}[action]}>{shown.map(record=><label className="inline" key={record.id}><input type="checkbox" checked={moves[record.id]===action} onChange={()=>turn(record,action)}/><span>{record.title}{record.data?.due&&<small>deadline {record.data.due}</small>}</span></label>)}{!mine.length&&<p className="muted">Nothing is left here. Every task has an answer.</p>}{mine.length>shown.length&&<button type="button" className="text-button" onClick={()=>setMore(true)}>Show {mine.length-shown.length} more<Plus size={14}/></button>}</div>;};
  const once=candidates.filter(record=>!record.recurrence),undecided=list=>list.filter(record=>!moves[record.id]);
  const at=id=>whole||steps[step]===id,last=whole||step===steps.length-1;
  const all=(list,action)=>setMoves({...moves,...Object.fromEntries(list.map(record=>[record.id,action]))});
  return <form className="form" onSubmit={async event=>{
    event.preventDefault();
    if(!confirm){if(last)setConfirm(true);else{setStep(step+1);setMore(false);}return;}
    setBusy(true);setError('');
    try{
      await api('reset','POST',{label,date,reflection,actions,moves:chosen.map(record=>({id:record.id,version:record.version,action:moves[record.id],date}))});
      for(const habit of habits){const next=routine[habit.id];if(next!==undefined&&next!==(habit.state!=='archived'))await save({...habit,state:next?'':'archived'},true,true);}
      for(const goal of goals.filter(item=>later.includes(item.id)))await save({...goal,year:Math.max(goal.year||thisYear,thisYear)+1,date:''},true,true);
      await complete();
    }catch(error){setError(error.message);}
    finally{setBusy(false);}
  }}>{(whole||!step&&!confirm)&&<div className="reset-window" aria-hidden="true"><img src="/rooms/curtain.png" alt=""/><img src="/rooms/curtain.png" alt=""/></div>}<h2>Falling Forward</h2>
    {confirm?<><p>{chosen.length} task {chosen.length===1?'change':'changes'} and {Object.values(actions).filter(value=>value.trim()).length} new actions for {fullDate(localDate(date))}.{later.length>0&&' '+plural(later.length,'goal')+' will wait for another year.'} Nothing is deleted, and the changes stay in your reset history.</p>
      {chosen.length>0&&<ul>{chosen.map(record=><li key={record.id}>{record.title} · {moves[record.id]==='archive'?'Let go':moves[record.id]==='wait'?'Can wait, without a day':'Move to '+date}</li>)}</ul>}</>:
      <>{at('weigh')&&<><h3>What is weighing on you?</h3><p>You haven’t fallen behind. Write as much or as little as you like.</p><textarea aria-label="What is weighing on you?" rows={4} value={reflection} maxLength={30000} onChange={event=>setReflection(event.target.value)}/>{!!still.length&&<p className="still-yours">Still yours: {still.map(([count,one,many])=>plural(count,one,many)).join(', ')}. None of it went anywhere.</p>}
        <label>What kind of fresh start is it?<select aria-label="Reset type" value={label} onChange={event=>setLabel(event.target.value)}>{Object.keys(resetGuides).map(value=><option key={value}>{value}</option>)}</select></label>{label!=='Today'&&<p className="muted"><strong>{resetGuides[label][0]}</strong> {resetGuides[label][1]}</p>}</>}
        {at('matters')&&<><h3>What still matters?</h3><p>Choose what comes with you. A few is plenty.</p>{choices('reschedule',once)}<label className="inline-date">It moves to<input type="date" aria-label="New plan date" required value={date} onChange={event=>setDate(event.target.value)}/></label></>}
        {at('wait')&&<><h3>What can wait?</h3>{!!candidates.length&&<><p>These go back to your list without a day. Nothing will remind you.</p>{choices('wait',once)}{!whole&&undecided(once).length>1&&<button type="button" className="button" onClick={()=>all(undecided(once),'wait')}>All of these can wait</button>}</>}
          {!!habits.length&&<details><summary>Habits for this season</summary><p>Keep only the ones that fit. The others rest, with their history intact.</p><div className="reset-list">{habits.map(habit=><label key={habit.id} className="inline"><input type="checkbox" checked={routine[habit.id]??habit.state!=='archived'} onChange={event=>setRoutine({...routine,[habit.id]:event.target.checked})}/>{habit.title}</label>)}</div></details>}
          {!!goals.length&&<details><summary>Goals that belong to another year</summary><p>Untick one to move it a year on. Its milestones stay with it.</p><div className="reset-list">{goals.slice(0,60).map(goal=><label key={goal.id} className="inline"><input type="checkbox" checked={!later.includes(goal.id)} onChange={event=>setLater(event.target.checked?later.filter(id=>id!==goal.id):[...later,goal.id])}/>{goal.title} still belongs {goal.year?'in '+goal.year:'to now'}</label>)}</div></details>}</>}
        {at('letgo')&&<><h3>What can you let go of?</h3><p>Letting go isn’t failing. These move to Archived, where you can always find them.</p>{choices('archive',candidates)}{!whole&&undecided(candidates).length>1&&<button type="button" className="button" onClick={()=>all(undecided(candidates),'archive')}>Let all of these go</button>}</>}
        {at('next')&&<><h3>What is your next manageable step?</h3><p>Small enough to begin today. It can stay empty.</p><input aria-label="One essential action" placeholder="One small thing" value={actions.essential} maxLength={500} onChange={event=>setActions({...actions,essential:event.target.value})}/><Fold label="Something for later, and something restful">{Object.entries({future:'One future-oriented action',rest:'One restorative action'}).map(([id,title])=><label key={id}>{title}<input value={actions[id]} maxLength={500} onChange={event=>setActions({...actions,[id]:event.target.value})}/></label>)}</Fold></>}
      </>}
    <Failure text={error}/><div className="form-actions"><button className="primary" disabled={busy}>{confirm?'Begin again':last?'Review':'Next'}</button>{(confirm||!whole&&step>0)&&<button type="button" className="button" disabled={busy} onClick={()=>confirm?setConfirm(false):setStep(step-1)}>Back</button>}{!confirm&&!last&&step>0&&<button type="button" className="button plain" onClick={()=>setConfirm(true)}>That’s enough for today</button>}{!whole&&!confirm&&<small className="muted">Step {step+1} of {steps.length}</small>}</div>
  </form>;
}

const taskViews={list:'Task list',board:'Kanban',matrix:'Eisenhower'},otherViews={tree:'Subtasks',batch:'Batches',audit:'Time audit',inbox:'Inbox',archive:'Archived'};
// Three ways of looking at tasks side by side, and the rest behind one button that says which of them is open.
export function TaskViews({view,setView}) {
  return <Tabs items={{...taskViews,...otherViews}} most={4} value={view} onChange={setView} label="Task view"/>;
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
        {entry.date&&<small>{shortDate(entry.occurrence||entry.date)}{entry.time?' · '+entry.time:''}</small>}
      </div>
    </article>;
  }
  return <div className="task-desk">
    {view==='board'?<div className="kanban-wrap"><div className="kanban">{sections.map(([status,label])=><section key={status} aria-label={label+' column'} onDragOver={event=>{if(event.dataTransfer.types.includes('text/everforward-task'))event.preventDefault();}} onDrop={event=>{
      event.preventDefault();
      const id=event.dataTransfer.getData('text/everforward-task');
      const entry=entries.find(record=>record.id===id);
      if(entry)save({...entry,state:status,done:status==='done'},true);
    }}><h3>{label}</h3>{entries.filter(entry=>backlog(entry)===status).map(entry=>card(entry))}</section>)}</div></div>:
      view==='matrix'?<div className="two-windows">{quadrants.map(([title,filter])=><section className="matrix-block" key={title}><h3>{title}</h3>{entries.filter(entry=>!entry.done&&entry.state!=='archived'&&filter(entry)).map(entry=>card(entry,false))}</section>)}</div>:
      view==='audit'?<><div className="number-strip"><div><span>Estimated minutes</span><strong>{entries.some(entry=>entry.estimate)?planned:'Not set'}</strong></div><div><span>Actual minutes</span><strong>{entries.some(entry=>entry.actual)?actual:'Not set'}</strong></div><div><span>Tasks with both</span><strong>{entries.filter(entry=>entry.estimate&&entry.actual).length}</strong></div></div>{entries.filter(entry=>entry.estimate||entry.actual).map(entry=>card(entry,false))}</>:
      <div className="record-list">{entries.filter(entry=>view==='archive'?entry.state==='archived':entry.state!=='archived'&&(view!=='inbox'||backlog(entry)==='inbox')).map(entry=>card(entry,view==='archive'))}</div>}
    {view==='inbox'&&<TextButton icon={Plus} onClick={()=>edit('task',null,{state:'inbox',date:''})}>Capture an idea or task</TextButton>}
  </div>;
}
