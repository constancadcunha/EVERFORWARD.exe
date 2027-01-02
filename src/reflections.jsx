import React,{ useMemo,useRef,useState } from 'react';
import { ArrowLeft,Ellipsis,NotebookPen,Plus,RefreshCw,Tag } from './glyphs.js';

import { shortDate } from './model';
import { Drop,Empty,TextButton } from './components';
import { useDesk } from './desk';
import { assetIds } from './catalogue';
import { RecordExtras } from './fields';
import { InkPad } from './ink';
import { hasInk } from './strokes.js';
import { Page,Segments,SideSheet,useSub } from './page';
import { PieceSheet,Pieces } from './pieces';
import { Review,spanAt } from './review';
import { SaveButton,SaveState,useSaving } from './saving';
import { daysOf,groups,questionsFor,reviewOf } from './reflect';

const fixed=[['notes','What worked','A morning, a person, a habit that held.'],['difficult','What was difficult','You don’t have to solve it here.'],['learned','What you noticed','Anything the numbers can’t say.'],['attention','What you’d like to change','One thing is enough.']];
const older=[['proud','What are you proud of?'],['difficult','What was difficult?'],['learned','What did you learn?'],['attention','What needs attention?']];
const autoTitle=page=>(page.data.type||'Reflection')+(page.date?' · '+shortDate(page.date):'');
const shapeFrom=(entry,start,today)=>{const page={title:entry?.title||start?.title||'',date:entry?entry.date||'':start?.date||today,notes:entry?.notes||start?.notes||'',tags:entry?.tags||[],assets:entry?.assets||[],links:entry?.links||start?.links||[],parent:entry?.parent||'',favorite:Boolean(entry?.favorite),pinned:Boolean(entry?.pinned),data:{...(entry?entry.data:{type:'Evening reflection',...start?.data})}};return page.title===autoTitle(page)?{...page,title:''}:page;};
const said=page=>Boolean(page.notes.trim()||page.title.trim()||page.assets.length||hasInk(page.data.ink)||['proud','difficult','learned','attention'].some(key=>page.data[key]?.trim())||page.data.answers?.some(row=>row.a?.trim()));
const Answer=({label,value,onChange,hint,focus})=><label className="answer"><span>{label}</span><textarea autoFocus={focus} rows={3} maxLength={20000} value={value||''} placeholder={hint} onChange={event=>onChange(event.target.value)}/></label>;

/* One reflection. It shows one question, and the next one only when it is asked for. */
export function ReflectionWindow({entry:given,defaults,close}) {
  const {records,today}=useDesk(),type=given?.data?.type||defaults?.data?.type,span=reviewOf[type];
  // A week, a month or a year has one reflection, wherever it was begun: here, in the planner or in the stats.
  const [id,setId]=useState(()=>{if(given||!span)return given?.id||'';const [from,to]=spanAt(span,defaults?.date||today);return records.find(item=>item.kind==='reflection'&&item.data?.type===type&&item.date>=from&&item.date<=to)?.id||'';});
  const entry=records.find(item=>item.id===id)||(id&&id===given?.id?given:undefined);
  return <Writer entry={entry} start={defaults} close={close} onKept={saved=>setId(saved.id)}/>;
}
function Writer({entry,start,close,onKept}) {
  const {records,today,remove,profile}=useDesk(),saving=useSaving({kind:'reflection',entry,slotId:'new',onKept,worth:said,shape:item=>shapeFrom(item,start,today),record:page=>({...page,title:page.title.trim()||autoTitle(page),data:{...page.data,answers:page.data.answers?.filter(row=>row.a?.trim())}})});
  const {draft,change,last}=saving,{data}=draft,[sheet,setSheet]=useState(''),[asking,setAsking]=useState(false),review=reviewOf[data.type],rows=data.answers||[],[free,setFree]=useState(Boolean(draft.notes)||!rows.length);
  const turn=useRef(0),speak=words=>change(page=>({notes:[page.notes,words].filter(Boolean).join('\n')})),goals=records.filter(item=>item.kind==='goal');
  const put=(index,values)=>change(page=>({data:{answers:(page.data.answers||[]).map((row,at)=>at===index?{...row,...values}:row)}}));
  const another=()=>{const used=new Set(rows.map(row=>row.q)),bank=questionsFor(data.type);for(let step=0;step<bank.length;step++){const q=bank[(turn.current+++rows.length)%bank.length];if(!used.has(q))return q;}return '';};
  const add=()=>{const q=another();if(q)change(page=>({data:{answers:[...(page.data.answers||[]),{q,a:''}]}}));else setFree(true);};
  return <article className="note-page reflection-page" data-paper="letter" aria-label="Reflection" onKeyDown={event=>{if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='s'){event.preventDefault();saving.keep();}}}>
    <header className="leaf-bar page-top"><label className="page-date"><span className="visually-hidden">Date</span><input type="date" value={draft.date} onChange={event=>event.target.value&&change({date:event.target.value})}/></label><SaveState saving={saving}/><span className="bar-group page-marks"><Drop bare arrow={false} icon={Ellipsis} name="More for this reflection"><button type="button" onClick={()=>setSheet('details')}><Tag size={15}/>Tags, files and connections</button>{last.current&&<><hr/><button type="button" className="danger-text" onClick={()=>setAsking(true)}>Delete this reflection</button></>}</Drop><SaveButton saving={saving} finish={close}/></span></header>
    {saving.notes}{asking&&<div className="page-note" role="alertdialog" aria-label="Delete this reflection"><span>Delete this reflection?{assetIds(last.current||{}).length?' Its files go with it and can’t be brought back.':''}</span><span className="button-group"><button type="button" className="danger" onClick={async()=>{if(await saving.forget(kept=>remove(kept,true)))close();}}>Delete it</button><button type="button" className="button" onClick={()=>setAsking(false)}>Keep it</button></span></div>}
    <div className="page-scroll"><div className="page-sheet answers"><div className="answer-top"><select aria-label="Kind of reflection" value={data.type||''} onChange={event=>change({data:{type:event.target.value}})}>{[...new Set([...Object.values(groups).flat(),data.type].filter(Boolean))].map(name=><option key={name}>{name}</option>)}</select><input className="leaf-title" aria-label="Title" maxLength={300} value={draft.title} placeholder="A title, if it needs one" onChange={event=>change({title:event.target.value})}/></div>
      {review?<>{(data.proud||entry?.data?.proud)&&<Answer label={older[0][1]} value={data.proud} onChange={text=>change({data:{proud:text}})}/>}{fixed.map(([key,label,hint])=><Answer key={key} {...{label,hint}} value={key==='notes'?draft.notes:data[key]} onChange={text=>change(key==='notes'?{notes:text}:{data:{[key]:text}})}/>)}<p className="muted">These are the same answers as in the planner’s review. You only write them once.</p></>:<>
        {older.filter(([key])=>data[key]!==undefined&&(data[key]||entry?.data?.[key])).map(([key,label])=><Answer key={key} label={label} value={data[key]} onChange={text=>change({data:{[key]:text}})}/>)}
        {rows.map((row,index)=><div className="asked" key={index}><Answer label={row.q} value={row.a} focus={index===rows.length-1&&!row.a} onChange={text=>put(index,{a:text})}/>{!row.a?.trim()&&<div className="button-group"><button type="button" className="button plain" onClick={()=>{const q=another();if(q)put(index,{q});}}><RefreshCw size={13}/>Another question</button><button type="button" className="button plain" onClick={()=>{change(page=>({data:{answers:page.data.answers.filter((_,at)=>at!==index)}}));if(rows.length===1)setFree(true);}}>Skip it</button></div>}</div>)}
        {free&&<Answer label={rows.length?'Anything else':'In your own words'} value={draft.notes} focus={!rows.length&&!entry} hint="One sentence is enough." onChange={text=>change({notes:text})}/>}
        <div className="button-group next-question">{rows.every(row=>row.a?.trim())&&<button type="button" className="button" onClick={add}><Plus size={14}/>{rows.length?'One more question':'Give me a question'}</button>}{!free&&<button type="button" className="button plain" onClick={()=>setFree(true)}>Write freely</button>}</div></>}
      <InkPad ink={data.ink} onChange={ink=>change({data:{ink}})}/><Pieces page={draft} pick={setSheet}/></div></div>
    {sheet==='details'&&<SideSheet file="reflection_details.txt" title="Tags, files and connections" close={()=>setSheet('')}>{goals.length>0&&<label>About a goal<select value={data.about||''} onChange={event=>change({data:{about:event.target.value||undefined}})}><option value="">None</option>{goals.map(goal=><option key={goal.id} value={goal.id}>{goal.title}</option>)}</select></label>}<RecordExtras kind="reflection" draft={{...draft,id:last.current?.id}} update={(key,value)=>change(page=>({[key]:typeof value==='function'?value(page[key]):value}))} openByDefault onText={speak}/><label className="inline"><input type="checkbox" checked={Boolean(data.private)} onChange={event=>change({data:{private:event.target.checked||undefined}})}/>Keep this away from {profile?.mascot||'Mochi'}</label><button type="button" className="primary" onClick={()=>setSheet('')}>Done</button></SideSheet>}
    {sheet&&sheet!=='details'&&<PieceSheet page={draft} id={sheet} change={change} close={()=>setSheet('')}/>}</article>;
}
function Earlier({list}) {
  const {edit}=useDesk(),[type,setType]=useState(''),[text,setText]=useState(''),[limit,setLimit]=useState(15),needle=text.trim().toLowerCase(),types=[...new Set(list.map(entry=>entry.data?.type).filter(Boolean))].sort();
  const words=entry=>entry.data?.answers?.find(row=>row.a)?.a||entry.notes||['proud','difficult','learned','attention'].map(key=>entry.data?.[key]).find(Boolean)||'';
  const plain=entry=>{const kind=entry.data?.type||'Reflection';return [kind,kind+' · '+shortDate(entry.date)].includes(entry.title);};
  const found=list.filter(entry=>(!type||entry.data?.type===type)&&(!needle||(entry.title+' '+entry.notes+' '+JSON.stringify(entry.data)).toLowerCase().includes(needle)));
  return <section className="earlier" aria-label="Earlier reflections"><header><h3>Earlier reflections</h3>{types.length>1&&<select aria-label="Kind" value={type} onChange={event=>setType(event.target.value)}><option value="">Every kind</option>{types.map(name=><option key={name}>{name}</option>)}</select>}{list.length>8&&<input type="search" aria-label="Search reflections" placeholder="Search" value={text} onChange={event=>setText(event.target.value)}/>}</header>
    {found.length?<ul>{found.slice(0,limit).map(entry=><li key={entry.id} data-record={entry.id}><button type="button" onClick={()=>edit('reflection',entry)}><small>{[entry.data?.type||'Reflection',shortDate(entry.date||entry.created?.slice(0,10))].join(' · ')}</small><span className="earlier-title">{plain(entry)?words(entry).slice(0,90)||entry.title:entry.title}</span>{words(entry)&&!plain(entry)&&<span>{words(entry).slice(0,130)}</span>}</button></li>)}</ul>:<Empty>{list.length?'No reflection matches that.':'What you write will be here, to read again when you like.'}</Empty>}{found.length>limit&&<TextButton icon={Plus} onClick={()=>setLimit(limit+20)}>Show more</TextButton>}</section>;
}
const spans={week:'Week',month:'Month',year:'Year'};
export function Reflections() {
  const {records,today,edit,profile}=useDesk(),[sub,go]=useSub('reflections'),[type,setType]=useState('Evening reflection'),bank=questionsFor(type),[turn,setTurn]=useState(()=>daysOf(today)),question=bank[turn%bank.length];
  const list=useMemo(()=>records.filter(entry=>entry.kind==='reflection').sort((a,b)=>(b.date||b.created||'').localeCompare(a.date||a.created||'')),[records]),birthday=profile?.about?.birthday?.slice(5)===today.slice(5)&&!list.some(entry=>entry.data?.type==='Birthday reflection'&&entry.date===today);
  const choose=next=>{const span=reviewOf[next];if(span)go(span);else{setType(next);setTurn(0);}};
  if(spans[sub])return <Review key={sub} fixed={sub} frame={inside=><Page file="looking_back.txt" icon={NotebookPen} className="journal-review" bar={<><button type="button" className="button plain back-to" onClick={()=>go('')}><ArrowLeft size={14}/>Reflections</button><Segments label="Look back on" items={spans} value={sub} onChange={go}/></>} foot={<small className="muted">The planner and the stats show these same answers, so you only write them once.</small>}>{inside}</Page>}/>;
  return <Page file="reflections.folder" icon={NotebookPen} className="reflections-page" bar={<><h3>Reflections</h3><span className="bar-group bar-end"><Drop bare name="Look back on a stretch of time" label="Look back on" className="stretch-back"><button type="button" onClick={()=>go('week')}>This week</button><button type="button" onClick={()=>go('month')}>This month</button><button type="button" onClick={()=>go('year')}>This year</button></Drop></span></>}>
    <div className="reflect-spread"><section className="question-card" aria-label="A question to begin with">{birthday&&<p className="birthday-line">Happy birthday to you. <TextButton onClick={()=>edit('reflection',null,{date:today,data:{type:'Birthday reflection',answers:[{q:questionsFor('Birthday reflection')[0],a:''}]}})}>Write something for today</TextButton></p>}
      <Drop bare name="Choose what to think about" label={type} className="reflect-kind">{Object.entries(groups).map(([name,types])=><span role="group" aria-label={name} key={name}><span className="sheet-title">{name}</span>{types.map(item=><button type="button" key={item} aria-pressed={item===type} onClick={()=>choose(item)}>{item}</button>)}</span>)}</Drop>
      <p className="the-question">{question}</p><div className="button-group"><button type="button" className="primary" onClick={()=>edit('reflection',null,{date:today,data:{type,answers:[{q:question,a:''}]}})}>Begin with this</button><button type="button" className="button" onClick={()=>setTurn(turn+1)}><RefreshCw size={14}/>Another question</button><button type="button" className="button plain" onClick={()=>edit('reflection',null,{date:today,data:{type}})}>Write freely</button></div><p className="muted">Answer one question, or none. Nothing here is due.</p></section><Earlier list={list}/></div></Page>;
}
