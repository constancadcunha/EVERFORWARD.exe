import React,{ useEffect,useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft } from './glyphs.js';
import { Dialog,Window,useLayout,usePhone } from './components';
import { Pixel,PixelIcon } from './pixels';
import { keep,kept } from './worlds';
import { route } from './model';
import { pageIcon } from './icons';

// Closing one of these windows is the same as getting up from it: back to the desk it lies on.
export const useLeave=()=>useLayout().mode==='room'?{name:'Close and go back to '+({journal:'the writing desk',wellness:'the wellness room'}[route()]||'The Desk'),act:()=>{location.hash=route()+'/room';}}:undefined;
/* A page with nothing on it yet: a small drawing of what it will hold, what it is for, and one thing to do. */
export const FirstStep=({icon,title,children})=><div className="first-step"><span className="first-picture" aria-hidden="true">{icon?<Pixel name={icon} size={icon==='blankSheet'?66:92}/>:<PixelIcon name={pageIcon()} size={72}/>}</span><div><h3>{title}</h3>{children}</div></div>;
/* One page of the planner: a window, one row of tools, sometimes a second row with a smaller choice, and what it is about. Only the inside scrolls, so the tools
   stay where they are. `fill` is for pages that are as tall as the screen, like a calendar. `narrow` is for a list. */
export function Page({file,icon=pageIcon(),bar,sub,foot,children,fill,narrow,reads,className=''}) {
  return <Window title={file} icon={icon} collapsible={false} leave={useLeave()} className={'page'+(fill?' fills':'')+(narrow?' narrow':'')+(className?' '+className:'')}>{bar&&<div className="page-bar">{bar}</div>}{sub&&<div className="page-sub">{sub}</div>}<div className="page-body" {...(reads?{tabIndex:0,role:'region','aria-label':reads}:{})}>{children}</div>{foot&&<div className="page-foot">{foot}</div>}</Window>;
}
// Something that matters for a moment: a window in the middle, in front of the page it belongs to.
export function PopUp({title,file,icon=pageIcon(),size,close,children}) {
  return createPortal(<Dialog title={file} icon={icon} size={size} close={close}><div className="form pop-form"><h2>{title}</h2>{children}</div></Dialog>,document.querySelector('.shell')||document.body);
}
export const Back=({to,children})=><button type="button" className="button plain back-to" onClick={()=>{location.hash=to;}}><ChevronLeft size={14}/>{children}</button>;
export const Segments=({label,items,value,onChange,className=''})=><div className={'segmented '+className} role="group" aria-label={label}>{Object.entries(items).map(([id,name])=><button type="button" key={id} aria-pressed={value===id} onClick={()=>onChange(id)}>{name}</button>)}</div>;
// The same choice as a short menu where a row of words would not fit.
export function Choose(props) {
  const {label,items,value,onChange}=props;
  return usePhone()?<select className="bar-view" aria-label={label} value={value} onChange={event=>onChange(event.target.value)}>{Object.entries(items).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select>:<Segments {...props}/>;
}
// The part of a page that is open is in the address, so a link leads to it and Back closes it.
export function useSub(page) {
  const read=()=>location.hash.split('/')[2]||'',[sub,show]=useState(read);
  useEffect(()=>{const look=()=>{if(location.hash.split('/')[1]===page)show(read());};look();addEventListener('hashchange',look);return()=>removeEventListener('hashchange',look);},[page]);
  return [sub,next=>{location.hash=route()+'/'+page+(next?'/'+next:'');}];
}
// A choice about how something looks. It belongs to this device.
export function useKept(name,first) {const [value,set]=useState(()=>kept('everforward-'+name,first));return [value,next=>{set(next);keep('everforward-'+name,next);}];}
