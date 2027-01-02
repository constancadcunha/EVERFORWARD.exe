import React,{ createContext,useContext,useEffect,useLayoutEffect,useRef,useState } from 'react';
import { swinging } from './motion';
import { Maximize2,Minimize2,Minus,Plus,X } from './glyphs.js';
import { Drop } from './components';
import { arrangeIcons,arrangeWindows,cell,narrowest,shortest,sizeOf,snapTo,spotOf,widthOf,windowSizes } from './desktop.js';
import { PixelIcon } from './pixels';

/* The windows on Home. On a wide screen they stand on the desktop: dragged by the title bar, resized from the corner,
   minimized to their title or made as large as the desktop. While the desktop is being edited they also have a size
   and a button to put them away. On a phone they are a column of folding panels. */
const Frame=createContext({size:'standard'});
export const useFrame=()=>useContext(Frame);
const sizeNames=Object.keys(windowSizes);
export function Window({title,icon:Icon,children}) {
  const {name,min,full,peek,size='standard',editing,setMin,setFull,setSize,away,grab,corner,nudge,stretch}=useContext(Frame),still=full||peek;
  return <section className={'window'+(min?' shaded':'')} aria-label={name}>
    <header className="window-title" {...grab}>{grab?<button type="button" className="window-grip" aria-label={'Move '+name+' with the arrow keys'} title="Drag to move" onKeyDown={nudge}><PixelIcon name={Icon} size={24}/></button>:Icon&&<PixelIcon name={Icon} size={24}/>}<h2>{title}</h2><span className="window-lines" aria-hidden="true"/>
      <div className="window-controls">{editing&&setSize&&!still&&<button className="window-button size" type="button" aria-label={'Size of '+name+': '+size+'. Change'} title={'Size: '+size} onClick={()=>setSize(sizeNames[(sizeNames.indexOf(size)+1)%3])}>{{compact:'S',standard:'M',expanded:'L'}[size]}</button>}
        {!still&&<button className="window-button" type="button" aria-label={(min?'Restore ':'Minimize ')+title} title={min?'Restore':'Minimize'} aria-expanded={!min} onClick={()=>setMin(!min)}>{min?<Plus size={12}/>:<Minus size={12}/>}</button>}
        {setFull&&!min&&!peek&&<button className="window-button grow" type="button" aria-label={(full?'Restore ':'Maximize ')+title} title={full?'Restore':'Maximize'} aria-pressed={full} onClick={()=>setFull(!full)}>{full?<Minimize2 size={11}/>:<Maximize2 size={11}/>}</button>}
        {peek&&<button className="window-button shut" type="button" aria-label={'Back to the drawer: '+name} title="Back to the drawer" onClick={peek}><X size={12}/></button>}
        {away&&editing&&!still&&<button className="window-button shut" type="button" aria-label={'Put away '+name} title="Put away" onClick={away}><X size={12}/></button>}</div></header>
    {!min&&<div className="window-inside" data-size={size}>{children}</div>}
    {corner&&!min&&!still&&<button type="button" className="window-corner" aria-label={'Resize '+name+' with the arrow keys'} title="Drag to resize" onKeyDown={stretch} {...corner}/>}
  </section>;
}
const steps={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
const between=(value,low,high)=>Math.max(low,Math.min(high,value));
// One way of dragging, for windows, corners and icons. Small trembles of the hand don't count.
export const dragging=({start,move,end,ignore})=>event=>{
  if(event.button||ignore&&event.target.closest(ignore))return;
  const from=[event.clientX,event.clientY],item=event.currentTarget,origin=start();let moved=false,result;if(!origin)return;
  const swing=item.classList.contains('window-title')?swinging(item.closest('[data-widget]'),3):null;
  // Listened for on the whole page: a quick hand has left a small icon before the first move is noticed.
  // A release outside the browser may never arrive, so moving with nothing pressed counts as letting go.
  const go=next=>{if(next.pointerId!==event.pointerId)return;if(!next.buttons){up(next);return;}const dx=next.clientX-from[0],dy=next.clientY-from[1];if(!moved&&Math.hypot(dx,dy)<5)return;if(!moved){moved=true;item.setPointerCapture?.(event.pointerId);}result=move(origin,dx,dy,next);swing?.move(next);};
  const stop=done=>last=>{if(last.pointerId!==event.pointerId)return;window.removeEventListener('pointermove',go);window.removeEventListener('pointerup',up);window.removeEventListener('pointercancel',off);swing?.rest();
    // The press that ends a drag isn't a click on what was dragged.
    if(moved&&done){const quiet=click=>{click.stopPropagation();click.preventDefault();};item.addEventListener('click',quiet,{capture:true,once:true});setTimeout(()=>item.removeEventListener('click',quiet,{capture:true}),60);}
    end(done&&moved?result:null);};
  const up=stop(true),off=stop(false);
  window.addEventListener('pointermove',go);window.addEventListener('pointerup',up);window.addEventListener('pointercancel',off);
};

export function Panels({ids,names,render,folded,fold,wide,lead,desk}) {
  return <div className="desk-panels">{ids.map(id=><div key={id} data-widget={id} className={'widget'+(wide(id)?' wide':'')}><Frame.Provider value={{name:names[id],size:'standard',desk,lead:id===lead,min:folded(id),setMin:next=>fold(id,next)}}>{render(id)}</Frame.Provider></div>)}</div>;
}
// A window shown only to look at, in the widget library.
export const Sample=({name,size,children})=><div className="sample" inert style={{width:windowSizes[size],maxWidth:'100%'}}><Frame.Provider value={{name,size,setMin:()=>{}}}>{children}</Frame.Provider></div>;

const edge=4,cat={w:78,h:66},drawer={w:190,h:34},noteSize={w:236,h:62};
export function Surface({ids,names,render,sizes,saved,keep,away,tidied,editing,icons=[],drawIcon,keepIcons,note,lead,desk}) {
  const ground=useRef(),[room,setRoom]=useState([0,0]),[heights,setHeights]=useState({}),[spots,setSpots]=useState(saved);
  const [held,setHeld]=useState(null),[carried,setCarried]=useState(null),[front,setFront]=useState([]),[full,setFull]=useState(''),[peek,setPeek]=useState('');
  const resting=useRef({}),slim=useRef([]),touched=useRef(false),timer=useRef(),mine=useRef(saved),[width,height]=room;
  // What is saved elsewhere, such as on another device or by tidying up, arrives here unless a change is still on its way.
  const incoming=JSON.stringify(saved);
  useEffect(()=>{if(!timer.current){mine.current=saved;setSpots(saved);}},[incoming]);
  const last=useRef(keep);last.current=keep;
  const write=next=>{mine.current=next;setSpots(next);clearTimeout(timer.current);timer.current=setTimeout(()=>{timer.current=0;last.current(next);},500);};
  useEffect(()=>()=>{if(timer.current){clearTimeout(timer.current);timer.current=0;last.current(mine.current);}},[]);
  // Tidying up wins over a move that was about to be saved.
  useEffect(()=>{clearTimeout(timer.current);timer.current=0;mine.current=saved;setSpots(saved);resting.current={};touched.current=false;},[tidied]);
  const measure=()=>{
    const floor=ground.current;if(!floor)return;
    setRoom(now=>{const next=[floor.clientWidth,floor.clientHeight];if(now[0]===next[0]&&now[1]===next[1])return now;resting.current={};setHeights(now=>Object.fromEntries(Object.entries(now).filter(([id])=>!id.startsWith('wide '))));return next;});
    // How tall each window would like to be, whatever height it has been given.
    const found={};for(const item of floor.querySelectorAll('[data-widget]:not(.full,.out)')){const inside=item.querySelector('.window-inside'),end=inside?.lastElementChild,id=item.dataset.widget;found[id]=Math.ceil(item.querySelector('.window-title').offsetHeight+2+(end?end.getBoundingClientRect().bottom-inside.getBoundingClientRect().top+inside.scrollTop:0));if(inside?.dataset.size==='expanded')found['wide '+id]=found[id];}
    setHeights(now=>Object.keys(found).every(id=>now[id]===found[id])?now:{...now,...found});
  };
  const ample=height>=560&&width>=1180||height>=760;
  const cells=width?arrangeIcons(icons,width,height):{};
  const fixed=[...Object.values(cells),{x:width-cat.w,y:height-cat.h,...cat}];
  const arrange=(from,first,blocked=fixed)=>arrangeWindows({ids,width,height,spots:from,heights,sizes,blocked,first,kept:touched.current?resting.current:{},slim:touched.current?slim.current:[]});
  let {boxes,waiting,narrow}=width?arrange(spots):{boxes:{},waiting:[],narrow:[]};
  // The drawer takes a little room of its own, but only when it holds something.
  if(waiting.length)({boxes,waiting,narrow}=arrange(spots,'',[...fixed,{x:0,y:height-drawer.h,...drawer,soft:true}]));
  if(width)resting.current=Object.fromEntries(Object.entries(boxes).filter(([id])=>!spots[id]?.placed));
  slim.current=narrow;const own=id=>narrow.includes(id)?{size:'standard'}:{};
  const open=ids.join()+narrow.join()+'|'+ids.filter(id=>spots[id]?.min).join()+'|'+waiting.join()+full+peek;
  useLayoutEffect(()=>{measure();const watch=new ResizeObserver(measure);watch.observe(ground.current);for(const item of ground.current.querySelectorAll('.window-inside > *'))watch.observe(item);return()=>watch.disconnect();},[open]);
  useEffect(()=>{if(!full&&!peek)return;const press=event=>{if(event.key==='Escape'&&!event.defaultPrevented&&!document.querySelector('dialog[open]')){setFull('');setPeek('');}};document.addEventListener('keydown',press);return()=>document.removeEventListener('keydown',press);},[full,peek]);
  // What was moved stays where it was put. Anything it landed on steps aside, and everything else is left where it is.
  const settle=(id,box,more={})=>{
    touched.current=true;const at=mine.current[id],now={...mine.current};
    for(const other of ids)if(other!==id&&boxes[other])now[other]=spotOf(boxes[other],width,{w:0,h:0,min:false,...own(other),...now[other]});
    now[id]=spotOf(box,width,{w:at?.w||0,h:at?.h||0,min:at?.min||false,...own(id),...(at?.size&&{size:at.size}),...more});
    const after=arrange(now,id).boxes;
    for(const other of ids)if(after[other])now[other]=spotOf(after[other],width,now[other]);
    write(now);
  };
  const raise=id=>{touched.current=true;if(front.at(-1)!==id)setFront([...front.filter(item=>item!==id),id]);};
  const drag=(id,shape,done)=>({onPointerDown:dragging({ignore:'.window-controls',start:()=>full?null:boxes[id],move:(box,dx,dy)=>{const next=shape(box,dx,dy);setHeld({id,box:{...box,...next}});return next;},end:next=>{setHeld(null);if(next)done(next);}})});
  const moved=(box,dx,dy)=>({x:between(box.x+dx,0,width-box.w),y:between(box.y+dy,0,height-box.h)});
  const landed=box=>({...box,x:snapTo(box.x,width-box.w),y:snapTo(box.y,height-box.h)});
  const sized=(box,dx,dy)=>({w:between(box.w+dx,Math.min(narrowest,width),width-box.x),h:between(box.h+dy,shortest,height-box.y)});
  const keys=done=>event=>{const step=steps[event.key];if(!step)return;event.preventDefault();const by=event.shiftKey?64:16;done(step[0]*by,step[1]*by);};
  const resize=id=>next=>settle(id,{...boxes[id],...next},next);
  const target=held&&landed(held.box),quiet={x:width-cat.w-8-noteSize.w,y:height-noteSize.h-4,...noteSize},free=width&&[...Object.values(boxes),...Object.values(cells)].every(box=>box.x+box.w<quiet.x||box.y+box.h<quiet.y||box.y>quiet.y+quiet.h);
  const dropIcon=(id,x,y)=>{const c=between(Math.round(x/cell[0]),0,Math.floor(width/cell[0])-1),r=between(Math.round(y/cell[1]),0,Math.floor(height/cell[1])-1),was=cells[id];if(was.c===c&&was.r===r)return;
    keepIcons(icons.map(item=>{const now=cells[item.id];return item.id===id?{...item,c,r}:now?.c===c&&now.r===r?{...item,c:was.c,r:was.r}:now?{...item,c:now.c,r:now.r}:item;}));};
  return <div className={'desk-surface'+(editing?' editing':'')+(ample?' ample':height&&height<430?' low':'')}><div className="desk-floor" ref={ground}>
    {icons.filter(item=>cells[item.id]).map(item=>{const at=carried?.id===item.id?carried:cells[item.id];return <div key={item.id} className={'desk-icon'+(carried?.id===item.id?' held':'')} style={{left:at.x,top:at.y,width:cell[0]-2}} onPointerDown={dragging({start:()=>cells[item.id],move:(from,dx,dy)=>{const next={id:item.id,x:between(from.x+dx,0,width-cell[0]),y:between(from.y+dy,0,height-cell[1])};setCarried(next);return next;},end:next=>{setCarried(null);if(next)dropIcon(item.id,next.x,next.y);}})}>{drawIcon(item)}</div>;})}
    {target&&<i className="desk-target" aria-hidden="true" style={{left:target.x,top:target.y,width:target.w,height:target.h}}/>}
    {ids.filter(id=>!waiting.includes(id)||id===peek).map(id=>{
      const looking=id===peek&&waiting.includes(id),big=full===id,min=Boolean(spots[id]?.min)&&!big&&!looking,size=looking||big?'expanded':narrow.includes(id)?'standard':sizeOf(id,spots[id],sizes),wide=Math.min(520,width-20);
      const box=held?.id===id?held.box:looking?{x:(width-wide)/2,y:8,w:wide}:boxes[id];
      return <div key={id} data-widget={id} className={'widget'+(id===lead?' lead':'')+(big?' full':'')+(looking?' out':'')+(held?.id===id?' held':'')+(front.at(-1)===id?' front':'')} onPointerDownCapture={()=>raise(id)} onFocusCapture={()=>raise(id)} style={!box?{visibility:'hidden',width:spots[id]?.w||widthOf(size,width)}:big?{left:0,top:0,width:width-cat.w-8,height,zIndex:90}:looking?{left:box.x,top:box.y,width:box.w,maxHeight:height-12,zIndex:91}:{left:box.x,top:box.y,width:box.w,height:box.h,zIndex:1+front.indexOf(id)+1}}>
        <Frame.Provider value={{name:names[id],min,size,editing,ample,low:height<430&&!looking&&!big,desk,lead:id===lead,full:big,peek:looking?()=>setPeek(''):null,setFull:next=>{setPeek('');setFull(next?id:'');},away:()=>away(id),
          setSize:next=>{const now=mine.current[id];settle(id,boxes[id],{w:0,h:0,min:now?.min||false,size:next});},
          setMin:next=>{touched.current=true;write({...mine.current,[id]:{x:0,y:0,w:0,h:0,placed:false,...mine.current[id],min:next}});},
          ...(!looking&&!big&&{grab:drag(id,moved,next=>settle(id,landed({...boxes[id],...next}))),nudge:keys((dx,dy)=>settle(id,{...boxes[id],...moved(boxes[id],dx,dy)}))}),
          corner:drag(id,sized,resize(id)),stretch:keys((dx,dy)=>resize(id)(sized(boxes[id],dx,dy)))}}>{render(id)}</Frame.Provider></div>;})}
    {waiting.length>0&&<Drop className="desk-drawer" name="Windows in the drawer" label={waiting.length===1?'1 more window':waiting.length+' more windows'}><span className="sheet-title">In the drawer</span>{waiting.map(id=><button type="button" key={id} aria-pressed={peek===id} onClick={()=>{setFull('');setPeek(id);}}>{names[id]}</button>)}<small>There isn’t room for these beside the others.</small></Drop>}
    {free&&note?<div className="note-spot">{note}</div>:null}
  </div></div>;
}
