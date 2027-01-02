import React,{ useMemo,useState } from 'react';
import { Heart,Plus } from './glyphs.js';
import { plural,shortDate } from './model';
import { Filters,TextButton,pinnedFirst } from './components';
import { useDesk } from './desk';
import { TagInput } from './fields';
import { FirstStep,Page,Segments,SideSheet,useSub } from './page';
import { Failure } from './forms';

// What can be written here. All of it is one short note, and which kind it is only changes the question.
const notes={
  'Personal intention':['How would you like to move through this?','I want to listen more than I answer.'],
  Affirmation:['A sentence you’d like to grow into','I can take up space gently.'],
  Gratitude:['What is already good?','The walk home, and who was on it.'],
  'Future-self script':['A day in the life you’re working toward','It’s morning, and the window is open…'],
  Visualization:['One scene, in detail','Where you are, what you hear, who is there.'],
  Reframe:['The fairer thought','I was learning, and it took the time it took.'],
};
const names={intention:'An intention',...Object.fromEntries(Object.keys(notes).filter(name=>name!=='Personal intention').map(name=>[name,name])),'Personal intention':'Personal intention',evidence:'Evidence of progress'};
const parts={'':'My intentions',becoming:'Becoming',evidence:'Evidence of progress'};
function Compose({start,close}) {
  const {records,today,save,say}=useDesk(),[kind,setKind]=useState(start),[draft,setDraft]=useState({title:'',notes:'',old:'',step:'',goal:'',vision:'',memory:'',collection:'',date:today,tags:[]}),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const set=values=>setDraft({...draft,...values}),isNote=Boolean(notes[kind]),proof=kind==='evidence',of=name=>records.filter(entry=>entry.kind===name);
  const pick=(label,key,kindOf)=>of(kindOf).length>0&&<label>{label}<select value={draft[key]} onChange={event=>set({[key]:event.target.value})}><option value="">None</option>{of(kindOf).map(entry=><option key={entry.id} value={entry.id}>{entry.title}</option>)}</select></label>;
  async function keep(event){
    event.preventDefault();setBusy(true);setError('');
    const links=[draft.vision,draft.memory].filter(Boolean),base={title:draft.title.trim(),notes:draft.notes,date:draft.date,links,tags:draft.tags};
    const entry=proof?{...base,kind:'evidence',data:{goal:draft.goal||undefined}}:isNote?{...base,kind:'affirmation',data:{type:kind,collection:draft.collection.trim()||undefined,oldThought:kind==='Reframe'&&draft.old.trim()||undefined,goal:draft.goal||undefined,step:draft.step.trim()||undefined}}:{...base,kind:'intention',parent:draft.goal};
    try{await save(entry,'throw',true);close(kind);say('Kept.');}catch(failure){setError(failure.message);setBusy(false);}
  }
  return <SideSheet file="new_note.txt" title="Write something down" close={()=>close()}><form className="form" onSubmit={keep}>
    <label>What is it?<select value={kind} onChange={event=>setKind(event.target.value)}>{Object.entries(names).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
    {kind==='Reframe'&&<label>The thought you’re answering<textarea rows={2} maxLength={4000} value={draft.old} onChange={event=>set({old:event.target.value})}/></label>}
    <label>{proof?'Something that happened':notes[kind]?.[0]||'What do you want to keep in mind?'}<input autoFocus required maxLength={500} value={draft.title} placeholder={proof?'A kind reply, a finished page, a brave question':notes[kind]?.[1]||'One thing is enough'} onChange={event=>set({title:event.target.value})}/></label>
    <label>More, if you like<textarea rows={4} maxLength={20000} value={draft.notes} onChange={event=>set({notes:event.target.value})}/></label>
    {proof&&<label>When<input type="date" required value={draft.date} onChange={event=>set({date:event.target.value})}/></label>}
    {isNote&&<label>One small step that would move it<input maxLength={500} value={draft.step} placeholder="Optional" onChange={event=>set({step:event.target.value})}/></label>}
    <details className="page-more"><summary>Connect it to something</summary><div className="form">{pick('A goal','goal','goal')}{pick('A card on the vision board','vision','vision')}{pick('A memory','memory','memory')}{isNote&&<label>Collection<input maxLength={100} value={draft.collection} placeholder="Work, home, courage" onChange={event=>set({collection:event.target.value})}/></label>}<TagInput label="Tags" value={draft.tags} onChange={tags=>set({tags})}/></div></details>
    <Failure text={error}/><div className="form-actions"><button className="primary" data-busy={busy||undefined} disabled={busy||!draft.title.trim()}>{busy?'Keeping…':'Keep it'}</button><button type="button" className="button" onClick={()=>close()}>Cancel</button></div></form></SideSheet>;
}
export function Intentions() {
  const {records,today,edit,save}=useDesk(),[sub,go]=useSub('intentions'),part=parts[sub]?sub:'',[writing,setWriting]=useState(''),[type,setType]=useState(''),[collection,setCollection]=useState(''),[limit,setLimit]=useState(24);
  const byNew=(a,b)=>(b.date||b.created||'').localeCompare(a.date||a.created||''),find=useMemo(()=>new Map(records.map(entry=>[entry.id,entry])),[records]);
  const all=useMemo(()=>({'':records.filter(entry=>entry.kind==='intention').sort(byNew),becoming:records.filter(entry=>entry.kind==='affirmation').sort(byNew),evidence:records.filter(entry=>entry.kind==='evidence').sort(byNew)}),[records]);
  const list=pinnedFirst(all[part].filter(entry=>part!=='becoming'||(!type||entry.data?.type===type)&&(!collection||entry.data?.collection===collection))),collections=[...new Set(all.becoming.map(entry=>entry.data?.collection).filter(Boolean))].sort(),types=[...new Set(all.becoming.map(entry=>entry.data?.type).filter(Boolean))];
  const first={'':'intention',becoming:type||'Affirmation',evidence:'evidence'}[part];
  const near=entry=>[find.get(entry.data?.goal||entry.parent),...(entry.links||[]).map(id=>find.get(id))].filter(Boolean);
  const empty={'':['How would you like to move through today?','An intention is a direction, not a task. One is plenty.'],becoming:['Words you want near you.','Affirmations, gratitude, letters from a later you, or a fairer way to say something hard.'],evidence:['Real moments, as they happened.','When something shows you’re getting closer, write it here in a line.']}[part];
  return <Page file="intentions.notebook" icon={Heart} className="intentions-page" bar={<><Segments label="Part of the notebook" items={parts} value={part} onChange={go}/><span className="bar-group bar-end">{part==='becoming'&&(types.length>1||collections.length>0)&&<Filters using={Number(Boolean(type))+Number(Boolean(collection))}><label>Kind<select value={type} onChange={event=>setType(event.target.value)}><option value="">All</option>{types.map(name=><option key={name}>{name}</option>)}</select></label>{collections.length>0&&<label>Collection<select value={collection} onChange={event=>setCollection(event.target.value)}><option value="">All</option>{collections.map(name=><option key={name}>{name}</option>)}</select></label>}</Filters>}<button type="button" className="primary" onClick={()=>setWriting(first)}><Plus size={14}/>Write something</button></span></>}>
    {part==='becoming'&&list.length>0&&<p className="muted becoming-words">Picturing something can help you notice what you want. The next step you attach is what moves it.</p>}
    {list.length?<div className="intention-list">{list.slice(0,limit).map(entry=><article key={entry.id} data-record={entry.id}><small>{[entry.data?.type,entry.date&&shortDate(entry.date),entry.data?.collection].filter(Boolean).join(' · ')}</small>{entry.data?.oldThought&&<p className="old-thought">Instead of: {entry.data.oldThought}</p>}<h3><button type="button" className="card-title" onClick={()=>edit(entry.kind,entry)}>{entry.title}</button></h3>{entry.notes&&<p>{entry.notes.length>260?entry.notes.slice(0,260)+'…':entry.notes}</p>}{entry.data?.meaning&&<p>{entry.data.meaning}</p>}
      {near(entry).length>0&&<p className="near">{near(entry).slice(0,3).map(item=><button type="button" className="text-link" key={item.id} onClick={()=>edit(item.kind,item)}>{item.title}</button>)}</p>}{entry.data?.step&&<TextButton icon={Plus} onClick={()=>save({kind:'task',title:entry.data.step,parent:entry.data.goal||'',date:today,state:'planned',links:[entry.id]},true)}>Do today: {entry.data.step}</TextButton>}</article>)}</div>:
      <FirstStep icon={part==='evidence'?'star':'heart'} title={all[part].length?'Nothing of that kind.':empty[0]}><p>{all[part].length?plural(all[part].length,'note')+' in other kinds or collections.':empty[1]}</p>{all[part].length?<button type="button" className="button" onClick={()=>{setType('');setCollection('');}}>Show everything</button>:<button type="button" className="primary" onClick={()=>setWriting(first)}>Write the first one</button>}</FirstStep>}
    {list.length>limit&&<TextButton icon={Plus} onClick={()=>setLimit(limit+24)}>Show more</TextButton>}
    {writing&&<Compose start={writing} close={kind=>{setWriting('');if(kind){const to=kind==='evidence'?'evidence':kind==='intention'?'':'becoming';if(to!==part)go(to);}}}/>}</Page>;
}
