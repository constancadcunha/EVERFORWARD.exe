import React,{ useEffect,useState } from 'react';
import { Lock } from 'lucide-react';
import { api } from './model';
import { Failure } from './forms';

const key=scope=>'everforward-active:'+scope;
const last=scope=>{try{return Number(localStorage.getItem(key(scope)));}catch{return 0;}};
const mark=(scope,value)=>{try{localStorage.setItem(key(scope),String(value));}catch{}};
export const lockNow=scope=>{mark(scope,1);window.dispatchEvent(new Event('everforward-lock'));};
export const forgetLock=scope=>{try{localStorage.removeItem(key(scope));}catch{}};
// Covers the workspace after a quiet spell. It hides an unattended screen; it doesn't encrypt what the browser stores.
export function useLock(scope,minutes) {
  const [locked,setLocked]=useState(false);
  useEffect(()=>{
    if(!scope){setLocked(false);return;}
    const check=()=>{const at=last(scope);if(at===1||minutes&&at&&Date.now()-at>minutes*60000)setLocked(true);};
    check();
    let seen=0;
    const active=()=>{if(Date.now()-seen<5000)return;seen=Date.now();const at=last(scope);if(at!==1&&!(minutes&&at&&Date.now()-at>minutes*60000))mark(scope,Date.now());};
    if(!last(scope))mark(scope,Date.now());
    const events=['pointerdown','keydown','focus'];
    for(const name of events)window.addEventListener(name,active);
    window.addEventListener('everforward-lock',check);window.addEventListener('storage',check);
    const timer=setInterval(check,10000);
    return()=>{clearInterval(timer);for(const name of events)window.removeEventListener(name,active);window.removeEventListener('everforward-lock',check);window.removeEventListener('storage',check);};
  },[scope,minutes]);
  return [locked,()=>{mark(scope,Date.now());setLocked(false);}];
}
export function LockScreen({name,unlock,signOut}) {
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  return <main className="lock-screen"><form className="form window" onSubmit={async event=>{
    event.preventDefault();setBusy(true);setError('');
    const password=new FormData(event.currentTarget).get('password');
    try{await api('unlock','POST',{password});unlock();}catch(failure){setError(navigator.onLine?failure.message:'Go online to unlock this workspace.');}finally{setBusy(false);}
  }}><Lock size={26}/><h1>Welcome back, {name}.</h1><p>Your workspace is locked on this device.</p>
    <label>Password<input name="password" type="password" required autoFocus autoComplete="current-password" maxLength={128}/></label><Failure text={error}/>
    <div className="form-actions"><button className="primary" disabled={busy}>Unlock</button><button type="button" className="button plain" onClick={()=>signOut().catch(failure=>setError(failure.message))}>Sign out</button></div></form></main>;
}
