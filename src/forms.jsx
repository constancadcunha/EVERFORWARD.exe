import React, { useEffect, useState } from 'react';
import { ArrowDownToLine, ArrowRight, FileUp, FolderPlus, Plus, Trash2 } from 'lucide-react';
import Papa from 'papaparse';
import { parseCalendar } from './calendar-import';
import { api,careerCategories,eventOnDate,identityTopics,kinds,planningPeriods,spaces,taskStates,themes } from './model';

export function Failure({text}) { return text ? <p role="alert" className="failure">{text}</p> : null; }

export function AuthForm({initial,complete,onForgot}) {
  const [signup,setSignup]=useState(initial!=='login');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  async function submit(event) {
    event.preventDefault();
    setError('');setBusy(true);
    const values=Object.fromEntries(new FormData(event.currentTarget));
    try { complete(await api(signup?'register':'login','POST',{...values,timeZone:Intl.DateTimeFormat().resolvedOptions().timeZone}),signup); }
    catch (failure) {setError(failure.message);}
    finally {setBusy(false);}
  }
  return <form className="form" onSubmit={submit}>
    <h2>{signup?'Make this place yours.':'Welcome back.'}</h2>
    <p>{signup?'Create a private workspace for your plans, notes, and memories.':'Open your private workspace.'}</p>
    {signup&&<label>Preferred name<input name="name" required maxLength={80} autoComplete="given-name" autoFocus/></label>}
    <label>Email<input name="email" type="email" required autoComplete="email" maxLength={254} autoFocus={!signup}/></label>
    <label>Password<input name="password" type="password" required minLength={12} maxLength={128} autoComplete={signup?'new-password':'current-password'}/>{signup&&<small>Use at least 12 characters.</small>}</label>
    {!signup&&onForgot&&<button type="button" className="button plain" onClick={onForgot}>Forgot password?</button>}
    <Failure text={error}/>
    <div className="form-actions"><button className="primary" disabled={busy}>{busy?'Opening…':signup?'Create workspace':'Sign in'}<ArrowRight size={16}/></button><button type="button" className="button plain" disabled={busy} onClick={()=>{setSignup(!signup);setError('');}}>{signup?'I already have an account':'Create an account'}</button></div>
  </form>;
}

const desktopWidgets={today:'Priorities and tasks',wellness:'Water and sleep',future:'Future preview',journal:'Journal',calendar:'Calendar and agenda',companion:'Companion room',habits:'Habits'};

export function ProfileForm({profile,onSave,onLogout,onDelete,onSkip,onRestore,onboarding,emailStatus}) {
  const [fields,setFields]=useState(profile);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [verificationSent,setVerificationSent]=useState(false);
  const [confirm,setConfirm]=useState(false);
  const update=(key,value)=>setFields({...fields,[key]:value});
  async function run(action) {
    setBusy(true);setError('');
    try {await action();}
    catch(failure){setError(failure.message);}
    finally {setBusy(false);}
  }
  if(confirm)return <form className="form" onSubmit={event=>{event.preventDefault();const password=new FormData(event.currentTarget).get('password');run(()=>onDelete(password));}}>
    <h2>Delete your account?</h2><p>Your workspace, records, and attachments will be permanently deleted.</p>
    <label>Confirm your password<input name="password" type="password" required minLength={12} autoComplete="current-password"/></label>
    <Failure text={error}/><div className="form-actions"><button type="button" className="button" onClick={()=>{setConfirm(false);setError('');}} disabled={busy}>Cancel</button><button className="danger" disabled={busy}>Delete account</button></div>
  </form>;
  return <form className="form" onSubmit={event=>{event.preventDefault();run(()=>onSave({...fields,onboarded:true}));}}>
    <h2>{onboarding?'Set up your desktop':'Make it yours'}</h2>
    <label>Preferred name<input required value={fields.name} maxLength={80} onChange={event=>update('name',event.target.value)}/></label>
    <label>Current chapter <small>Optional</small><input value={fields.chapter} maxLength={200} onChange={event=>update('chapter',event.target.value)}/></label>
    <label>Something you’re working toward <small>Optional</small><textarea value={fields.ambition} maxLength={500} onChange={event=>update('ambition',event.target.value)}/></label>
    <div className="form-grid">
      <label>Theme<select aria-label="Theme" value={fields.theme} onChange={event=>update('theme',event.target.value)}>{Object.entries(themes).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
      <label>Companion name<input value={fields.mascot} required maxLength={40} onChange={event=>update('mascot',event.target.value)}/></label>
      <label>Currency<select aria-label="Currency" value={fields.currency} onChange={event=>update('currency',event.target.value)}>{['EUR','USD','GBP','CAD','AUD','JPY','BRL'].map(code=><option key={code}>{code}</option>)}</select></label>
      <label>Daily water target<input type="number" value={fields.waterTarget} required min="1" max="20" onChange={event=>update('waterTarget',Number(event.target.value))}/></label>
      <label>Time zone<input list="timezones" value={fields.timeZone||''} required onChange={event=>update('timeZone',event.target.value)}/></label>
      <datalist id="timezones">{['UTC',...(Intl.supportedValuesOf?.('timeZone')||[])].map(zone=><option key={zone} value={zone}/>)}</datalist>
    </div>
    {!onboarding&&<details><summary>Rename folders</summary><div className="form-grid rename">{spaces.map(([id,label])=><label key={id}>{label}<input maxLength={24} placeholder={label} value={fields.labels[id]||''} onChange={event=>{const labels={...fields.labels};if(event.target.value.trim())labels[id]=event.target.value;else delete labels[id];update('labels',labels);}}/></label>)}</div></details>}
    {!onboarding&&<details><summary>Desktop widgets</summary><div className="form-grid rename">{Object.entries(desktopWidgets).map(([id,label])=><label key={id} className="inline"><input type="checkbox" checked={fields.desktopWidgets?.includes(id)??true} onChange={event=>{
      const enabled=fields.desktopWidgets||Object.keys(desktopWidgets);
      update('desktopWidgets',event.target.checked?[...enabled,id]:enabled.filter(widget=>widget!==id));
    }}/>{label}</label>)}</div></details>}
    <label className="inline"><input type="checkbox" checked={fields.motion} onChange={event=>update('motion',event.target.checked)}/> Enable small animations</label>
    <Failure text={error}/>
    <div className="form-actions"><button className="primary" disabled={busy}>{onboarding?'Open my desktop':'Save settings'}<ArrowRight size={15}/></button>{onboarding&&<button type="button" className="button plain" disabled={busy} onClick={onSkip}>Skip for now</button>}</div>
    {!onboarding&&emailStatus?.enabled&&<div className="account-actions"><span>{emailStatus.verified?'Email verified':'Verify your email to enable account recovery.'}</span>{!emailStatus.verified&&<button className="button" type="button" disabled={busy} onClick={()=>run(async()=>{await api('account/resend-verification','POST',{});setError('');setVerificationSent(true);})}>Send verification link</button>}{verificationSent&&<p role="status">Check your inbox for the verification link.</p>}</div>}
    {!onboarding&&<div className="account-actions"><a className="button" href="/api/export"><ArrowDownToLine size={15}/>Export backup</a><button type="button" className="button" disabled={busy} onClick={onRestore}>Restore backup</button><button type="button" className="button" disabled={busy} onClick={()=>run(onLogout)}>Sign out</button><button type="button" className="button plain danger-text" onClick={()=>setConfirm(true)}>Delete account</button></div>}
  </form>;
}

export function EntryForm({kind,entry,defaults,records,onSave,onDelete,draftScope,onHistory}) {
  const draftKey=draftScope?'everforward-draft:'+draftScope+':'+(entry?.id||kind):null;
  const [draft,setDraft]=useState(()=>{
    const initial={title:'',notes:'',date:'',time:'',done:false,priority:false,amount:kind==='water'?1:'',parent:'',url:'',category:'',creator:'',state:'',rating:0,energy:0,target:0,project:'',trip:'',recurrence:'',recurrenceEnd:'',duration:0,estimate:0,actual:0,intensity:'',importance:'',urgent:false,important:false,dependencies:[],goalPeriod:'',success:'',nextAction:'',company:'',skill:'',level:0,...defaults,...entry,kind};
    try {
      const cached=draftKey&&JSON.parse(sessionStorage.getItem(draftKey));
      if(cached&&cached.version===initial.version)return {...initial,...cached.draft};
    } catch { /* Draft storage may be disabled in the browser. */ }
    return initial;
  });
  const [draftTouched,setDraftTouched]=useState(false);
  const clearDraft=()=>{try{if(draftKey)sessionStorage.removeItem(draftKey);}catch{}};
  useEffect(()=>{
    try{
      if(draftKey&&draftTouched)sessionStorage.setItem(draftKey,JSON.stringify({version:entry?.version,draft}));
    }catch{}
  },[draftKey,draft,draftTouched,entry?.version]);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [confirm,setConfirm]=useState(false);
  const update=(key,value)=>{setDraftTouched(true);setDraft({...draft,[key]:value});};
  const label=kinds[kind][0];
  const hasAmount=['transaction','water','sleep','budgetLimit','saving','workout','focus'].includes(kind);
  const notesLabel={workout:'Exercises, sets, reps and notes',meal:'Ingredients, instructions and notes',trip:'Itinerary, packing and notes',intention:'What matters, and one action you can take',reflection:'What happened, what helped, and what you want to carry forward',goal:'Why it matters / success criteria',journal:'Entry'}[kind]||'Notes';
  const titleField={transaction:'Description',budgetLimit:'Budget name',workout:'Workout name',meal:'Meal name',vision:'Caption'};
  const dateLabel={goal:'Target date',milestone:'Target date',workout:'Training date',book:'Reading date',movie:'Watch date',trip:'Departure date'};
  const stateChoices={book:['To read','Reading','Read','Paused'],movie:['Watchlist','Watched'],project:['Planned','In progress','On hold','Completed'],workout:['Planned','Completed'],meal:['Planned','Logged'],challenge:['Planned','Active','Completed'],trip:['Planning','Booked','Visited']};
  const categoryLabel={planNote:'Period (daily, weekly, monthly)',transaction:'Category',budgetLimit:'Category',saving:'Category',book:'Genre',movie:'Genre',favorite:'Category',hobby:'Category',meal:'Meal type',vision:'Board',memory:'Collection',trip:'Destination'};
  const amountLabel={transaction:'Amount (negative for an expense)',budgetLimit:'Monthly limit',saving:'Saved so far',workout:'Duration in minutes',focus:'Duration in minutes',water:'Glasses',sleep:'Hours slept'};
  const links=records.filter(record=>record.id!==entry?.id&&(record.kind===(kind==='habitLog'?'habit':'goal')||kind==='task'&&record.kind==='task'));
  const eligibleParents=kind==='goal'&&draft.goalPeriod?links.filter(record=>!record.goalPeriod||Object.keys(planningPeriods).indexOf(record.goalPeriod)<Object.keys(planningPeriods).indexOf(draft.goalPeriod)):links;
  const toMinutes=time=>{
    const [hour,minute]=time.split(':').map(Number);
    return hour*60+minute;
  };
  const draftStart=draft.time?toMinutes(draft.time):null;
  const conflicts=kind==='event'&&draft.date&&draftStart!==null?records.filter(record=>{
    if(record.id===entry?.id||!record.time||!eventOnDate(record,draft.date))return false;
    const start=toMinutes(record.time);
    return draftStart<start+Math.max(1,record.duration||0)&&start<draftStart+Math.max(1,Number(draft.duration)||0);
  }):[];
  const isAutoTitle=['water','sleep','habitLog','checkin'].includes(kind);
  async function run(action){
    setError('');setBusy(true);
    try {await action();}
    catch(failure){setError(failure.message);}
    finally{setBusy(false);}
  }
  return <form className="form" onSubmit={event=>{event.preventDefault();run(async()=>{await onSave({...draft,title:isAutoTitle?label:draft.title,amount:Number(draft.amount),target:Number(draft.target),goalPeriod:draft.goalPeriod||undefined,estimate:Number(draft.estimate),actual:Number(draft.actual),level:Number(draft.level),year:draft.year?Number(draft.year):undefined,duration:Number(draft.duration),recurrenceEnd:draft.recurrence?draft.recurrenceEnd:'',done:kind==='task'&&draft.state?draft.state==='done':stateChoices[kind]?['Read','Watched','Completed','Logged','Visited'].includes(draft.state):draft.done});clearDraft();});}}>
    <h2>{entry?'Edit '+label.toLowerCase():'New '+label.toLowerCase()}</h2>
    {!isAutoTitle&&<label>{titleField[kind]||'Title'}<input autoFocus required maxLength={500} value={draft.title} onChange={event=>update('title',event.target.value)}/></label>}
    {kind!=='habit'&&kind!=='attachment'&&<div className="form-grid">
      <label>{dateLabel[kind]||'Date'}<input type="date" required={['event','water','sleep','transaction','habitLog','budgetLimit','reminder','checkin','focus','planNote'].includes(kind)} value={draft.date} onChange={event=>update('date',event.target.value)}/></label>
      {['event','reminder'].includes(kind)&&<label>Local time<input type="time" required={kind==='reminder'} value={draft.time} onChange={event=>update('time',event.target.value)}/></label>}
    </div>}
    {['event','task'].includes(kind)&&<div className="form-grid"><label>Repeat<select aria-label="Repeat" value={draft.recurrence} onChange={event=>update('recurrence',event.target.value)}><option value="">Once</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="yearly">Yearly</option></select></label>{kind==='event'&&<label>Duration in minutes<input type="number" min="0" max="1440" value={draft.duration||''} onChange={event=>update('duration',event.target.value)}/></label>}{draft.recurrence&&<label>Repeat through<input type="date" min={draft.date} value={draft.recurrenceEnd} onChange={event=>update('recurrenceEnd',event.target.value)}/></label>}</div>}
    {!!conflicts.length&&<p role="status">This time overlaps {conflicts.map(record=>record.title).join(', ')}.</p>}
    {hasAmount&&<label>{amountLabel[kind]}<input type="number" step={['water','workout'].includes(kind)?'1':'0.01'} required={kind!=='workout'} value={draft.amount} onChange={event=>update('amount',event.target.value)}/></label>}
    {['task','goal','milestone','journal','memory','media','habitLog','article','project','vision','intention','reflection','book','movie','challenge','skill','careerRole','careerItem'].includes(kind)&&<label>{kind==='habitLog'?'Habit':kind==='goal'?'Parent goal':kind==='task'?'Goal or parent task':'Linked goal'}<select required={['habitLog','milestone'].includes(kind)} aria-label={kind==='habitLog'?'Habit':kind==='goal'?'Parent goal':kind==='task'?'Goal or parent task':'Linked goal'} value={draft.parent} onChange={event=>update('parent',event.target.value)}><option value="">Choose {kind==='habitLog'?'a habit':'a goal'}</option>{eligibleParents.map(record=><option key={record.id} value={record.id}>{record.title}</option>)}</select></label>}
    {['article','media','memory','vision','book','movie','hobby','favorite','trip','careerRole','careerItem','skill'].includes(kind)&&<label>Link<input type="url" value={draft.url} onChange={event=>update('url',event.target.value)}/></label>}
    {['task','event','workout','article','focus','careerItem'].includes(kind)&&<label>Linked project<select aria-label="Linked project" value={draft.project} onChange={event=>update('project',event.target.value)}><option value="">None</option>{records.filter(record=>record.kind==='project').map(record=><option key={record.id} value={record.id}>{record.title}</option>)}</select></label>}
    {['event','task','transaction','memory'].includes(kind)&&<label>Linked trip<select aria-label="Linked trip" value={draft.trip} onChange={event=>update('trip',event.target.value)}><option value="">None</option>{records.filter(record=>record.kind==='trip').map(record=><option key={record.id} value={record.id}>{record.title}</option>)}</select></label>}
    {['transaction','budgetLimit','saving'].includes(kind)&&<label>Currency<select aria-label="Currency" value={draft.currency||''} onChange={event=>update('currency',event.target.value||undefined)}><option value="">Workspace default</option>{['EUR','USD','GBP','CAD','AUD','JPY','BRL'].map(code=><option key={code}>{code}</option>)}</select></label>}
    {kind==='task'&&<>
      <div className="form-grid">
        <label>Status<select aria-label="Task status" value={draft.state} onChange={event=>update('state',event.target.value)}><option value="">Unassigned</option>{Object.entries(taskStates).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
        <label>Priority level<select aria-label="Priority level" value={draft.importance} onChange={event=>update('importance',event.target.value)}><option value="">None</option>{['low','normal','high','urgent'].map(value=><option key={value}>{value}</option>)}</select></label>
        <label>Estimated minutes<input type="number" min="0" max="1440" value={draft.estimate||''} onChange={event=>update('estimate',event.target.value)}/></label>
        <label>Actual minutes<input type="number" min="0" max="1440" value={draft.actual||''} onChange={event=>update('actual',event.target.value)}/></label>
        <label>Energy needed<select aria-label="Energy needed" value={draft.intensity} onChange={event=>update('intensity',event.target.value)}><option value="">Not set</option>{['low','medium','high'].map(value=><option key={value}>{value}</option>)}</select></label>
        <label>Time block starts<input type="time" value={draft.time} onChange={event=>update('time',event.target.value)}/></label>
      </div>
      <div className="form-actions"><label className="inline"><input type="checkbox" checked={draft.urgent} onChange={event=>update('urgent',event.target.checked)}/>Urgent</label><label className="inline"><input type="checkbox" checked={draft.important} onChange={event=>update('important',event.target.checked)}/>Important</label></div>
    </>}
    {kind==='goal'&&<div className="form-grid">
      <label>Planning period<select aria-label="Planning period" value={draft.goalPeriod} onChange={event=>update('goalPeriod',event.target.value)}><option value="">Unassigned</option>{Object.entries(planningPeriods).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
      <label>Success criteria<input value={draft.success} maxLength={4000} onChange={event=>update('success',event.target.value)}/></label>
    </div>}
    {['goal','task','milestone','careerItem'].includes(kind)&&<label>Next action<input value={draft.nextAction} maxLength={500} onChange={event=>update('nextAction',event.target.value)}/></label>}
    {['goal','task'].includes(kind)&&<details><summary>Dependencies ({draft.dependencies.length})</summary><div className="dependency-list">{records.filter(record=>record.kind===kind&&record.id!==entry?.id).map(record=><label key={record.id} className="inline"><input type="checkbox" checked={draft.dependencies.includes(record.id)} disabled={draft.dependencies.length>=24&&!draft.dependencies.includes(record.id)} onChange={event=>update('dependencies',event.target.checked?[...draft.dependencies,record.id]:draft.dependencies.filter(id=>id!==record.id))}/>{record.title}</label>)}</div></details>}
    {kind==='careerRole'&&<label>Company or organization<input value={draft.company} required maxLength={160} onChange={event=>update('company',event.target.value)}/></label>}
    {kind==='careerItem'&&<>
      <label>Career category<select aria-label="Career category" value={draft.category} required onChange={event=>update('category',event.target.value)}><option value="">Choose</option>{careerCategories.map(category=><option key={category}>{category}</option>)}</select></label>
      <label>Linked skill<select aria-label="Linked skill" value={draft.skill} onChange={event=>update('skill',event.target.value)}><option value="">Choose</option>{records.filter(record=>record.kind==='skill').map(record=><option key={record.id} value={record.id}>{record.title}</option>)}</select></label>
    </>}
    {kind==='skill'&&<div className="form-grid"><label>Current level (0–10)<input type="number" min="0" max="10" value={draft.level} onChange={event=>update('level',event.target.value)}/></label><label>Target level (1–10)<input type="number" min="1" max="10" required value={draft.target||''} onChange={event=>update('target',event.target.value)}/></label></div>}
    {kind==='identity'&&<label>Topic<select aria-label="Personal topic" value={draft.category} onChange={event=>update('category',event.target.value)}><option value="">General</option>{identityTopics.map(topic=><option key={topic}>{topic}</option>)}</select></label>}
    {kind==='lifeArea'&&<div className="form-grid"><label>Life area<input required maxLength={80} value={draft.category} onChange={event=>update('category',event.target.value)}/></label><label>Your rating (0–10)<input type="number" min="0" max="10" required value={draft.level} onChange={event=>update('level',event.target.value)}/></label></div>}
    {categoryLabel[kind]&&<label>{categoryLabel[kind]}<input maxLength={80} required={kind==='budgetLimit'} value={draft.category} onChange={event=>update('category',event.target.value)} list={kind==='transaction'?'budget-categories':undefined}/>{kind==='transaction'&&<datalist id="budget-categories">{[...new Set(records.filter(record=>record.kind==='budgetLimit').map(record=>record.category))].map(category=><option key={category} value={category}/>)}</datalist>}</label>}
    {['book','movie','media'].includes(kind)&&<label>{kind==='movie'?'Director':'Author or creator'}<input maxLength={160} value={draft.creator} onChange={event=>update('creator',event.target.value)}/></label>}
    {stateChoices[kind]&&<label>Status<select aria-label="Status" value={draft.state} onChange={event=>update('state',event.target.value)}><option value="">Choose a status</option>{stateChoices[kind].map(value=><option key={value}>{value}</option>)}</select></label>}
    {['book','movie','checkin'].includes(kind)&&<label>{kind==='checkin'?'Mood (1 to 5)':'Rating (optional)'}<select aria-label={kind==='checkin'?'Mood':'Rating'} required={kind==='checkin'} value={draft.rating||''} onChange={event=>update('rating',Number(event.target.value))}><option value="">Choose</option>{[1,2,3,4,5].map(value=><option key={value}>{value}</option>)}</select></label>}
    {kind==='checkin'&&<label>Energy (1 to 5)<select aria-label="Energy" required value={draft.energy||''} onChange={event=>update('energy',Number(event.target.value))}><option value="">Choose</option>{[1,2,3,4,5].map(value=><option key={value}>{value}</option>)}</select></label>}
    {kind==='saving'&&<label>Savings target<input type="number" step="0.01" min="0.01" required value={draft.target||''} onChange={event=>update('target',event.target.value)}/></label>}
    {kind==='goal'&&<label>Roadmap year<input type="number" min="1900" max="9999" value={draft.year||''} onChange={event=>update('year',event.target.value)}/></label>}
    <label>{notesLabel}<textarea aria-label={notesLabel} rows={kind==='journal'?7:3} maxLength={30000} value={draft.notes} onChange={event=>update('notes',event.target.value)}/></label>
    {['task','milestone','media','reminder','careerItem','goal','project'].includes(kind)&&!(kind==='task'&&draft.state)&&<label className="inline"><input type="checkbox" checked={draft.done} onChange={event=>update('done',event.target.checked)}/> Completed</label>}
    {kind==='task'&&<label className="inline"><input type="checkbox" checked={draft.priority} onChange={event=>update('priority',event.target.checked)}/> Mark as a priority</label>}
    {entry?.asset&&<a className="file-link" href={'/api/assets/'+entry.asset}><ArrowDownToLine size={14}/>Download attachment</a>}
    {entry&&onHistory&&['goal','task','identity','lifeArea'].includes(kind)&&<button type="button" className="button" onClick={()=>onHistory(entry)}>View revision history</button>}
    <Failure text={error}/>
    {confirm?<div className="form-actions"><span>Delete this record?</span><button type="button" className="button" onClick={()=>setConfirm(false)} disabled={busy}>Cancel</button><button type="button" className="danger" onClick={()=>run(async()=>{await onDelete(entry);clearDraft();})} disabled={busy}>Delete</button></div>:<div className="form-actions"><button className="primary" disabled={busy}>{busy?'Saving…':'Save '+label.toLowerCase()}</button>{entry&&<button type="button" className="button plain danger-text" onClick={()=>setConfirm(true)}><Trash2 size={15}/>Delete</button>}</div>}
  </form>;
}

const destinations=['task','event','goal','journal','transaction','book','movie','media','memory','article','project','workout','meal','trip'];
const importFields=['title','date','time','notes','amount','url','creator','category','state'];
function mappedRecord(row,mapping,kind) {
  const values=Object.fromEntries(importFields.map(field=>[field,mapping[field]?row[mapping[field]]??'':'']));
  const state = kind==='book' ? ({read:'Read','currently-reading':'Reading','to-read':'To read'}[values.state.toLowerCase()]||values.state) : values.state;
  const done=state==='Read'||state==='Watched';
  return {...values,date:values.date.replace(/^(\d{4})\/(\d{2})\/(\d{2})$/,'$1-$2-$3'),state,done,kind,amount:Number(values.amount||0)};
}

export function ImportForm({space,complete,timeZone,history}) {
  const [kind,setKind]=useState(destinations.find(candidate=>kinds[candidate][1]===space)||'task');
  const [mode,setMode]=useState('records');
  const [source,setSource]=useState('');
  const [file,setFile]=useState(null);
  const [rows,setRows]=useState([]);
  const [columns,setColumns]=useState([]);
  const [mapping,setMapping]=useState({});
  const [preview,setPreview]=useState([]);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [result,setResult]=useState(null);
  const [dragging,setDragging]=useState(false);
  const [warning,setWarning]=useState('');
  function selectFile(next) {
    setFile(next||null);setPreview([]);setError('');setWarning('');setRows([]);setColumns([]);
  }
  function applyMapping(map= mapping,nextRows=rows,nextKind=kind) {
    setPreview(nextRows.map(row=>mappedRecord(row,map,nextKind)));
  }
  async function parse() {
    setError('');setWarning('');setPreview([]);setColumns([]);setRows([]);
    try {
      const input=file?await file.text():source;
      if(!input.trim()) throw new Error('Choose a file or paste some records.');
      if(input.length>900000) throw new Error('Use a smaller structured file, up to 900,000 characters.');
      if(file?.name.toLowerCase().endsWith('.ics')||input.trimStart().startsWith('BEGIN:VCALENDAR')){
        const parsed=parseCalendar(input,timeZone);
        if(parsed.omitted.length)setWarning('Skipped '+parsed.omitted.length+' unsupported event'+(parsed.omitted.length===1?'':'s')+'. '+parsed.omitted.slice(0,3).join('; '));
        if(!parsed.records.length||parsed.records.length>300)throw new Error('Use a batch of 1–300 supported calendar events.');
        setKind('event');setPreview(parsed.records);return;
      }
      let data;
      if(file?.name.toLowerCase().endsWith('.json')||/^[\s]*[\[{]/.test(input)){
        const parsed=JSON.parse(input);data=Array.isArray(parsed)?parsed:parsed.records;
        if(!Array.isArray(data)||data.some(row=>!row||Array.isArray(row)||typeof row!=='object'))throw new Error('Provide a JSON array of records.');
      }else if(file?.name.toLowerCase().endsWith('.csv')||input.split('\n')[0].includes(',')){
        const parsed=Papa.parse(input,{header:true,skipEmptyLines:'greedy',transformHeader:value=>value.trim()});
        if(parsed.errors.length)throw new Error('Check the CSV headers and rows. '+parsed.errors[0].message);
        data=parsed.data;
      }else if(!file||/\.(txt|md)$/i.test(file.name)){
        data=input.split(/\r?\n/).map(line=>line.trim()).filter(Boolean).map(title=>({title}));
      }else throw new Error('Structured preview accepts CSV, JSON, TXT, Markdown and ICS. Use attachment mode for other files.');
      if(!data.length||data.length>300)throw new Error('Use a batch of 1–300 records.');
      const keys=[...new Set(data.flatMap(Object.keys))].slice(0,100);
      const aliases={title:['title','name','description','task','goal','track','movie'],date:['date','due date','published date'],time:['time'],notes:['notes','body','review'],amount:['amount','value'],url:['url','link','letterboxd uri'],creator:['creator','author','director'],category:['category','genre'],state:['state','status','exclusive shelf']};
      const nextMap=Object.fromEntries(importFields.map(field=>[field,keys.find(key=>aliases[field].includes(key.toLowerCase()))||'']));
      const normalized=data.map(row=>Object.fromEntries(keys.map(key=>[key,['string','number'].includes(typeof row[key])?String(row[key]):''])));
      setRows(normalized);setColumns(keys);setMapping(nextMap);applyMapping(nextMap,normalized);
    }catch(failure){setError(failure.message);}
  }
  async function commit() {
    setError('');setBusy(true);
    try{
      if(mode==='attachment'){
        const entry=await api('assets?'+new URLSearchParams({name:file.name,kind}), 'POST',file);
        setResult('Saved '+entry.title+' as a private attachment.');
      }else{
        const {added,skipped}=await api('import','POST',preview);
        setResult('Imported '+added.length+' '+(added.length===1?'record':'records')+'.'+(skipped?' Skipped '+skipped+' duplicate'+(skipped===1?'':'s')+'.':''));
      }
      await complete();
    }catch(failure){setError(failure.message);}
    finally{setBusy(false);}
  }
  if(result)return <div className="form"><h2>Import complete</h2><p role="status">{result}</p><button className="button" onClick={history}>View import history</button></div>;
  return <div className="form">
    <h2>Bring something with you.</h2><button className="button" onClick={history}>View import history</button>
    <div className="form-grid">
      <label>Import as<select aria-label="Import as" value={mode} onChange={event=>{setMode(event.target.value);selectFile(null);if(event.target.value==='attachment')setKind('attachment');else setKind('task');}}><option value="records">Structured records</option><option value="attachment">Private attachment</option></select></label>
      <label>Destination<select aria-label="Destination" value={kind} onChange={event=>{setKind(event.target.value);applyMapping(mapping,rows,event.target.value);setWarning('');}}>{(mode==='attachment'?['attachment','journal','goal','memory','media','task','article']:destinations).map(key=><option value={key} key={key}>{kinds[key][0]}</option>)}</select></label>
    </div>
    <label className={'drop-zone '+(dragging?'dragging':'')} onDragOver={event=>{event.preventDefault();setDragging(true);}} onDragLeave={()=>setDragging(false)} onDrop={event=>{event.preventDefault();setDragging(false);selectFile(event.dataTransfer.files[0]);}}>
      <FileUp size={23}/><span>{file?.name||'Choose or drop a file'}</span><small>{mode==='records'?'CSV, JSON, TXT, Markdown, ICS':'Any file up to 12 MB'}</small><input type="file" key={mode} accept={mode==='records'?'.csv,.json,.txt,.md,.ics':undefined} onChange={event=>selectFile(event.target.files[0])}/>
    </label>
    {mode==='records'&&<>
      {!file&&<label>Or paste records<textarea rows={3} value={source} onChange={event=>{setSource(event.target.value);setPreview([]);setRows([]);setColumns([]);}} placeholder="One title per line, CSV, or JSON"/></label>}
      <button className="button" onClick={parse}>Preview records<ArrowRight size={15}/></button>
      {preview.length>0&&<>
        {columns.length>0&&<details><summary>Map source columns</summary><div className="form-grid rename">{importFields.map(field=><label key={field}>{field}<select value={mapping[field]} onChange={event=>{const map={...mapping,[field]:event.target.value};setMapping(map);applyMapping(map);}}><option value="">None</option>{columns.map(column=><option key={column}>{column}</option>)}</select></label>)}</div></details>}
        <div className="import-preview">{preview.map((entry,index)=><div className="form-grid" key={index}><label>Title<input value={entry.title} onChange={event=>setPreview(preview.map((record,i)=>i===index?{...record,title:event.target.value}:record))}/></label><label>Date<input placeholder="YYYY-MM-DD" value={entry.date} onChange={event=>setPreview(preview.map((record,i)=>i===index?{...record,date:event.target.value}:record))}/></label></div>)}</div>
      </>}
    </>}
    {warning&&<p role="status">{warning}</p>}
    <Failure text={error}/>
    {(mode==='attachment'?file:preview.length>0)&&<button className="primary" disabled={busy} onClick={commit}>{busy?'Importing…':mode==='attachment'?'Save attachment':'Confirm '+preview.length+(preview.length===1?' record':' records')}<FolderPlus size={16}/></button>}
  </div>;
}

export function NewMenu({open,space}) {
  const entries=Object.keys(kinds).filter(key=>!['habitLog','attachment','photostrip','collectionEntry','reset','taskLog','companionChat'].includes(key));
  const sorted=[...entries.filter(key=>kinds[key][1]===space),...entries.filter(key=>kinds[key][1]!==space)];
  return <div className="quick-menu"><p>What would you like to capture?</p><div>{sorted.map(key=>{const [label,,Icon]=kinds[key];return <button key={key} className="button" onClick={()=>open(key)}><Icon size={16}/>{label}<Plus size={14}/></button>;})}</div></div>;
}

export function RestoreForm({complete}) {
  const [backup,setBackup]=useState(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  async function pick(event) {
    const file=event.target.files?.[0];
    setError('');setBackup(null);
    if(!file)return;
    try{
      if(file.size>150*1024*1024)throw new Error('Choose a backup smaller than 150 MB.');
      const parsed=JSON.parse(await file.text());
      if(parsed.schema!==1||!Array.isArray(parsed.records)||!Array.isArray(parsed.assets))throw new Error('Choose an EVERFORWARD.exe account export.');
      setBackup(parsed);
    }catch(failure){setError(failure instanceof SyntaxError?'This file could not be read as an EVERFORWARD.exe backup.':failure.message);}
  }
  return <div className="form"><h2>Restore a workspace backup</h2>
    <p>Merge records and files from an account export. Records in this workspace keep their current values.</p>
    <label>Account export<input type="file" accept=".json,application/json" onChange={pick} disabled={busy}/></label>
    {backup&&<p>{backup.records.length} records and {backup.assets.length} attachments in this backup.</p>}
    <Failure text={error}/>
    <button className="primary" disabled={!backup||busy} onClick={async()=>{
      setBusy(true);setError('');
      try{const result=await api('restore','POST',backup);await complete(result);}
      catch(failure){setError(failure.message);}
      finally{setBusy(false);}
    }}>{busy?'Restoring…':'Confirm restore'}</button>
  </div>;
}

export function SyncPanel({supportsOffline,offlineEnabled,pending,conflict,online,enable,disable,retry,discard}) {
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [confirm,setConfirm]=useState(false);
  async function run(action) {
    setError('');setBusy(true);
    try{await action();}
    catch(error){setError(error.message);}
    finally{setBusy(false);}
  }
  return <div className="form"><h2>Offline workspace</h2>
    {!supportsOffline?<p>This browser lacks the local storage and locking needed for offline edits.</p>:offlineEnabled?
      <p>Your private records are stored in this browser profile. Create or edit records while offline, then reconnect to sync them. File uploads, imports, and deletions require a connection.</p>:
      <p>Enable offline editing on a device you trust. Anyone with access to this browser profile can access its locally stored records.</p>}
    {!!pending.length&&<div><p>{pending.length} pending {pending.length===1?'edit':'edits'}.</p><ul>{pending.slice(0,20).map(item=><li key={item.operation}>{item.preview.title}</li>)}</ul></div>}
    {conflict&&<div className="failure" role="status">
      <strong>{pending[0]?.preview.title}</strong><p>{conflict.message} You can discard the local edits to this record and reopen the saved version.</p>
      {confirm?<button type="button" className="danger" disabled={busy||!online} onClick={()=>run(async()=>{await discard(conflict.operation);setConfirm(false);})}>Confirm discard</button>:<button className="button" type="button" onClick={()=>setConfirm(true)}>Discard local edits to this record</button>}
    </div>}
    <Failure text={error}/>
    <div className="form-actions">
      {supportsOffline&&!offlineEnabled&&<button className="primary" type="button" disabled={busy||!online} onClick={()=>run(enable)}>Enable on this device</button>}
      {offlineEnabled&&<><button className="button" type="button" disabled={busy||!online} onClick={()=>run(retry)}>Sync now</button><button className="button" type="button" disabled={busy||!!pending.length||!online} onClick={()=>run(disable)}>Remove offline copy</button></>}
    </div>
  </div>;
}

export function AccountRecovery({mode,token,close,complete}) {
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [sent,setSent]=useState(false);
  const verify=mode==='verify';
  const reset=mode==='recover';
  async function submit(event) {
    event.preventDefault();
    const values=Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);setError('');
    try{
      if(verify)await api('account/verify-email','POST',{token});
      else if(reset)await api('account/reset-password','POST',{token,password:values.password});
      else await api('account/request-recovery','POST',{email:values.email});
      if(verify||reset)await complete(mode);else setSent(true);
    }catch(error){setError(error.message);}
    finally{setBusy(false);}
  }
  if(sent)return <div className="form"><h2>Check your email</h2><p>If a verified account matches that address, it will receive a reset link.</p><button className="button" onClick={close}>Back to sign in</button></div>;
  return <form className="form" onSubmit={submit}><h2>{verify?'Verify your email':reset?'Choose a new password':'Recover your account'}</h2>
    {verify?<p>Confirm that you want to use the verification link from your email.</p>:reset?<label>New password<input type="password" name="password" minLength={12} maxLength={128} required autoComplete="new-password"/></label>:<label>Email address<input name="email" type="email" required autoComplete="email"/></label>}
    <Failure text={error}/><button className="primary" disabled={busy}>{verify?'Verify email':reset?'Reset password':'Request reset link'}</button>
  </form>;
}

export function ImportHistory({changed}) {
  const [values,setValues]=useState(null);
  const [error,setError]=useState('');
  const [confirm,setConfirm]=useState('');
  const [busy,setBusy]=useState(false);
  async function load(){setValues(await api('import-history'));}
  useEffect(()=>{
    let active=true;
    api('import-history').then(value=>{if(active)setValues(value);}).catch(error=>{if(active)setError(error.message);});
    return()=>{active=false;};
  },[]);
  return <section className="form"><h2>Import history</h2>
    <p>Undo a batch while its imported records are unchanged and other records don’t link to them.</p>
    {!values&&!error&&<p>Loading imports…</p>}
    {values?.length===0&&<p>No imports recorded yet.</p>}
    {values?.map(batch=><details className="revision" key={batch.id}><summary>{new Date(batch.created).toLocaleString()} · {batch.rows.length} added · {batch.skipped} skipped{batch.undone?' · undone':''}</summary>
      <ul>{batch.rows.map(row=><li key={row.id}>{row.title}</li>)}</ul>
      {!batch.undone&&batch.rows.length>0&&(confirm===batch.id?<button className="danger" disabled={busy} onClick={async()=>{
        setBusy(true);setError('');
        try{await api('import-history/'+batch.id+'/undo','POST',{});await load();await changed();setConfirm('');}
        catch(error){setError(error.message);}
        finally{setBusy(false);}
      }}>Confirm undo for {batch.rows.length} records</button>:<button className="button plain danger-text" onClick={()=>setConfirm(batch.id)}>Undo this import</button>)}
    </details>)}
    <Failure text={error}/>
  </section>;
}
