import React,{ useEffect,useRef,useState } from 'react';
import { FileAudio,Paperclip,Pin,Plus,Star,Trash2,X } from 'lucide-react';
import { details,newsTopics,weekdays } from './catalogue';
import { api,fileUrl,kinds,lifeAreas,preparePhoto,uploadFile } from './model';
import { useDesk } from './desk';
import { VoiceRecorder } from './rich';

const numeric=value=>value===''?undefined:Number(value);
function optionsOf(field,profile) {
  if(field.options==='lifeAreas')return profile?.lifeAreas?.length?profile.lifeAreas:lifeAreas;
  if(field.options==='newsTopics')return newsTopics;
  return field.options;
}
export function TagInput({label,value=[],onChange,hint}) {
  const [text,setText]=useState('');
  const add=()=>{const next=text.split(',').map(item=>item.trim().slice(0,40)).filter(Boolean);if(next.length)onChange([...new Set([...value,...next])].slice(0,30));setText('');};
  return <div className="tag-field"><label>{label}<input value={text} placeholder={hint?'For example: '+hint:'Type and press Enter'} onChange={event=>setText(event.target.value)} onKeyDown={event=>{if((event.key==='Enter'||event.key===',')&&text.trim()){event.preventDefault();add();}}} onBlur={add}/></label>
    {!!value.length&&<div className="tag-list">{value.map(tag=><span className="tag" key={tag}>{tag}<button type="button" aria-label={'Remove '+tag} onClick={()=>onChange(value.filter(item=>item!==tag))}><X size={11}/></button></span>)}</div>}</div>;
}
function RowsField({field,value=[],onChange}) {
  const change=(index,column,next)=>onChange(value.map((row,i)=>i===index?{...row,[column]:next}:row));
  return <fieldset className="rows-field"><legend>{field.label}</legend>
    {value.map((row,index)=><div className="row-line" key={index}>{field.columns.map(column=><Field key={column.id} field={column} value={row[column.id]} onChange={next=>change(index,column.id,next)} compact name={field.label+' '+(index+1)+' '}/>)}<button type="button" className="square" aria-label={'Remove row '+(index+1)} onClick={()=>onChange(value.filter((_,i)=>i!==index))}><Trash2 size={13}/></button></div>)}
    <button type="button" className="text-button" onClick={()=>onChange([...value,value.length&&field.id==='days'?{day:value.at(-1).day,focus:value.at(-1).focus}:{}])}>Add a row<Plus size={14}/></button></fieldset>;
}
export function Field({field,value,onChange,compact,name=''}) {
  const {records=[],profile}=useDesk()||{};
  const label=field.label;
  if(field.type==='rows')return <RowsField {...{field,value,onChange}}/>;
  if(field.type==='tags')return <TagInput label={label} value={value} onChange={onChange} hint={field.hint}/>;
  if(field.type==='check')return <label className="inline"><input type="checkbox" checked={Boolean(value)} onChange={event=>onChange(event.target.checked||undefined)}/>{label}</label>;
  if(field.type==='weekdays')return <fieldset className="weekday-field"><legend>{label}</legend>{weekdays.map((day,index)=><label className="inline" key={day}><input type="checkbox" checked={(value||[]).includes(index)} onChange={event=>onChange(event.target.checked?[...value||[],index].sort():(value||[]).filter(item=>item!==index))}/>{day.slice(0,3)}</label>)}</fieldset>;
  if(field.type==='refs')return <details><summary>{label} ({(value||[]).length})</summary><div className="dependency-list">{records.filter(record=>record.kind===field.of).map(record=><label className="inline" key={record.id}><input type="checkbox" checked={(value||[]).includes(record.id)} onChange={event=>onChange(event.target.checked?[...value||[],record.id]:value.filter(id=>id!==record.id))}/>{record.title}</label>)}{!records.some(record=>record.kind===field.of)&&<p className="muted">Nothing to choose yet.</p>}</div></details>;
  if(field.type==='longtext')return <label>{label}<textarea rows={2} maxLength={20000} value={value||''} placeholder={field.hint} required={field.required} onChange={event=>onChange(event.target.value)}/></label>;
  let control;
  if(field.type==='ref'){
    const choices=records.filter(record=>record.kind===field.of);
    control=<select aria-label={name+label} value={value||''} required={field.required} onChange={event=>onChange(event.target.value||undefined)}><option value="">{choices.length?'None':'No '+(kinds[field.of]?.[0].toLowerCase()||'record')+' yet'}</option>{choices.map(record=><option key={record.id} value={record.id}>{record.title}</option>)}</select>;
  }else if(field.type==='choice'){
    const choices=optionsOf(field,profile);
    control=<select aria-label={name+label} value={value||''} required={field.required} onChange={event=>onChange(event.target.value||undefined)}><option value="">{compact?label:'Choose'}</option>{[...new Set([...choices,...value?[value]:[]])].map(option=><option key={option} value={option}>{field.labels?.[option]||option}</option>)}</select>;
  }else{
    const type={number:'number',int:'number',date:'date',time:'time',url:'url'}[field.type]||'text';
    control=<input aria-label={name+label} type={type} value={value??''} required={field.required} min={type==='number'?field.min??(field.type==='int'?0:undefined):undefined} max={field.max} step={field.type==='number'?'any':undefined} maxLength={type==='text'?1000:undefined} placeholder={compact?label:undefined} onChange={event=>onChange(type==='number'?numeric(event.target.value):event.target.value)}/>;
  }
  return <label className={compact?'compact':''}>{!compact&&label}{compact&&needsLabel(field)&&<small>{label}</small>}{control}</label>;
}
const needsLabel=field=>['date','time','number','int'].includes(field.type);
const wide=['rows','longtext','tags','refs','weekdays','check'];
// The details worth asking for first. A kind that isn't named here starts with its first two.
const firstDetails={task:[],event:['type','place'],goal:['lifeArea'],project:['due'],focus:['task'],journal:[],transaction:[],checkin:['emotions'],water:[],sleep:['bedtime','wake'],habit:['frequency','days','times'],workout:['activity'],recipe:['servings','ingredients','steps'],reminder:[],memory:['place','people'],book:['pages'],movie:[],series:['season','episode'],album:[],trip:['ends','city','country'],careerItem:['organization','stage'],workoutPlan:['days'],decision:['options','choice','expect','reviewOn'],affirmation:['type'],reflection:['type'],hobby:['why'],outfit:['pieces','occasion'],tripItem:['type','place'],contact:['relationship','birthday']};
export const isFirstDetail=(kind,field)=>field.required||(firstDetails[kind]||(details[kind]||[]).filter(item=>!item.hidden).slice(0,2).map(item=>item.id)).includes(field.id);
export function DetailFields({kind,value,onChange,only=()=>true}) {
  const fields=(details[kind]||[]).filter(field=>!field.hidden&&only(field));
  if(!fields.length)return null;
  const relevant=field=>{
    if(kind==='habit'){
      if(field.id==='days')return value.frequency==='Chosen days';
      if(field.id==='times')return value.frequency==='Times per week';
      if(['target'].includes(field.id))return ['Quantity','Minutes'].includes(value.measure);
      if(field.id==='unit')return value.measure==='Quantity';
    }
    if(kind==='challenge'){
      if(field.id==='current')return !value.measure||value.measure==='manual';
      if(field.id==='habit')return value.measure==='habitLog';
    }
    if(kind==='affirmation'&&field.id==='oldThought')return value.type==='Reframe';
    if(kind==='task'&&field.id==='delegate')return value.outcome==='Delegated';
    return true;
  };
  const set=(id,next)=>onChange({...value,[id]:next});
  const shown=fields.filter(relevant);
  return <><div className="form-grid">{shown.filter(field=>!wide.includes(field.type)).map(field=><Field key={field.id} field={field} value={value[field.id]} onChange={next=>set(field.id,next)}/>)}</div>
    {shown.filter(field=>wide.includes(field.type)).map(field=><Field key={field.id} field={field} value={value[field.id]} onChange={next=>set(field.id,next)}/>)}</>;
}

// Photos, sound, video and files that stay with a record. The same stored file can be used in several records.
export function useFileTypes(ids) {
  const [types,setTypes]=useState({});
  const wanted=ids.join();
  useEffect(()=>{
    if(!wanted)return;
    let active=true;
    Promise.all(wanted.split(',').map(id=>fetch(fileUrl(id),{method:'HEAD'}).then(response=>[id,response.ok?response.headers.get('content-type'):''],()=>[id,'']))).then(found=>{if(active)setTypes(Object.fromEntries(found));});
    return()=>{active=false;};
  },[wanted]);
  return types;
}
// Only offered when the server has a transcription service, and it asks before each recording is sent.
let writer=null;
function WriteOut({id,onText}) {
  const [ready,setReady]=useState(false);
  const [state,setState]=useState('');
  const [error,setError]=useState('');
  useEffect(()=>{let active=true;writer??=api('services').then(result=>result.transcription).catch(()=>{writer=null;return false;});writer.then(value=>{if(active)setReady(value);});return()=>{active=false;};},[]);
  if(!ready)return null;
  if(state!=='ask'&&state!=='busy')return <><button type="button" className="button" onClick={()=>setState('ask')}><FileAudio size={14}/>Write it out</button>{state==='done'&&<small role="status">Added to your words.</small>}</>;
  return <div className="revision"><p>Send this recording to OpenAI to turn it into text?</p><div className="button-group"><button type="button" className="primary" disabled={state==='busy'} onClick={async()=>{setState('busy');setError('');try{onText((await api('transcribe','POST',{asset:id,allowProvider:true})).text);setState('done');}catch(failure){setError(failure.message);setState('ask');}}}>{state==='busy'?'Listening…':'Send it'}</button><button type="button" className="button" disabled={state==='busy'} onClick={()=>setState('')}>Keep it private</button></div>{error&&<p role="alert" className="failure">{error}</p>}</div>;
}
export function Attachments({ids=[],onRemove,onOpen,onText}) {
  const types=useFileTypes(ids);
  if(!ids.length)return null;
  return <div className="attachments">{ids.map((id,index)=>{
    const type=types[id];
    return <figure key={id}>{type?.startsWith('image/')?<button type="button" className="photo-button" onClick={()=>onOpen?onOpen(id):window.open(fileUrl(id),'_blank','noopener')} aria-label={'Open photo '+(index+1)}><img src={fileUrl(id)} alt="" loading="lazy"/></button>:type?.startsWith('audio/')||onText&&type==='video/webm'?<><audio controls preload="metadata" src={fileUrl(id)}/>{onText&&<WriteOut id={id} onText={onText}/>}</>:type?.startsWith('video/')?<video controls preload="metadata" playsInline src={fileUrl(id)}/>:<a className="file-link" href={'/api/assets/'+id}><Paperclip size={14}/>Download file {index+1}</a>}
      {onRemove&&<button type="button" className="square remove-file" aria-label={'Remove file '+(index+1)} onClick={()=>onRemove(id)}><X size={12}/></button>}</figure>;
  })}</div>;
}
export function FilePicker({onAdd,label='Attach photos, sound, video or files',accept,photosOnly}) {
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  async function add(list){
    setBusy(true);setError('');
    try{for(const file of list)onAdd((await uploadFile(photosOnly||/^image\/|\.hei[cf]$/i.test(file.type||file.name)&&file.type!=='image/gif'?await preparePhoto(file):file,photosOnly)).id,file);}
    catch(failure){setError(failure.message);}
    finally{setBusy(false);}
  }
  return <><label className="file-picker">{busy?'Uploading…':label}<input type="file" multiple accept={photosOnly?'image/*':accept} disabled={busy} onChange={event=>{add([...event.target.files]);event.target.value='';}}/></label>{error&&<p role="alert" className="failure">{error}</p>}</>;
}
/* A page that takes pictures dropped anywhere on it, or pasted while nothing is being written. */
export function PictureDrop({onAdd,hint,children}) {
  const {profile,edit,say}=useDesk(),[over,setOver]=useState(false),[busy,setBusy]=useState(false),take=useRef();
  take.current=async files=>{
    const pictures=[...files].filter(file=>/^image\/|\.hei[cf]$/i.test(file.type||file.name));
    if(!pictures.length){if(files.length)say('Only pictures can be put here. Other files can go through Import.');return;}
    if(!profile){edit('memory');return;}
    setBusy(true);
    try{for(const file of pictures)await onAdd((await uploadFile(await preparePhoto(file),true)).id,file);}
    catch(failure){say(failure.message);}
    finally{setBusy(false);}
  };
  useEffect(()=>{const paste=event=>{if(event.target.closest?.('input,textarea,[contenteditable=true],dialog')||document.querySelector('dialog[open]')||!event.clipboardData?.files.length)return;event.preventDefault();take.current(event.clipboardData.files);};document.addEventListener('paste',paste);return()=>document.removeEventListener('paste',paste);},[]);
  const hasFiles=event=>event.dataTransfer.types.includes('Files');
  return <div className={'picture-drop'+(over?' over':'')} onDragOver={event=>{if(hasFiles(event)){event.preventDefault();setOver(true);}}} onDragLeave={event=>{if(!event.currentTarget.contains(event.relatedTarget))setOver(false);}} onDrop={event=>{if(!hasFiles(event))return;event.preventDefault();setOver(false);take.current(event.dataTransfer.files);}}>{children}{(over||busy)&&<p className="drop-word" role="status">{busy?'Putting it in place…':hint}</p>}</div>;
}
export function RecordExtras({kind,draft,update,openByDefault,onText}) {
  const {records=[]}=useDesk()||{};
  const [search,setSearch]=useState('');
  const linked=draft.links.map(id=>records.find(record=>record.id===id)).filter(Boolean);
  const needle=search.trim().toLowerCase();
  const matches=needle?records.filter(record=>record.id!==draft.id&&!draft.links.includes(record.id)&&!['habitLog','taskLog','water','companionChat','insightNote'].includes(record.kind)&&(record.title.toLowerCase().includes(needle)||kinds[record.kind][0].toLowerCase().includes(needle))).slice(0,8):[];
  const count=draft.assets.length+draft.links.length+draft.tags.length;
  return <details open={openByDefault||undefined}><summary>Files, tags and connections{count?' ('+count+')':''}</summary><div className="form extras">
    <Attachments ids={draft.assets} onText={onText} onRemove={id=>update('assets',draft.assets.filter(item=>item!==id))}/>
    <FilePicker onAdd={id=>update('assets',current=>[...current,id])}/>
    {['journal','memory','letter','reflection','trip','studyNote','hobbyEntry','idea'].includes(kind)&&<VoiceRecorder onSaved={file=>update('assets',current=>[...current,file.id])}/>}
    <TagInput label="Tags" value={draft.tags} onChange={value=>update('tags',value)}/>
    <label>Connect to another record<input value={search} placeholder="Search by title or type" onChange={event=>setSearch(event.target.value)}/></label>
    {!!matches.length&&<div className="connection-results">{matches.map(record=><button type="button" className="button" key={record.id} onClick={()=>{update('links',[...draft.links,record.id]);setSearch('');}}>{record.title} · {kinds[record.kind][0]}</button>)}</div>}
    {!!linked.length&&<div className="tag-list">{linked.map(record=><span className="tag" key={record.id}>{record.title} · {kinds[record.kind][0]}<button type="button" aria-label={'Disconnect '+record.title} onClick={()=>update('links',draft.links.filter(id=>id!==record.id))}><X size={11}/></button></span>)}</div>}
    <label className="inline"><input type="checkbox" checked={draft.favorite} onChange={event=>update('favorite',event.target.checked)}/><Star size={14}/>Favorite</label>
    <label className="inline"><input type="checkbox" checked={Boolean(draft.pinned)} onChange={event=>update('pinned',event.target.checked)}/><Pin size={14}/>Pin to the top</label>
  </div></details>;
}
