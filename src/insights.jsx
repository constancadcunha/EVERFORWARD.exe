import React,{ useMemo,useState } from 'react';
import { Lightbulb,Plus } from 'lucide-react';
import { kinds,shortDate } from './model';
import { Empty,Fold,TextButton,Window,useLayout } from './components';
import { useDesk } from './desk';
import { dayOf,findInsights,insightTopics } from './engine';

function Insight({insight,note}) {
  const {records,save,edit,today}=useDesk();
  const [writing,setWriting]=useState(false);
  const [text,setText]=useState(note?.notes||'');
  const evidence=insight.evidence.map(id=>records.find(entry=>entry.id===id)).filter(Boolean);
  const respond=(response,notes='')=>save({...note,kind:'insightNote',title:insight.title.slice(0,300),notes,date:today,data:{insight:insight.id,response}},true,true);
  return <article className="insight"><p className="news-meta">{insightTopics[insight.topic][0]} · {insight.type==='fact'?'From your records':'A possible pattern'}</p><h3>{insight.title}</h3><p>{insight.detail}</p>{insight.caution&&<p className="muted">{insight.caution}</p>}
    {note?.data?.response==='Corrected'&&note.notes&&<p className="kept-note"><strong>You said:</strong> {note.notes}</p>}
    <details><summary>See the {evidence.length} {evidence.length===1?'record':'records'} behind this</summary>{evidence.slice(0,60).map(entry=><button className="search-result" key={entry.id} onClick={()=>edit(entry.kind,entry)}><span>{entry.title}</span><small>{kinds[entry.kind][0]} · {shortDate(dayOf(entry))}</small></button>)}</details>
    {writing?<form className="form" onSubmit={async event=>{event.preventDefault();if(await respond('Corrected',text.trim()))setWriting(false);}}><label>What’s missing or wrong?<textarea required maxLength={2000} rows={2} value={text} onChange={event=>setText(event.target.value)}/></label><div className="form-actions"><button className="primary">Keep my note</button><button type="button" className="button" onClick={()=>setWriting(false)}>Cancel</button></div></form>:<div className="action-list"><TextButton icon={Plus} onClick={()=>setWriting(true)}>{note?.notes?'Edit my note':'That’s not quite right'}</TextButton><TextButton onClick={()=>respond('Dismissed',note?.notes||'')}>Don’t show this again</TextButton><TextButton onClick={()=>edit('identity',null,{title:insight.title,notes:insight.detail,category:'Things I am learning',date:today})}>Add to Who I Am</TextButton></div>}</article>;
}
export function Insights() {
  const {records,today,profile,saveSettings,remove}=useDesk();
  const [all,setAll]=useState(useLayout().panels==='open'),allowed=profile?.insights||[];
  const found=useMemo(()=>findInsights(records,today,allowed),[records,today,allowed.join()]);
  const notes=new Map(records.filter(entry=>entry.kind==='insightNote').reverse().map(entry=>[entry.data?.insight,entry]));
  const shown=found.filter(item=>notes.get(item.id)?.data?.response!=='Dismissed');
  const hidden=found.filter(item=>notes.get(item.id)?.data?.response==='Dismissed');
  if(!profile)return <Empty>Sign in to see patterns in your own records.</Empty>;
  return <Window title="patterns.txt" icon={Lightbulb} collapsible={false}><div className="window-body">
    <Fold label="Look for patterns in" note={allowed.length?allowed.length+' chosen':'Off'} open={!allowed.length}><fieldset className="choice-field"><legend className="visually-hidden">Look for patterns in</legend><p className="muted">Off until you choose. Everything is worked out on this device from your own records, and nothing is sent anywhere.</p>{Object.entries(insightTopics).map(([id,[label]])=><label className="inline" key={id}><input type="checkbox" checked={allowed.includes(id)} onChange={event=>saveSettings({insights:event.target.checked?[...allowed,id]:allowed.filter(item=>item!==id)})}/>{label}</label>)}</fieldset></Fold>
    {shown.slice(0,all?undefined:3).map(item=><Insight key={item.id} insight={item} note={notes.get(item.id)}/>)}
    {shown.length>3&&<TextButton icon={Plus} onClick={()=>setAll(!all)}>{all?'Show fewer':'View all '+shown.length}</TextButton>}
    {!shown.length&&<Empty>{allowed.length?'There isn’t enough recorded yet to say anything honest. Patterns need at least four days on each side of a comparison.':'Choose an area above to begin.'}</Empty>}
    {!!hidden.length&&<details><summary>Dismissed ({hidden.length})</summary>{hidden.map(item=><div className="trip-line" key={item.id}><span>{item.title}</span><button className="button" onClick={()=>remove(notes.get(item.id),true,true)}>Show again</button></div>)}</details>}
  </div></Window>;
}
