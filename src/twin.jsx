import React,{ useEffect,useState } from 'react';
import { RefreshCw } from './glyphs.js';
import { api,plural } from './model';
import { Failure } from './forms';

// Set by the iPhone app, which carries the whole workspace with it. Everywhere else this is empty.
export const onPhone=typeof window!=='undefined'&&window.everforwardPhone||null;
// Links meant for other devices lead to the computer, because nobody can reach into a phone.
export const outsideOrigin=()=>onPhone?onPhone.computer:location.origin;
const when=moment=>{
  const date=new Date(moment),clock=date.toLocaleTimeString([],{hour:'2-digit',minute:'2-digit'});
  return date.toDateString()===new Date().toDateString()?'today at '+clock:date.toLocaleDateString([],{day:'numeric',month:'long'})+' at '+clock;
};
const names={title:'the title',notes:'the words',date:'the date',time:'the time',amount:'the amount',state:'the status',category:'the category','data.html':'the writing','data.pages':'the pages','data.elements':'the layout'};
const partsOf=parts=>{const found=[...new Set(parts.map(part=>names[part]||'some details'))];return found.length>1?found.slice(0,-1).join(', ')+' and '+found.at(-1):found[0];};
export const needsYou=state=>Boolean(state&&(state.hold||state.kept.length||state.error||state.refused.length));

// On the phone: how it stands with the computer.
export function PhoneCopy({refresh}) {
  const [state,setState]=useState(null);
  const [busy,setBusy]=useState('');
  const [error,setError]=useState('');
  const [password,setPassword]=useState('');
  const [leaving,setLeaving]=useState(false);
  useEffect(()=>{
    const load=()=>api('phone').then(setState).catch(()=>{});
    load();window.addEventListener('everforward-synced',load);
    return()=>window.removeEventListener('everforward-synced',load);
  },[]);
  const run=async(name,action)=>{
    setBusy(name);setError('');
    try{setState(await action());await refresh?.();}
    catch(failure){setError(failure.message);api('phone').then(setState).catch(()=>{});}
    finally{setBusy('');}
  };
  if(!state)return <p className="muted" role="status">Looking…</p>;
  const connect=!state.linked||state.error==='password';
  return <>
    <p className="muted">Everything you keep here is saved on this phone and works without your computer. When your computer is on and on the same Wi-Fi, both are brought into step by themselves.</p>
    {state.linked&&<p role="status">{busy==='sync'?'Comparing with your computer…':state.synced?'Last in step '+when(state.synced)+'.':'Not in step yet.'}{state.reachable===false&&busy!=='sync'?' Your computer isn’t answering right now.':''}</p>}
    {state.error&&state.error!=='password'&&<Failure text={state.error}/>}
    {connect?<form className="form" onSubmit={event=>{event.preventDefault();run('connect',async()=>{const next=await api('phone/connect','POST',{password});setPassword('');return next;});}}>
      <p>{state.linked?'Your computer asks for your password again.':'This phone isn’t connected to your computer.'}</p>
      <label>Your password<input type="password" required minLength={12} maxLength={128} autoComplete="current-password" value={password} onChange={event=>setPassword(event.target.value)}/></label>
      <div className="form-actions"><button className="primary" data-busy={busy==='connect'||undefined} disabled={Boolean(busy)}>{busy==='connect'?'Connecting…':'Connect to my computer'}</button></div>
    </form>:<div className="form-actions"><button type="button" className="primary" data-busy={busy==='sync'||undefined} disabled={Boolean(busy)} onClick={()=>run('sync',()=>api('phone/sync','POST',{}))}><RefreshCw size={14}/>Sync now</button>
      {leaving?<><button type="button" className="button" disabled={Boolean(busy)} onClick={()=>{setLeaving(false);run('leave',()=>api('phone/connect','DELETE'));}}>Yes, disconnect</button><button type="button" className="button plain" onClick={()=>setLeaving(false)}>Keep it</button></>:<button type="button" className="button plain" disabled={Boolean(busy)} onClick={()=>setLeaving(true)}>Disconnect</button>}</div>}
    {leaving&&<p className="muted">Both keep everything they have now. New changes stay where you make them.</p>}
    {state.hold>0&&<div className="failure" role="status"><strong>{plural(state.hold,'record is','records are')} gone on one side.</strong><p>That is a lot at once, so nothing was removed yet. Nothing else is synced until you choose.</p>
      <div className="form-actions"><button type="button" className="button" disabled={Boolean(busy)} onClick={()=>run('sync',()=>api('phone/sync','POST',{removals:'keep'}))}>Bring them back</button><button type="button" className="button danger-text" disabled={Boolean(busy)} onClick={()=>run('sync',()=>api('phone/sync','POST',{removals:'delete'}))}>Remove them on both</button></div></div>}
    {!!state.kept.length&&<><h3>Changed in two places</h3><p className="muted">The newer version is in use. The other one is kept here until you choose.</p>
      {state.kept.map(item=><div className="sync-choice" key={item.id}><strong>{item.title}</strong><small>There is another version of {partsOf(item.parts)} from {item.side==='phone'?'this phone':'your computer'}.</small>
        <div className="button-group"><button type="button" className="button" disabled={Boolean(busy)} aria-label={'Use the other version of '+item.title} onClick={()=>run('kept',()=>api('phone/kept/'+item.id,'POST',{use:true}))}>Use that version</button>
        <button type="button" className="button plain" disabled={Boolean(busy)} aria-label={'Keep '+item.title+' as it is'} onClick={()=>run('kept',()=>api('phone/kept/'+item.id,'POST',{use:false}))}>Keep as it is</button></div></div>)}</>}
    {!!state.refused.length&&<p role="status">Your computer could not take {state.refused.map(title=>'“'+title+'”').join(', ')}. {state.refused.length===1?'It is':'They are'} safe on this phone.</p>}
    <p className="muted">Shared links, calendar accounts, readings from Health and the optional AI services run on your computer, so they need it to be on.</p>
    <Failure text={error}/>
  </>;
}
// On the computer: which phones carry a copy.
export function ConnectedPhones() {
  const [phones,setPhones]=useState(null);
  const [error,setError]=useState('');
  const load=()=>api('twins').then(setPhones).catch(failure=>setError(failure.message));
  useEffect(()=>{load();},[]);
  return <><p className="muted">The iPhone app keeps its own copy of your workspace, and brings it into step with this computer when they are on the same Wi-Fi.</p>
    {phones?.map(phone=><div className="trip-line" key={phone.id}><strong>{phone.name}</strong><small>Last here {when(phone.seen)}</small><button type="button" className="button" aria-label={'Disconnect '+phone.name} onClick={async()=>{setError('');try{await api('twins/'+phone.id,'DELETE');await load();}catch(failure){setError(failure.message);}}}>Disconnect</button></div>)}
    {!!phones?.length&&<small className="muted">Disconnecting stops the syncing. What is already on the phone stays there, so if you lost it, lock or erase it from Find My as well.</small>}
    {phones&&!phones.length&&<p>No phone is connected.</p>}<Failure text={error}/></>;
}
