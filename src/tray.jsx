import React,{ useState } from 'react';
import { FolderClosed,Import,Plus,X } from './glyphs.js';
import { plural } from './model';
import { Drop,Fold,TaskRow,TextButton,usePhone } from './components';
import { useDesk } from './desk';
import { isOpen,unsorted } from './engine';
import { thoughtsIn } from './capture';
import { Mascot } from './pixels';
import { Page } from './page';
import { TaskBar } from './tasklist';

// What a thought can become. Nothing has to become a task, and nothing has to be decided now.
export const becomes={task:['A task','One thing to do'],event:['An appointment','It has a day and a time'],project:['A project','It takes several steps'],planNote:['A note','Only to keep'],reminder:['A reminder','A nudge at the right time'],idea:['An idea for later','To look at another day']};
const dated=kind=>['event','reminder'].includes(kind);
// A task keeps its record. Anything else is a new record, and the thought it came from goes to the archive.
export function useTurning() {
  const {save,remove,say}=useDesk();
  return async(entry,kind,fields={})=>{
    if(kind==='task'){const kept=await save({...entry,state:'planned',...fields},true,true);if(kept)say('Now a task.',()=>save({...entry,version:kept.version},true,true).then(Boolean));return kept;}
    const made=await save({kind,title:entry.title,notes:entry.notes||'',tags:entry.tags||[],assets:entry.assets||[],...(kind==='planNote'?{category:'Note'}:{}),...fields},true,true);
    if(!made)return null;
    const put=await save({...entry,state:'archived'},true,true);
    say(becomes[kind][0].replace(/^An? /,'').replace(/^./,letter=>letter.toUpperCase())+' made. The thought itself is under Archived.',put?async()=>Boolean(await save({...entry,version:put.version},true,true))&&remove(made,true,true):undefined);
    return made;
  };
}
function When({kind,label,today,clock,start,at,done,close}) {
  const [date,setDate]=useState(start||today),[time,setTime]=useState(at||(kind==='reminder'?clock:'09:00')),[busy,setBusy]=useState(false);
  return <form className="when-line" onSubmit={async event=>{event.preventDefault();setBusy(true);await done({date,time,...(kind==='event'?{duration:60}:{})});setBusy(false);}}><label>Day<input type="date" required value={date} onChange={event=>setDate(event.target.value)}/></label><label>Time<input type="time" required value={time} onChange={event=>setTime(event.target.value)}/></label><button className="primary" disabled={busy}>{label}</button><button type="button" className="square" aria-label="Never mind" onClick={close}><X size={13}/></button></form>;
}
function Thought({entry}) {
  const {today,clock,edit,save,say}=useDesk(),turn=useTurning(),[asking,setAsking]=useState('');
  const pick=async kind=>{if(dated(kind)){setAsking(kind);return;}const made=await turn(entry,kind);if(made&&kind==='project')location.hash='planner/projects/'+made.id;};
  return <li className="thought" data-record={entry.id}><button type="button" className="card-title" onClick={()=>edit('task',entry)}>{entry.title}</button>
    <div className="thought-keys"><button type="button" className="button" aria-label={'Do '+entry.title+' today'} onClick={()=>turn(entry,'task',{date:today})}>Today</button>
      <Drop label="Turn into" name={'Turn '+entry.title+' into'}><span className="sheet-title">What is this?</span>{Object.entries(becomes).map(([kind,[name,hint]])=><button type="button" key={kind} className="become" onClick={()=>pick(kind)}><strong>{name}</strong><small>{hint}</small></button>)}</Drop>
      <button type="button" className="button plain" aria-label={'Let go of '+entry.title} onClick={async()=>{const put=await save({...entry,state:'archived'},true,true);if(put)say('Let go. It’s under Archived if you want it back.',()=>save({...entry,version:put.version},true,true).then(Boolean));}}>Let go</button></div>
    {asking&&<When {...{today,clock}} kind={asking} start={entry.date} label={asking==='event'?'Make the appointment':'Set the reminder'} close={()=>setAsking('')} done={fields=>turn(entry,asking,fields)}/>}</li>;
}
const choices={inbox:'Decide later',...Object.fromEntries(Object.entries(becomes).map(([kind,[name]])=>[kind,name.replace(/^An? /,'').replace(/^./,letter=>letter.toUpperCase())]))};
/* Write everything down, one thought to a line. One line is kept at once. Several are shown first, so each can be
   changed, left out or given a day before anything is saved. */
export function BrainDump({autoFocus}) {
  const {records,today,clock,profile,save,say,edit,scope}=useDesk(),draft='everforward-draft:'+scope+':dump';
  const [text,setText]=useState(()=>{try{return sessionStorage.getItem(draft)||'';}catch{return '';}}),[list,setList]=useState(null),[busy,setBusy]=useState(false);
  const write=value=>{setText(value);try{value?sessionStorage.setItem(draft,value):sessionStorage.removeItem(draft);}catch{/* Storage may be turned off. */}};
  const recordOf=item=>item.kind==='inbox'?{kind:'task',title:item.title,state:'inbox'}:item.kind==='task'?{kind:'task',title:item.title,state:'planned',date:item.date}:{kind:item.kind,title:item.title,...(dated(item.kind)?{date:item.date||today,time:item.time||clock}:{}),...(item.kind==='event'?{duration:60}:{}),...(item.kind==='planNote'?{category:'Note'}:{})};
  async function keep(items){
    setBusy(true);const left=[];let kept=0;
    for(const item of items){if(await save(recordOf(item),true,true))kept++;else left.push(item);}
    setBusy(false);setList(left.length?left:null);if(!left.length)write('');
    say(left.length?plural(left.length,'thing')+' could not be saved and '+(left.length===1?'is':'are')+' still here.':kept===1?'Kept.':'All '+kept+' kept. Nothing has to be decided now.');
  }
  const change=(index,values)=>setList(list.map((item,at)=>at===index?{...item,...values}:item)),chosen=list?.filter(item=>item.keep)||[];
  if(list)return <section className="dump-look" aria-label="Look before keeping"><h3>{plural(list.length,'thing')} out of your head</h3><p className="muted">Nothing is saved yet. Leave them all on “Decide later” if you like.</p><ul>{list.map((item,index)=><li key={index} className={item.keep?'':'skipped'}><input type="checkbox" aria-label={'Keep '+item.title} checked={item.keep} onChange={event=>change(index,{keep:event.target.checked})}/><input aria-label={'Thought '+(index+1)} maxLength={500} value={item.title} onChange={event=>change(index,{title:event.target.value})}/><select aria-label={'What '+item.title+' is'} value={item.kind} onChange={event=>change(index,{kind:event.target.value})}>{Object.entries(choices).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select>{(dated(item.kind)||item.kind==='task')&&<span className="dump-when"><input type="date" aria-label={'Day for '+item.title} value={item.date||(dated(item.kind)?today:'')} onChange={event=>change(index,{date:event.target.value})}/>{dated(item.kind)&&<input type="time" aria-label={'Time for '+item.title} value={item.time||clock} onChange={event=>change(index,{time:event.target.value})}/>}</span>}</li>)}</ul>
    <div className="form-actions"><button type="button" className="primary" disabled={busy||!chosen.some(item=>item.title.trim())} onClick={()=>keep(chosen.filter(item=>item.title.trim()).map(item=>({...item,title:item.title.trim()})))}>Keep {chosen.length===1?'it':'all '+chosen.length}</button><button type="button" className="button" onClick={()=>setList(null)}>Back to writing</button></div></section>;
  return <form className="dump" onSubmit={event=>{event.preventDefault();const items=thoughtsIn(text,today,records);if(!items.length)return;if(!profile){edit('task');return;}if(items.length===1&&items[0].kind==='inbox')keep(items);else setList(items);}}>
    <label><span>What’s on your mind?</span><textarea aria-label="What’s on your mind?" autoFocus={autoFocus} rows={5} maxLength={20000} placeholder={'One thing to a line. It doesn’t have to be a task.'} value={text} onChange={event=>write(event.target.value)}/></label><div className="dump-keys"><button className="primary" disabled={busy||!text.trim()}>Keep it</button><small className="muted">Nothing has to be decided now. You can sort it later, or never.</small></div></form>;
}
/* The same thoughts, one at a time, for when a list is too much. What is written decides the first suggestion, and
   nothing happens until a button is pressed. */
function OneByOne({waiting,close}) {
  const {today,clock,records,profile,save}=useDesk(),turn=useTurning(),[skipped,setSkipped]=useState([]),[asking,setAsking]=useState(''),[busy,setBusy]=useState(false),[total]=useState(waiting.length);
  const left=waiting.filter(entry=>!skipped.includes(entry.id)),entry=left[0];
  if(!entry)return <section className="one-by-one"><Mascot kind={profile?.mascotKind} wears={profile?.mascotWears} size={54}/><div><h3>{waiting.length?'That’s all of them, for now.':'Everything has a place.'}</h3><p>{waiting.length?plural(waiting.length,'thing')+' can wait here as long as you like.':'Your head can be a little lighter.'}</p><button type="button" className="primary" onClick={close}>Done</button></div></section>;
  const found=thoughtsIn(entry.title,today,records)[0],does=async(kind,fields)=>{setBusy(true);await turn(entry,kind,fields);setBusy(false);setAsking('');},likely=['event','reminder'].includes(found?.kind)?found.kind:'';
  const ways=[['Do it today',()=>does('task',{date:today})],['A task for later',()=>does('task')],['An appointment',()=>setAsking('event'),'event'],['A reminder',()=>setAsking('reminder'),'reminder'],['A project',()=>does('project'),'project'],['A note to keep',()=>does('planNote')],['An idea for later',()=>does('idea')],['Let it go',()=>save({...entry,state:'archived'},true,true)]];
  return <section className="one-by-one" aria-label="One at a time"><Mascot kind={profile?.mascotKind} wears={profile?.mascotWears} size={54}/><div><small>{Math.min(total,total-left.length+1)} of {total}</small><h3>{entry.title}</h3><p>What is this?{likely&&' It sounds like '+becomes[likely][0].toLowerCase()+'.'}</p><div className="ways">{ways.map(([name,act,kind])=><button type="button" key={name} className={kind&&kind===likely?'button likely':'button'} disabled={busy} onClick={act}>{name}</button>)}</div>
    {asking&&<When {...{today,clock}} key={entry.id+asking} kind={asking} start={likely?found.date:entry.date} at={likely?found.time:''} label={asking==='event'?'Make the appointment':'Set the reminder'} close={()=>setAsking('')} done={fields=>does(asking,fields)}/>}<div className="action-list"><TextButton onClick={()=>{setAsking('');setSkipped([...skipped,entry.id]);}}>I don’t know yet</TextButton><TextButton onClick={close}>Back to the list</TextButton></div></div></section>;
}
export function InboxPage() {
  const {records,edit,toggle,open,profile}=useDesk(),[shown,setShown]=useState(30),[one,setOne]=useState(false),phone=usePhone();
  const tasks=records.filter(entry=>entry.kind==='task'&&isOpen(entry)&&!entry.date),waiting=tasks.filter(unsorted),loose=tasks.filter(entry=>!unsorted(entry));
  return <Page file="tasks.folder" icon={FolderClosed} className="tray-window" bar={<TaskBar view="inbox"><button type="button" className="button" aria-label={phone?'Bring in a list or a file':undefined} title="Bring in a list or a file" onClick={()=>open('import')}><Import size={14}/>{!phone&&'Import'}</button></TaskBar>}>
    {one?<OneByOne waiting={waiting} close={()=>setOne(false)}/>:<><BrainDump/>
    {waiting.length>0&&<div className="widget-heading"><h3>{plural(waiting.length,'thing')} to sort, whenever you like</h3><button type="button" className="help-plan small" onClick={()=>setOne(true)}><Mascot kind={profile?.mascotKind} wears={profile?.mascotWears} size={26}/><span>Sort one at a time</span></button></div>}
    {waiting.length>0&&<ul className="thoughts">{waiting.slice(0,shown).map(entry=><Thought key={entry.id} entry={entry}/>)}</ul>}
    {waiting.length>shown&&<TextButton icon={Plus} onClick={()=>setShown(shown+30)}>Show more ({waiting.length-shown})</TextButton>}
    {!!loose.length&&<Fold label="Tasks without a day" note={String(loose.length)}>{loose.map(entry=><TaskRow key={entry.id} {...{entry,edit,toggle}}/>)}</Fold>}</>}
  </Page>;
}
