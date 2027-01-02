import React,{ useState } from 'react';
import { BellRing,ChevronLeft,ChevronRight,EyeOff,Lock,Plus } from './glyphs.js';
import { api,fullDate,localDate,plural,shortDate } from './model';
import { Empty,TextButton } from './components';
import { useDesk } from './desk';
import { addDays,addMonths,daysBetween,daysIn,monthEnd,weekStart } from './dates';
import { cycleFacts } from './engine';
import { weekdays } from './catalogue';
import { Failure } from './forms';
import { Page,Segments,PopUp,useSub } from './page';
import { choicesOf } from './wellbeing';
import { Line } from './wellkit';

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
const cover='everforward-period-covered',put=(key,on,store=localStorage)=>{try{if(on)store.setItem(key,'on');else store.removeItem(key);}catch{/* Storage may be turned off. */}},has=(key,store=localStorage)=>{try{return store.getItem(key)==='on';}catch{return false;}};
/* The way in. A cover hides the page on this device, and a password can be asked for in every new window. Both only cover what is on the screen. */
function Gate({locked,open}) {
  const [error,setError]=useState(''),[busy,setBusy]=useState(false);
  return <Page file="calendar.private" className="cycle-page covered"><div className="private-cover"><Lock size={26}/>{locked?<form className="form" onSubmit={async event=>{event.preventDefault();setBusy(true);setError('');const password=new FormData(event.currentTarget).get('password');try{await api('unlock','POST',{password});open();}catch(failure){setError(navigator.onLine?failure.message:'Go online to open this page.');setBusy(false);}}}><h3>This page is locked.</h3><label>Password of this workspace<input name="password" type="password" required autoComplete="current-password" maxLength={128}/></label><Failure text={error}/><button className="primary" disabled={busy}>Open it</button></form>:<><p>This page is covered on this device.</p><button type="button" className="primary" onClick={open}>Show it</button></>}</div></Page>;
}
function Privacy({close,covered,setCovered}) {
  const {profile,saveSettings}=useDesk(),choices=choicesOf(profile),change=(values,note)=>saveSettings({wellness:{...choices,...values}},note);
  return <PopUp file="calendar.ini" title="Keeping this to yourself" close={close}><div className="form"><label className="inline"><input type="checkbox" checked={covered} onChange={event=>setCovered(event.target.checked)}/>Cover this page on this device</label><label className="inline"><input type="checkbox" checked={choices.periodLock} onChange={async event=>{const on=event.target.checked;if(await change({periodLock:on},on?'It asks for your password in every new window.':'It no longer asks.')&&on)put('everforward-period-open',true,sessionStorage);}}/>Ask for my password in every new window</label><p className="muted">This covers what is on the screen. It doesn’t encrypt what the browser keeps, so lock your device as well.</p>
    <label className="inline"><input type="checkbox" checked={choices.hidePeriod} onChange={event=>change({hidePeriod:event.target.checked},event.target.checked?'It’s out of the menus. Settings, Wellness brings it back.':'It’s back in the menus.')}/>Leave it out of the menus and the room</label><p className="muted">Your records stay. Settings, under Wellness, brings it back.</p><p>The companion, the insights and your patterns never read this page, whatever is chosen here.</p></div></PopUp>;
}
function CycleHistory({facts,logs}) {
  const {edit,remove}=useDesk(),[shown,setShown]=useState(20);
  if(!logs.length)return <Empty>Days you write down are listed here.</Empty>;
  return <div className="cycle-history"><section>{facts.periods.length>0&&<><h3>Earlier periods</h3><table className="simple-table"><thead><tr><th scope="col">Started</th><th scope="col">Lasted</th><th scope="col">Until the next</th></tr></thead><tbody>{facts.periods.map((period,index)=><tr key={period.start}><td>{shortDate(period.start)}</td><td>{period.ended?plural(daysBetween(period.start,period.last)+1,'day'):'Not yet'}</td><td>{facts.lengths[index]?plural(facts.lengths[index],'day'):'Not yet'}</td></tr>).reverse().slice(0,24)}</tbody></table></>}{facts.lengths.some(days=>days<15||days>60)&&<p className="muted">Gaps under 15 or over 60 days aren’t used for the guess, since a start may not have been written down. If your cycles are often like that, a doctor can tell you more than this page can.</p>}</section>
    <section><h3>Every note</h3><div className="log-list">{[...logs].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,shown).map(entry=><Line key={entry.id} id={entry.id} title={fullDate(localDate(entry.date),undefined,{day:'numeric',month:'long',year:'numeric'})} note={[entry.data?.phase,entry.data?.flow&&entry.data.flow.toLowerCase()+' flow',...entry.data?.symptoms||[]].filter(Boolean).join(' · ')} name={'the note on '+shortDate(entry.date)} onEdit={()=>edit('cycleLog',entry)} onRemove={()=>remove(entry,true)}/>)}</div>{logs.length>shown&&<TextButton icon={Plus} onClick={()=>setShown(shown+40)}>Show more</TextButton>}</section></div>;
}
export function Cycle() {
  const {records,today,edit,save,profile}=useDesk(),[sub,go]=useSub('cycle'),[month,setMonth]=useState(today.slice(0,7)),[picked,setPicked]=useState(''),[busy,setBusy]=useState(false),[sheet,setSheet]=useState(false),lock=choicesOf(profile).periodLock,[opened,setOpened]=useState(()=>has('everforward-period-open',sessionStorage)),[covered,setCovered]=useState(()=>has(cover)),hide=on=>{setCovered(on);put(cover,on);};
  if(lock&&!opened||covered&&!sheet)return <Gate locked={lock&&!opened} open={()=>{if(lock&&!opened){setOpened(true);put('everforward-period-open',true,sessionStorage);}else hide(false);}}/>;
  const logs=records.filter(entry=>entry.kind==='cycleLog'&&entry.state!=='archived'),facts=cycleFacts(records,today),{latest,next,usual,usable,inPeriod,day}=facts;
  const first=month+'-01',on=date=>logs.find(entry=>entry.date===date),now=on(today);
  const soon=next&&next.to>=today,expected=date=>soon&&date>today&&date>=next.from&&date<=next.to;
  async function mark(phase) {
    if(!profile){edit('cycleLog',null,{date:today});return;}
    setBusy(true);await save({...now,kind:'cycleLog',title:now?.title||'Cycle note',date:today,data:{...now?.data,phase}},true);setBusy(false);
  }
  const line=!latest?'Mark the day your last period started, or wait for the next one.':inPeriod?'Day '+day+' of your period.':'Day '+day+' since your last period started, on '+shortDate(latest.start)+'.';
  const ahead=!next?latest&&'After one more start there will be a first guess at the next one.':soon?'The next one may start around '+shortDate(next.on)+', somewhere from '+few(next.from,next.to)+'.':'The days I guessed have passed. Cycles move for many reasons, and your next start will update this.';
  return <Page file="calendar.private" className="cycle-page" bar={<><Segments className="bar-views" label="Period" items={{calendar:'Calendar',history:'History'}} value={sub==='history'?'history':'calendar'} onChange={id=>go(id==='history'?id:'')}/><div className="bar-group bar-end"><button type="button" className="button" onClick={()=>hide(true)}><EyeOff size={14}/><span>Cover this page</span></button><button type="button" className="button" title="Privacy" onClick={()=>profile?setSheet(true):edit('cycleLog')}><Lock size={14}/><span>Privacy</span></button></div></>} foot={sub==='history'?undefined:<p className="muted">The guess comes from your own dates. It’s no medical advice, and it can’t be used to prevent or plan a pregnancy.</p>}>{sub==='history'?<CycleHistory {...{facts,logs}}/>:<div className="cycle">
    <section className="cycle-now"><h3>{line}</h3>{ahead&&<p>{ahead}</p>}
      <div className="action-list">{!inPeriod&&<button type="button" className="primary" disabled={busy} onClick={()=>mark('Period started')}>It started today</button>}{inPeriod&&latest.start<today&&<button type="button" className="primary" disabled={busy} onClick={()=>mark('Period ended')}>It ended today</button>}<button type="button" className="button" onClick={()=>{setMonth(today.slice(0,7));setPicked(today);}}>Write about today</button>{soon&&next.from>addDays(today,2)&&<TextButton icon={BellRing} onClick={()=>edit('reminder',null,{title:'Have what you need with you',date:addDays(next.from,-2),time:'09:00'})}>Remind me two days before</TextButton>}</div>
      {usable.length>0&&<dl className="cycle-facts"><div><dt>Usual cycle</dt><dd>{plural(usual,'day')}</dd></div>{facts.bleeding>0&&<div><dt>Usual period</dt><dd>{plural(facts.bleeding,'day')}</dd></div>}<div><dt>Counted from</dt><dd>{plural(usable.length,'cycle')}</dd></div></dl>}
      {picked&&<DayNote key={picked} day={picked} entry={on(picked)} close={()=>setPicked('')}/>}</section>
    <section className="cycle-calendar"><div className="widget-heading"><div className="button-group"><button type="button" className="square" aria-label="Previous month" onClick={()=>setMonth(addMonths(first,-1).slice(0,7))}><ChevronLeft size={14}/></button><h3>{fullDate(localDate(first),undefined,{month:'long',year:'numeric'})}</h3><button type="button" className="square" aria-label="Next month" onClick={()=>setMonth(addMonths(first,1).slice(0,7))}><ChevronRight size={14}/></button></div>{month!==today.slice(0,7)&&<TextButton onClick={()=>setMonth(today.slice(0,7))}>This month</TextButton>}</div>
      <div className="phone-month cycle-month">{weekdays.map(name=><span key={name} aria-hidden="true">{name.slice(0,3)}</span>)}{[...daysIn(weekStart(first),addDays(weekStart(monthEnd(first)),6))].map(date=>{const entry=on(date),mark=markOf(entry),guess=!mark&&expected(date);return <button type="button" key={date} disabled={date>today} data-mark={mark||undefined} data-guess={guess||undefined} className={(date.startsWith(month)?'':'other-month ')+(date===today?'today':'')} aria-pressed={date===picked} aria-label={fullDate(localDate(date))+(mark?', '+word[mark]:guess?', may start around now':'')} onClick={()=>setPicked(date)}><strong>{Number(date.slice(8))}</strong><i aria-hidden="true">{!!entry?.data?.symptoms?.length&&<b/>}</i></button>;})}</div>
      <p className="cycle-key"><span data-mark="period">Period</span><span data-mark="spotting">Spotting</span><span data-guess="true">May start</span><span><b/>How it felt</span></p></section>
    </div>}{sheet&&<Privacy close={()=>setSheet(false)} covered={covered} setCovered={hide}/>}</Page>;
}
