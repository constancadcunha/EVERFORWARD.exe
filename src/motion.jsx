import React,{ useEffect,useRef,useState } from 'react';
import { Heart } from './glyphs.js';

/* Small movements that answer a hand. All of them stop when someone turns animations off, here or on their device,
   and none of them changes what a control does or how it looks at rest. */
export const still=()=>matchMedia('(prefers-reduced-motion: reduce)').matches||document.querySelector('.shell')?.dataset.motion==='false';
const pills='.segmented,.toolbox-tabs,.tabs',chosen='[aria-pressed=true],[aria-current=page],[aria-current=true],[aria-selected=true]';
// On an empty page the one thing to press leans a little towards the pointer. Buttons in a bar stay exactly where they are.
const drawn='.first-step .button,.first-step .primary,.empty .button,.empty .primary';

export function Motion() {
  useEffect(()=>{
    let pulled=null;
    const let_go=()=>{if(pulled){pulled.style.translate='';pulled=null;}};
    const squash=event=>{
      const box=event.type==='click'?event.target.closest?.('.checkbox'):event.target;if(!box?.matches?.('input[type=checkbox],input[type=radio],.checkbox')||still())return;
      box.animate?.([{scale:'1 1'},{scale:'1.28 .7'},{scale:'.86 1.18'},{scale:'1.06 .95'},{scale:'1 1'}],{duration:300,easing:'ease-out'});
    };
    const lean=event=>{
      const button=event.pointerType==='mouse'&&!event.buttons?event.target.closest?.(drawn):null;
      if(pulled&&pulled!==button)let_go();
      if(!button||button.disabled||still())return;
      const box=button.getBoundingClientRect(),now=pulled===button&&button.style.translate?button.style.translate.split(' ').map(parseFloat):[0,0],x=event.clientX-(box.left-now[0]+box.width/2),y=event.clientY-(box.top-(now[1]||0)+box.height/2);
      pulled=button;button.style.translate=`${Math.max(-3,Math.min(3,x*.08)).toFixed(1)}px ${Math.max(-2,Math.min(2,y*.1)).toFixed(1)}px`;
    };
    // The chosen tab's color slides from the old tab to the new one. The tabs themselves are already right underneath.
    const glide=event=>{
      const group=event.target.closest?.(pills),before=group?.querySelector(chosen);if(!before||still())return;
      const from=before.getBoundingClientRect(),name=before.textContent,label=group.getAttribute('aria-label')||group.parentElement?.getAttribute('aria-label');
      requestAnimationFrame(()=>requestAnimationFrame(()=>{
        const home=group.isConnected?group:[...document.querySelectorAll(pills)].find(other=>label&&(other.getAttribute('aria-label')||other.parentElement?.getAttribute('aria-label'))===label),now=home?.querySelector(chosen);
        if(!now||now.textContent===name)return;
        const to=now.getBoundingClientRect(),base=home.getBoundingClientRect(),look=getComputedStyle(now);if(Math.abs(to.top-from.top)>4||!to.width)return;
        const pill=document.createElement('i');pill.className='tab-pill';pill.setAttribute('aria-hidden','true');
        Object.assign(pill.style,{left:to.left-base.left-home.clientLeft+home.scrollLeft+'px',top:to.top-base.top-home.clientTop+'px',width:to.width+'px',height:to.height+'px',background:look.backgroundColor,borderRadius:look.borderRadius});
        home.classList.add('gliding');now.classList.add('landing');home.append(pill);
        const done=()=>{pill.remove();home.classList.remove('gliding');now.classList.remove('landing');};
        const run=pill.animate([{transform:`translateX(${from.left-to.left}px) scaleX(${from.width/to.width})`},{transform:'none'}],{duration:150,easing:'ease-out'});run.onfinish=done;run.oncancel=done;
      }));
    };
    document.addEventListener('change',squash);document.addEventListener('click',squash);document.addEventListener('pointermove',lean,{passive:true});document.addEventListener('pointerdown',let_go);document.addEventListener('pointerleave',let_go);document.addEventListener('click',glide,true);
    return()=>{let_go();document.removeEventListener('change',squash);document.removeEventListener('click',squash);document.removeEventListener('pointermove',lean);document.removeEventListener('pointerdown',let_go);document.removeEventListener('pointerleave',let_go);document.removeEventListener('click',glide,true);};
  },[]);
  return null;
}
/* Something carried swings with the speed of the hand, and settles when it is put down. */
export function swinging(item,most=4) {
  if(!item||still())return {move(){},rest(){}};
  let x=null,time=0,angle=0,timer=0;
  const settle=()=>{angle=0;item.style.rotate='';};
  return {
    move(event){const now=performance.now();if(x!==null&&now>time){const speed=(event.clientX-x)/(now-time);angle+=(Math.max(-most,Math.min(most,speed*most*.9))-angle)*.35;item.style.rotate=angle.toFixed(2)+'deg';}x=event.clientX;time=now;clearTimeout(timer);timer=setTimeout(settle,90);},
    rest(){clearTimeout(timer);settle();},
  };
}
/* For what can't be taken back. With a mouse or a finger it has to be held while it fills up; letting go stops it.
   From the keyboard, or with a screen reader, one press is enough: the question has already been asked once. */
export function HoldButton({children,hint='Keep holding',onConfirm,disabled,className='danger'}) {
  const [held,setHeld]=useState(false),[short,setShort]=useState(false),timer=useRef(0),touched=useRef(false);
  useEffect(()=>()=>clearTimeout(timer.current),[]);
  const stop=()=>{if(timer.current){clearTimeout(timer.current);timer.current=0;setShort(true);}setHeld(false);};
  return <button type="button" className={className+' hold'+(held?' held':'')} disabled={disabled} onPointerDown={event=>{if(event.button)return;touched.current=true;setHeld(true);setShort(false);timer.current=setTimeout(()=>{timer.current=0;setHeld(false);onConfirm();},650);}} onPointerUp={stop} onPointerLeave={stop} onPointerCancel={stop} onContextMenu={event=>event.preventDefault()}
    onClick={event=>{if(!touched.current||event.detail===0)onConfirm();touched.current=false;}}><span>{short||held?hint:children}</span></button>;
}
// A heart that fills from the bottom, like a glass.
export const LiquidHeart=({on,size=14})=><span className={'liquid'+(on?' full':'')} aria-hidden="true" style={{width:size,height:size}}><Heart size={size}/><span><Heart size={size} fill="currentColor"/></span></span>;
/* The shape of a page while it is being fetched. */
export const Skeleton=({children='Opening the folder…',lines=4})=><div className="skeleton" role="status"><span className="visually-hidden">{children}</span><i className="bone title"/>{Array.from({length:lines},(_,at)=><i className="bone" key={at}/>)}</div>;
