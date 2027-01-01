import React,{ useEffect,useLayoutEffect,useRef,useState,useSyncExternalStore } from 'react';
import { Check,ChevronDown,ChevronRight,Copy,DoorOpen,Focus,FolderOpen,PanelBottom,Pin,Plus,Rows3,Search,Sofa,Star,Trash2 } from './glyphs.js';
import { api,fullDate,kinds,saving,spaces } from './model';
import { useDesk } from './desk';
import { Friend,PixelIcon } from './pixels';
import { places } from './scenes';
import { arrange,layoutStore,leaveFocus,modes,shelves,tabsOf,worlds } from './worlds';
import { Drop,useLayout,usePhone,useUpright } from './components';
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
/* The folders on the left: the pinned ones, then a few shelves. The everyday shelf is open, and so is the one you are in. */
export function Folders({order,pins,screen,tab,clock}) {
  const {profile}=useDesk(),layout=useLayout(),upright=useUpright(),rail=layout.rail||(upright?'icons':''),phone=usePhone(),icons=rail==='icons'&&!phone;
  const [open,setOpen]=useState('');
  const [shut,setShut]=useState(()=>{try{return JSON.parse(localStorage.getItem('everforward-shelves'))||{};}catch{return {};}});
  const flip=(name,shown)=>{const next={...shut,[name]:shown};setShut(next);try{localStorage.setItem('everforward-shelves',JSON.stringify(next));}catch{/* Storage may be turned off. */}};
  const folder=([id,label])=>{
    const name=profile?.labels[id]||label,inside=worlds[id]?.main?Object.entries(worlds[id].main).map(([title,pages])=>[pages[0],title,pages]):Object.entries(tabsOf(id,clock)),shown=open===id&&!icons;
    return <div className={'folder'+(shown?' open':'')} key={id}><a href={'#'+id} title={icons?name:undefined} className={screen===id?'active':''} aria-current={screen===id?'page':undefined}><PixelIcon name={id}/><span>{name}</span>{pins.includes(id)&&screen!==id&&<Pin size={12} className="folder-arrow" aria-label="Pinned"/>}</a>
      {inside.length>1&&!icons&&!phone&&<button type="button" className="folder-toggle" aria-expanded={shown} aria-label={(shown?'Close ':'Look inside ')+name} onClick={()=>setOpen(shown?'':id)}>{shown?<ChevronDown size={13}/>:<ChevronRight size={13}/>}</button>}
      {shown&&<ul>{inside.map(([page,title,pages=[page]])=><li key={page}><a href={'#'+id+'/'+page} aria-current={screen===id&&pages.includes(tab)?'page':undefined}>{title}</a></li>)}</ul>}</div>;
  };
  if(icons||phone)return order.map(folder);
  return <>{order.filter(([id])=>id==='home'||pins.includes(id)).map(folder)}{Object.entries(shelves).map(([name,ids],index)=>{
    const inside=order.filter(([id])=>ids.includes(id)&&!pins.includes(id));
    if(!inside.length)return null;
    const here=inside.some(([id])=>id===screen),shown=shut[name]??(index===0||here);
    return <div className="side-shelf" key={name}><button type="button" className="side-shelf-name" aria-expanded={shown} onClick={()=>flip(name,!shown)}><ChevronRight size={12}/>{name}</button>{shown?inside.map(folder):here&&inside.filter(([id])=>id===screen).map(folder)}</div>;
  })}</>;
}
// The button in the corner that opens everything, as it always did.
export function StartMenu({order,profile,add,settings}) {
  return <Drop bare className="start-menu" name="Start" label={<><PixelIcon name="computer" size={18}/>Start</>} arrow={false}>{()=><><span className="start-side" aria-hidden="true">EVERFORWARD.exe</span>{order.map(([id,label])=><a key={id} href={'#'+id}><PixelIcon name={id} size={20}/><span>{profile?.labels[id]||label}</span></a>)}<hr/><button type="button" onClick={add}><PixelIcon name="text" size={20}/><span>New…</span></button><button type="button" onClick={settings}><PixelIcon name="settings" size={20}/><span>Settings</span></button></>}</Drop>;
}
const modeIcons={room:Sofa,plain:Rows3,focus:Focus};
export const setMode=mode=>mode===layoutStore.read().mode||arrange({mode});
// Room, Practical or Focus. The same pages and records, with more or less around them.
export function ModeMenu() {
  const {mode,panels,start}=useLayout();
  return <Drop className="mode-menu" name="View" label={modes[mode][0]} icon={modeIcons[mode]}>{close=><><span className="sheet-title">How it looks</span>{Object.entries(modes).map(([id,[name,note]])=>{const Icon=modeIcons[id];return <button type="button" key={id} aria-pressed={mode===id} onClick={()=>setMode(id)}><Icon size={17}/><span><strong>{name}</strong><small>{note}</small></span></button>;})}
    <label className="inline"><input type="checkbox" checked={start==='list'} onChange={event=>arrange({start:event.target.checked?'list':'room'})}/>Open sections on the last page, not the room</label><label className="inline"><input type="checkbox" checked={panels==='open'} onChange={event=>arrange({panels:event.target.checked?'open':'calm'})}/>Start with every window open</label></>}</Drop>;
}
// All that is left around the page in focus mode: where you are, one way to add, and the way out.
export function FocusBar({place,children}) {
  return <header className="focus-bar" aria-label="Focus mode"><button type="button" className="button" onClick={leaveFocus}><DoorOpen size={15}/>Leave focus</button><strong>{place}</strong><span>{children}</span></header>;
}
export function SaveLight() {
  const state=useSyncExternalStore(saving.subscribe,saving.read);
  return state?<span className="save-light" data-state={state.busy?'busy':state.failed?'failed':'done'}>{state.busy?'Saving…':state.failed?'Not saved':'Saved '+fullDate(new Date(state.at),undefined,{hour:'2-digit',minute:'2-digit'})}</span>:null;
}
/* Right-click, a long press or Shift+F10 on something you keep. Everything here can also be done from its own form. */
export function ContextMenu({startNew,find}) {
  const {mode,status}=useLayout();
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
  ]:[[Plus,'New…',startNew],[Search,'Find something',find],...Object.entries(modes).filter(([id])=>id!==mode).map(([id,[name]])=>[modeIcons[id],name+' mode',()=>setMode(id)]),[PanelBottom,status==='off'?'Show the status bar':'Hide the status bar',()=>arrange({status:status==='off'?'on':'off'})]];
  const press=event=>{
    const rows=[...box.current.querySelectorAll('button')],now=rows.indexOf(document.activeElement);
    const next={ArrowDown:now+1,ArrowUp:now-1,Home:0,End:rows.length-1}[event.key];
    if(next!==undefined){event.preventDefault();rows[(next+rows.length)%rows.length].focus();}
    if(event.key==='Escape'||event.key==='Tab'){event.preventDefault();shut();}
  };
  return <div className="context-menu" role="menu" aria-label={entry?entry.title:'Desktop'} ref={box} onKeyDown={press} onContextMenu={event=>event.preventDefault()}>{entry&&<p aria-hidden="true">{kinds[entry.kind][0]}</p>}{items.filter(Boolean).filter(item=>profile||!entry).map(([Icon,name,act])=><button type="button" role="menuitem" key={name} onClick={()=>{setAt(null);act();}}><Icon size={14}/>{name}</button>)}</div>;
}
