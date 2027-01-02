import React,{ useEffect,useMemo,useRef,useState } from 'react';
import { LiquidHeart } from './motion';
import { ArrowDown,ArrowLeft,ArrowRight,ArrowUp,Bookmark,Expand,Import,NotebookPen,Pencil,Plus,RotateCw,Shuffle,Sticker,Trash2,X } from './glyphs.js';
import { download,fullDate,localDate,plural,shortDate } from './model';
import { Fold,Empty,TextButton,Window,usePhone } from './components';
import { useDesk } from './desk';
import { assetIds,journalFormats } from './catalogue';
import { RecordExtras,TagInput } from './fields';
import { RichEditor } from './rich';
import { hasInk } from './strokes.js';
import { InkLayer,InkTools,InkView,useInk } from './ink';
import { Pixel,nameOf,stickers } from './pixels';

export const starters={'Morning pages':'What’s on your mind before the day begins?','Evening reflection':'What stayed with you today?',Gratitude:'Three things, however small.','Dream journal':'What do you remember, before it fades?','Emotional reflection':'What are you feeling, and where do you notice it?','Brain dump':'Everything, in any order.','Private letter':'A letter you never have to send.','Future self':'What would you like them to know?','Free writing':'Anything at all.','Creative writing':'Once…'};
const prompts=['What did today smell, sound or taste like?','Who did you think about today?','What are you putting off, and what is it protecting?','Describe the room you’re in as if you’ll forget it.','What would make tomorrow a little easier?','What did you laugh at?','What do you want more of this season?','Write about something you own and why you keep it.','What did you change your mind about?','What was the best ordinary moment of the week?','If a friend lived your day, what would you tell them?','What are you proud of that nobody has noticed?'];
export const pagePapers={'':'Lined',dotted:'Dotted',grid:'Squared',blank:'Blank',kraft:'Kraft',laid:'Laid paper',night:'Midnight'};
const hands={'':'Book serif',hand:'Handwriting',typed:'Typewriter',plain:'Plain'};
const hues=['#a56151','#4d7391','#5f7654','#886c35','#7c6795','#4e7776','#916464','#3d5268','#8a6748','#a05e4f','#5b6f8f','#6b7f4e'];
const byDay=(a,b)=>(b.date||b.created||'').localeCompare(a.date||a.created||'')||(b.created||'').localeCompare(a.created||'');

/* Stickers and tape stay where they were pressed down. Positions are shares of the page, so they fit any screen. */
function StickerLayer({items=[],editing,onChange}) {
  const [picked,setPicked]=useState(''),drag=useRef(null);
  const change=(id,values)=>onChange(items.map(item=>item.id===id?{...item,...values}:item)),clamp=(value,high)=>Math.max(0,Math.min(high,value));
  const current=items.find(item=>item.id===picked);
  return <><div className="page-stickers">{items.map(item=>{const style={left:item.x+'%',top:item.y+'%',width:item.w+'%',transform:`rotate(${item.r||0}deg)`};return editing?<button type="button" key={item.id} className={picked===item.id?'picked':''} style={style} aria-label={nameOf(item.sticker)+'. Drag it, or use the arrow keys.'} aria-pressed={picked===item.id} onClick={()=>setPicked(item.id)}
      onPointerDown={event=>{setPicked(item.id);const box=event.currentTarget.parentElement.getBoundingClientRect();drag.current={box,x:item.x,y:item.y,dx:event.clientX,dy:event.clientY};event.currentTarget.setPointerCapture(event.pointerId);}}
      onPointerMove={event=>{const from=drag.current;if(from)change(item.id,{x:clamp(from.x+(event.clientX-from.dx)*100/from.box.width,94),y:clamp(from.y+(event.clientY-from.dy)*100/from.box.height,96)});}} onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}
      onKeyDown={event=>{const step={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];if(step){event.preventDefault();change(item.id,{x:clamp(item.x+step[0],94),y:clamp(item.y+step[1],96)});}if(['Delete','Backspace'].includes(event.key))onChange(items.filter(other=>other.id!==item.id));}}><Pixel name={item.sticker} size="100%"/></button>:<span key={item.id} style={style} aria-hidden="true"><Pixel name={item.sticker} size="100%"/></span>;})}</div>
    {editing&&<div className="sticker-sheet"><div className="sticker-shelf">{stickers.map(name=><button type="button" key={name} title={nameOf(name)} aria-label={'Stick '+nameOf(name)} disabled={items.length>=60} onClick={()=>{const id=crypto.randomUUID();onChange([...items,{id,type:'sticker',sticker:name,x:70+items.length%4*5,y:6+items.length%7*7,w:9,r:items.length%2?8:-6}]);setPicked(id);}}><Pixel name={name} size={26}/></button>)}</div>
      {current&&<div className="button-group"><strong>{nameOf(current.sticker)}</strong>{[[ArrowLeft,-2,0,'left'],[ArrowRight,2,0,'right'],[ArrowUp,0,-2,'up'],[ArrowDown,0,2,'down']].map(([Icon,x,y,name])=><button type="button" className="square" key={name} aria-label={'Move the sticker '+name} onClick={()=>change(picked,{x:clamp(current.x+x,94),y:clamp(current.y+y,96)})}><Icon size={13}/></button>)}<button type="button" className="square" aria-label="Smaller sticker" onClick={()=>change(picked,{w:Math.max(4,current.w-1.5)})}>−</button><button type="button" className="square" aria-label="Larger sticker" onClick={()=>change(picked,{w:Math.min(40,current.w+1.5)})}>+</button><button type="button" className="square" aria-label="Turn the sticker" onClick={()=>change(picked,{r:((current.r||0)+15)%360})}><RotateCw size={13}/></button><button type="button" className="button" onClick={()=>onChange(items.filter(item=>item.id!==picked))}>Peel off</button></div>}</div>}</>;
}
const shapeOf=(entry,start,today)=>({title:entry?.title||start?.title||'',date:entry?.date||start?.date||today,notes:entry?.notes||start?.notes||'',tags:entry?.tags||[],assets:entry?.assets||[],links:entry?.links||start?.links||[],favorite:Boolean(entry?.favorite),pinned:Boolean(entry?.pinned),trip:entry?.trip||'',project:entry?.project||'',parent:entry?.parent||'',data:{...start?.data,...entry?.data}});
/* One page of the notebook. There is no save button to remember: the page keeps itself a moment after you stop,
   and what couldn't be sent stays on this device until it can. */
function NotePage({entry,start,older,newer,turn,onKept,onGone}) {
  const {today,save,remove,edit,profile,scope,say,records}=useDesk();
  const slot='everforward-draft:'+scope+':page:'+(entry?.id||'new');
  const [draft,setDraft]=useState(()=>{const shape=shapeOf(entry,start,today);try{const kept=JSON.parse(sessionStorage.getItem(slot));if(kept&&kept.version===entry?.version&&(entry||kept.draft.notes||hasInk(kept.draft.data?.ink)))return kept.draft;}catch{/* Storage may be turned off. */}return shape;});
  const [state,setState]=useState('');
  const [sticking,setSticking]=useState(false);
  const [alone,setAlone]=useState(false);
  const [prompt,setPrompt]=useState(-1);
  const [asking,setAsking]=useState(false);
  const touched=useRef(false),last=useRef(entry),line=useRef(Promise.resolve()),timer=useRef(),speak=useRef(),live=useRef(true),now=useRef(draft);
  now.current=draft;
  const format=draft.data.format||'Free writing',said=format+(draft.date===today?'':' · '+shortDate(draft.date));
  const name=draft.title.trim()||fullDate(localDate(draft.date||today),undefined,{weekday:'long',day:'numeric',month:'long'});
  const worth=value=>value.notes.trim()||value.title.trim()||value.assets.length||value.data.stickers?.length||hasInk(value.data.ink);
  function keep(){
    clearTimeout(timer.current);
    if(!touched.current||!worth(now.current))return line.current;
    touched.current=false;const sending=now.current;
    if(live.current)setState('busy');
    line.current=line.current.then(async()=>{
      const before=last.current,title=sending.title.trim()||fullDate(localDate(sending.date||today),undefined,{weekday:'long',day:'numeric',month:'long'});
      const saved=await save({...before,kind:'journal',...sending,title},true,true);
      if(!saved){touched.current=true;if(live.current)setState('failed');return;}
      // A server that was started before handwriting existed drops the strokes, so they stay on this device.
      if(hasInk(sending.data.ink)&&!hasInk(saved.data?.ink)){last.current=saved;if(live.current)setState('old');return;}
      last.current=saved;try{sessionStorage.removeItem(slot);}catch{/* Storage may be turned off. */}
      if(live.current)setState('kept');
      if(!before)onKept(saved);
    });
    return line.current;
  }
  const flush=useRef();flush.current=keep;
  function change(values){
    touched.current=true;setState('');
    // The newest version is kept here at once, so two things added in the same moment both stay.
    const next={...now.current,...values,data:{...now.current.data,...values.data}};now.current=next;setDraft(next);
    try{sessionStorage.setItem(slot,JSON.stringify({version:last.current?.version,draft:next}));}catch{/* Storage may be turned off. */}
    clearTimeout(timer.current);timer.current=setTimeout(()=>flush.current(),1600);
  }
  // Words found on this device that never reached the notebook are sent without waiting for another one.
  useEffect(()=>{try{if(sessionStorage.getItem(slot)&&now.current!==undefined&&worth(now.current)&&(now.current.notes!==(entry?.notes||'')||hasInk(now.current.data.ink)&&JSON.stringify(now.current.data.ink)!==JSON.stringify(entry?.data?.ink))){touched.current=true;timer.current=setTimeout(()=>flush.current(),1200);}}catch{/* Storage may be turned off. */}},[]);
  useEffect(()=>{live.current=true;const leave=()=>{if(document.hidden)flush.current();};document.addEventListener('visibilitychange',leave);return()=>{live.current=false;document.removeEventListener('visibilitychange',leave);flush.current();};},[]);
  useEffect(()=>{if(!alone)return;const press=event=>{if(event.key==='Escape'&&!document.querySelector('dialog[open]'))setAlone(false);};document.addEventListener('keydown',press);document.documentElement.style.overflow='hidden';return()=>{document.removeEventListener('keydown',press);document.documentElement.style.overflow='';};},[alone]);
  const sheet=useRef(null),pen=useInk({sheet,ink:draft.data.ink,ready:Boolean(profile)&&!sticking,onChange:ink=>change({data:{ink}})});
  const words=draft.notes.trim()?draft.notes.trim().split(/\s+/).length:0;
  const update=(key,value)=>change({[key]:typeof value==='function'?value(now.current[key]):value});
  if(!profile)return <div className="note-page" data-paper=""><Empty>Your notebook is private, so it needs a workspace of its own.</Empty><button className="primary" onClick={()=>edit('journal')}>Make one</button></div>;
  return <article className={'note-page'+(alone?' alone':'')} data-paper={draft.data.paper||undefined} data-hand={draft.data.hand||undefined} aria-label={'Page: '+name} onKeyDown={pen.keys}>
    <header className="page-top"><div className="button-group"><button type="button" className="square" aria-label="Earlier page" disabled={!older} onClick={()=>turn(older)}><ArrowLeft size={14}/></button><button type="button" className="square" aria-label="Later page" disabled={!newer} onClick={()=>turn(newer)}><ArrowRight size={14}/></button></div>
      <label className="page-date"><span className="visually-hidden">Date of this page</span><input type="date" value={draft.date} onChange={event=>event.target.value&&change({date:event.target.value})}/></label>
      <div className="button-group page-marks"><button type="button" className="square" aria-label="Bookmark this page" aria-pressed={draft.pinned} onClick={()=>change({pinned:!draft.pinned})}><Bookmark size={14} fill={draft.pinned?'currentColor':'none'}/></button><button type="button" className="square" aria-label="Favorite page" aria-pressed={draft.favorite} onClick={()=>change({favorite:!draft.favorite})}><LiquidHeart on={draft.favorite}/></button><button type="button" className="square" aria-label="Write by hand" title="Write by hand" aria-pressed={pen.on} onClick={()=>{setSticking(false);pen.setOn(!pen.on);}}><Pencil size={14}/></button><button type="button" className="square" aria-label="Stickers" aria-pressed={sticking} onClick={()=>{pen.setOn(false);setSticking(!sticking);}}><Sticker size={14}/></button><button type="button" className="square" aria-label={alone?'Back to the notebook':'Only the page'} title={alone?'Back to the notebook (Escape)':'Only the page, nothing else'} aria-pressed={alone} onClick={()=>setAlone(!alone)}>{alone?<X size={14}/>:<Expand size={14}/>}</button></div></header>
    {pen.on&&<InkTools pen={pen} name={name}/>}
    <div ref={sheet} className={'page-sheet'+(pen.on?' inking':'')} data-fingers={pen.fingers||undefined}><InkLayer pen={pen}/><input className="page-title" aria-label="Title" maxLength={300} placeholder={said} value={draft.title} onChange={event=>change({title:event.target.value})}/>
      <p className="page-prompt"><span>{prompt<0?starters[format]:prompts[prompt]}</span><button type="button" className="square" aria-label="Another prompt" title="Another prompt" onClick={()=>setPrompt((prompt+1+Math.floor(Math.random()*(prompts.length-1)))%prompts.length)}><Shuffle size={12}/></button></p>
      <RichEditor label="Entry" html={draft.data.html} text={draft.notes} insert={speak} onChange={({html,text})=>{if(text!==now.current.notes||html!==(now.current.data.html||''))change({notes:text,data:{html}});}}/>
      <StickerLayer items={draft.data.stickers} editing={sticking} onChange={list=>change({data:{stickers:list}})}/></div>
    <footer className="page-foot"><small role="status">{state==='busy'?'Keeping…':state==='old'?'Your handwriting isn’t saved yet. Keep this page open, restart EVERFORWARD.exe on your computer, then try again.':state==='failed'?'Not sent yet. It’s safe on this device.':state==='kept'?'Kept':entry?'Kept '+shortDate(entry.updated.slice(0,10)):'This page keeps itself as you write.'}{words?' · '+plural(words,'word'):''}</small>{['failed','old'].includes(state)&&<button type="button" className="text-button" onClick={()=>{touched.current=true;keep();}}>Try again</button>}
      <Fold label="Kind, paper and handwriting" note={format}><div className="toolbar-fields"><label>Kind<select aria-label="Kind of page" value={format} onChange={event=>change({data:{format:event.target.value}})}>{[...new Set([...journalFormats,format])].map(item=><option key={item}>{item}</option>)}</select></label><label>Paper<select aria-label="Paper" value={draft.data.paper||''} onChange={event=>change({data:{paper:event.target.value||undefined}})}>{Object.entries(pagePapers).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><label>Hand<select aria-label="Hand" value={draft.data.hand||''} onChange={event=>change({data:{hand:event.target.value||undefined}})}>{Object.entries(hands).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label></div></Fold>
      <details className="page-pocket"><summary>In the pocket: how it felt, photos, sound, files and tags</summary><div className="form"><div className="form-grid">{[['stress','Stress'],['motivation','Motivation']].map(([id,label])=><label key={id}>{label}<select value={draft.data[id]||''} onChange={event=>change({data:{[id]:event.target.value?Number(event.target.value):undefined}})}><option value="">Not noted</option>{[1,2,3,4,5].map(value=><option key={value}>{value}</option>)}</select></label>)}</div><TagInput label="Emotions" value={draft.data.emotions} onChange={emotions=>change({data:{emotions}})} hint="calm, restless"/>
        {records.some(item=>item.kind==='trip')&&<label>Trip<select value={draft.trip} onChange={event=>change({trip:event.target.value})}><option value="">None</option>{records.filter(item=>item.kind==='trip').map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label>}
        <RecordExtras kind="journal" draft={{...draft,id:entry?.id}} update={update} openByDefault onText={text=>speak.current?.(text)}/></div></details>
      {entry&&<div className="action-list"><TextButton onClick={async()=>{await keep();edit('journal',last.current);}}>Every detail</TextButton>{asking?<><span>Tear this page out?{assetIds(last.current||entry).length?' Its files go with it and can’t be brought back.':''}</span><button type="button" className="danger" onClick={async()=>{clearTimeout(timer.current);touched.current=false;await line.current;if(await remove(last.current,true)){try{sessionStorage.removeItem(slot);}catch{/* Storage may be turned off. */}onGone();}}}>Tear it out</button><button type="button" className="button" onClick={()=>setAsking(false)}>Keep it</button></>:<button type="button" className="text-button danger-text" onClick={()=>setAsking(true)}><Trash2 size={13}/>Tear out this page</button>}</div>}</footer>
    {alone&&<button type="button" className="button leave-alone" onClick={()=>{setAlone(false);say('');}}>Back to the notebook</button>}
  </article>;
}
export function Notebook() {
  const {records,today,save,open}=useDesk();
  const [filter,setFilter]=useState({text:'',format:'',tag:'',favorite:false});
  const [volume,setVolume]=useState('');
  const [limit,setLimit]=useState(5);
  const entries=useMemo(()=>records.filter(entry=>entry.kind==='journal').sort(byDay),[records]);
  // Opens at today's page if there is one, and otherwise at a clean one. `leaf` changes when a page is turned.
  const [at,setAt]=useState(()=>{const mine=entries.find(entry=>entry.date===today);return {id:mine?.id||'',leaf:0,start:{date:today,data:{format:'Free writing'}}};});
  const tags=[...new Set(entries.flatMap(entry=>entry.tags||[]))].sort(),needle=filter.text.trim().toLowerCase();
  const phone=usePhone();
  const volumes=useMemo(()=>[...entries.reduce((map,entry)=>{const key=(entry.date||entry.created||'').slice(0,7);return key?map.set(key,(map.get(key)||0)+1):map;},new Map())],[entries]);
  const shelfOf=[['','Everything',entries.length],...volumes.map(([key,count])=>[key,fullDate(localDate(key+'-01'),undefined,{month:'short',year:'numeric'}),count])];
  const list=entries.filter(entry=>(!volume||(entry.date||entry.created).startsWith(volume))&&(!filter.format||entry.data?.format===filter.format)&&(!filter.tag||entry.tags?.includes(filter.tag))&&(!filter.favorite||entry.favorite)&&(!needle||(entry.title+' '+entry.notes+' '+entry.date).toLowerCase().includes(needle))).sort((a,b)=>Number(Boolean(b.pinned))-Number(Boolean(a.pinned)));
  const current=entries.find(entry=>entry.id===at.id),place=entries.indexOf(current);
  const turn=entry=>setAt({id:entry.id,leaf:at.leaf+1});
  const begin=format=>setAt({id:'',leaf:at.leaf+1,start:{date:today,data:{format}}});
  return <div className="notebook-desk">
    {phone?<label className="volume-pick"><span className="visually-hidden">Volume</span><select value={volume} onChange={event=>{setVolume(event.target.value);setLimit(12);}}>{shelfOf.map(([key,label,count])=><option key={key} value={key}>{label+' · '+plural(count,'page')}</option>)}</select></label>:<section className="volumes" aria-label="Volumes">{shelfOf.map(([key,label,count])=><button type="button" key={key||'all'} aria-pressed={volume===key} style={{'--hue':key?hues[Number(key.slice(5))-1]:'#33241c','--tall':Math.min(114,92+count*2)+'px'}} onClick={()=>{setVolume(key);setLimit(12);}} title={label+' · '+plural(count,'page')}><span>{label}</span><small>{count}</small></button>)}</section>}
    <div className="spread notebook-spread"><Window title="journal.folder" icon={NotebookPen} collapsible={false} className="left-leaf contents-leaf"><div className="window-body">
      <Fold label="Start a new page" className="page-start"><div className="tag-list page-kinds">{journalFormats.map(format=><button className="button" title={starters[format]} key={format} onClick={()=>begin(format)}>{format}</button>)}</div></Fold>
      <h3>{volume?fullDate(localDate(volume+'-01'),undefined,{month:'long',year:'numeric'}):'Contents'}</h3>
      <Fold label="Find a page" note={list.length===entries.length?'':plural(list.length,'match','matches')}><div className="toolbar-fields"><label>Search<input value={filter.text} onChange={event=>setFilter({...filter,text:event.target.value})}/></label><label>Kind<select value={filter.format} onChange={event=>setFilter({...filter,format:event.target.value})}><option value="">All</option>{journalFormats.map(name=><option key={name}>{name}</option>)}</select></label>{!!tags.length&&<label>Tag<select value={filter.tag} onChange={event=>setFilter({...filter,tag:event.target.value})}><option value="">All</option>{tags.map(name=><option key={name}>{name}</option>)}</select></label>}<label className="inline"><input type="checkbox" checked={filter.favorite} onChange={event=>setFilter({...filter,favorite:event.target.checked})}/>Favorites</label></div></Fold>
      {list.slice(0,limit).map(entry=><article className={'journal-entry'+(entry.id===at.id?' here':'')} key={entry.id} data-record={entry.id}><time>{entry.date?<><b>{Number(entry.date.slice(8))}</b>{fullDate(localDate(entry.date),undefined,{month:'short'})}</>:'No date'}</time><div><button className="card-title" aria-current={entry.id===at.id?'page':undefined} onClick={()=>turn(entry)}>{entry.pinned&&<Bookmark size={12} fill="currentColor" aria-label="Bookmarked"/>} {entry.title}</button><p className="muted">{entry.notes.slice(0,110)}{entry.notes.length>110?'…':''}</p>{hasInk(entry.data?.ink)&&<InkView ink={entry.data.ink} className="ink-scrap"/>}<small>{[entry.data?.format,...(entry.data?.emotions||[]),...(entry.tags||[]).map(tag=>'#'+tag)].filter(Boolean).join(' · ')}</small></div><button className="square" aria-label={(entry.favorite?'Remove ':'Add ')+entry.title+(entry.favorite?' from':' to')+' favorites'} aria-pressed={Boolean(entry.favorite)} onClick={()=>save({...entry,favorite:!entry.favorite},true)}><LiquidHeart size={13} on={entry.favorite}/></button></article>)}
      {list.length>limit&&<TextButton icon={Plus} onClick={()=>setLimit(limit+20)}>Show more</TextButton>}{!list.length&&<Empty>{entries.length?'No entries match.':'Your first page can be one sentence.'}</Empty>}
      <div className="action-list contents-foot"><button className="button" onClick={()=>open('import',{seed:{format:'journal'}})}><Import size={14}/>Import</button><button className="button" disabled={!entries.length} onClick={()=>download(entries.map(entry=>'# '+entry.title+'\n'+(entry.date||'')+'\n\n'+entry.notes+(hasInk(entry.data?.ink)?'\n\n(This page also has handwriting, which is in the full backup.)':'')).join('\n\n---\n\n'),'journal.md','text/markdown')}>Export</button></div></div></Window>
      <NotePage key={at.leaf} entry={current} start={at.start} older={place<0?entries[0]:entries[place+1]} newer={place>0?entries[place-1]:null} turn={turn} onKept={saved=>setAt(now=>now.leaf===at.leaf?{...now,id:saved.id}:now)} onGone={()=>begin('Free writing')}/></div></div>;
}
