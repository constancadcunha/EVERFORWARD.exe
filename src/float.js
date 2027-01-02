import { useEffect,useLayoutEffect,useRef } from 'react';

/* Menus open in the browser's top layer, above every window, bar and dialog, so nothing they stand in can cut them off.
   They stay where they are in the page's own order, which keeps the keyboard, the colours and a dialog's focus right.
   A phone sets its menus along the bottom of the screen from the stylesheet, and only borrows the top layer. */
const edge=8,gap=5;
const sheetLike=()=>matchMedia('(max-width:760px),(max-height:500px) and (pointer:coarse)').matches;
// Below its button if it fits, above if that fits better, and never past an edge. What is longer than the screen scrolls inside.
export function placeBeside(anchor,panel,{sheet=true,match=false}={}) {
  const style=panel.style;
  if(sheet&&sheetLike()){for(const name of ['left','top','right','bottom','maxHeight','minWidth','margin'])style[name]='';return;}
  const from=anchor.getBoundingClientRect(),view=window.visualViewport,wide=document.documentElement.clientWidth,high=view?.height||innerHeight,top=view?.offsetTop||0;
  Object.assign(style,{margin:'0',right:'auto',bottom:'auto',left:'0px',top:'0px',maxHeight:'none',maxWidth:wide-2*edge+'px',minWidth:match?from.width+'px':''});
  const scroll=panel.scrollTop,width=panel.offsetWidth,height=panel.offsetHeight,under=top+high-edge-from.bottom-gap,over=from.top-gap-top-edge,down=height<=under||under>=over,room=Math.max(96,down?under:over),tall=Math.min(height,room);
  const start=match||from.left+from.width/2<wide/2?from.left:from.right-width;
  style.left=Math.round(Math.max(edge,Math.min(wide-edge-width,start)))+'px';
  style.top=Math.round(Math.max(top+edge,Math.min(top+high-edge-tall,down?from.bottom+gap:from.top-gap-tall)))+'px';
  style.maxHeight=room+'px';panel.dataset.opens=down?'down':'up';style.setProperty('--from',Math.round(from.left+from.width/2-parseFloat(style.left))+'px '+(down?'0':'100%'));panel.scrollTop=scroll;
}
// The menu on top answers the keys, when one was opened from another.
const stack=[];const onTop=box=>{while(stack.length&&!stack.at(-1).isConnected)stack.pop();return stack.at(-1)===box;};
const rows=panel=>[...panel.querySelectorAll('button:not(:disabled),a[href]')].filter(item=>item.offsetParent!==null||item.getClientRects().length);
/* Everything a menu does besides being looked at. `anchor` is what it opens from. */
export function useFloat({open,close,anchor,panel,sheet=true,match=false,arrows=true,home}) {
  const shut=useRef(close),again=useRef(),leave=useRef();shut.current=close;leave.current=home;
  useLayoutEffect(()=>{
    if(!open||!panel.current||!anchor.current)return;
    const box=panel.current,from=anchor.current,low=sheet&&sheetLike();
    // Behind a sheet on a phone the page is out of reach, so a press beside the sheet closes it and presses nothing else.
    const shade=low&&document.createElement('div');if(shade){shade.className='sheet-guard';shade.popover='manual';shade.addEventListener('click',()=>shut.current());(box.closest('dialog')||document.querySelector('.shell')||document.body).append(shade);try{shade.showPopover();}catch{/* It is shown in place. */}}
    try{box.showPopover?.();}catch{/* An older browser shows it where it stands, on top of the page. */}
    const place=()=>{
      if(!from.isConnected)return;
      const at=from.getBoundingClientRect();
      // A menu doesn't hang in the air once its button has scrolled away.
      if(!(sheet&&sheetLike())&&(at.bottom<0||at.top>innerHeight||at.right<0||at.left>innerWidth)){shut.current();return;}
      placeBeside(from,box,{sheet,match});
    };
    place();again.current=place;
    let waiting=0;
    const soon=()=>{cancelAnimationFrame(waiting);waiting=requestAnimationFrame(place);},scrolled=event=>{if(!box.contains(event.target))soon();};
    const size=new ResizeObserver(soon),words=new MutationObserver(soon);size.observe(from);size.observe(document.documentElement);words.observe(box,{childList:true,subtree:true,characterData:true});
    addEventListener('scroll',scrolled,true);addEventListener('resize',soon);visualViewport?.addEventListener('resize',soon);
    const moved=()=>shut.current();addEventListener('hashchange',moved);
    return()=>{shade?.remove?.();removeEventListener('hashchange',moved);again.current=null;cancelAnimationFrame(waiting);size.disconnect();words.disconnect();removeEventListener('scroll',scrolled,true);removeEventListener('resize',soon);visualViewport?.removeEventListener('resize',soon);};
  },[open]);
  // What it belongs to may have moved since the last time it was drawn.
  useLayoutEffect(()=>{again.current?.();});
  useEffect(()=>{
    if(!open)return;
    const box=panel.current;stack.push(box);
    const inside=target=>panel.current?.contains(target)||anchor.current?.contains(target)||target?.matches?.('.sheet-guard');
    // Safari doesn't focus a box or a button that is clicked. It focuses the page behind it, which isn't the same as leaving.
    let pressed=-1000;
    const away=event=>{if(inside(event.target))pressed=event.timeStamp;else shut.current();};
    const left=event=>{if(event.timeStamp-pressed<800)return;if(event.relatedTarget&&panel.current?.contains(event.target)&&!inside(event.relatedTarget))shut.current();};
    const press=event=>{
      pressed=-1000;if(!onTop(box))return;
      if(event.key==='Escape'){event.preventDefault();event.stopPropagation();shut.current();leave.current?leave.current():focusOn(anchor.current);return;}
      if(!arrows||!['ArrowDown','ArrowUp','Home','End'].includes(event.key)||!inside(event.target)||event.target.matches('input:not([type=checkbox]),select,textarea'))return;
      const all=rows(panel.current),now=all.indexOf(document.activeElement);if(!all.length)return;
      event.preventDefault();
      all[event.key==='Home'?0:event.key==='End'?all.length-1:now<0?(event.key==='ArrowUp'?all.length-1:0):(now+(event.key==='ArrowDown'?1:-1)+all.length)%all.length].focus();
    };
    document.addEventListener('pointerdown',away);document.addEventListener('focusout',left);document.addEventListener('keydown',press,true);
    return()=>{const at=stack.indexOf(box);if(at>=0)stack.splice(at,1);document.removeEventListener('pointerdown',away);document.removeEventListener('focusout',left);document.removeEventListener('keydown',press,true);};
  },[open]);
}
export const focusOn=item=>(item?.matches?.('button,a,input,[tabindex]')?item:item?.querySelector('button,a,input'))?.focus({preventScroll:true});

// How wide a scrollbar is on this computer, so what is centred can be centred in spite of it. A bar that floats over the page is none.
const measure=()=>{const box=document.createElement('div');box.style.cssText='position:absolute;visibility:hidden;width:60px;height:60px;overflow:auto;scrollbar-gutter:stable;scrollbar-color:#888 #eee';document.body.append(box);document.documentElement.style.setProperty('--gutter',box.offsetWidth-box.clientWidth+'px');box.remove();};
if(typeof document!=='undefined'){if(document.body)measure();else addEventListener('DOMContentLoaded',measure);}
