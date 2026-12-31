import React,{ Suspense,lazy,useEffect,useRef,useState } from 'react';
import { createPortal } from 'react-dom';
import { EyeOff,Maximize2,X } from 'lucide-react';
import { useDesk } from './desk';
import { Friend,moods } from './pixels';
import { roomMood } from './home';

const Talk=lazy(()=>import('./companion').then(module=>({default:module.CornerTalk})));
const key='everforward-corner';
const away=()=>{try{return localStorage.getItem(key)==='away';}catch{return false;}};
/* The companion keeps you company on every page. It waits in the corner, says nothing unless it is asked,
   and its window stays open while you look at something else. */
export function CompanionCorner({resting,spot}) {
  const {profile,clock,focus,open}=useDesk();
  const [here,setHere]=useState(()=>!away());
  const [talking,setTalking]=useState(false);
  const [moved,setMoved]=useState([0,0]);
  const button=useRef(),box=useRef(),drag=useRef(null);
  const name=profile?.mascot||'Mochi',mood=roomMood(profile,clock,focus);
  useEffect(()=>{const back=()=>{try{localStorage.removeItem(key);}catch{/* Storage may be turned off. */}setHere(true);};addEventListener('everforward-corner',back);return()=>removeEventListener('everforward-corner',back);},[]);
  if(!here)return null;
  const shut=()=>{setTalking(false);setTimeout(()=>button.current?.focus({preventScroll:true}));};
  const leave=()=>{try{localStorage.setItem(key,'away');}catch{/* Storage may be turned off. */}setTalking(false);setHere(false);};
  const friend=<button type="button" className="corner-friend" ref={button} aria-expanded={talking} aria-label={(talking?'Stop talking to ':'Say hello to ')+name} title={name+' is here. '+moods[mood]+'.'} onClick={()=>talking?shut():setTalking(true)}><Friend kind={profile?.mascotKind} wears={profile?.mascotWears} mood={talking?'idle':mood} size={58}/></button>;
  return <div className="corner" hidden={resting}>
    {talking&&<section className="window companion-window" role="dialog" aria-label={'A conversation with '+name} ref={box} style={{transform:`translate(${moved[0]}px,${moved[1]}px)`}} onKeyDown={event=>{if(event.key==='Escape'&&!event.defaultPrevented){event.preventDefault();shut();}}}>
      <header className="window-title" onPointerDown={event=>{if(event.target.closest('button'))return;drag.current=[event.clientX-moved[0],event.clientY-moved[1]];event.currentTarget.setPointerCapture(event.pointerId);}} onPointerMove={event=>{if(!drag.current)return;const limit=(value,low,high)=>Math.max(low,Math.min(high,value));setMoved([limit(event.clientX-drag.current[0],Math.min(0,-innerWidth+400),0),limit(event.clientY-drag.current[1],Math.min(0,-innerHeight+560),0)]);}} onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}>
        <Friend kind={profile?.mascotKind} wears={profile?.mascotWears} mood={mood} size={20}/><h2>{name.toLowerCase()}.chat</h2><div className="window-controls"><button type="button" className="window-button" aria-label={'Visit '+name+'’s room'} title={'Visit '+name+'’s room'} onClick={()=>open('companion')}><Maximize2 size={12}/></button><button type="button" className="window-button" aria-label={'Send '+name+' home'} title="Hide the corner. The status bar brings it back." onClick={leave}><EyeOff size={12}/></button><button type="button" className="window-button" aria-label="Close the conversation" onClick={shut}><X size={13}/></button></div></header>
      <div className="corner-talk form"><Suspense fallback={<p role="status">One moment…</p>}><Talk/></Suspense></div></section>}
    {spot?createPortal(friend,spot):friend}
  </div>;
}
// Shown in the status bar only when the companion was sent home.
export function CallBack() {
  const {profile}=useDesk();
  const [gone,setGone]=useState(away);
  useEffect(()=>{const look=()=>setTimeout(()=>setGone(away()));addEventListener('everforward-corner',look);addEventListener('click',look);return()=>{removeEventListener('everforward-corner',look);removeEventListener('click',look);};},[]);
  return gone?<button type="button" onClick={()=>dispatchEvent(new Event('everforward-corner'))}>Call {profile?.mascot||'Mochi'} back</button>:null;
}
