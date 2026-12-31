import React,{ memo,useEffect,useMemo,useRef,useState } from 'react';
import { ArrowDownToLine,Eraser,Hand,Highlighter,Pencil,RotateCcw,RotateCw,Trash2,X } from './glyphs.js';
import { depth,hasInk,inkColors,inkRoom,inkSize,inkTools,linesOf,outline,pack,pageWide,thin,touches,unpack } from './strokes.js';
import { plural } from './model';

const kept=(key,other)=>{try{return localStorage.getItem('everforward-'+key)??other;}catch{return other;}};
const keep=(key,value)=>{try{localStorage.setItem('everforward-'+key,value);}catch{/* Storage may be turned off. */}};
// Strokes never change once they are written, so each is worked out once.
const drawn=new Map();
function strokeOf(line) {
  if(!drawn.has(line)){
    if(drawn.size>20000)drawn.clear();
    const stroke=unpack(line);drawn.set(line,stroke&&{...stroke,path:outline(stroke)});
  }
  return drawn.get(line);
}
const Stroke=memo(function Stroke({line}) {const stroke=strokeOf(line);return stroke&&<path className={'ink-'+stroke.tool+' ink-'+(inkColors[stroke.color]?stroke.color:'ink')} d={stroke.path}/>;});
const Strokes=memo(function Strokes({lines}) {return lines.map((line,index)=><Stroke line={line} key={index+line.slice(0,24)}/>);});

/* Handwriting shown somewhere else: in a list, in an opened letter, on paper. */
export function InkView({ink,label='Handwriting',className=''}) {
  const lines=linesOf(ink),low=useMemo(()=>depth(lines.map(strokeOf).filter(Boolean)),[lines]);
  if(!lines.length)return null;
  return <svg className={'ink-view '+className} role="img" aria-label={label+', '+plural(lines.length,'stroke')} viewBox={`0 0 ${pageWide} ${Math.ceil(low+60)}`}><Strokes lines={lines}/></svg>;
}
// A picture of the handwriting on its own, for keeping or sending.
async function picture(lines,name) {
  const strokes=lines.map(strokeOf).filter(Boolean),scale=.5,canvas=document.createElement('canvas');
  // Browsers refuse very tall pictures, so a long page is made a little smaller.
  const tall=depth(strokes)+120,fit=Math.min(scale,8000/tall);
  canvas.width=pageWide*fit;canvas.height=tall*fit;
  const paper=canvas.getContext('2d');paper.fillStyle='#fffdf6';paper.fillRect(0,0,canvas.width,canvas.height);paper.scale(fit,fit);
  const colors={ink:'#1b1b22',blue:'#1f4fa8',red:'#b3202c',green:'#1f6b3b',purple:'#6a3596',yellow:'#f2c200',pink:'#ee5b9b'};
  for(const stroke of strokes){paper.globalAlpha=stroke.tool==='marker'?.38:1;paper.fillStyle=colors[stroke.color]||colors.ink;paper.fill(new Path2D(stroke.path));}
  const file=await new Promise(done=>canvas.toBlob(done,'image/png')),link=document.createElement('a');
  link.href=URL.createObjectURL(file);link.download=(name||'handwriting').replace(/[^\p{L}\p{N} _-]/gu,'').trim().slice(0,60)+'.png';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),20000);
}

const touchable=typeof navigator!=='undefined'&&navigator.maxTouchPoints>0;
/* Writing by hand on `sheet`, the element that is the page. A pen always writes, and a mouse writes while the pen is out.
   Once a pen has been seen fingers go back to scrolling, so a resting palm leaves no marks. */
export function useInk({sheet,ink,onChange,ready=true}) {
  const [on,setOnState]=useState(false),[tool,setToolState]=useState('pen'),[color,setColor]=useState('ink'),[mark,setMark]=useState('yellow'),[size,setSize]=useState(2);
  const [fingers,setFingersState]=useState(()=>kept('fingers','')==='on'||kept('fingers','')!=='off'&&kept('pen','')!=='seen');
  const [note,setNote]=useState(''),[past,setPast]=useState({back:[],on:[]});
  const live=useRef(null),ring=useRef(null),now=useRef({});
  const lines=linesOf(ink);
  // Several strokes can finish before the page is drawn again, so the newest list is kept here.
  const newest=useRef(lines),seen=useRef(lines);
  if(seen.current!==lines){seen.current=lines;newest.current=lines;}
  const put=next=>{newest.current=next;onChange(next.length?{v:1,strokes:next}:undefined);};
  const change=next=>{const before=newest.current;setPast(value=>({back:[...value.back.slice(-79),before],on:[]}));put(next);};
  const setOn=value=>{setOnState(value);setNote('');};
  const setTool=value=>{setToolState(value);setNote('');};
  const setFingers=value=>{setFingersState(value);keep('fingers',value?'on':'off');};
  const undo=()=>{const before=past.back.at(-1);if(!before)return;setPast({back:past.back.slice(0,-1),on:[...past.on,newest.current]});put(before);};
  const redo=()=>{const after=past.on.at(-1);if(!after)return;setPast({back:[...past.back,newest.current],on:past.on.slice(0,-1)});put(after);};
  now.current={on,tool,color:tool==='marker'?mark:color,size,fingers,ready,change,setOn,setNote,setFingersState};
  useEffect(()=>{
    const page=sheet.current;
    if(!page)return;
    let stroke=null,penAt=0,frame=0;
    const place=event=>{const box=page.getBoundingClientRect(),scale=pageWide/box.width;return [Math.max(0,Math.min(pageWide,(event.clientX-box.left)*scale)),Math.max(0,(event.clientY-box.top)*scale),event.pointerType==='pen'&&event.pressure>0?event.pressure:.5];};
    const control=event=>event.target.closest?.('button,input,select,summary,a,label,.ink-tools,.rich-tools,.sticker-sheet');
    const draw=()=>{frame=0;if(live.current)live.current.setAttribute('d',stroke&&!stroke.erase?outline(stroke):'');};
    const later=()=>{if(!frame)frame=requestAnimationFrame(draw);};
    const stop=()=>{stroke=null;later();if(ring.current)ring.current.style.display='none';};
    const wipe=(from,to)=>{
      const radius=[34,60,110][now.current.size-1]||60,left=stroke.left.filter(line=>{const item=strokeOf(line);return !item||!touches(item,from,to,radius);}),changed=left.length!==stroke.left.length;
      stroke.left=left;
      if(ring.current){ring.current.style.display='';ring.current.setAttribute('cx',to[0]);ring.current.setAttribute('cy',to[1]);ring.current.setAttribute('r',radius);}
      // What is being rubbed out goes at once, and is kept as a single step when the eraser lifts.
      if(!changed)return;
      const rest=new Set(left),gone=new Set(stroke.start.filter(line=>!rest.has(line)));
      [...page.querySelectorAll('.ink-page .ink-all path')].forEach((path,index)=>{if(gone.has(stroke.shown[index]))path.style.opacity='0';});
    };
    function down(event){
      const pen=event.pointerType==='pen',state=now.current;
      if(!state.ready||control(event)||event.button>0&&event.button!==5)return;
      if(pen){
        penAt=Date.now();
        if(kept('pen','')!=='seen'){keep('pen','seen');if(kept('fingers','')!=='on')state.setFingersState(false);}
        // A finger or palm that was already down when the pen arrived hadn't meant to write.
        if(stroke&&stroke.kind!=='pen')stop();
      }else if(!state.on||event.pointerType==='touch'&&(!state.fingers||Date.now()-penAt<800))return;
      if(stroke){if(event.pointerType==='touch'&&stroke.kind==='touch')stop();return;}
      const erase=state.tool==='eraser'||event.button===5||(event.buttons&32)>0;
      stroke={id:event.pointerId,kind:event.pointerType,tool:state.tool==='marker'?'marker':'pen',color:state.color,size:state.tool==='marker'?[60,90,130][state.size-1]:[9,14,24][state.size-1],points:[place(event)],began:Date.now(),x:event.clientX,y:event.clientY,far:0,waiting:!state.on,erase,start:newest.current,left:newest.current,shown:newest.current.filter(strokeOf),target:event.target};
      event.preventDefault();
      try{page.setPointerCapture(event.pointerId);}catch{/* The pen may already have lifted. */}
      if(!stroke.waiting)document.activeElement?.closest?.('.rich-area,.page-title')&&document.activeElement.blur();
      if(live.current)live.current.setAttribute('class','ink-live ink-'+stroke.tool+' ink-'+stroke.color);
      if(erase)wipe(stroke.points[0],stroke.points[0]);else later();
    }
    function move(event){
      if(!stroke||event.pointerId!==stroke.id)return;
      if(event.pointerType==='pen')penAt=Date.now();
      event.preventDefault();
      stroke.far=Math.max(stroke.far,Math.hypot(event.clientX-stroke.x,event.clientY-stroke.y));
      if(stroke.waiting&&stroke.far>5){stroke.waiting=false;now.current.setOn(true);document.activeElement?.closest?.('.rich-area,.page-title')&&document.activeElement.blur();}
      const all=event.getCoalescedEvents?.()||[];
      for(const part of all.length?all:[event]){
        const point=place(part),last=stroke.points.at(-1);
        if(Math.hypot(point[0]-last[0],point[1]-last[1])<2)continue;
        stroke.points.push(point);if(stroke.erase)wipe(last,point);
      }
      if(!stroke.erase)later();
    }
    function up(event){
      if(!stroke||event.pointerId!==stroke.id)return;
      if(event.pointerType==='pen')penAt=Date.now();
      const done=stroke;stop();
      // Before the pen is out, a tap with it still puts the cursor where it touched.
      if(done.waiting){const area=done.target.closest?.('.rich-area');if(area){area.focus();const spot=document.caretRangeFromPoint?.(event.clientX,event.clientY);if(spot&&area.contains(spot.startContainer)){const chosen=getSelection();chosen.removeAllRanges();chosen.addRange(spot);}}return;}
      if(done.erase){if(done.left.length!==done.start.length)now.current.change(done.left);return;}
      const line=pack({...done,points:thin(done.points)}),room=newest.current;
      if(inkSize(room)+line.length>inkRoom){now.current.setNote('This page is full. Start a new one to keep writing.');return;}
      now.current.change([...room,line]);
    }
    const cancel=event=>{if(stroke&&event.pointerId===stroke.id)stop();};
    // Safari scrolls with the Pencil unless the touch itself is refused.
    const hold=event=>{if([...event.changedTouches].some(touch=>touch.touchType==='stylus')&&!control(event)&&now.current.ready||stroke)event.cancelable&&event.preventDefault();};
    page.addEventListener('pointerdown',down);page.addEventListener('pointermove',move);page.addEventListener('pointerup',up);page.addEventListener('pointercancel',cancel);
    page.addEventListener('touchstart',hold,{passive:false});page.addEventListener('touchmove',hold,{passive:false});
    return()=>{cancelAnimationFrame(frame);page.removeEventListener('pointerdown',down);page.removeEventListener('pointermove',move);page.removeEventListener('pointerup',up);page.removeEventListener('pointercancel',cancel);page.removeEventListener('touchstart',hold);page.removeEventListener('touchmove',hold);};
  },[]);
  const low=useMemo(()=>depth(lines.map(strokeOf).filter(Boolean)),[lines]);
  const keys=event=>{
    if(!on||!(event.metaKey||event.ctrlKey)||event.key.toLowerCase()!=='z'||event.target.closest?.('.rich-area,input,textarea'))return;
    event.preventDefault();event.shiftKey?redo():undo();
  };
  return {on,setOn,tool,setTool,color:tool==='marker'?mark:color,setColor:tool==='marker'?setMark:setColor,size,setSize,fingers,setFingers,note,undo,redo,past,lines,low,live,ring,keys,clear:()=>change([])};
}
export function InkLayer({pen}) {
  return <>{pen.on&&<div className="ink-cover"/>}<svg className="ink-page" viewBox={`0 0 ${pageWide} 1`} preserveAspectRatio="xMinYMin meet" role={pen.lines.length?'img':undefined} aria-hidden={pen.lines.length?undefined:true} aria-label={pen.lines.length?'Handwriting, '+plural(pen.lines.length,'stroke'):undefined}>
    <g className="ink-all"><Strokes lines={pen.lines}/></g><path ref={pen.live} className="ink-live"/><circle ref={pen.ring} className="ink-ring" style={{display:'none'}}/></svg>
    {/* The page grows with what is written on it, and leaves room for the next lines. */}
    {(pen.low>0||pen.on)&&<div className="ink-room" aria-hidden="true" style={{paddingTop:`calc(${pen.low/pageWide*100}% + ${Math.ceil(pen.low/pageWide*100)+(pen.on?240:20)}px)`}}/>}</>;
}
export function InkTools({pen,name}) {
  const [sure,setSure]=useState(false);
  const icons={pen:Pencil,marker:Highlighter,eraser:Eraser},colors=pen.tool==='marker'?['yellow','pink','green','blue']:['ink','blue','red','green','purple'];
  return <div className="ink-tools" role="toolbar" aria-label="Pen">
    <div className="button-group">{Object.entries(inkTools).map(([id,label])=>{const Icon=icons[id];return <button type="button" className="square" key={id} title={label} aria-label={label} aria-pressed={pen.tool===id} onClick={()=>pen.setTool(id)}><Icon size={16}/></button>;})}</div>
    {pen.tool!=='eraser'&&<div className="button-group">{colors.map(id=><button type="button" className="square ink-color" key={id} title={inkColors[id]} aria-label={inkColors[id]} aria-pressed={pen.color===id} onClick={()=>pen.setColor(id)}><i className={'ink-'+id}/></button>)}</div>}
    <div className="button-group">{['Thin','Medium','Thick'].map((label,index)=><button type="button" className="square ink-size" key={label} title={label} aria-label={label} aria-pressed={pen.size===index+1} onClick={()=>pen.setSize(index+1)}><i style={{width:4+index*4,height:4+index*4}}/></button>)}</div>
    <div className="button-group"><button type="button" className="square" title="Undo" aria-label="Undo the last stroke" disabled={!pen.past.back.length} onClick={pen.undo}><RotateCcw size={16}/></button><button type="button" className="square" title="Redo" aria-label="Redo" disabled={!pen.past.on.length} onClick={pen.redo}><RotateCw size={16}/></button>
      {touchable&&<button type="button" className="square" title="Write with a finger" aria-label="Write with a finger" aria-pressed={pen.fingers} onClick={()=>pen.setFingers(!pen.fingers)}><Hand size={16}/></button>}
      <button type="button" className="square" title="Save as a picture" aria-label="Download the handwriting as a picture" disabled={!pen.lines.length} onClick={()=>picture(pen.lines,name)}><ArrowDownToLine size={16}/></button>
      <button type="button" className="square" title="Clear the handwriting" aria-label="Clear the handwriting" disabled={!pen.lines.length} onClick={()=>setSure(true)}><Trash2 size={16}/></button></div>
    <button type="button" className="button" onClick={()=>pen.setOn(false)}><X size={14}/>Put the pen away</button>
    {sure&&<span className="ink-ask">Clear all the handwriting on this page? <button type="button" className="danger" onClick={()=>{pen.clear();setSure(false);}}>Clear it</button> <button type="button" className="button" onClick={()=>setSure(false)}>Keep it</button></span>}
    {pen.note&&<span role="alert" className="failure">{pen.note}</span>}
  </div>;
}
/* A sheet of its own inside a form, for records that have no page to write on. */
export function InkPad({ink,onChange,label='Handwriting'}) {
  const sheet=useRef(null),pen=useInk({sheet,ink,onChange});
  const [open,setOpen]=useState(hasInk(ink));
  useEffect(()=>{if(open&&!hasInk(ink))pen.setOn(true);},[open]);
  return <details className="ink-pad" open={open} onToggle={event=>setOpen(event.currentTarget.open)} onKeyDown={pen.keys}><summary><Pencil size={14}/> Write by hand</summary>
    {!open?null:pen.on?<InkTools pen={pen} name={label}/>:<div className="action-list"><button type="button" className="button" onClick={()=>pen.setOn(true)}><Pencil size={14}/>Pick up the pen</button></div>}
    <div ref={sheet} className={'ink-sheet'+(pen.on?' inking':'')} data-fingers={pen.fingers||undefined}><InkLayer pen={pen}/></div></details>;
}
