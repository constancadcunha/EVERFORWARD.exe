import React,{ useEffect,useLayoutEffect,useRef,useState,useSyncExternalStore } from 'react';
import { Check,ChevronDown,ChevronRight,Copy,DoorOpen,FolderOpen,Pin,Plus,Search,Star,Trash2,X } from 'lucide-react';
import { api,fullDate,kinds,saving,spaces } from './model';
import { useDesk } from './desk';
import { Friend,PixelIcon } from './pixels';
import { places } from './scenes';
import { tabsOf,worlds } from './worlds';
import { quietly } from './scene';
import { Daylight } from './daylight';

/* The room behind whatever is open. It leans in towards the thing you picked up, and stays there while you use it. */
export function WorldView({picture,spot}) {
  const [x,y,w,h]=places[picture]?.[spot]||[200,90,80,60];
  return <div className="world-view" aria-hidden="true"><div className="world-picture" key={picture+spot} style={{'--cx':(x+w/2)/480,'--cy':(y+h/2)/270,backgroundImage:`url(/rooms/${picture}.png)`}}><Daylight room={picture}/></div></div>;
}
// Lifts the page out of the room it was in, once, when it is opened.
// The page someone lands on is already open, so it doesn't move (their animation setting may not have arrived yet either).
export function Lifted({watch,off,children}) {
  const box=useRef(),opened=useRef(false),{profile}=useDesk();
  useLayoutEffect(()=>{
    const landing=!opened.current;opened.current=true;
    if(landing||off||quietly(profile)||!box.current?.animate)return;
    box.current.animate([{transform:'translateY(46px) scale(.93)',opacity:.2},{transform:'none',opacity:1}],{duration:340,easing:'steps(9)'});
  },[watch,off]);
  return <div className="world-object" ref={box}>{children}</div>;
}
// The folders on the left. Each one can be opened in place to show what is filed inside.
export function Folders({order,pins,screen,tab,clock}) {
  const {profile}=useDesk();
  const [open,setOpen]=useState('');
  return order.map(([id,label])=>{
    const name=profile?.labels[id]||label,inside=Object.entries(tabsOf(id,clock)),shown=open===id;
    return <div className={'folder'+(shown?' open':'')} key={id}><a href={'#'+id} className={screen===id?'active':''} aria-current={screen===id?'page':undefined}><PixelIcon name={id}/><span>{name}</span>{pins.includes(id)&&screen!==id&&<Pin size={12} className="folder-arrow" aria-label="Pinned"/>}</a>
      {inside.length>1&&<button type="button" className="folder-toggle" aria-expanded={shown} aria-label={(shown?'Close ':'Look inside ')+name} onClick={()=>setOpen(shown?'':id)}>{shown?<ChevronDown size={13}/>:<ChevronRight size={13}/>}</button>}
      {shown&&<ul>{inside.map(([page,title])=><li key={page}><a href={'#'+id+'/'+page} aria-current={screen===id&&tab===page?'page':undefined}>{title}</a></li>)}</ul>}</div>;
  });
}
export function SaveLight() {
  const state=useSyncExternalStore(saving.subscribe,saving.read);
  return state?<span className="save-light" data-state={state.busy?'busy':state.failed?'failed':'done'}>{state.busy?'Saving…':state.failed?'Not saved':'Saved '+fullDate(new Date(state.at),undefined,{hour:'2-digit',minute:'2-digit'})}</span>:null;
}
/* Right-click, a long press or Shift+F10 on something you keep. Everything here can also be done from its own form. */
export function ContextMenu({compact,toggleCompact,startNew,find}) {
  const {records,edit,save,remove,toggle,profile}=useDesk();
  const [at,setAt]=useState(null);
  const box=useRef();
  useEffect(()=>{
    function show(event){
      if(event.target.closest('input,textarea,select,[contenteditable=true],dialog,.collage-stage')||String(getSelection()).trim())return;
      const id=event.target.closest('[data-record]')?.dataset.record,ground=event.target.closest('main');
      if(!id&&(!ground||event.target.closest('a,img,button')))return;
      event.preventDefault();
      const from=event.target.getBoundingClientRect();
      setAt({id,x:event.clientX||from.left+20,y:event.clientY||from.bottom,back:document.activeElement});
    }
    document.addEventListener('contextmenu',show);
    return()=>document.removeEventListener('contextmenu',show);
  },[]);
  useLayoutEffect(()=>{
    if(!at)return;
    const menu=box.current,{width,height}=menu.getBoundingClientRect();
    menu.style.left=Math.max(4,Math.min(at.x,innerWidth-width-6))+'px';menu.style.top=Math.max(4,Math.min(at.y,innerHeight-height-6))+'px';
    menu.querySelector('button')?.focus({preventScroll:true});
    const away=event=>{if(!menu.contains(event.target))setAt(null);};
    document.addEventListener('pointerdown',away);addEventListener('scroll',away,true);
    return()=>{document.removeEventListener('pointerdown',away);removeEventListener('scroll',away,true);};
  },[at]);
  if(!at)return null;
  const entry=records.find(record=>record.id===at.id);
  if(at.id&&!entry)return null;
  const shut=()=>{setAt(null);if(at.back?.isConnected)at.back.focus({preventScroll:true});};
  const copy=()=>{const {id,version,created,updated,done,...rest}=entry;edit(entry.kind,null,{...rest,title:(entry.title+' (copy)').slice(0,500)});};
  const items=entry?[
    [FolderOpen,'Open',()=>edit(entry.kind,entry)],
    ['task','goal','milestone','reminder','shopping'].includes(entry.kind)&&[Check,entry.done?'Mark as not done':'Mark as done',()=>toggle({...entry,done:!entry.done})],
    [Pin,entry.pinned?'Unpin':'Pin to the top',()=>save({...entry,pinned:!entry.pinned},true)],
    [Star,entry.favorite?'Remove from favorites':'Add to favorites',()=>save({...entry,favorite:!entry.favorite},true)],
    !entry.asset&&!entry.assets?.length&&[Copy,'Make a copy',copy],
    // Files can't be brought back, so those are deleted from the form, where the warning is.
    !entry.asset&&!entry.assets?.length&&[Trash2,'Delete',()=>remove(entry,true)],
  ]:[[Plus,'New…',startNew],[Search,'Find something',find],[DoorOpen,compact?'Leave compact mode':'Use compact mode',toggleCompact]];
  const press=event=>{
    const rows=[...box.current.querySelectorAll('button')],now=rows.indexOf(document.activeElement);
    const next={ArrowDown:now+1,ArrowUp:now-1,Home:0,End:rows.length-1}[event.key];
    if(next!==undefined){event.preventDefault();rows[(next+rows.length)%rows.length].focus();}
    if(event.key==='Escape'||event.key==='Tab'){event.preventDefault();shut();}
  };
  return <div className="context-menu" role="menu" aria-label={entry?entry.title:'Desktop'} ref={box} onKeyDown={press} onContextMenu={event=>event.preventDefault()}>{entry&&<p aria-hidden="true">{kinds[entry.kind][0]}</p>}{items.filter(Boolean).filter(item=>profile||!entry).map(([Icon,name,act])=><button type="button" role="menuitem" key={name} onClick={()=>{setAt(null);act();}}><Icon size={14}/>{name}</button>)}</div>;
}
