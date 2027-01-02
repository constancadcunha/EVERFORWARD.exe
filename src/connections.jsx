import React,{ useEffect,useState } from 'react';
import { CalendarSync,Copy,RefreshCw,Smartphone } from './glyphs.js';
import { api,plural,shortDate } from './model';
import { Window } from './components';
import { useDesk } from './desk';
import { Failure } from './forms';
import { outsideOrigin } from './twin';

const services={icloud:['iCloud','https://caldav.icloud.com/','Your Apple Account email','Make an app-specific password at account.apple.com, under Sign-In and Security.'],
  fastmail:['Fastmail','https://caldav.fastmail.com/','Your Fastmail address','Make an app password in Fastmail, under Settings, Privacy and Security.'],
  other:['Another service','','Name or email','Nextcloud, Radicale and many others work. Look for “CalDAV” in their settings.']};
const time=at=>new Date(at).toLocaleString([],{day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
const when=fields=>[shortDate(fields.date),fields.time,fields.duration&&fields.duration+' min',fields.recurrence&&'repeats '+fields.recurrence,fields.place].filter(Boolean).join(' · ');
const reasons={conflict:'Changed in both places',gone:'Deleted in the other calendar',removed:'Deleted here'};

function Decision({item,busy,decide}) {
  const shown=item.here||item.there;
  return <li className="sync-choice"><strong>{shown?.title||'An event'}</strong><small>{reasons[item.why]}</small>
    {item.why==='conflict'&&item.here&&item.there?<dl><dt>Here</dt><dd>{item.here.title}, {when(item.here)}</dd><dt>There</dt><dd>{item.there.title}, {when(item.there)}</dd></dl>:shown&&<span>{when(shown)}</span>}
    <span className="button-group">{(item.why==='conflict'?[['here','Keep mine'],['there','Keep theirs']]:item.why==='gone'?[['here','Keep it'],['there','Delete it here too']]:[['there','Bring it back'],['here','Delete it there too']]).map(([keep,label])=><button key={keep} type="button" className="button" disabled={busy} aria-label={label+': '+(shown?.title||'event')} onClick={()=>decide([item.id],keep)}>{label}</button>)}</span></li>;
}
export function CalendarPartner() {
  const {refresh,say}=useDesk();
  const [state,setState]=useState(null);
  const [open,setOpen]=useState(false);
  const [service,setService]=useState('icloud');
  const [login,setLogin]=useState({url:'',username:'',password:''});
  const [found,setFound]=useState(null);
  const [calendar,setCalendar]=useState('');
  const [notes,setNotes]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  useEffect(()=>{api('calendar-account').then(setState).catch(()=>{});},[]);
  const run=async action=>{setBusy(true);setError('');try{await action();}catch(failure){setError(failure.message);}finally{setBusy(false);}};
  const [,address,nameLabel,hint]=services[service];
  const account=()=>({...login,url:address||login.url});
  const change=values=>{setLogin(current=>({...current,...values}));setFound(null);};
  if(!state)return null;
  const removed=state.waiting?.filter(item=>item.why==='removed')||[];
  const decide=(ids,keep)=>run(async()=>{setState(await api('calendar-account/decide','POST',{ids,keep}));await refresh();});
  return <Window title="two_way.sync" icon="calendar" collapsible={false}><div className="window-body calendar-partner">
    <h3>A calendar that stays in step</h3>
    {state.connected?<>
      <p><strong>{state.name}</strong> · {plural(state.shared,'event')} in step · {state.synced?'checked '+time(state.synced):'not checked yet'}</p>
      {state.error&&<p role="alert" className="failure">{state.error}</p>}
      {state.left>0&&<p className="muted">{state.left===1?'1 event stays':state.left+' events stay'} only in that calendar, because {state.left===1?'it has':'they have'} guests or a repeat this app can’t edit safely. Subscribe to its address below to see {state.left===1?'it':'them'} here too.</p>}
      {!!state.waiting.length&&<><h4>Your choice</h4><ul className="sync-choices">{state.waiting.slice(0,20).map(item=><Decision key={item.id} {...{item,busy,decide}}/>)}</ul>
        {removed.length>1&&<div className="button-group"><button type="button" className="button" disabled={busy} onClick={()=>decide(removed.map(item=>item.id),'there')}>Bring back all {removed.length}</button><button type="button" className="button" disabled={busy} onClick={()=>decide(removed.map(item=>item.id),'here')}>Delete all {removed.length} there too</button></div>}</>}
      <div className="form-actions"><button data-busy={busy||undefined} type="button" className="primary" disabled={busy} onClick={()=>run(async()=>{const next=await api('calendar-account/sync','POST',{});setState(next);await refresh();say(next.count.received+next.count.sent?plural(next.count.received,'change')+' came in, '+next.count.sent+' went out.':'Both calendars already match.');})}><RefreshCw size={14}/>{busy?'Checking…':'Sync now'}</button><button type="button" className="button" disabled={busy} onClick={()=>run(async()=>{await api('calendar-account','DELETE');setState({connected:false});say('Disconnected. Your events stay in both places.');})}>Disconnect</button></div>
    </>:<>
      <p className="muted">Events you add or change here appear in the other calendar, and the other way round. Notes stay here unless you say otherwise, and meetings with guests are never touched.</p>
      {!open?<button type="button" className="button" onClick={()=>setOpen(true)}><CalendarSync size={14}/>Connect a calendar</button>:<form className="form" onSubmit={event=>{event.preventDefault();run(async()=>{
        if(!found){const {calendars}=await api('calendar-account/find','POST',account());setFound(calendars);setCalendar(calendars[0]?.url||'');return;}
        setState(await api('calendar-account','POST',{...account(),calendar,notes}));setLogin({url:'',username:'',password:''});setFound(null);setOpen(false);await refresh();say('Your calendars are in step.');
      });}}>
        <label>Service<select value={service} onChange={event=>{setService(event.target.value);setFound(null);}}>{Object.entries(services).map(([id,[label]])=><option key={id} value={id}>{label}</option>)}</select></label>
        <p className="muted">{hint} Google doesn’t offer this kind of password, so its calendars can only be followed below.</p>
        {!address&&<label>Calendar address<input type="url" required placeholder="https://" value={login.url} onChange={event=>change({url:event.target.value})}/></label>}
        <div className="form-grid"><label>{nameLabel}<input required autoComplete="off" value={login.username} onChange={event=>change({username:event.target.value})}/></label>
        <label>App password<input type="password" required autoComplete="off" value={login.password} onChange={event=>change({password:event.target.value})}/></label></div>
        <small className="muted">Use an app password, not your main one. It is kept encrypted on this server and sent only to your calendar.</small>
        {found&&(found.length?<><label>Which calendar<select value={calendar} onChange={event=>setCalendar(event.target.value)}>{found.map(item=><option key={item.url} value={item.url}>{item.name}</option>)}</select></label>
          <label className="inline"><input type="checkbox" checked={notes} onChange={event=>setNotes(event.target.checked)}/>Share event notes too</label>
          <p className="muted">Your events from the last month onward go to this calendar, and its events come here. Anyone who shares that calendar will see them.</p></>:<p role="status">This account has no calendar you can change.</p>)}
        <div className="form-actions"><button data-busy={busy||undefined} className="primary" disabled={busy||found&&!found.length}>{busy?'One moment…':found?'Connect':'Find my calendars'}</button><button type="button" className="button plain" onClick={()=>{setOpen(false);setFound(null);setLogin({url:'',username:'',password:''});}}>Cancel</button></div>
      </form>}
    </>}
    <Failure text={error}/>
  </div></Window>;
}

export function PhoneReadings() {
  const [link,setLink]=useState(null);
  const [address,setAddress]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  useEffect(()=>{api('reading-link').then(setLink).catch(()=>{});},[]);
  const run=async action=>{setBusy(true);setError('');try{await action();}catch(failure){setError(failure.message);}finally{setBusy(false);}};
  if(!link)return null;
  return <><h3>Health readings from your phone</h3>
    <p className="muted">Creates a private address your phone can send sleep, water and workouts to by itself. The address can only add readings. It can’t show anything, and it never replaces something you wrote yourself.</p>
    {link.received&&<p className="muted">Last heard from {time(link.received)}.</p>}
    {address&&<><div className="form-inline"><input readOnly aria-label="Private readings address" value={address} onFocus={event=>event.target.select()}/><button type="button" className="square" aria-label="Copy readings address" onClick={()=>navigator.clipboard?.writeText(address)}><Copy size={14}/></button></div><small className="muted">Copy this now. It won’t be shown again.</small></>}
    <div className="form-actions"><button type="button" className="button" disabled={busy} onClick={()=>run(async()=>{const result=await api('reading-link','POST',{});setAddress(outsideOrigin()+result.path);setLink({active:true});})}><Smartphone size={14}/>{link.active?'Replace the readings address':'Create a readings address'}</button>{link.active&&<button type="button" className="button" disabled={busy} onClick={()=>run(async()=>{await api('reading-link','DELETE');setAddress('');setLink({active:false});})}>Stop readings</button>}</div>
    <details><summary>How to set it up on an iPhone</summary><ol><li>In the Shortcuts app, make a new automation that runs every morning.</li><li>Add “Find Health Samples” for last night’s sleep, and work out the hours.</li><li>Add “Get Contents of URL” with your address. Choose POST and JSON.</li><li>Add the fields you want: <code>sleepHours</code>, <code>bedtime</code> and <code>wake</code> (as 23:10), <code>waterMl</code>. Leave out <code>date</code> to mean today.</li></ol><p>Your phone has to be able to reach this server, so it needs a public address or the same private network. On Android, any automation app that can send JSON works.</p></details>
    <Failure text={error}/></>;
}
// Fills a new record from what a page says about itself when shared.
export function PageDetails({url,draft,update,author}) {
  const [busy,setBusy]=useState(false);
  const [note,setNote]=useState('');
  if(!/^https?:\/\/[^\s/]+\.[^\s]+/.test(url||''))return null;
  return <div className="form-inline"><button data-busy={busy||undefined} type="button" className="button" disabled={busy} onClick={async()=>{
    setBusy(true);setNote('');
    try{
      const page=await api('page?'+new URLSearchParams({url}));
      const filled=[['title',page.title],['notes',page.description],['creator',author&&page.author]].filter(([field,value])=>value&&!draft[field]?.trim());
      for(const [field,value] of filled)update(field,value);
      setNote(filled.length?'From '+page.site+'. The description is the page’s own.':'Everything was already filled in, so nothing changed.');
    }catch(failure){setNote(failure.message);}finally{setBusy(false);}
  }}>{busy?'Reading…':'Fill in from the page'}</button>{note&&<small role="status" className="muted">{note}</small>}</div>;
}
