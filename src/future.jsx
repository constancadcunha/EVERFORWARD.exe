import React,{ useState } from 'react';
import { Plus,Sparkles,Trophy } from 'lucide-react';
import { api } from './model';
import { Empty,RecordList,Tabs,TextButton,Waiting,Window,useTab } from './components';
import { Failure } from './forms';
import { FutureRoom } from './rooms';
import { useDesk } from './desk';
import { Roadmap } from './roadmap';
import { Board } from './corkboard';
import { CollageShelf } from './collage';
import { CareerDesk,GoalHierarchy } from './life-systems';

const of=(records,...kinds)=>records.filter(entry=>kinds.includes(entry.kind));
const practices={Affirmation:['Affirmations','A sentence you’d like to grow into.'],'Future-self script':['Scripting','Write a day in the life you’re working toward, in the present tense.'],Visualization:['Visualization','Describe one scene in detail: where you are, what you hear, who is there.'],Gratitude:['Gratitude','What is already good?'],Reframe:['Reframing','Put a heavy thought beside a fairer one.'],'Personal intention':['Intentions','How you want to show up, and one step that proves it.']};
function Intentions() {
  const {records,today,edit,save}=useDesk();
  const [type,setType]=useState('Affirmation');
  const notes=of(records,'affirmation').filter(entry=>(entry.data?.type||'Affirmation')===type);
  const proof=of(records,'evidence');
  const goals=of(records,'goal');
  return <div className="two-windows"><Window title="intentions.diary" icon={Sparkles} collapsible={false}><div className="window-body">
    <Tabs items={Object.fromEntries(Object.entries(practices).map(([id,[label]])=>[id,label]))} value={type} onChange={setType} label="Practice"/>
    <p className="muted">{practices[type][1]}</p><TextButton icon={Plus} onClick={()=>edit('affirmation',null,{date:today,data:{type}})}>Write one</TextButton>
    <div className="note-wall">{notes.map(entry=>{const goal=goals.find(item=>item.id===entry.data?.goal);return <article key={entry.id}><button className="card-title" onClick={()=>edit('affirmation',entry)}>{entry.title}</button>{entry.data?.oldThought&&<p className="muted"><s>{entry.data.oldThought}</s></p>}{entry.notes&&<p>{entry.notes.slice(0,400)}</p>}{goal&&<small>For {goal.title}</small>}{entry.data?.step&&<TextButton icon={Plus} onClick={()=>save({kind:'task',title:entry.data.step,parent:goal?.id||'',date:today,links:[entry.id]},true)}>{entry.data.step}</TextButton>}</article>;})}</div>{!notes.length&&<Waiting as="notes">Say it the way you’d like to hear it.</Waiting>}
  </div></Window><Window title="evidence.box" icon={Trophy} fold="Evidence that it’s happening"><div className="window-body"><div className="widget-heading"><h3>Evidence that it’s happening</h3><TextButton icon={Plus} onClick={()=>edit('evidence',null,{date:today})}>Add evidence</TextButton></div><p className="muted">Hopes are lovely. Small proof is steadier.</p><RecordList entries={proof} empty="A kind reply, a finished page, a brave question. It all counts."/></div></Window></div>;
}
export function Future() {
  const {records,today,edit}=useDesk();
  const [tab,setTab]=useTab('future');
  return <div className="workbench">
    {tab==='room'&&<FutureRoom go={setTab}/>}{tab==='roadmap'&&<Roadmap/>}{tab==='hierarchy'&&<GoalHierarchy {...{goals:of(records,'goal'),records,today,edit}}/>}{tab==='career'&&<CareerDesk {...{records,today,edit}}/>}
    {tab==='board'&&<Board/>}{tab==='collages'&&<CollageShelf surface="vision" today={today} intro="Free-form pages with photos, stickers, tape and handwriting. Choose a template or begin with blank paper."/>}{tab==='intentions'&&<Intentions/>}
  </div>;
}

export function VisionPhoto({category,upload,complete}) {
  const [name,setName]=useState('');
  const [board,setBoard]=useState(category);
  const [file,setFile]=useState(null);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  return <form className="form" onSubmit={async event=>{
    event.preventDefault();setBusy(true);setError('');
    try{await upload(file,{kind:'vision',title:name||file.name,category:board});complete();}
    catch(failure){setError(failure.message);}
    finally{setBusy(false);}
  }}>
    <h2>Add a vision board image</h2>
    <label>Photo<input type="file" accept="image/png,image/jpeg,image/webp" required onChange={event=>setFile(event.target.files[0])}/></label>
    <label>Caption<input value={name} onChange={event=>setName(event.target.value)} maxLength={500}/></label>
    <label>Board<input required value={board} onChange={event=>setBoard(event.target.value)} maxLength={80}/></label>
    <Failure text={error}/><button className="primary" disabled={!file||busy}>Save image</button>
  </form>;
}

export function CareerRoadmap({profile,year,complete}) {
  const [target,setTarget]=useState(profile?.ambition||'');
  const [start,setStart]=useState(year);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  return <form className="form" onSubmit={async event=>{
    event.preventDefault();setBusy(true);setError('');
    try{const result=await api('career-roadmap','POST',{target,year:Number(start),hierarchy:true});await complete(result);}
    catch(failure){setError(failure.message);}
    finally{setBusy(false);}
  }}>
    <h2>Start a five-year career roadmap</h2>
    <p>Create editable goals for role research, skill building, experience, portfolio and networking, and applications. Each year starts with one concrete milestone.</p>
    <label>Career target<input value={target} onChange={event=>setTarget(event.target.value)} required maxLength={130} placeholder="A company, field, or dream role"/></label>
    <label>First year<input type="number" value={start} onChange={event=>setStart(event.target.value)} required min={1900} max={9995}/></label>
    <Failure text={error}/><button className="primary" disabled={busy}>Create roadmap</button>
  </form>;
}
