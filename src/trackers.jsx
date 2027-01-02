import React,{ useState } from 'react';
import { HoldButton } from './motion';
import { Check,Lock,Minus,Plus } from './glyphs.js';
import { downloadTable,fileUrl,shortDate } from './model';
import { Actions,Empty,Stars,Tabs,TextButton,FormEnd } from './components';
import { Failure } from './forms';
import { useDesk } from './desk';
import { addDays,daysIn,monthEnd } from './dates';
import { bucketsFor,series } from './engine';
import { weekdays } from './catalogue';
import { DayGrid,TimeChart } from './charts';
import { Attachments,FilePicker } from './fields';
import { FirstStep,Page,Segments,useSub } from './page';
import { Pixel } from './pixels';
import { NoteJar } from './vessels';
import { numeric,often,sums,trackerDay,trackerKinds,trackerPlanned,trackerText } from './wellbeing';
import { PicturePick,drawn,of,tints } from './wellkit';

const trackerTypes={...Object.fromEntries(Object.entries(trackerKinds).map(([id,[name]])=>[id,name])),number:'Number',date:'Date',tags:'Tags',url:'Link',photo:'Photo',attachment:'File',progress:'Progress (0–100%)'};
const shapes={picture:'Its picture',jar:'A jar that fills',week:'The last seven days'},usualIcon={checkbox:'star',counter:'flower',measurement:'leaf',duration:'clock',scale:'sun',rating:'heart',choice:'butterfly',text:'envelope'};
/* What a tracker looks like on its shelf. It is the same drawing in the preview, on Today and on Home. */
export function TrackerObject({tracker,entries=[],today,size=54}) {
  const shape=tracker.data?.shape||'picture',field=tracker.fields?.[0],mine=entries.filter(entry=>entry.parent===tracker.id);
  if(shape==='jar')return <NoteJar count={new Set(mine.filter(entry=>entry.date?.startsWith(today.slice(0,7))).map(entry=>entry.date)).size} unit={size/46}/>;
  if(shape==='week'&&field){const days=[...daysIn(addDays(today,-6),today)].map(day=>trackerDay(tracker,mine,day)),top=Math.max(field.target||0,field.max||0,...days.map(item=>Number(item.value)||0),1);return <span className="tracker-week" aria-hidden="true">{days.map((item,index)=><i key={index} data-on={item.value!==undefined&&item.value!==false||undefined} style={{'--tint':tracker.data?.color||tints[0],height:numeric.includes(field.type)&&item.value!==undefined?Math.max(14,Number(item.value)/top*100)+'%':item.value?'100%':'14%'}}/>)}</span>;}
  return <span className="tracker-picture" style={{'--tint':tracker.data?.color||tints[0]}}><Pixel name={drawn(tracker,usualIcon[field?.type]||'star')} size={size*.74}/></span>;
}
/* The one answer a tracker asks for, in the smallest form that fits it. Sums get a new line each time. Everything else has one answer a day, which can change. */
export function QuickLog({tracker,day}) {
  const {records,save,remove,open,say}=useDesk(),[text,setText]=useState(''),[busy,setBusy]=useState(false),now=trackerDay(tracker,of(records,'collectionEntry'),day),{field,list,value}=now,last=list.at(-1);
  const put=async next=>{if(busy)return;setBusy(true);const old=!sums(field)&&list.find(entry=>entry.values?.[field.id]!==undefined)||undefined;let saved;if(old&&(next===undefined||next===false&&field.type==='checkbox'))saved=Object.keys(old.values||{}).length>1?await save({...old,values:{...old.values,[field.id]:undefined}},true,true):await remove(old,true,true);else saved=await save({...old,kind:'collectionEntry',title:old?.title||tracker.title,date:day,parent:tracker.id,values:{...old?.values,[field.id]:next}},true,true);setBusy(false);if(saved)setText('');else say('That wasn’t saved. Try once more.');};
  const unit=field.type==='duration'?'min':field.unit||'';
  if(field.type==='checkbox')return <button type="button" className="button" aria-pressed={Boolean(value)} aria-label={(value?'Undo ':'Log ')+tracker.title} disabled={busy} onClick={()=>put(!value)}>{value?<Check size={14}/>:null}{value?'Done':'Mark it'}</button>;
  if(field.type==='counter')return <span className="tracker-count"><button type="button" className="square" aria-label={'Take one back from '+tracker.title} disabled={busy||!last} onClick={()=>remove(last,true,true)}><Minus size={14}/></button><strong aria-live="polite">{value||0}</strong><button type="button" className="square" aria-label={'One more for '+tracker.title} disabled={busy} onClick={()=>put(1)}><Plus size={14}/></button></span>;
  if(field.type==='rating'||field.type==='scale'){const from=field.type==='scale'?field.min??0:1,to=field.type==='scale'?field.max??10:5;return <select aria-label={tracker.title+' for this day'} value={value??''} disabled={busy} onChange={event=>put(event.target.value===''?undefined:Number(event.target.value))}><option value="">Choose</option>{Array.from({length:Math.min(101,to-from+1)},(_,index)=><option key={index} value={from+index}>{from+index}</option>)}</select>;}
  if(field.type==='choice')return <select aria-label={tracker.title+' for this day'} value={value??''} disabled={busy} onChange={event=>put(event.target.value||undefined)}><option value="">Choose</option>{field.choices.map(name=><option key={name}>{name}</option>)}</select>;
  if(['measurement','duration','number','text'].includes(field.type))return <form className="tracker-write" onSubmit={event=>{event.preventDefault();put(field.type==='text'?text.trim():Number(text));}}><input type={field.type==='text'?'text':'number'} min={field.type==='duration'?0:undefined} max={field.type==='duration'?1440:undefined} step="any" required maxLength={500} aria-label={tracker.title+(unit?' in '+unit:'')} placeholder={field.type==='text'?'A few words':unit} value={text} onChange={event=>setText(event.target.value)}/><button className="button" disabled={busy||!text.trim()}>{value!==undefined&&!sums(field)?'Change':'Add'}</button></form>;
  return <button type="button" className="button" onClick={()=>open('trackerEntry',{tracker})}>Log it</button>;
}
export function TrackerSpot({tracker,day}) {
  const {records,today}=useDesk(),now=trackerDay(tracker,of(records,'collectionEntry'),day);
  return <section className="day-spot tracker-spot" aria-label={tracker.title}><span className="spot-picture"><TrackerObject tracker={tracker} entries={of(records,'collectionEntry')} today={today} size={46}/></span><div><h3><a href={'#wellness/trackers/'+tracker.id}>{tracker.title}</a></h3>{now.text&&!['checkbox','counter'].includes(now.field.type)&&<p><strong>{now.text}</strong>{now.field.target>0&&<small>of {trackerText(now.field,now.field.target)}</small>}</p>}<QuickLog {...{tracker,day}}/></div></section>;
}

// The trackers someone wanted on Home, as one line each among the habits.
export function HomeTrackers() {
  const {records,today}=useDesk(),list=of(records,'collection').filter(entry=>entry.state!=='archived'&&entry.data?.onHome&&!entry.data.private&&entry.fields?.length&&trackerPlanned(entry,today));
  return list.map(tracker=><div className="home-tracker" key={tracker.id}><a href={'#wellness/trackers/'+tracker.id}>{tracker.title}</a><QuickLog tracker={tracker} day={today}/></div>);
}

/* ---------- Making one ---------- */
const blank=(type='checkbox')=>({id:crypto.randomUUID(),name:'',type,choices:''});
function FieldOptions({field,change}) {
  const number=(key,label,props)=><label>{label}<input type="number" {...props} value={field[key]??''} onChange={event=>change({[key]:event.target.value===''?undefined:Number(event.target.value)})}/></label>;
  return <>{field.type==='choice'&&<label>Options, separated by commas<input required value={field.choices} onChange={event=>change({choices:event.target.value})}/></label>}{field.type==='measurement'&&<label>Unit<input maxLength={20} placeholder="km, pages, °C" value={field.unit||''} onChange={event=>change({unit:event.target.value})}/></label>}{field.type==='scale'&&<div className="form-grid">{number('min','Lowest',{min:0,max:99,placeholder:'0'})}{number('max','Highest',{min:1,max:100,placeholder:'10'})}</div>}</>;
}
export function TrackerForm({entry,onSave,onDelete}) {
  const {today}=useDesk(),[title,setTitle]=useState(entry?.title||''),[notes,setNotes]=useState(entry?.notes||''),[data,setData]=useState(entry?.data||{frequency:'Every day',onToday:true}),[fields,setFields]=useState(()=>entry?.fields?.map(field=>({...field,choices:field.choices.join(', ')}))||[blank()]),[error,setError]=useState(''),[busy,setBusy]=useState(false),[confirm,setConfirm]=useState(false),[touched,setTouched]=useState(false);
  const change=(id,values)=>{setTouched(true);setFields(current=>current.map(field=>field.id===id?{...field,...values}:field));},set=values=>{setTouched(true);setData(now=>({...now,...values}));},main=fields[0],fixed=id=>Boolean(entry?.fields?.some(old=>old.id===id));
  const made=()=>({...entry,kind:'collection',title,notes,data,fields:fields.map((field,index)=>({...field,name:field.name.trim()||(index?'':title.trim().slice(0,60)),choices:[...new Set(field.choices.split(',').map(value=>value.trim()).filter(Boolean))]}))});
  async function run(action){setError('');setBusy(true);try{if(await action()===null)setError('This wasn’t saved. What you wrote is still here.');}catch(failure){setError(failure.message);}finally{setBusy(false);}}
  const keep=event=>{event.preventDefault();if(fields.some(field=>field.type==='scale'&&(field.min??0)>=(field.max??10))){setError('The highest number has to be above the lowest.');return;}run(()=>onSave(made()));};
  const view=made(),sample=main&&{number:3,measurement:3,counter:2,duration:25,scale:Math.round(((main.min??0)+(main.max??10))/2),rating:4,checkbox:true,choice:view.fields[0].choices[0]||'Your first option',text:'A few words'}[main.type];
  return <form className="form tracker-maker" onSubmit={keep} onChange={()=>setTouched(true)}>
    <h2>{entry?'Edit custom tracker':'Create a custom tracker'}</h2>
    <div className="tracker-halves"><div><label>Name<input autoFocus={!entry} value={title} onChange={event=>setTitle(event.target.value)} required maxLength={500} placeholder="Plants, headaches, guitar"/></label>
      {main&&<fieldset className="kind-pick" disabled={fixed(main.id)}><legend>What do you write down?</legend>{Object.entries(trackerKinds).map(([id,[name,note]])=><button type="button" key={id} title={note} aria-pressed={main.type===id} onClick={()=>change(main.id,{type:id})}>{name}</button>)}{!trackerKinds[main.type]&&<button type="button" aria-pressed="true">{trackerTypes[main.type]}</button>}</fieldset>}{main&&<FieldOptions field={main} change={values=>change(main.id,values)}/>}</div>
      <aside className="tracker-preview" aria-label="Preview"><small>How it will look</small><div><TrackerObject tracker={view} entries={[{parent:view.id,date:today,values:{[main?.id]:sample}}]} today={today} size={72}/><strong>{title||'Your tracker'}</strong>{main&&<span>{trackerText(view.fields[0],sample)}{main.target?' of '+trackerText(view.fields[0],main.target):''}</span>}</div></aside></div>
    <div className="words"><span>Picture and color</span><PicturePick icon={data.icon||usualIcon[main?.type]} color={data.color} onChange={set}/></div>
    <details><summary>When, how much and where</summary><div className="form-grid"><label>How often<select value={data.frequency||'Every day'} onChange={event=>set({frequency:event.target.value})}>{Object.entries(often).filter(([id])=>id!=='Weekdays').map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>{data.frequency==='Times per week'&&<label>Times<input type="number" min="1" max="7" value={data.times||3} onChange={event=>set({times:Number(event.target.value)})}/></label>}{data.frequency==='Every few days'&&<label>Every how many days<input type="number" min="2" max="60" value={data.every||2} onChange={event=>set({every:Number(event.target.value)})}/></label>}{main&&numeric.includes(main.type)&&<label>Target, if you want one<input type="number" min="0" step="any" value={main.target??''} onChange={event=>change(main.id,{target:event.target.value===''?undefined:Number(event.target.value)})}/></label>}<label>Remind me to log it at (optional)<input type="time" value={data.remindAt||''} onChange={event=>set({remindAt:event.target.value})}/></label><label>Shown as<select value={data.shape||'picture'} onChange={event=>set({shape:event.target.value})}>{Object.entries(shapes).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label></div>
      {data.frequency==='Chosen days'&&<div className="word-list" role="group" aria-label="On these days">{weekdays.map((name,index)=><button type="button" className="word" key={name} aria-pressed={(data.days||[]).includes(index)} onClick={()=>set({days:(data.days||[]).includes(index)?data.days.filter(item=>item!==index):[...data.days||[],index].sort()})}>{name.slice(0,3)}</button>)}</div>}
      <label className="inline"><input type="checkbox" checked={Boolean(data.onToday)} onChange={event=>set({onToday:event.target.checked})}/>On Wellness Today</label><label className="inline"><input type="checkbox" checked={Boolean(data.onHome)} disabled={Boolean(data.private)} onChange={event=>set({onHome:event.target.checked})}/>On Home, with my habits</label><label className="inline"><input type="checkbox" checked={Boolean(data.private)} onChange={event=>set({private:event.target.checked,...(event.target.checked?{onHome:false}:{})})}/>Private: covered on the shelf, unnamed in reminders</label></details>
    <details open={fields.length>1}><summary>Description and more answers</summary><label>Description<textarea value={notes} onChange={event=>setNotes(event.target.value)} maxLength={30000}/></label>
      {fields.slice(1).map((field,at)=>{const index=at+1;return <fieldset key={field.id} className="tracker-field"><legend>Field {index+1}</legend><div className="form-grid"><label>Name<input value={field.name} onChange={event=>change(field.id,{name:event.target.value})} required maxLength={60}/></label><label>Type<select aria-label={'Type for field '+(index+1)} value={field.type} disabled={fixed(field.id)} onChange={event=>change(field.id,{type:event.target.value})}>{Object.entries(trackerTypes).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label></div><FieldOptions field={field} change={values=>change(field.id,values)}/><button type="button" className="text-button danger-text" onClick={()=>setFields(current=>current.filter(item=>item.id!==field.id))}>Remove field</button></fieldset>;})}
      {fields.length<16&&<button type="button" className="text-button" onClick={()=>setFields([...fields,blank('text')])}>Add field<Plus size={14}/></button>}{main&&fields.length>1&&<label>Call the first answer<input maxLength={60} placeholder={title} value={main.name} onChange={event=>change(main.id,{name:event.target.value})}/></label>}</details>
    <Failure text={error}/>
    {!confirm?<FormEnd><button className="primary" disabled={busy||!fields.length||entry&&!touched}>Save tracker</button>{entry&&<button type="button" className="button plain danger-text" onClick={()=>setConfirm(true)}>Delete tracker</button>}</FormEnd>:<div className="form-actions"><p>Delete this tracker? Existing entries are kept in your exported data.</p><button className="button" type="button" onClick={()=>setConfirm(false)}>Cancel</button><HoldButton onConfirm={()=>run(()=>onDelete(entry))} disabled={busy}>Hold to delete</HoldButton></div>}
  </form>;
}

const numbers=['number','counter','measurement','duration'];
export function TrackerEntryForm({tracker,entry,today,onSave,onDelete}) {
  const [title,setTitle]=useState(entry?.title||'');
  const [date,setDate]=useState(entry?.date||today);
  const [values,setValues]=useState(entry?.values||{});
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [confirm,setConfirm]=useState(false);
  if(!tracker)return <Empty>This tracker is unavailable.</Empty>;
  function change(id,value){setValues(current=>({...current,[id]:value}));}
  async function run(action){
    setError('');setBusy(true);
    try{await action();}
    catch(failure){setError(failure.message);}
    finally{setBusy(false);}
  }
  return <form className="form" onSubmit={event=>{event.preventDefault();run(()=>onSave({...entry,kind:'collectionEntry',title:title.trim()||tracker.title,date,values,parent:tracker.id}));}}>
    <h2>{tracker.title}</h2><label>Entry name<input maxLength={500} value={title} onChange={event=>setTitle(event.target.value)}/></label><label>Date<input type="date" value={date} onChange={event=>setDate(event.target.value)} required/></label>
    {tracker.fields.map(field=>{
      const value=values[field.id];
      if(field.type==='checkbox')return <label key={field.id} className="inline"><input type="checkbox" checked={Boolean(value)} onChange={event=>change(field.id,event.target.checked)}/>{field.name}</label>;
      if(['photo','attachment'].includes(field.type))return <div key={field.id} className="field-block"><span>{field.name}</span>{value&&<Attachments ids={[value.slice(5)]} onRemove={()=>change(field.id,'')}/>}{!value&&<FilePicker photosOnly={field.type==='photo'} label={field.type==='photo'?'Choose a photo':'Choose a file'} onAdd={id=>change(field.id,'file:'+id)}/>}</div>;
      if(field.type==='progress')return <label key={field.id}>{field.name}<span className="form-inline"><input type="range" min="0" max="100" step="5" value={value||0} onChange={event=>change(field.id,Number(event.target.value))}/><output>{value||0}%</output></span></label>;
      if(field.type==='scale')return <label key={field.id}>{field.name}<span className="form-inline"><input type="range" min={field.min??0} max={field.max??10} step="1" value={value??field.min??0} onChange={event=>change(field.id,Number(event.target.value))}/><output>{value??'Not set'}</output></span></label>;
      if(field.type==='choice'||field.type==='rating'){
        const options=field.type==='rating'?[1,2,3,4,5]:[...new Set([...field.choices,...(value?[value]:[])])];
        return <label key={field.id}>{field.name}<select aria-label={field.name} value={value??''} onChange={event=>change(field.id,field.type==='rating'&&event.target.value?Number(event.target.value):event.target.value)}><option value="">Choose</option>{options.map(choice=><option key={choice}>{choice}</option>)}</select></label>;
      }
      return <label key={field.id}>{field.name}{field.type==='duration'?' (minutes)':field.unit?' ('+field.unit+')':''}<input type={numbers.includes(field.type)?'number':field.type==='date'?'date':field.type==='url'?'url':'text'} step={numbers.includes(field.type)?'any':undefined} min={['counter','duration'].includes(field.type)?0:undefined} max={field.type==='duration'?1440:undefined} maxLength={1000} value={value??''} onChange={event=>change(field.id,numbers.includes(field.type)?event.target.value===''?undefined:Number(event.target.value):event.target.value)}/></label>;
    })}
    <Failure text={error}/>
    {!confirm?<FormEnd><button className="primary" disabled={busy}>Save entry</button>{entry&&<button type="button" className="button plain danger-text" onClick={()=>setConfirm(true)}>Delete entry</button>}</FormEnd>:<div className="form-actions"><button className="button" type="button" onClick={()=>setConfirm(false)}>Cancel</button><button className="danger" type="button" onClick={()=>run(()=>onDelete(entry))} disabled={busy}>Confirm delete</button></div>}
  </form>;
}

function TrackerValue({field,value}) {
  if(value===undefined||value==='')return 'No data';
  if(field.type==='checkbox')return value?'Yes':'No';
  if(field.type==='photo')return <img className="thumb-photo" src={fileUrl(value.slice(5))} alt="" loading="lazy"/>;
  if(field.type==='attachment')return <a href={'/api/assets/'+value.slice(5)}>Open file</a>;
  if(field.type==='url')return <a href={value} target="_blank" rel="noreferrer">{value.replace(/^https?:\/\/(www\.)?/,'').slice(0,40)}</a>;
  if(field.type==='progress')return <span className="record-progress"><progress aria-label={field.name} value={value} max="100"/>{value}%</span>;
  if(field.type==='rating')return <Stars value={value}/>;
  return ['counter','measurement','duration','scale'].includes(field.type)?trackerText(field,value):value;
}
function Tracker({tracker,entries}) {
  const {open,today,save,remove,say}=useDesk();
  const [view,setView]=useState('table');
  const [sort,setSort]=useState('date');
  const [find,setFind]=useState('');
  const numbers=tracker.fields.filter(field=>numeric.includes(field.type));
  const grouping=tracker.fields.find(field=>field.type==='choice');
  const views={table:'Table',cards:'Cards',...(grouping?{board:'Board'}:{}),calendar:'Calendar',...(numbers.length?{chart:'Chart'}:{})};
  const needle=find.trim().toLowerCase();
  const list=entries.filter(entry=>!needle||[entry.title,entry.date,...Object.values(entry.values||{})].some(value=>String(value).toLowerCase().includes(needle))).sort((a,b)=>sort==='date'?b.date.localeCompare(a.date):sort==='title'?a.title.localeCompare(b.title):typeof b.values?.[sort]==='number'||typeof a.values?.[sort]==='number'?(b.values?.[sort]??-Infinity)-(a.values?.[sort]??-Infinity):String(a.values?.[sort]??'').localeCompare(String(b.values?.[sort]??'')));
  const openEntry=entry=>open('trackerEntry',{entry,tracker});
  const card=entry=><button className="tracker-entry" key={entry.id} onClick={()=>openEntry(entry)}><strong>{entry.title}</strong><small>{shortDate(entry.date)}</small>{tracker.fields.filter(field=>entry.values?.[field.id]!==undefined&&!['url','attachment'].includes(field.type)).map(field=><span key={field.id}><small>{field.name}</small> <TrackerValue field={field} value={entry.values[field.id]}/></span>)}</button>;
  const month=[...daysIn(today.slice(0,8)+'01',monthEnd(today))];
  const buckets=entries.length?bucketsFor([addDays(today,-89),[...entries].map(entry=>entry.date).sort()[0]].sort()[1],today):[];
  return <section className="tracker-card whole">
    <div className="widget-heading"><div className="tracker-name"><TrackerObject tracker={tracker} entries={entries} today={today} size={46}/><h3>{tracker.title}</h3></div><div className="button-group"><Actions name={'Tools for '+tracker.title}><button className="button" onClick={()=>open('tracker',{entry:tracker})}>Edit tracker</button><button className="button" disabled={!entries.length} onClick={()=>downloadTable(entries.map(entry=>({Entry:entry.title,Date:entry.date,...Object.fromEntries(tracker.fields.map(field=>[field.name,entry.values?.[field.id]??'']))})),tracker.title+'.csv')}>Download as CSV</button><button className="button" onClick={()=>copyOf(tracker,save).then(made=>{if(made){say('A copy is on the shelf.');location.hash='wellness/trackers/'+made.id;}})}>Make a copy</button><button className="button" onClick={()=>save({...tracker,state:tracker.state==='archived'?'':'archived'},true)}>{tracker.state==='archived'?'Take out again':'Put away'}</button></Actions><button className="primary" onClick={()=>open('trackerEntry',{tracker})}><Plus size={15}/>Log entry</button></div></div>
    {tracker.notes&&<p className="muted">{tracker.notes}</p>}
    {!!entries.length&&<div className="toolbar-fields"><Tabs items={views} value={view} onChange={setView} label="View"/>{entries.length>5&&<label>Find<input value={find} onChange={event=>setFind(event.target.value)}/></label>}<label>Sort by<select value={sort} onChange={event=>setSort(event.target.value)}><option value="date">Date</option><option value="title">Name</option>{tracker.fields.filter(field=>!['photo','attachment'].includes(field.type)).map(field=><option key={field.id} value={field.id}>{field.name}</option>)}</select></label></div>}
    {!entries.length?<Empty>No entries logged.</Empty>:
      view==='cards'?<div className="tracker-cards">{list.map(card)}</div>:
      view==='board'&&grouping?<div className="kanban-wrap"><div className="kanban">{[...grouping.choices,''].map(choice=><section key={choice} aria-label={choice||'Not set'}><h3>{choice||'Not set'}</h3>{list.filter(entry=>(entry.values?.[grouping.id]||'')===choice).map(card)}</section>)}</div></div>:
      view==='calendar'?<DayGrid month title={shortDate(month[0]).slice(2)} days={month} levelOf={day=>{const count=entries.filter(entry=>entry.date===day).length;return count?Math.min(4,count+1):null;}} describe={day=>shortDate(day)+' · '+(entries.filter(entry=>entry.date===day).map(entry=>entry.title).join(', ')||'Nothing logged')} onPick={day=>{const found=entries.find(entry=>entry.date===day);if(found)openEntry(found);}} legend="Choose a day to open its entry."/>:
      view==='chart'?numbers.map(field=><TimeChart key={field.id} title={field.name} type="line" labels={buckets.map(item=>item.label)} series={[{name:field.name,values:series(entries.filter(entry=>typeof entry.values?.[field.id]==='number'),buckets,entry=>entry.values[field.id],'mean')}]}/>):
      <div className="tracker-table stacks"><table><thead><tr><th scope="col">Entry</th><th scope="col">Date</th>{tracker.fields.map(field=><th scope="col" key={field.id}>{field.name}</th>)}</tr></thead><tbody>{list.map(entry=><tr key={entry.id}><th scope="row"><button className="card-title" onClick={()=>openEntry(entry)}>{entry.title}</button></th><td data-label="Date">{shortDate(entry.date)}</td>{tracker.fields.map(field=><td key={field.id} data-label={field.name}><TrackerValue field={field} value={entry.values?.[field.id]}/></td>)}</tr>)}</tbody></table></div>}
  </section>;
}
// A copy has the same questions and none of the answers.
const copyOf=(tracker,save)=>save({kind:'collection',title:(tracker.title+' (copy)').slice(0,500),notes:tracker.notes,data:tracker.data,fields:tracker.fields.map(field=>({...field,id:crypto.randomUUID()}))},true,true);
export function Trackers() {
  const {records,today,open}=useDesk(),[sub,go]=useSub('trackers'),[shelf,setShelf]=useState('now'),all=of(records,'collection'),entries=of(records,'collectionEntry'),one=all.find(entry=>entry.id===sub),away=all.filter(entry=>entry.state==='archived'),list=shelf==='away'?away:all.filter(entry=>entry.state!=='archived');
  const make=<button type="button" className="primary" onClick={()=>open('tracker')}><Plus size={14}/>New tracker</button>;
  return <Page file="custom_trackers.folder" className={'trackers-page'+(one?' one':'')} bar={one?<button type="button" className="button plain back-to" onClick={()=>go('')}>Back to the shelf</button>:all.length?<>{away.length>0&&<Segments className="bar-views" label="Trackers" items={{now:'On the shelf',away:'Put away'}} value={shelf} onChange={setShelf}/>}<div className="bar-group bar-end">{make}</div></>:undefined}>
    {one?<Tracker key={one.id} tracker={one} entries={entries.filter(entry=>entry.parent===one.id)}/>:!all.length?<FirstStep title="An empty shelf."><p>Make a tracker for whatever the other pages don’t cover. It can be a checkbox, a number, a few words, or a list you write yourself.</p>{make}</FirstStep>:list.length?<ul className="tracker-shelf">{list.map(tracker=>{const now=tracker.fields?.length?trackerDay(tracker,entries,today):null,covered=tracker.data?.private;return <li key={tracker.id} data-record={tracker.id}><button type="button" className="tracker-open" title={'Open '+tracker.title} onClick={()=>go(tracker.id)}>{covered?<span className="tracker-picture"><Lock size={30}/></span>:<TrackerObject {...{tracker,entries,today}} size={72}/>}<strong>{tracker.title}</strong><small>{covered?'Private':now?.text?now.text+(now.field.target?' of '+trackerText(now.field,now.field.target):'')+' today':trackerPlanned(tracker,today)?'Nothing today yet':'Not planned today'}</small></button>{!covered&&now&&shelf==='now'&&<QuickLog tracker={tracker} day={today}/>}</li>;})}</ul>:<Empty>Nothing here.</Empty>}</Page>;
}
