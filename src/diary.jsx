import React,{ useEffect,useMemo,useRef,useState } from 'react';
import { LiquidHeart } from './motion';
import { Archive,ArrowDown,ArrowLeft,ArrowRight,ArrowUp,Bookmark,ChevronLeft,Ellipsis,Expand,Image,Mic,Paperclip,Plus,RotateCw,Shuffle,Sticker,Tag,X } from './glyphs.js';
import { download,plural } from './model';
import { Drop,Empty,usePhone } from './components';
import { useDesk } from './desk';
import { assetIds,journalFormats } from './catalogue';
import { RecordExtras,TagInput } from './fields';
import { RichEditor,VoiceRecorder } from './rich';
import { InkLayer,useInk } from './ink';
import { PageTools } from './tools';
import { Friend,Pixel,nameOf,stickers } from './pixels';
import { PopUp } from './page';
import { MoodButton } from './moods';
import { FromArchive,PieceSheet,Pieces,useStore } from './pieces';
import { PageHelp } from './mochi.jsx';
import { prompts } from './page-help.js';
import { SaveButton,SaveState,useSaving } from './saving';
import { dayOf,dayTitle,pageToMarkdown,shapeOf,worth } from './pages';

export const starters={'Morning pages':'What’s on your mind before the day begins?','Evening reflection':'What stayed with you today?',Gratitude:'Three things, however small.','Dream journal':'What do you remember, before it fades?','Emotional reflection':'What are you feeling, and where do you notice it?','Brain dump':'Everything, in any order.','Private letter':'A letter you never have to send.','Future self':'What would you like them to know?','Free writing':'Anything at all.','Creative writing':'Once…'};
export const pagePapers={'':'Lined',dotted:'Dotted',grid:'Squared',blank:'Blank',kraft:'Kraft',laid:'Laid paper',night:'Midnight'};
const hands={'':'Book serif',hand:'Handwriting',typed:'Typewriter',plain:'Plain'};
export const freshId=()=>globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2,10);

/* Stickers and tape stay where they were pressed down. Positions are shares of the page, so they fit any screen. */
function StickerLayer({items=[],editing,picked,setPicked,onChange}) {
  const drag=useRef(null),clamp=(value,high)=>Math.max(0,Math.min(high,value));
  const change=(id,values)=>onChange(items.map(item=>item.id===id?{...item,...values}:item));
  return <div className="page-stickers">{items.map(item=>{const style={left:item.x+'%',top:item.y+'%',width:item.w+'%',transform:`rotate(${item.r||0}deg)`};return editing?<button type="button" key={item.id} className={picked===item.id?'picked':''} style={style} aria-label={nameOf(item.sticker)+'. Drag it, or use the arrow keys.'} aria-pressed={picked===item.id} onClick={()=>setPicked(item.id)}
      onPointerDown={event=>{setPicked(item.id);const box=event.currentTarget.parentElement.getBoundingClientRect();drag.current={box,x:item.x,y:item.y,dx:event.clientX,dy:event.clientY};event.currentTarget.setPointerCapture(event.pointerId);}}
      onPointerMove={event=>{const from=drag.current;if(from)change(item.id,{x:clamp(from.x+(event.clientX-from.dx)*100/from.box.width,94),y:clamp(from.y+(event.clientY-from.dy)*100/from.box.height,96)});}} onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}
      onKeyDown={event=>{const step={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[event.key];if(step){event.preventDefault();change(item.id,{x:clamp(item.x+step[0],94),y:clamp(item.y+step[1],96)});}if(['Delete','Backspace'].includes(event.key))onChange(items.filter(other=>other.id!==item.id));}}><Pixel name={item.sticker} size="100%"/></button>:<span key={item.id} style={style} aria-hidden="true"><Pixel name={item.sticker} size="100%"/></span>;})}</div>;
}
function StickerTray({items=[],picked,setPicked,onChange,close}) {
  const current=items.find(item=>item.id===picked),clamp=(value,high)=>Math.max(0,Math.min(high,value)),change=values=>onChange(items.map(item=>item.id===picked?{...item,...values}:item));
  return <div className="page-tray sticker-sheet" role="group" aria-label="Stickers to add"><div className="sticker-shelf">{stickers.map(name=><button type="button" key={name} title={nameOf(name)} aria-label={'Stick '+nameOf(name)} disabled={items.length>=60} onClick={()=>{const id=freshId();onChange([...items,{id,type:'sticker',sticker:name,x:70+items.length%4*5,y:6+items.length%7*7,w:9,r:items.length%2?8:-6}]);setPicked(id);}}><Pixel name={name} size={26}/></button>)}</div>
    <div className="tray-end">{current&&<div className="button-group"><strong>{nameOf(current.sticker)}</strong>{[[ArrowLeft,-2,0,'left'],[ArrowRight,2,0,'right'],[ArrowUp,0,-2,'up'],[ArrowDown,0,2,'down']].map(([Icon,x,y,name])=><button type="button" className="square" key={name} aria-label={'Move the sticker '+name} onClick={()=>change({x:clamp(current.x+x,94),y:clamp(current.y+y,96)})}><Icon size={13}/></button>)}<button type="button" className="square" aria-label="Smaller sticker" onClick={()=>change({w:Math.max(4,current.w-1.5)})}>−</button><button type="button" className="square" aria-label="Larger sticker" onClick={()=>change({w:Math.min(40,current.w+1.5)})}>+</button><button type="button" className="square" aria-label="Turn the sticker" onClick={()=>change({r:((current.r||0)+15)%360})}><RotateCw size={13}/></button><button type="button" className="button" onClick={()=>onChange(items.filter(item=>item.id!==picked))}>Peel off</button></div>}<button type="button" className="button tray-done" onClick={close}>Done</button></div></div>;
}
/* Everything about a page that isn't its words. Nothing here has to be filled in. */
function PageDetails({page,entry,change,close,onText}) {
  const {records,profile}=useDesk(),{data}=page,update=(key,value)=>change(now=>({[key]:typeof value==='function'?value(now[key]):value}));
  const books=[...new Set([...(profile?.notebooks||[]),...records.filter(item=>item.kind==='journal').map(item=>item.data?.notebook).filter(Boolean)])].sort();
  const choose=(label,key,kind)=>{const list=records.filter(item=>item.kind===kind);return list.length>0&&<label>{label}<select value={page[key]} onChange={event=>change({[key]:event.target.value})}><option value="">None</option>{list.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label>;};
  const format=data.format||'Free writing',name=profile?.mascot||'Mochi';
  return <PopUp file="page_details.txt" size="medium" title="About this page" close={close}><p className="muted">All of this is optional.</p>
    <div className="form-grid"><label>Notebook<input list="notebook-names" maxLength={60} value={data.notebook||''} placeholder="No notebook" onChange={event=>change({data:{notebook:event.target.value||undefined}})}/><datalist id="notebook-names">{books.map(book=><option key={book} value={book}/>)}</datalist></label>
      <label>Kind<select aria-label="Kind of page" value={format} onChange={event=>change({data:{format:event.target.value}})}>{[...new Set([...journalFormats,format])].map(item=><option key={item}>{item}</option>)}</select></label>
      <label>Paper<select aria-label="Paper" value={data.paper||''} onChange={event=>change({data:{paper:event.target.value||undefined}})}>{Object.entries(pagePapers).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
      <label>Font for the page<select aria-label="Hand" value={data.hand||''} onChange={event=>change({data:{hand:event.target.value||undefined}})}>{Object.entries(hands).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
      {page.assets.length>0&&<label>Pictures<select aria-label="How pictures look" value={data.layout||''} onChange={event=>change({data:{layout:event.target.value||undefined}})}><option value="">Under the words</option><option value="scrapbook">Large, like a scrapbook</option></select></label>}</div>
    <details className="page-more"><summary>How it felt</summary><div className="form"><TagInput label="Emotions" value={data.emotions} onChange={emotions=>change({data:{emotions}})} hint="calm, restless"/><div className="form-grid">{[['stress','Stress'],['motivation','Motivation']].map(([id,label])=><label key={id}>{label}<select value={data[id]||''} onChange={event=>change({data:{[id]:event.target.value?Number(event.target.value):undefined}})}><option value="">Not noted</option>{[1,2,3,4,5].map(value=><option key={value}>{value}</option>)}</select></label>)}</div></div></details>
    {records.some(item=>['goal','project','trip'].includes(item.kind))&&<details className="page-more" open={Boolean(page.parent||page.project||page.trip)||undefined}><summary>What it belongs to</summary><div className="form">{choose('Goal','parent','goal')}{choose('Project','project','project')}{choose('Trip','trip','trip')}</div></details>}
    <RecordExtras kind="journal" draft={{...page,id:entry?.id}} update={update} openByDefault onText={onText}/>
    <label className="inline"><input type="checkbox" checked={Boolean(data.private)} onChange={event=>change({data:{private:event.target.checked||undefined}})}/>Keep this page away from {name}</label>
    <label className="inline"><input type="checkbox" checked={Boolean(data.jar)} onChange={event=>change({data:{jar:event.target.checked||undefined}})}/>Put it in my memory jar too. The jar opens this same page.</label>
    <button type="button" className="primary" onClick={close}>Done</button></PopUp>;
}
/* One page of the journal, for writing, reading and changing. There is only this one: the workspace shows it beside the
   contents, and every other place opens it in a window of its own. It keeps itself a moment after you stop, and what couldn't
   be sent stays on this device until it can. */
export function DiaryPage({entry,start,slot:given,older,newer,turn,onKept,onGone,back,finish}) {
  const {today,zone,save,remove,profile,say,edit}=useDesk(),phone=usePhone();
  const [own]=useState(()=>given||'new-'+freshId());
  const saving=useSaving({kind:'journal',folder:'page',entry,slotId:own,worth,onKept,shape:item=>shapeOf(item,start,today),
    record:(page,before)=>({...page,title:page.title.trim()||dayTitle(page.date||(before?dayOf(before,zone):today))}),
    // A mood that was noted on this page follows it to another day.
    after:async(saved,before,all)=>{if(before&&dayOf(before,zone)!==dayOf(saved,zone))for(const check of all.filter(item=>item.kind==='checkin'&&item.links?.includes(saved.id)&&item.date===dayOf(before,zone)))await save({...check,date:dayOf(saved,zone)},true,true);}});
  const {draft,change,keep,round,last}=saving;
  const [tray,setTray]=useState(''),[sheet,setSheet]=useState(''),[picked,setPicked]=useState('');
  const [alone,setAlone]=useState(false),[prompt,setPrompt]=useState(''),[asking,setAsking]=useState(false),[bar,setBar]=useState(null),[over,setOver]=useState(false);
  const speak=useRef(),now=useRef(draft);now.current=draft;
  const format=draft.data.format||'Free writing',day=draft.date||(entry?dayOf(entry,zone):today),name=draft.title.trim()||dayTitle(day);
  // A clean page left open past midnight belongs to the new day.
  const since=useRef(today);useEffect(()=>{if(since.current!==today&&saving.isNew()&&draft.date===since.current)saving.put({...draft,date:today});since.current=today;},[today]);
  useEffect(()=>{if(!alone)return;const press=event=>{if(event.key==='Escape'&&!event.defaultPrevented&&!document.querySelector('dialog[open].side'))setAlone(false);};document.addEventListener('keydown',press);return()=>document.removeEventListener('keydown',press);},[alone]);
  const paper=useRef(null),pen=useInk({page:true,sheet:paper,ink:draft.data.ink,ready:Boolean(profile)&&tray!=='stickers',onChange:ink=>change({data:{ink}})});
  const words=draft.notes.trim()?draft.notes.trim().split(/\s+/).length:0;
  const attach=(id,row)=>change(page=>page.assets.includes(id)?{}:{assets:[...page.assets,id].slice(0,60),data:row?{media:[...(page.data.media||[]),{...row,asset:id}]}:{}});
  const {busy,error,store}=useStore({add:attach}),files=useRef(),scans=useRef();
  const hasFiles=event=>event.dataTransfer?.types.includes('Files');
  if(!profile)return <div className="note-page no-page"><Empty>Your journal is private, so it needs a workspace of its own.</Empty><button className="primary" onClick={()=>edit('journal')}>Make one</button></div>;
  const mark=(icon,label,pressed,act)=><button type="button" className="square plain" aria-label={label} title={label} aria-pressed={pressed} onClick={act}>{icon}</button>;
  return <article className={'note-page'+(alone?' alone':'')+(over?' over':'')} data-paper={draft.data.paper||undefined} data-hand={draft.data.hand||undefined} aria-label={'Page: '+name}
    onKeyDown={event=>{if((event.metaKey||event.ctrlKey)&&!event.shiftKey&&event.key.toLowerCase()==='s'){event.preventDefault();keep();return;}pen.keys(event);}}
    onDragOver={event=>{if(hasFiles(event)){event.preventDefault();setOver(true);}}} onDragLeave={event=>{if(!event.currentTarget.contains(event.relatedTarget))setOver(false);}} onDrop={event=>{if(!hasFiles(event))return;event.preventDefault();setOver(false);store([...event.dataTransfer.files],'Photo');}}>
    <header className="leaf-bar page-top">{back&&<button type="button" className="button plain back-to" onClick={back}><ChevronLeft size={14}/>Entries</button>}
      {turn&&!phone&&<span className="bar-group page-turn"><button type="button" className="square plain" aria-label="Earlier page" title="Earlier page" disabled={!older} onClick={()=>turn(older)}><ArrowLeft size={14}/></button><button type="button" className="square plain" aria-label="Later page" title="Later page" disabled={!newer} onClick={()=>turn(newer)}><ArrowRight size={14}/></button></span>}
      <label className="page-date"><span className="visually-hidden">Date of this page</span><input type="date" required value={day} onChange={event=>event.target.value&&change({date:event.target.value})}/></label>
      {!phone&&<SaveState saving={saving} busy={busy&&'Adding…'}/>}
      <span className="bar-group page-marks">{!phone&&<>{mark(<Bookmark size={14} fill={draft.pinned?'currentColor':'none'}/>,draft.pinned?'Take the bookmark out':'Bookmark this page',draft.pinned,()=>change({pinned:!draft.pinned}))}{mark(<LiquidHeart on={draft.favorite}/>,draft.favorite?'Not a favorite any more':'Favorite page',draft.favorite,()=>change({favorite:!draft.favorite}))}{mark(alone?<X size={14}/>:<Expand size={14}/>,alone?'Back to the journal':'Only the page',alone,()=>setAlone(!alone))}</>}
        <Drop bare arrow={false} icon={Ellipsis} name="More for this page" className="page-menu"><span className="sheet-title">This page</span>{phone&&<><button type="button" onClick={()=>change({pinned:!draft.pinned})}>{draft.pinned?'Take the bookmark out':'Bookmark this page'}</button><button type="button" onClick={()=>change({favorite:!draft.favorite})}>{draft.favorite?'Not a favorite any more':'Favorite page'}</button>{turn&&older&&<button type="button" onClick={()=>turn(older)}>Earlier page</button>}{turn&&newer&&<button type="button" onClick={()=>turn(newer)}>Later page</button>}</>}<button type="button" onClick={()=>setSheet('details')}>Page details</button><button type="button" onClick={()=>setPrompt(prompts[Math.floor(Math.random()*prompts.length)])}>Something to write about</button>
          {last.current&&<><button type="button" onClick={async()=>{const kept=await keep();download(pageToMarkdown(kept,zone),(name+' '+dayOf(kept,zone)).replace(/[^\p{L}\p{N} _-]/gu,'').trim()+'.md','text/markdown');}}>Save a copy as Markdown</button><button type="button" onClick={async()=>{const kept=await keep();finish?.();location.hash='journal/entries/print-'+kept.id;}}>Print, or save as PDF</button>
          <button type="button" onClick={async()=>{const away=!draft.data.archived;change({data:{archived:away||undefined}});await keep();say(away?'Put away. It’s under “Put away” in the filters.':'Back in your journal.');}}>{draft.data.archived?'Bring it back':'Put this page away'}</button><hr/><button type="button" className="danger-text" onClick={()=>setAsking(true)}>Tear out this page</button></>}</Drop>
        <SaveButton saving={saving} finish={finish}/></span></header>
    {saving.notes}
    {asking&&<div className="page-note" role="alertdialog" aria-label="Tear out this page"><span>Tear this page out?{assetIds(last.current||{}).length?' Its files go with it and can’t be brought back.':''} You can also put it away, where it stays readable.</span><span className="button-group"><button type="button" className="danger" onClick={async()=>{if(await saving.forget(kept=>remove(kept,true)))onGone?.();}}>Tear it out</button><button type="button" className="button" onClick={()=>setAsking(false)}>Keep it</button></span></div>}
    {error&&<p className="page-note failure" role="alert">{error}</p>}
    <PageTools pen={pen} name={name} slot={setBar} onType={()=>speak.current?.below(pen.low)}/>
    <div className="page-scroll"><div ref={paper} className={'page-sheet'+(pen.writing?' inking':'')} data-fingers={pen.fingers||undefined} onClick={event=>{if(!pen.on&&pen.low)speak.current?.at(event);}}><InkLayer pen={pen}/><input className="leaf-title" aria-label="Title" maxLength={300} placeholder={dayTitle(day)} value={draft.title} onChange={event=>change({title:event.target.value})} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();paper.current.querySelector('.rich-area')?.focus();}}}/>
      {(prompt||format!=='Free writing')&&<p className="page-prompt"><span>{prompt||starters[format]||format}</span>{prompt&&<><button type="button" className="square plain" aria-label="Another prompt" title="Another prompt" onClick={()=>setPrompt(prompts[(prompts.indexOf(prompt)+1)%prompts.length])}><Shuffle size={12}/></button><button type="button" className="square plain" aria-label="No prompt" title="No prompt" onClick={()=>setPrompt('')}><X size={12}/></button></>}</p>}
      <RichEditor key={round+(draft.data.paper==='night'?'n':'d')} night={draft.data.paper==='night'} label="Entry" tools={bar} placeholder="Write anything. One sentence is a page." html={draft.data.html} text={draft.notes} insert={speak} onChange={({html,text})=>{if(text!==now.current.notes||html!==(now.current.data.html||''))change({notes:text,data:{html}});}}/>
      <Pieces page={draft} pick={setSheet} onText={text=>speak.current?.(text)}/>
      <StickerLayer items={draft.data.stickers} editing={tray==='stickers'} {...{picked,setPicked}} onChange={list=>change({data:{stickers:list}})}/></div></div>
    {tray==='stickers'&&<StickerTray items={draft.data.stickers} {...{picked,setPicked}} onChange={list=>change({data:{stickers:list}})} close={()=>setTray('')}/>}
    {tray==='voice'&&<div className="page-tray" role="group" aria-label="Voice note"><VoiceRecorder onSaved={file=>{attach(file.id);setTray('');}}/><button type="button" className="button plain" onClick={()=>setTray('')}>Cancel</button></div>}
    <footer className="leaf-foot page-foot"><MoodButton day={day} link={last.current?.id} ready={async()=>(await keep())?.id}/>
      <Drop bare arrow={false} icon={Plus} label={<span className="foot-word">Add</span>} name="Add to this page"><span className="sheet-title">Add to this page</span><button type="button" onClick={()=>files.current.click()}><Paperclip size={15}/>Photos, sound or files</button><button type="button" onClick={()=>setSheet('archive')}><Image size={15}/>A picture from the Archive</button><button type="button" onClick={()=>setTray('voice')}><Mic size={15}/>A voice note</button><button type="button" onClick={()=>scans.current.click()}><Archive size={15}/>Scanned or handwritten pages</button><button type="button" onClick={()=>setTray('stickers')}><Sticker size={15}/>Stickers</button></Drop>
      <button type="button" aria-label="Page details" title="Notebook, tags, paper and more" onClick={()=>setSheet('details')}><Tag size={15}/><span className="foot-word">Details</span></button>
      <button type="button" className="foot-friend" aria-label={'Ask '+(profile.mascot||'Mochi')+' for help'} title={(profile.mascot||'Mochi')+' can help, if you like'} onClick={()=>setSheet('help')}><Friend kind={profile.mascotKind} size={22}/><span className="foot-word">{profile.mascot||'Mochi'}</span></button>
      {phone?<SaveState saving={saving} busy={busy&&'Adding…'}/>:words>0&&<small className="word-count">{plural(words,'word')}</small>}
      <input ref={files} hidden type="file" multiple aria-label="Choose photos, sound or files" onChange={event=>{store([...event.target.files],'Photo');event.target.value='';}}/><input ref={scans} hidden type="file" multiple accept="image/*,application/pdf" aria-label="Choose scanned pages" onChange={event=>{store([...event.target.files],'Scanned note');event.target.value='';}}/></footer>
    {over&&<p className="drop-word" role="status">Let go to keep it with this page</p>}
    {sheet==='details'&&<PageDetails page={draft} entry={last.current} change={change} close={()=>setSheet('')} onText={text=>speak.current?.(text)}/>}
    {sheet==='archive'&&<FromArchive page={draft} add={attach} close={()=>setSheet('')}/>}
    {sheet==='help'&&<PageHelp page={draft} id={last.current?.id} use={setPrompt} close={()=>setSheet('')}/>}
    {sheet&&!['details','archive','help'].includes(sheet)&&<PieceSheet page={draft} id={sheet} change={change} close={()=>setSheet('')}/>}
  </article>;
}
/* The same page in a window of its own, when writing begins somewhere else. */
export function PageWindow({entry,defaults,close}) {
  const {records}=useDesk(),[id,setId]=useState(entry?.id||''),live=useMemo(()=>records.find(item=>item.id===id)||(id===entry?.id?entry:undefined),[records,id]);
  return <DiaryPage entry={live} start={defaults} onKept={saved=>setId(saved.id)} onGone={close} finish={close}/>;
}
