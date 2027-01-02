import React,{ useState } from 'react';
import { BellRing,ChevronLeft,ChevronRight,Heart } from './glyphs.js';
import { fullDate,localDate,plural,shortDate } from './model';
import { Fold,RecordList,TextButton,Window } from './components';
import { useDesk } from './desk';
import { addDays,addMonths,daysBetween,daysIn,monthEnd,weekStart } from './dates';
import { cycleFacts } from './engine';
import { weekdays } from './catalogue';
import { Failure } from './forms';

const choices=[['','Nothing'],['Period started','It started'],['Period','Period'],['Period ended','It ended'],['Spotting','Spotting']];
const feelings=['Cramps','Headache','Tired','Bloated','Sore breasts','Back pain','Tender mood','Spots','Cravings','Slept badly'];
const markOf=entry=>({'Period started':'period','Period':'period','Period ended':'period',Spotting:'spotting'})[entry?.data?.phase]||(entry?'note':'');
const word={period:'period',spotting:'spotting',note:'a note'};
const few=(from,to)=>from===to?shortDate(from):shortDate(from)+' to '+shortDate(to);

/* One day: what happened, how much, how it felt. Nothing is kept until the button is pressed. */
function DayNote({day,entry,close}) {
  const {save,remove,today,profile,edit}=useDesk(),data=entry?.data||{};
  const [phase,setPhase]=useState(data.phase||''),[flow,setFlow]=useState(data.flow||''),[felt,setFelt]=useState(data.symptoms||[]),[notes,setNotes]=useState(entry?.notes||''),[busy,setBusy]=useState(false),[error,setError]=useState('');
  const bleeding=['Period started','Period','Period ended'].includes(phase),other=phase&&!choices.some(([id])=>id===phase);
  const flip=name=>setFelt(felt.includes(name)?felt.filter(item=>item!==name):[...felt,name]);
  async function keep(event) {
    event.preventDefault();if(!profile){edit('cycleLog',null,{date:day});return;}
    const plain=!phase||phase==='Symptoms';
    if(plain&&!felt.length&&!notes.trim()&&!entry){close();return;}
    setBusy(true);setError('');
    const saved=await save({...entry,kind:'cycleLog',title:entry?.title||'Cycle note',date:day,notes,data:{...data,phase:plain?(felt.length?'Symptoms':'Other'):phase,flow:bleeding?flow||undefined:undefined,symptoms:felt}},true);
    setBusy(false);if(saved)close();else setError('This day could not be saved. What you chose is still here.');
  }
  return <form className="form cycle-day" aria-label="The day you chose" onSubmit={keep}><h3>{day===today?'Today':fullDate(localDate(day),undefined,{weekday:'long',day:'numeric',month:'long'})}</h3>
    <div className="tag-list" role="group" aria-label="What happened">{choices.map(([id,label])=><button type="button" className="button" key={label} aria-pressed={phase===id||id===''&&['Symptoms','Other'].includes(phase)} onClick={()=>setPhase(id)}>{label}</button>)}</div>{other&&!['Symptoms','Other'].includes(phase)&&<p className="muted">{phase}</p>}
    {bleeding&&<div className="choice-line" role="group" aria-label="Flow"><span>Flow</span><div className="segmented">{['Light','Medium','Heavy'].map(name=><button type="button" key={name} aria-pressed={flow===name} onClick={()=>setFlow(flow===name?'':name)}>{name}</button>)}</div></div>}
    <div className="tag-list feelings" role="group" aria-label="How it felt">{[...new Set([...feelings,...data.symptoms||[]])].map(name=><button type="button" className="button" key={name} aria-pressed={felt.includes(name)} onClick={()=>flip(name)}>{name}</button>)}</div>
    <label>Anything else?<textarea rows={2} maxLength={5000} value={notes} onChange={event=>setNotes(event.target.value)}/></label><Failure text={error}/>
    <div className="form-actions"><button className="primary" disabled={busy}>Keep this day</button><button type="button" className="button" onClick={close}>Close</button>{entry&&<button type="button" className="text-button" onClick={async()=>{if(await remove(entry,true))close();}}>Clear this day</button>}</div></form>;
}
export function Cycle() {
  const {records,today,edit,save,profile}=useDesk(),[month,setMonth]=useState(today.slice(0,7)),[picked,setPicked]=useState(''),[busy,setBusy]=useState(false);
  const covering='everforward-period-covered',[covered,setCovered]=useState(()=>{try{return localStorage.getItem(covering)==='on';}catch{return false;}});
  const cover=on=>{setCovered(on);try{if(on)localStorage.setItem(covering,'on');else localStorage.removeItem(covering);}catch{/* Storage may be turned off. */}};
  if(covered)return <Window title="calendar.private" icon={Heart} collapsible={false}><div className="window-body first-step"><p>This page is covered on this device.</p><button type="button" className="primary" onClick={()=>cover(false)}>Show it</button></div></Window>;
  const logs=records.filter(entry=>entry.kind==='cycleLog'&&entry.state!=='archived'),facts=cycleFacts(records,today),{latest,next,usual,usable,inPeriod,day}=facts;
  const first=month+'-01',on=date=>logs.find(entry=>entry.date===date),now=on(today);
  const soon=next&&next.to>=today,expected=date=>soon&&date>today&&date>=next.from&&date<=next.to;
  async function mark(phase) {
    if(!profile){edit('cycleLog',null,{date:today});return;}
    setBusy(true);await save({...now,kind:'cycleLog',title:now?.title||'Cycle note',date:today,data:{...now?.data,phase}},true);setBusy(false);
  }
  const line=!latest?'Mark the day your last period started, or wait for the next one.':inPeriod?'Day '+day+' of your period.':'Day '+day+' since your last period started, on '+shortDate(latest.start)+'.';
  const ahead=!next?latest&&'After one more start there will be a first guess at the next one.':soon?'The next one may start around '+shortDate(next.on)+', somewhere from '+few(next.from,next.to)+'.':'The days I guessed have passed. Cycles move for many reasons, and your next start will update this.';
  return <><Window title="calendar.private" icon={Heart} collapsible={false}><div className="window-body cycle">
    <section className="cycle-now"><h3>{line}</h3>{ahead&&<p>{ahead}</p>}
      <div className="action-list">{!inPeriod&&<button type="button" className="primary" disabled={busy} onClick={()=>mark('Period started')}>It started today</button>}{inPeriod&&latest.start<today&&<button type="button" className="primary" disabled={busy} onClick={()=>mark('Period ended')}>It ended today</button>}<button type="button" className="button" onClick={()=>{setMonth(today.slice(0,7));setPicked(today);}}>Write about today</button></div>
      {usable.length>0&&<dl className="cycle-facts"><div><dt>Usual cycle</dt><dd>{plural(usual,'day')}</dd></div>{facts.bleeding>0&&<div><dt>Usual period</dt><dd>{plural(facts.bleeding,'day')}</dd></div>}<div><dt>Counted from</dt><dd>{plural(usable.length,'cycle')}</dd></div></dl>}
      {picked&&<DayNote key={picked} day={picked} entry={on(picked)} close={()=>setPicked('')}/>}</section>
    <section className="cycle-calendar"><div className="widget-heading"><div className="button-group"><button type="button" className="square" aria-label="Previous month" onClick={()=>setMonth(addMonths(first,-1).slice(0,7))}><ChevronLeft size={14}/></button><h3>{fullDate(localDate(first),undefined,{month:'long',year:'numeric'})}</h3><button type="button" className="square" aria-label="Next month" onClick={()=>setMonth(addMonths(first,1).slice(0,7))}><ChevronRight size={14}/></button></div>{month!==today.slice(0,7)&&<TextButton onClick={()=>setMonth(today.slice(0,7))}>This month</TextButton>}</div>
      <div className="phone-month cycle-month">{weekdays.map(name=><span key={name} aria-hidden="true">{name.slice(0,3)}</span>)}{[...daysIn(weekStart(first),addDays(weekStart(monthEnd(first)),6))].map(date=>{const entry=on(date),mark=markOf(entry),guess=!mark&&expected(date);return <button type="button" key={date} disabled={date>today} data-mark={mark||undefined} data-guess={guess||undefined} className={(date.startsWith(month)?'':'other-month ')+(date===today?'today':'')} aria-pressed={date===picked} aria-label={fullDate(localDate(date))+(mark?', '+word[mark]:guess?', may start around now':'')} onClick={()=>setPicked(date)}><strong>{Number(date.slice(8))}</strong><i aria-hidden="true">{!!entry?.data?.symptoms?.length&&<b/>}</i></button>;})}</div>
      <p className="cycle-key"><span data-mark="period">Period</span><span data-mark="spotting">Spotting</span><span data-guess="true">May start</span><span><b/>How it felt</span></p></section>
    <footer><p className="muted">This stays private: the companion and your patterns never use it. The guess comes from your own dates: it’s no medical advice, and it can’t be used to prevent or plan a pregnancy.</p><TextButton onClick={()=>cover(true)}>Cover this page</TextButton></footer></div></Window>
    {latest&&<Window title="past_cycles.log" icon={Heart} fold="Earlier periods"><div className="window-body">{soon&&next.from>addDays(today,2)&&<TextButton icon={BellRing} onClick={()=>edit('reminder',null,{title:'Have what you need with you',date:addDays(next.from,-2),time:'09:00'})}>Remind me two days before the next one may start</TextButton>}
      <table className="simple-table"><thead><tr><th scope="col">Started</th><th scope="col">Lasted</th><th scope="col">Until the next</th></tr></thead><tbody>{facts.periods.map((period,index)=><tr key={period.start}><td>{shortDate(period.start)}</td><td>{period.ended?plural(daysBetween(period.start,period.last)+1,'day'):'Not yet'}</td><td>{facts.lengths[index]?plural(facts.lengths[index],'day'):'Not yet'}</td></tr>).reverse().slice(0,12)}</tbody></table>
      {facts.lengths.some(days=>days<15||days>60)&&<p className="muted">Gaps under 15 or over 60 days aren’t used for the guess, since a start may not have been written down. If your cycles are often like that, a doctor can tell you more than this page can.</p>}
      <Fold label="Every note" note={logs.length}><RecordList entries={[...logs].sort((a,b)=>b.date.localeCompare(a.date))} limit={12}/></Fold></div></Window>}</>;
}
