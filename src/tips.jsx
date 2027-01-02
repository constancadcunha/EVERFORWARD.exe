import { useEffect } from 'react';
import { placeBeside } from './float';

/* The words behind a small button, in the app's own hand. The browser's hint would say the same a second time, so the
   title waits on the side while ours is open. Buttons keep their own names for screen readers. */
export function Tips() {
  useEffect(()=>{
    let timer=0,on=null,words='';
    const tip=document.createElement('div');tip.className='tip';tip.setAttribute('popover','manual');tip.setAttribute('aria-hidden','true');
    const away=()=>{clearTimeout(timer);if(on){if(on.isConnected&&!on.title)on.title=words;on=null;}if(tip.isConnected){tip.hidePopover?.();tip.remove();}};
    const look=(event,wait)=>{
      const item=event.target.closest?.('button[title],a[title]');
      if(item===on&&on)return;
      if(on&&event.target.closest?.('button,a')===on)return;
      away();
      if(!item||!item.title||!(item.getAttribute('aria-label')||item.textContent.trim()))return;
      on=item;words=item.title;item.title='';
      timer=setTimeout(()=>{if(!item.isConnected||item.getAttribute('aria-expanded')==='true')return;tip.textContent=words;(item.closest('dialog[open]')||document.querySelector('.shell')||document.body).append(tip);tip.showPopover?.();placeBeside(item,tip,{sheet:false});},wait);
    };
    const over=event=>{if(event.pointerType==='mouse')look(event,550);},focus=event=>{if(event.target.matches?.(':focus-visible'))look(event,700);};
    document.addEventListener('pointerover',over);document.addEventListener('focusin',focus);document.addEventListener('pointerdown',away,true);document.addEventListener('keydown',away,true);addEventListener('scroll',away,true);addEventListener('blur',away);
    return()=>{away();document.removeEventListener('pointerover',over);document.removeEventListener('focusin',focus);document.removeEventListener('pointerdown',away,true);document.removeEventListener('keydown',away,true);removeEventListener('scroll',away,true);removeEventListener('blur',away);};
  },[]);
  return null;
}
