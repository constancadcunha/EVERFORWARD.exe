import React,{ useState } from 'react';
import { HoldButton } from './motion';
import { Folder,Plus } from './glyphs.js';
import { downloadTable,fileUrl,shortDate } from './model';
import { Actions,Empty,Stars,Tabs,TextButton,Waiting,Window,useLayout } from './components';
import { Failure } from './forms';
import { useDesk } from './desk';
import { addDays,daysIn,monthEnd } from './dates';
import { bucketsFor,series } from './engine';
import { DayGrid,TimeChart } from './charts';
import { Attachments,FilePicker } from './fields';

const trackerTypes={text:'Text',number:'Number',date:'Date',checkbox:'Checkbox',rating:'Rating',choice:'Choice',tags:'Tags',url:'Link',photo:'Photo',attachment:'File',progress:'Progress (0–100%)'};
export function TrackerForm({entry,onSave,onDelete}) {
  const [title,setTitle]=useState(entry?.title||'');
  const [notes,setNotes]=useState(entry?.notes||'');
  const [remindAt,setRemindAt]=useState(entry?.data?.remindAt||'');
  const [fields,setFields]=useState(entry?.fields?.map(field=>({...field,choices:field.choices.join(', ')}))||[]);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [confirm,setConfirm]=useState(false);
  function change(id,values){setFields(current=>current.map(field=>field.id===id?{...field,...values}:field));}
  async function run(action){
    setError('');setBusy(true);
    try{await action();}
    catch(failure){setError(failure.message);}
    finally{setBusy(false);}
  }
  return <form className="form" onSubmit={event=>{
    event.preventDefault();
    run(()=>onSave({...entry,kind:'collection',title,notes,data:{...entry?.data,remindAt},fields:fields.map(field=>({...field,choices:[...new Set(field.choices.split(',').map(value=>value.trim()).filter(Boolean))]}))}));
  }}>
    <h2>{entry?'Edit custom tracker':'Create a custom tracker'}</h2>
    <label>Name<input value={title} onChange={event=>setTitle(event.target.value)} required maxLength={500} placeholder="Language practice, plants, …"/></label>
    <label>Description<textarea value={notes} onChange={event=>setNotes(event.target.value)} maxLength={30000}/></label>
    <label>Remind me to log it at (optional)<input type="time" value={remindAt} onChange={event=>setRemindAt(event.target.value)}/></label>
    {fields.map((field,index)=><fieldset key={field.id} className="tracker-field"><legend>Field {index+1}</legend><div className="form-grid"><label>Name<input value={field.name} onChange={event=>change(field.id,{name:event.target.value})} required maxLength={60}/></label><label>Type<select aria-label={'Type for field '+(index+1)} value={field.type} disabled={Boolean(entry?.fields?.some(old=>old.id===field.id))} onChange={event=>change(field.id,{type:event.target.value})}>{Object.entries(trackerTypes).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label></div>
      {field.type==='choice'&&<label>Options, separated by commas<input required value={field.choices} onChange={event=>change(field.id,{choices:event.target.value})}/></label>}
      <button type="button" className="button plain danger-text" onClick={()=>setFields(current=>current.filter(item=>item.id!==field.id))}>Remove field</button>
    </fieldset>)}
    <TextButton icon={Plus} onClick={()=>{if(fields.length<16)setFields([...fields,{id:crypto.randomUUID(),name:'',type:'text',choices:''}]);}}>Add field</TextButton>
    <Failure text={error}/>
    {!confirm?<div className="form-actions"><button className="primary" disabled={busy||!fields.length}>Save tracker</button>{entry&&<button type="button" className="button plain danger-text" onClick={()=>setConfirm(true)}>Delete tracker</button>}</div>:<div className="form-actions"><p>Delete this tracker? Existing entries are kept in your exported data.</p><button className="button" type="button" onClick={()=>setConfirm(false)}>Cancel</button><HoldButton onConfirm={()=>run(()=>onDelete(entry))} disabled={busy}>Hold to delete</HoldButton></div>}
  </form>;
}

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
      if(field.type==='choice'||field.type==='rating'){
        const options=field.type==='rating'?[1,2,3,4,5]:[...new Set([...field.choices,...(value?[value]:[])])];
        return <label key={field.id}>{field.name}<select aria-label={field.name} value={value??''} onChange={event=>change(field.id,field.type==='rating'&&event.target.value?Number(event.target.value):event.target.value)}><option value="">Choose</option>{options.map(choice=><option key={choice}>{choice}</option>)}</select></label>;
      }
      return <label key={field.id}>{field.name}<input type={field.type==='number'?'number':field.type==='date'?'date':field.type==='url'?'url':'text'} step={field.type==='number'?'any':undefined} maxLength={1000} value={value??''} onChange={event=>change(field.id,field.type==='number'&&event.target.value?Number(event.target.value):event.target.value)}/></label>;
    })}
    <Failure text={error}/>
    {!confirm?<div className="form-actions"><button className="primary" disabled={busy}>Save entry</button>{entry&&<button type="button" className="button plain danger-text" onClick={()=>setConfirm(true)}>Delete entry</button>}</div>:<div className="form-actions"><button className="button" type="button" onClick={()=>setConfirm(false)}>Cancel</button><button className="danger" type="button" onClick={()=>run(()=>onDelete(entry))} disabled={busy}>Confirm delete</button></div>}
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
  return value;
}
function Tracker({tracker,entries}) {
  const {open,today}=useDesk();
  const [view,setView]=useState('table');
  const [sort,setSort]=useState('date');
  const [find,setFind]=useState('');
  const numbers=tracker.fields.filter(field=>['number','rating','progress'].includes(field.type));
  const grouping=tracker.fields.find(field=>field.type==='choice');
  const views={table:'Table',cards:'Cards',...(grouping?{board:'Board'}:{}),calendar:'Calendar',...(numbers.length?{chart:'Chart'}:{})};
  const needle=find.trim().toLowerCase();
  const list=entries.filter(entry=>!needle||[entry.title,entry.date,...Object.values(entry.values||{})].some(value=>String(value).toLowerCase().includes(needle))).sort((a,b)=>sort==='date'?b.date.localeCompare(a.date):sort==='title'?a.title.localeCompare(b.title):typeof b.values?.[sort]==='number'||typeof a.values?.[sort]==='number'?(b.values?.[sort]??-Infinity)-(a.values?.[sort]??-Infinity):String(a.values?.[sort]??'').localeCompare(String(b.values?.[sort]??'')));
  const openEntry=entry=>open('trackerEntry',{entry,tracker});
  const card=entry=><button className="tracker-entry" key={entry.id} onClick={()=>openEntry(entry)}><strong>{entry.title}</strong><small>{shortDate(entry.date)}</small>{tracker.fields.filter(field=>entry.values?.[field.id]!==undefined&&!['url','attachment'].includes(field.type)).map(field=><span key={field.id}><small>{field.name}</small> <TrackerValue field={field} value={entry.values[field.id]}/></span>)}</button>;
  const month=[...daysIn(today.slice(0,8)+'01',monthEnd(today))];
  const buckets=entries.length?bucketsFor([addDays(today,-89),[...entries].map(entry=>entry.date).sort()[0]].sort()[1],today):[];
  return <section className="tracker-card">
    <div className="widget-heading"><h3>{tracker.title}</h3><div className="button-group"><Actions name={'Tools for '+tracker.title}><button className="button" onClick={()=>open('tracker',{entry:tracker})}>Edit tracker</button><button className="button" disabled={!entries.length} onClick={()=>downloadTable(entries.map(entry=>({Entry:entry.title,Date:entry.date,...Object.fromEntries(tracker.fields.map(field=>[field.name,entry.values?.[field.id]??'']))})),tracker.title+'.csv')}>Download as CSV</button></Actions><button className="primary" onClick={()=>open('trackerEntry',{tracker})}><Plus size={15}/>Log entry</button></div></div>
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
export function Trackers() {
  const {records,open}=useDesk();
  const collections=records.filter(entry=>entry.kind==='collection'),[chosen,setChosen]=useState(''),whole=useLayout().panels==='open';
  const one=collections.find(entry=>entry.id===chosen)||collections[0];
  return <Window title="custom_trackers.folder" icon={Folder} collapsible={false}><div className="window-body workbench">    {!collections.length&&<Waiting as="jars">Make a tracker with fields that fit something you want to keep track of.</Waiting>}
    {collections.length>1&&!whole&&<Tabs items={collections.map(entry=>[entry.id,entry.title])} value={one?.id} onChange={setChosen} label="Your trackers"/>}
    {(whole?collections:one?[one]:[]).map(tracker=><Tracker key={tracker.id} tracker={tracker} entries={records.filter(entry=>entry.kind==='collectionEntry'&&entry.parent===tracker.id)}/>)}
  </div></Window>;
}
