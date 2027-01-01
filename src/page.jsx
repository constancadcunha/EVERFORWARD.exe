import React,{ useEffect,useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft } from './glyphs.js';
import { Dialog,Window,usePhone } from './components';
import { keep,kept } from './worlds';

/* One page of the planner: a window, one row of tools, and what it is about. Only the inside scrolls, so the tools
   stay where they are. `fill` is for pages that are as tall as the screen, like a calendar. `narrow` is for a list. */
export function Page({file,icon,bar,children,fill,narrow,className=''}) {
  return <Window title={file} icon={icon} collapsible={false} className={'page'+(fill?' fills':'')+(narrow?' narrow':'')+(className?' '+className:'')}>{bar&&<div className="page-bar">{bar}</div>}<div className="page-body">{children}</div></Window>;
}
// Something that matters for a moment slides in from the side, over the page it belongs to.
export function SideSheet({title,file,close,children}) {
  return createPortal(<Dialog title={file} close={close} className="side"><div className="form side-sheet"><h2>{title}</h2>{children}</div></Dialog>,document.querySelector('.shell')||document.body);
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
  return [sub,next=>{location.hash='planner/'+page+(next?'/'+next:'');}];
}
// A choice about how something looks. It belongs to this device.
export function useKept(name,first) {const [value,set]=useState(()=>kept('everforward-'+name,first));return [value,next=>{set(next);keep('everforward-'+name,next);}];}
