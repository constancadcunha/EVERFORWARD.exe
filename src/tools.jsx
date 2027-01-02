import React,{ useLayoutEffect,useRef,useState } from 'react';
import { Pencil,TypeTool } from './glyphs.js';
import { InkTools } from './ink';

// How many buttons fit beside each other, and how wide each may be. A finger needs more than a mouse does.
function useRoom(row) {
  const [room,setRoom]=useState({size:32,fits:16,less:2});
  useLayoutEffect(()=>{
    const look=()=>{const wide=row.current?.clientWidth;if(!wide)return;const coarse=matchMedia('(pointer:coarse)').matches,size=!coarse?32:wide<380?34:wide<500?36:40,fits=Math.floor((wide-(wide<500?44:62))/size),less=wide<500?2:3;setRoom(now=>now.size===size&&now.fits===fits&&now.less===less?now:{size,fits,less});};
    look();const watch=new ResizeObserver(look);watch.observe(row.current);return()=>watch.disconnect();
  },[]);
  return room;
}
/* One row for everything written on a page. Typing and the pen share the page, and the first two buttons choose between them.
   `slot` receives the row the text tools stand in, and how many of them fit. */
export function PageTools({pen,name,slot,onType}) {
  const row=useRef(null),room=useRoom(row);
  const bar=useRef(null),give=item=>{bar.current=item;slot(item?{at:item,fits:room.fits-room.less}:null);};
  useLayoutEffect(()=>{if(bar.current)slot({at:bar.current,fits:room.fits-room.less});},[room]);
  return <div className="leaf-tools" ref={row} style={{'--tool':room.size+'px'}}><span className="tool-group way" role="group" aria-label="How to write"><button type="button" className="square" title="Type" aria-label="Type" aria-pressed={!pen.on} onClick={()=>{pen.setOn(false);onType();}}><TypeTool size={16}/></button>
      <button type="button" className="square" title="Write by hand" aria-label="Pen" aria-pressed={pen.on&&pen.tool==='pen'} onClick={()=>{pen.setTool('pen');pen.setOn(true);}}><Pencil size={16}/></button></span>
    {pen.on?<InkTools pen={pen} name={name} page fits={room.fits-2}/>:<Slot give={give}/>}</div>;
}
const Slot=({give})=>{const at=useRef(null);useLayoutEffect(()=>{give(at.current);return()=>give(null);},[]);return <div className="tool-slot" ref={at}/>;};
