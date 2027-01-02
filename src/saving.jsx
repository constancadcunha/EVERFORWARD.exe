import React,{ useEffect,useRef,useState } from 'react';
import { shortDate } from './model';
import { useDesk } from './desk';
import { alone as hold,dropDraft,keepDraft,mergePages,readDraft,slotOf } from './pages';

/* How everything that is written in the journal keeps itself: a page, a letter or a reflection. It is saved a moment after the
   writing stops. Until the workspace has it, it also stays on this device, so a closed window or a lost connection loses nothing.
   `shape` turns a record into what is being edited, and `record` turns that back into a record. */
const clockNow=()=>new Date().toLocaleTimeString('en-GB',{hour:'2-digit',minute:'2-digit'});
const text=value=>JSON.stringify(value);
export function useSaving({kind,folder=kind,entry,shape,record,worth,slotId,onKept,after}) {
  const {save,refresh,profile,scope,say,records}=useDesk(),slot=useRef(slotOf(scope,entry?.id||slotId,folder));
  const [first]=useState(()=>{
    const whole=shape(entry),left=profile&&readDraft(slot.current);
    if(!left?.draft)return {page:whole};
    if(!entry||left.version===entry.version)return {page:left.draft,left:true};
    return text(left.draft)===text(whole)?{page:whole}:{page:left.draft,left:true,clash:entry};
  });
  const [draft,setDraft]=useState(first.page),[round,setRound]=useState(0),[state,setState]=useState(first.clash?'clash':''),[why,setWhy]=useState(''),[at,setAt]=useState('');
  const touched=useRef(Boolean(first.left)),last=useRef(entry),base=useRef(shape(entry)),line=useRef(Promise.resolve()),timer=useRef(),live=useRef(true),now=useRef(draft),other=useRef(first.clash),safe=useRef(true),going=useRef(false),gone=useRef(false),held=useRef(),latest=useRef();
  if(!held.current){let shut;const open=new Promise(done=>{shut=done;});held.current={open,shut};}
  latest.current={shape,record,worth,records,onKept,after,save};
  const put=next=>{now.current=next;setDraft(next);};
  const stash=()=>{safe.current=keepDraft(slot.current,{version:last.current?.version,draft:now.current,at:Date.now()});};
  const soon=ms=>{clearTimeout(timer.current);timer.current=setTimeout(()=>keep(),ms);};
  // Takes in a newer version, together with whatever was written here since.
  function adopt(fresh,page){
    const before=now.current;last.current=fresh;base.current=latest.current.shape(fresh);put(page);
    if(page.notes!==before.notes||(page.data.html||'')!==(before.data.html||''))setRound(value=>value+1);
    if(text(page)===text(base.current)){touched.current=false;dropDraft(slot.current);setState('kept');setAt(clockNow());}
    else{touched.current=true;stash();soon(600);}
  }
  async function send(){
    const sending=now.current,before=last.current;
    touched.current=false;going.current=true;if(live.current)setState('busy');
    try{
      const saved=await latest.current.save({...before,kind,...latest.current.record(sending,before)},'throw',true);
      if(!saved)throw new Error('');
      const old=slot.current;last.current=saved;base.current=latest.current.shape(saved);slot.current=slotOf(scope,saved.id,folder);
      if(old!==slot.current){dropDraft(old);hold(slot.current,()=>held.current.open);}
      if(touched.current)stash();else dropDraft(slot.current);
      if(live.current){setState(touched.current?'typing':'kept');setAt(clockNow());}
      if(!before)latest.current.onKept?.(saved);
      await latest.current.after?.(saved,before,latest.current.records);
    }catch(error){
      touched.current=true;stash();
      if([404,409].includes(error.status)&&before){
        const answer=await refresh().catch(()=>null);
        if(!answer){if(live.current)setState('failed');return;}
        const fresh=answer.records.find(item=>item.id===before.id);
        // It was deleted somewhere else while it was being written here, so what is here becomes a new one.
        if(!fresh){last.current=undefined;soon(50);return;}
        const {page,clash}=mergePages(base.current,now.current,latest.current.shape(fresh));
        if(!clash){adopt(fresh,page);return;}
        other.current=fresh;if(live.current)setState('clash');return;
      }
      if(live.current){setWhy(error.status||error.old?error.message:'');setState('failed');}
    }finally{going.current=false;}
  }
  function keep(){
    clearTimeout(timer.current);
    line.current=line.current.then(()=>touched.current&&!gone.current&&!other.current&&(last.current||latest.current.worth(now.current))?send():undefined);
    return line.current.then(()=>last.current);
  }
  function change(values){
    // The newest version is kept here at once, so two things added in the same moment both stay.
    const next=typeof values==='function'?values(now.current):values;
    touched.current=true;if(!other.current)setState('typing');
    put({...now.current,...next,data:{...now.current.data,...next.data}});
    if(latest.current.worth(now.current)||last.current)stash();else dropDraft(slot.current);
    soon(1600);
  }
  useEffect(()=>{
    // Words found on this device that never reached the workspace are sent without waiting for another one.
    if(first.left&&!first.clash){setState('typing');soon(1200);}
    live.current=true;const leave=()=>{if(document.hidden)keep();},out=()=>{keep();};
    document.addEventListener('visibilitychange',leave);addEventListener('online',out);addEventListener('pagehide',out);
    // While it is open here, another window leaves its unsent words alone.
    hold(slot.current,()=>held.current.open);
    return()=>{live.current=false;document.removeEventListener('visibilitychange',leave);removeEventListener('online',out);removeEventListener('pagehide',out);keep().finally(held.current.shut);};
  },[]);
  useEffect(()=>{if(state!=='failed'||why)return;const again=setTimeout(()=>keep(),15000);return()=>clearTimeout(again);},[state,why]);
  // The same thing changed in another window or on another device.
  useEffect(()=>{
    if(!entry||entry.veil||!last.current||entry.id!==last.current.id||entry.version<=last.current.version||going.current||other.current)return;
    const {page,clash}=mergePages(base.current,now.current,shape(entry));
    if(clash){other.current=entry;setState('clash');}else adopt(entry,page);
  },[entry?.version,state]);
  async function settle(way){
    const fresh=other.current,mine=now.current;other.current=undefined;
    if(way==='both'){
      try{await save({kind,...record(mine)},'throw',true);}catch(error){other.current=fresh;say(error.message);return;}
      say('Both are kept. Yours is one of its own now.');
    }
    if(way==='mine'){last.current=fresh;base.current=shape(fresh);touched.current=true;stash();await keep();return;}
    adopt(fresh,shape(fresh));
  }
  const words=state==='busy'?'Saving…':state==='typing'?'Writing…':state==='kept'?'Saved '+at:state==='failed'?'Not saved yet':state==='clash'?'Changed elsewhere':entry?'Saved '+shortDate(String(entry.updated||'').slice(0,10)):'Saves as you write';
  const waiting=['typing','failed'].includes(state)&&Boolean(last.current||worth(draft));
  return {draft,change,keep,state,words,waiting,round,last,settled:()=>!touched.current,put,isNew:()=>!last.current&&!touched.current,
    // Forgets what is here, for something that is being deleted.
    async forget(act){clearTimeout(timer.current);gone.current=true;await line.current;const done=await act(last.current);if(done)dropDraft(slot.current);else gone.current=false;return done;},
    notes:<>{state==='failed'&&<div className="page-note" role="alert"><span>{why||(safe.current?'This couldn’t be sent just now. It’s safe on this device, and it will be tried again.':'This couldn’t be sent, and this browser has no room to keep it. Leave this open until it’s saved.')}</span><button type="button" className="button" onClick={()=>{touched.current=true;keep();}}>Try again</button></div>}
      {state==='clash'&&<div className="page-note" role="alert"><span>This was also changed somewhere else. Nothing is lost: choose what to keep.</span><span className="button-group"><button type="button" className="primary" onClick={()=>settle('both')}>Keep both</button><button type="button" className="button" onClick={()=>settle('mine')}>Use this one</button><button type="button" className="button" onClick={()=>settle('other')}>Use the other</button></span></div>}</>};
}
export const SaveState=({saving,busy})=><span className="page-state" role="status" data-state={saving.state||undefined}>{busy||saving.words}</span>;
export const SaveButton=({saving,finish})=><><button type="button" className={finish?'button':'primary'} disabled={!saving.waiting} onClick={()=>saving.keep()}>Save</button>{finish&&<button type="button" className="primary" onClick={async()=>{await saving.keep();if(saving.settled()||saving.isNew())finish();}}>Done</button>}</>;
