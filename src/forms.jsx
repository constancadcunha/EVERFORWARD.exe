import React, { useEffect, useRef, useState } from 'react';
import { HoldButton } from './motion';
import { ArrowDownToLine, ArrowRight, Droplets, Link2, Plus, Timer, Trash2 } from './glyphs.js';
import { api,careerCategories,eventOnDate,identityTopics,kinds,planningPeriods,retired,taskStates } from './model';
import { handwritten,assetIds,details,forms,mealTypes } from './catalogue';
import { InkPad } from './ink';
import { minutesOf } from './dates';
import { PageDetails } from './connections';
import { DetailFields,RecordExtras,isFirstDetail } from './fields';
import { Fold,useLayout } from './components';
import { Dictate,RichEditor } from './rich';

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
    <h2>{signup?'Make this place yours.':'Good to see you again.'}</h2>
    <p>{signup?'Create a private workspace for your plans, notes, and memories.':'Open your private workspace.'}</p>
    {signup&&<label>Preferred name<input name="name" required maxLength={80} autoComplete="given-name" autoFocus/></label>}
    <label>Email<input name="email" type="email" required autoComplete="email" maxLength={254} autoFocus={!signup}/></label>
    <label>Password<input name="password" type="password" required minLength={12} maxLength={128} autoComplete={signup?'new-password':'current-password'}/>{signup&&<small>Use at least 12 characters.</small>}</label>
    {!signup&&onForgot&&<button type="button" className="button plain" onClick={onForgot}>Forgot password?</button>}
    <Failure text={error}/>
    <div className="form-actions"><button data-busy={busy||undefined} className="primary" disabled={busy}>{busy?'Opening…':signup?'Create workspace':'Sign in'}<ArrowRight size={16}/></button><button type="button" className="button plain" disabled={busy} onClick={()=>{setSignup(!signup);setError('');}}>{signup?'I already have an account':'Create an account'}</button></div>
  </form>;
}

/* A form asks for the essentials first. A field with a key is optional: it waits behind "More details"
   unless its kind needs it early, or it already holds something. What is early is settled once, so nothing moves while someone types. */
const early={task:['date'],goal:['goalPeriod'],event:['recurrence'],reminder:['recurrence'],transaction:['category'],budgetLimit:['category'],book:['creator','state','rating'],movie:['state','rating'],memory:['date'],trip:['date','state'],article:['url'],bookmark:['url'],resource:['url'],feedSource:['url'],recurring:['recurrence'],project:['state'],milestone:['parent','date'],habitLog:['parent'],careerRole:['url'],identity:['category','date']};
const usual=['date','creator','state','amount'];
const nameOf=node=>/\.\$([^/]+)$/.exec(node.key||'')?.[1];
function Essentials({kind,initial,more,children}) {
  const whole=useLayout().panels==='open';
  const [first]=useState(()=>new Set([...early[kind]||usual,...Object.entries(initial).filter(([,value])=>Array.isArray(value)?value.length:value).map(([key])=>key)]));
  const nodes=React.Children.toArray(children),wait=whole?[]:nodes.filter(node=>nameOf(node)&&!first.has(nameOf(node)));
  return <>{nodes.filter(node=>!wait.includes(node))}{(!!wait.length||!!more)&&<details className="optional-fields" open={whole||undefined}><summary>More details</summary><div>{wait}{more}</div></details>}</>;
}
export function EntryForm({kind,entry,defaults,records,onSave,onDelete,draftScope,onHistory,onShare}) {
  const draftKey=draftScope?'everforward-draft:'+draftScope+':'+(entry?.id||kind):null;
  const [draft,setDraft]=useState(()=>{
    const initial={title:'',notes:'',date:'',time:'',done:false,priority:false,amount:kind==='water'?1:'',parent:'',url:'',category:'',creator:'',state:'',rating:0,energy:0,target:0,project:'',trip:'',recurrence:'',recurrenceEnd:'',duration:0,estimate:0,actual:0,intensity:'',importance:'',urgent:false,important:false,dependencies:[],goalPeriod:'',success:'',nextAction:'',company:'',skill:'',level:0,tags:[],assets:[],links:[],favorite:false,...defaults,...entry,data:{...defaults?.data,...entry?.data},kind};
    if(kind==='meal'&&!initial.data.type&&mealTypes.includes(initial.category))initial.data.type=initial.category;
    try {
      const cached=draftKey&&JSON.parse(sessionStorage.getItem(draftKey));
      if(cached&&cached.version===initial.version)return {...initial,...cached.draft};
    } catch { /* Draft storage may be disabled in the browser. */ }
    return initial;
  });
  const speak=useRef(null);
  const rich=['journal','letter'].includes(kind);
  const addWords=words=>rich?speak.current?.(words):update('notes',current=>[current,words].filter(Boolean).join(/[.!?]$/.test(current)?' ':'\n'));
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
  const update=(key,value)=>{setDraftTouched(true);setDraft(current=>({...current,[key]:typeof value==='function'?value(current[key]):value}));};
  const updateData=value=>{
    update('data',value);
    // Bedtime and wake-up time give the duration, including nights that cross midnight.
    if(kind==='sleep'&&value.bedtime&&value.wake&&(value.bedtime!==draft.data.bedtime||value.wake!==draft.data.wake))update('amount',Math.round(((minutesOf(value.wake)-minutesOf(value.bedtime)+1440)%1440)/6)/10);
  };
  const shape=forms[kind];
  const [beginning]=useState(()=>({...draft,category:kind==='vision'?'':draft.category,date:['book','movie'].includes(kind)&&!entry?'':draft.date}));
  const [answered]=useState(()=>new Set(Object.entries(draft.data).filter(([,value])=>Array.isArray(value)?value.length:value).map(([id])=>id)));
  const whole=useLayout().panels==='open',firstDetail=field=>whole||isFirstDetail(kind,field)||answered.has(field.id);
  const hasMore=(details[kind]||[]).some(field=>!field.hidden&&!firstDetail(field));
  const label=kinds[kind][0];
  const hasAmount=['transaction','water','sleep','budgetLimit','saving','workout','focus'].includes(kind)||Boolean(shape?.amount);
  const notesLabel=shape?.notes||{workout:'Notes',meal:'Notes',trip:'Notes',letter:'Your letter',intention:'What matters, and one action you can take',reflection:'What happened, what helped, and what you want to carry forward',goal:'Why it matters',journal:'Entry'}[kind]||'Notes';
  const titleField={water:'Label',goal:'Goal',...(shape?.title?{[kind]:shape.title}:{}),transaction:'Description',budgetLimit:'Budget name',workout:'Workout name',meal:'Meal name',vision:'Caption'};
  const dateLabel={...(shape?.date?{[kind]:shape.date}:{}),goal:'Target date',milestone:'Target date',workout:'Training date',book:'Reading date',movie:'Watch date',trip:'Departure date'};
  const stateChoices={...(shape?.states?{[kind]:shape.states}:{}),book:['To read','Reading','Read','Paused','Did not finish'],movie:['Watchlist','Watching','Watched'],project:['Planned','In progress','On hold','Completed'],workout:['Planned','Completed'],meal:['Planned','Logged'],challenge:['Planned','Active','Completed'],trip:['Planning','Booked','Visited']};
  const categoryLabel={planNote:'Period (daily, weekly, monthly)',transaction:'Category',budgetLimit:'Category',saving:'Category',book:'Genre',movie:'Genre',favorite:'Note',hobby:'Category',vision:'Board',...(shape?.category?{[kind]:shape.category}:{}),memory:'Collection',trip:'Destination'};
  const amountLabel={transaction:'Amount (negative for an expense)',budgetLimit:'Monthly limit',saving:'Saved so far',workout:'Duration in minutes',focus:'Duration in minutes',water:'Glasses',sleep:'Hours slept',...(shape?.amount?{[kind]:shape.amount}:{})};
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
  const noteField=!rich&&<><label>{notesLabel}<textarea aria-label={notesLabel} rows={3} maxLength={30000} value={draft.notes} onChange={event=>update('notes',event.target.value)}/></label><div className="dictate-line"><Dictate onText={addWords}/></div></>;
  return <form className="form" onSubmit={event=>{event.preventDefault();run(async()=>{await onSave({...draft,title:isAutoTitle?label:draft.title,amount:Number(draft.amount),target:Number(draft.target),goalPeriod:draft.goalPeriod||undefined,estimate:Number(draft.estimate),actual:Number(draft.actual),level:Number(draft.level),year:draft.year?Number(draft.year):undefined,duration:Number(draft.duration),recurrenceEnd:draft.recurrence?draft.recurrenceEnd:'',done:kind==='task'&&draft.state?draft.state==='done':stateChoices[kind]?['Read','Watched','Completed','Logged','Visited',...(shape?.closed||[])].includes(draft.state):draft.done});clearDraft();});}}>
    <h2>{entry?'Edit '+label.toLowerCase():'New '+label.toLowerCase()}</h2>
    {!isAutoTitle&&<label>{titleField[kind]||'Title'}<input autoFocus required maxLength={500} value={draft.title} onChange={event=>update('title',event.target.value)}/></label>}
    <Essentials kind={kind} initial={beginning} more={hasMore&&<DetailFields kind={kind} value={draft.data} onChange={updateData} only={field=>!firstDetail(field)}/>}>
    {(shape?shape.date:kind!=='habit'&&kind!=='attachment')&&<div key="date" className="form-grid">
      <label>{dateLabel[kind]||'Date'}<input type="date" required={['event','water','sleep','transaction','habitLog','budgetLimit','reminder','checkin','focus','planNote'].includes(kind)||shape?.required||Boolean(shape?.repeat)} value={draft.date} onChange={event=>update('date',event.target.value)}/></label>
      {(['event','reminder'].includes(kind)||shape?.time)&&<label>Local time<input type="time" required={kind==='reminder'} value={draft.time} onChange={event=>update('time',event.target.value)}/></label>}
    </div>}
    {(['event','task','reminder'].includes(kind)||shape?.repeat)&&<div key="recurrence" className="form-grid"><label>Repeat<select aria-label="Repeat" required={shape?.repeat} value={draft.recurrence} onChange={event=>update('recurrence',event.target.value)}><option value="">{shape?.repeat?'Choose':'Once'}</option><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option><option value="yearly">Yearly</option></select></label>{kind==='event'&&<label>Duration in minutes<input type="number" min="0" max="1440" value={draft.duration||''} onChange={event=>update('duration',event.target.value)}/></label>}{draft.recurrence&&<label>Repeat through<input type="date" min={draft.date} value={draft.recurrenceEnd} onChange={event=>update('recurrenceEnd',event.target.value)}/></label>}</div>}
    {!!conflicts.length&&<p role="status">This time overlaps {conflicts.map(record=>record.title).join(', ')}.</p>}
    {hasAmount&&<label>{amountLabel[kind]}<input type="number" step="0.01" required={kind!=='workout'} value={draft.amount} onChange={event=>update('amount',event.target.value)}/></label>}
    {(['task','goal','milestone','journal','memory','media','habitLog','article','project','vision','intention','reflection','book','movie','challenge','skill','careerRole','careerItem'].includes(kind)||shape?.goal)&&<label key="parent">{kind==='habitLog'?'Habit':kind==='goal'?'Parent goal':kind==='task'?'Goal or parent task':'Linked goal'}<select required={kind==='habitLog'||kind==='milestone'&&!draft.project} aria-label={kind==='habitLog'?'Habit':kind==='goal'?'Parent goal':kind==='task'?'Goal or parent task':'Linked goal'} value={draft.parent} onChange={event=>update('parent',event.target.value)}><option value="">Choose {kind==='habitLog'?'a habit':'a goal'}</option>{eligibleParents.map(record=><option key={record.id} value={record.id}>{record.title}</option>)}</select></label>}
    {(['article','media','memory','vision','book','movie','hobby','favorite','trip','careerRole','careerItem','skill'].includes(kind)||shape?.url)&&<label key="url">Link<input type="url" value={draft.url} onChange={event=>update('url',event.target.value)}/></label>}
    {['article','bookmark','resource'].includes(kind)&&<PageDetails {...{url:draft.url,draft,update,author:kind==='article'}}/>}
    {kind==='goal'&&<div key="goalPeriod" className="form-grid">
      <label>Planning period<select aria-label="Planning period" value={draft.goalPeriod} onChange={event=>update('goalPeriod',event.target.value)}><option value="">Unassigned</option>{Object.entries(planningPeriods).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
      <label>Success criteria<input value={draft.success} maxLength={4000} onChange={event=>update('success',event.target.value)}/></label>
    </div>}
    {['goal','task','milestone','careerItem'].includes(kind)&&<label key="nextAction">Next action<input value={draft.nextAction} maxLength={500} onChange={event=>update('nextAction',event.target.value)}/></label>}
    {(['task','event','workout','article','focus','careerItem','milestone','journal','idea'].includes(kind)||shape?.project)&&<label key="project">Linked project<select aria-label="Linked project" value={draft.project} onChange={event=>update('project',event.target.value)}><option value="">None</option>{records.filter(record=>record.kind==='project').map(record=><option key={record.id} value={record.id}>{record.title}</option>)}</select></label>}
    {(['event','task','transaction','memory','journal','photostrip'].includes(kind)||shape?.trip)&&<label key="trip">Linked trip<select aria-label="Linked trip" value={draft.trip} onChange={event=>update('trip',event.target.value)}><option value="">None</option>{records.filter(record=>record.kind==='trip').map(record=><option key={record.id} value={record.id}>{record.title}</option>)}</select></label>}
    {/* The account money leaves decides the currency of a transfer. */}
    {(['transaction','budgetLimit','saving'].includes(kind)||shape?.currency&&kind!=='transfer')&&<label key="currency">Currency<select aria-label="Currency" value={draft.currency||''} onChange={event=>update('currency',event.target.value||undefined)}><option value="">Workspace default</option>{['EUR','USD','GBP','CAD','AUD','JPY','BRL'].map(code=><option key={code}>{code}</option>)}</select></label>}
    {kind==='task'&&<div className="form" key="workings">
      <div className="form-grid">
        <label>Status<select aria-label="Task status" value={draft.state} onChange={event=>update('state',event.target.value)}><option value="">Unassigned</option>{Object.entries(taskStates).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
        <label>Priority level<select aria-label="Priority level" value={draft.importance} onChange={event=>update('importance',event.target.value)}><option value="">None</option>{['low','normal','high','urgent'].map(value=><option key={value}>{value}</option>)}</select></label>
        <label>Estimated minutes<input type="number" min="0" max="1440" value={draft.estimate||''} onChange={event=>update('estimate',event.target.value)}/></label>
        <label>Actual minutes<input type="number" min="0" max="1440" value={draft.actual||''} onChange={event=>update('actual',event.target.value)}/></label>
        <label>Energy needed<select aria-label="Energy needed" value={draft.intensity} onChange={event=>update('intensity',event.target.value)}><option value="">Not set</option>{['low','medium','high'].map(value=><option key={value}>{value}</option>)}</select></label>
        <label>Time block starts<input type="time" value={draft.time} onChange={event=>update('time',event.target.value)}/></label>
      </div>
      <div className="form-actions"><label className="inline"><input type="checkbox" checked={draft.urgent} onChange={event=>update('urgent',event.target.checked)}/>Urgent</label><label className="inline"><input type="checkbox" checked={draft.important} onChange={event=>update('important',event.target.checked)}/>Important</label></div>
    </div>}
    {['goal','task'].includes(kind)&&<details key="dependencies"><summary>Dependencies ({draft.dependencies.length})</summary><div className="dependency-list">{records.filter(record=>record.kind===kind&&record.id!==entry?.id).map(record=><label key={record.id} className="inline"><input type="checkbox" checked={draft.dependencies.includes(record.id)} disabled={draft.dependencies.length>=24&&!draft.dependencies.includes(record.id)} onChange={event=>update('dependencies',event.target.checked?[...draft.dependencies,record.id]:draft.dependencies.filter(id=>id!==record.id))}/>{record.title}</label>)}</div></details>}
    {kind==='careerRole'&&<label>Company or organization<input value={draft.company} required maxLength={160} onChange={event=>update('company',event.target.value)}/></label>}
    {kind==='careerItem'&&<>
      <label>Career category<select aria-label="Career category" value={draft.category} required onChange={event=>update('category',event.target.value)}><option value="">Choose</option>{careerCategories.map(category=><option key={category}>{category}</option>)}</select></label>
      <label>Linked skill<select aria-label="Linked skill" value={draft.skill} onChange={event=>update('skill',event.target.value)}><option value="">Choose</option>{records.filter(record=>record.kind==='skill').map(record=><option key={record.id} value={record.id}>{record.title}</option>)}</select></label>
    </>}
    {kind==='skill'&&<div className="form-grid"><label>Current level (0–10)<input type="number" min="0" max="10" value={draft.level} onChange={event=>update('level',event.target.value)}/></label><label>Target level (1–10)<input type="number" min="1" max="10" required value={draft.target||''} onChange={event=>update('target',event.target.value)}/></label></div>}
    {kind==='identity'&&<label>Topic<select aria-label="Personal topic" value={draft.category} onChange={event=>update('category',event.target.value)}><option value="">General</option>{identityTopics.map(topic=><option key={topic}>{topic}</option>)}</select></label>}
    {kind==='lifeArea'&&<div className="form-grid"><label>Life area<input required maxLength={80} value={draft.category} onChange={event=>update('category',event.target.value)}/></label><label>Your rating (0–10)<input type="number" min="0" max="10" required value={draft.level} onChange={event=>update('level',event.target.value)}/></label></div>}
    {categoryLabel[kind]&&<label key="category">{categoryLabel[kind]}<input maxLength={80} required={kind==='budgetLimit'} value={draft.category} onChange={event=>update('category',event.target.value)} list={kind==='transaction'?'budget-categories':undefined}/>{kind==='transaction'&&<datalist id="budget-categories">{[...new Set(records.filter(record=>record.kind==='budgetLimit').map(record=>record.category))].map(category=><option key={category} value={category}/>)}</datalist>}</label>}
    {(['book','movie','media'].includes(kind)||shape?.creator)&&<label key="creator">{shape?.creator||(kind==='movie'?'Director':'Author or creator')}<input maxLength={160} value={draft.creator} onChange={event=>update('creator',event.target.value)}/></label>}
    {stateChoices[kind]&&<label key="state">Status<select aria-label="Status" value={draft.state} onChange={event=>update('state',event.target.value)}><option value="">Choose a status</option>{stateChoices[kind].map(value=><option key={value}>{value}</option>)}</select></label>}
    {(['book','movie','media','checkin'].includes(kind)||shape?.rating)&&<label key="rating">{kind==='checkin'?'Mood (1 to 5)':'Rating (optional)'}<select aria-label={kind==='checkin'?'Mood':'Rating'} required={kind==='checkin'} value={draft.rating||''} onChange={event=>update('rating',Number(event.target.value))}><option value="">Choose</option>{(kind==='checkin'?[1,2,3,4,5]:[.5,1,1.5,2,2.5,3,3.5,4,4.5,5]).map(value=><option key={value}>{value}</option>)}</select></label>}
    {kind==='checkin'&&<label>Energy (1 to 5)<select aria-label="Energy" required value={draft.energy||''} onChange={event=>update('energy',Number(event.target.value))}><option value="">Choose</option>{[1,2,3,4,5].map(value=><option key={value}>{value}</option>)}</select></label>}
    {shape?.target&&<label>{shape.target}<input type="number" min="1" required value={draft.target||''} onChange={event=>update('target',event.target.value)}/></label>}
    {kind==='saving'&&<label>Savings target<input type="number" step="0.01" min="0.01" required value={draft.target||''} onChange={event=>update('target',event.target.value)}/></label>}
    {kind==='goal'&&<label key="year">Roadmap year<input type="number" min="1900" max="9999" value={draft.year||''} onChange={event=>update('year',event.target.value)}/></label>}
    <DetailFields kind={kind} value={draft.data} onChange={updateData} only={firstDetail}/>
    </Essentials>
    {rich?<div className="field-block"><span>{notesLabel}</span><RichEditor label={notesLabel} html={draft.data.html} text={draft.notes} insert={speak} onChange={({html,text})=>{update('notes',text);if(kind==='journal')update('data',current=>({...current,html}));}}/></div>:['water','sleep','transaction','event','reminder','habitLog','habit','grocery','shopping'].includes(kind)&&!beginning.notes&&!whole?<details className="optional-fields"><summary>Add a note</summary><div>{noteField}</div></details>:noteField}
    {handwritten.includes(kind)&&<InkPad ink={draft.data.ink} onChange={ink=>update('data',current=>({...current,ink}))}/>}
    <RecordExtras kind={kind} draft={draft} update={update} onText={addWords}/>
    {['task','milestone','media','reminder','careerItem','goal','project'].includes(kind)&&!(kind==='task'&&draft.state)&&<label className="inline"><input type="checkbox" checked={draft.done} onChange={event=>update('done',event.target.checked)}/> Completed</label>}
    {kind==='task'&&<label className="inline"><input type="checkbox" checked={draft.priority} onChange={event=>update('priority',event.target.checked)}/> Mark as a priority</label>}
    {shape?.check&&<label className="inline"><input type="checkbox" checked={draft.done} onChange={event=>update('done',event.target.checked)}/> {shape.check}</label>}
    {entry?.asset&&<a className="file-link" href={'/api/assets/'+entry.asset}><ArrowDownToLine size={14}/>Download attachment</a>}
    {entry&&onHistory&&['goal','task','identity','lifeArea'].includes(kind)&&<button type="button" className="button" onClick={()=>onHistory(entry)}>View revision history</button>}
    {entry&&onShare&&kind==='recipe'&&!entry.data?.private&&<button type="button" className="button" onClick={()=>onShare(entry)}><Link2 size={14}/>Share a link</button>}
    <Failure text={error}/>
    {confirm?<div className="form-actions"><span>{assetIds(entry).length?'Delete this record and its files? Files kept only here can’t be brought back.':'Delete this record?'}</span><button type="button" className="button" onClick={()=>setConfirm(false)} disabled={busy}>Cancel</button><HoldButton onConfirm={()=>run(async()=>{await onDelete(entry);clearDraft();})} disabled={busy}>Hold to delete</HoldButton></div>:<div className="form-actions"><button data-busy={busy||undefined} className="primary" disabled={busy}>{busy?'Saving…':'Save '+label.toLowerCase()}</button>{entry&&<button type="button" className="button plain danger-text" onClick={()=>setConfirm(true)}><Trash2 size={15}/>Delete</button>}</div>}
  </form>;
}

// What people reach for every day. Water needs no form, and the timer opens straight away.
const everyday=['task','event','journal','transaction','memory','sleep','checkin','habit','book','movie'];
export function NewMenu({open,space,water,timer}) {
  const entries=Object.keys(kinds).filter(key=>!['habitLog','attachment','photostrip','collectionEntry','reset','taskLog','companionChat','collage','yearbook','insightNote','debtPayment',...retired].includes(key));
  const [needle,setNeedle]=useState(''),whole=useLayout().panels==='open';
  const look=needle.trim().toLowerCase(),here=entries.filter(key=>kinds[key][1]===space&&!everyday.includes(key));
  const choice=key=>{const [label,,Icon]=kinds[key];return <button key={key} className="button" onClick={()=>open(key)}><Icon size={16}/>{label}<Plus size={14}/></button>;};
  const others=entries.filter(key=>!everyday.includes(key)&&!here.includes(key));
  return <div className="quick-menu"><label className="search-field"><input autoFocus aria-label="Find a record type" placeholder="What would you like to capture?" value={needle} onChange={event=>setNeedle(event.target.value)}/></label>
    {look?<div>{entries.filter(key=>kinds[key][0].toLowerCase().includes(look)).map(choice)}{!entries.some(key=>kinds[key][0].toLowerCase().includes(look))&&<p className="muted">Nothing by that name. Try “note”, “trip” or “idea”.</p>}</div>:<>
      <div><button className="button" onClick={water}><Droplets size={16}/>A glass of water<small>Adds it now</small></button><button className="button" onClick={timer}><Timer size={16}/>Focus timer</button>{everyday.map(choice)}</div>
      {!!here.length&&<Fold label="More for this section" note={here.length} open><div>{here.map(choice)}</div></Fold>}
      <Fold label="Everything else" note={others.length} open={whole}><div>{others.map(choice)}</div></Fold></>}</div>;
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
      // A full backup starts with a line that says what is inside, so large files never need to be opened here.
      const first=(await file.slice(0,200000).text()).split('\n')[0];
      if(first.startsWith('{"type":"everforward"')){
        const header=JSON.parse(first);
        setBackup({file,records:header.records,files:header.files});return;
      }
      const parsed=JSON.parse(await file.text());
      if(parsed.schema!==1||!Array.isArray(parsed.records)||!Array.isArray(parsed.assets))throw new Error('Choose an EVERFORWARD.exe account export.');
      setBackup({document:parsed,records:parsed.records.length,files:parsed.assets.length});
    }catch(failure){setError(failure instanceof SyntaxError?'This file could not be read as an EVERFORWARD.exe backup.':failure.message);}
  }
  return <div className="form"><h2>Restore a workspace backup</h2>
    <p>Merge records and files from a backup. Records in this workspace keep their current values.</p>
    <label>Backup file<input type="file" accept=".everforward,.json,application/json" onChange={pick} disabled={busy}/></label>
    {backup&&<p>{backup.records} records and {backup.files} files in this backup.</p>}
    <Failure text={error}/>
    <button data-busy={busy||undefined} className="primary" disabled={!backup||busy} onClick={async()=>{
      setBusy(true);setError('');
      try{await complete(backup.file?await api('restore-backup','POST',backup.file):await api('restore','POST',backup.document));}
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
