import React,{ useEffect,useMemo,useRef,useState } from 'react';
import { HoldButton } from './motion';
import { Ellipsis,Lock,Mail,MailOpen,Mic,Paperclip,Plus,Tag,Trash2 } from './glyphs.js';
import { download,fullDate,localDate,plural,shortDate } from './model';
import { Drop,Filters,usePhone } from './components';
import { useDesk } from './desk';
import { assetIds,letterTypes } from './catalogue';
import { RecordExtras } from './fields';
import { RichEditor,RichView,VoiceRecorder,cleanHtml,textToHtml } from './rich';
import { InkLayer,InkSheet,useInk } from './ink';
import { PageTools } from './tools';
import { hasInk } from './strokes.js';
import { Pixel,nameOf,stickers } from './pixels';
import { FirstStep,Page,SideSheet } from './page';
import { PieceSheet,Pieces,useStore } from './pieces';
import { letterState } from './engine';
import { addMonths } from './dates';
import { SaveButton,SaveState,useSaving } from './saving';
import { dayOf,pageToMarkdown,worth } from './pages';
import { quietly } from './scene';

const envelopes={'':['Cream','#f3e6cd'],rose:['Rose','#e9c9c2'],sage:['Sage','#cfd9c2'],blue:['Powder blue','#c9dae4'],butter:['Butter','#f0dca4'],plum:['Plum','#cdbdd0']};
const aims={'Letter to future me':'To me, later','Letter to past me':'To me, back then','A letter I won’t send':'Never to be sent','Letter to someone':'To someone','Annual time capsule':'A year, kept','Letter to next year’s self':'To me, next year'};
const openers={'Letter to future me':'What would you like to tell yourself?','Letter to past me':'What do you know now that you didn’t then?','A letter I won’t send':'Say it the way you’d never say it.','Letter to someone':'Dear…','Annual time capsule':'This year…','Letter to next year’s self':'By the time you read this…'};
const states={draft:'Still writing',ready:'Ready to open',sealed:'Sealed',opened:'Opened',kept:'Kept, not sealed'};
const headings={ready:'Ready to open',draft:'Still writing',sealed:'Sealed until their day',opened:'Opened',kept:'Kept, not sealed'};
const plain='A letter',long=day=>fullDate(localDate(day),undefined,{day:'numeric',month:'long',year:'numeric'});
const needsDay=type=>['Letter to future me','Annual time capsule','Letter to next year’s self'].includes(type);
const yearOn=day=>addMonths(day,12);
// A yearly ritual: the same few headings every year, each of them optional.
const capsule='<h3>What this year was</h3><p><br></p><h3>What I loved</h3><p><br></p><h3>What I hope for</h3><p><br></p><h3>What I want to remember</h3><p><br></p>';
export const newCapsule=today=>({title:'Time capsule '+today.slice(0,4),date:today,data:{type:'Annual time capsule',opens:yearOn(today),html:capsule}});

export function Envelope({entry,today,open}) {
  const state=letterState(entry,today),{data}=entry,[,color]=envelopes[data.color]||envelopes[''],name=state==='sealed'?'Sealed letter':entry.title===plain?data.type||plain:entry.title;
  const when=state==='opened'?'Opened '+shortDate(data.opened):state==='ready'?'Ready to open':state==='sealed'?'Opens '+shortDate(data.opens):state==='draft'?'Still writing':entry.date?'Written '+shortDate(entry.date):'Kept';
  const Body=open?'button':'div';
  return <Body className="envelope" type={open?'button':undefined} data-state={state} data-record={open?entry.id:undefined} style={{'--envelope':color}} onClick={open}>
    <span className="envelope-paper" aria-hidden="true"><i className="flap"/>{data.stamp&&<span className="postage"><Pixel name={data.stamp} size={22}/></span>}{state==='sealed'&&<b className="seal"><Lock size={12}/></b>}<span className="addressed">{data.to||aims[data.type]||'To me, later'}</span></span>
    <span className="envelope-words"><strong>{name}</strong>{' '}<small>{when}</small>{open&&<span className="visually-hidden">{[data.to&&'for '+data.to,data.type].filter(Boolean).map(part=>', '+part)}</span>}</span></Body>;
}
export function Letters() {
  const {records,today,edit,profile}=useDesk(),[state,setState]=useState(''),[type,setType]=useState('');
  const letters=useMemo(()=>records.filter(entry=>entry.kind==='letter').sort((a,b)=>(b.date||b.created||'').localeCompare(a.date||a.created||'')),[records]),kindsHere=[...new Set(letters.map(entry=>entry.data.type).filter(Boolean))];
  const shown=letters.filter(entry=>(!state||letterState(entry,today)===state)&&(!type||entry.data.type===type)),using=Number(Boolean(state))+Number(Boolean(type));
  const write=kind=>edit('letter',null,kind==='Annual time capsule'?newCapsule(today):{date:today,data:{type:kind,...(kind==='Letter to next year’s self'?{opens:yearOn(today)}:{})}});
  const groups=['ready','draft','sealed','opened','kept'].map(id=>[id,shown.filter(entry=>letterState(entry,today)===id)]).filter(([,list])=>list.length);
  groups.find(([id])=>id==='sealed')?.[1].sort((a,b)=>a.data.opens.localeCompare(b.data.opens));
  const capsuleNow=letters.some(entry=>entry.data.type==='Annual time capsule'&&(entry.date||entry.created||'').startsWith(today.slice(0,4)));
  return <Page file="letters.box" icon={Mail} className="letters-page" bar={<><h3>Letters</h3><span className="bar-group bar-end">{letters.length>1&&<Filters using={using}><label>Show<select value={state} onChange={event=>setState(event.target.value)}><option value="">All letters</option>{Object.entries(states).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label><label>Written to<select value={type} onChange={event=>setType(event.target.value)}><option value="">Anyone</option>{kindsHere.map(name=><option key={name}>{name}</option>)}</select></label></Filters>}
      <span className="split-button"><button type="button" className="primary" onClick={()=>write('Letter to future me')}><Plus size={14}/>Write a letter</button><Drop bare name="Choose who it’s for" className="begin-with"><span className="sheet-title">Who is it for?</span>{letterTypes.map(name=><button type="button" key={name} onClick={()=>write(name)}>{name}</button>)}</Drop></span></span></>}>
    {groups.length>0&&<div className="letter-groups">{groups.map(([id,list])=><section className="letter-group" key={id} aria-label={headings[id]}><h4>{headings[id]}</h4><div className="letter-shelf">{list.map(entry=><Envelope key={entry.id} {...{entry,today}} open={()=>edit('letter',entry)}/>)}</div></section>)}</div>}
    {!letters.length&&<FirstStep icon="envelope" title="No letters yet."><p>Write to yourself a year from now, to who you were, or to someone who will never read it.</p><div className="button-group"><button type="button" className="primary" onClick={()=>write('Letter to future me')}>Write a letter</button><button type="button" className="button" onClick={()=>write('Annual time capsule')}>Begin a time capsule</button></div></FirstStep>}
    {letters.length>0&&!shown.length&&<p className="muted">No letter matches that.</p>}
    {letters.length>0&&!capsuleNow&&<p className="capsule-line"><span>A capsule keeps one year: a few words, pictures if you like, and what you hoped for.</span><button type="button" className="button" onClick={()=>write('Annual time capsule')}>Begin the one for {today.slice(0,4)}</button></p>}
    <p className="muted seal-words">A seal is a promise to yourself. A sealed letter stays hidden everywhere in {profile?.name?'your workspace':'the workspace'} until its day, but it isn’t encrypted.</p></Page>;
}

const shapeFrom=(entry,start,today)=>({title:entry?(entry.title===plain?'':entry.title):start?.title||'',date:entry?entry.date||'':start?.date||today,notes:entry?.notes||start?.notes||'',tags:entry?.tags||[],assets:entry?.assets||[],links:entry?.links||start?.links||[],favorite:Boolean(entry?.favorite),pinned:Boolean(entry?.pinned),data:entry?{...entry.data}:{type:'Letter to future me',draft:true,...start?.data}});
function Writer({entry,start,close,onKept}) {
  const {today,records,profile,remove,say,saveSettings}=useDesk(),phone=usePhone(),saving=useSaving({kind:'letter',entry,slotId:'new',onKept,worth,shape:item=>shapeFrom(item,start,today),record:page=>({...page,title:page.title.trim()||plain})}),{draft,change,keep,round,last}=saving,{data}=draft;
  const [bar,setBar]=useState(null),[sheet,setSheet]=useState(''),[tray,setTray]=useState(''),[sealing,setSealing]=useState(false),[asking,setAsking]=useState(false),[busySeal,setBusySeal]=useState(false),speak=useRef(),paper=useRef(null),files=useRef(),now=useRef(draft);now.current=draft;
  const pen=useInk({page:true,sheet:paper,ink:data.ink,onChange:ink=>change({data:{ink}})});
  const attach=(id,row)=>change(page=>page.assets.includes(id)?{}:{assets:[...page.assets,id].slice(0,60)}),{busy,error,store}=useStore({add:attach});
  const isCapsule=data.type==='Annual time capsule',notices=!(profile?.notices?.off||[]).includes('letters'),tomorrow=(()=>{const day=localDate(today);day.setDate(day.getDate()+1);return [day.getFullYear(),String(day.getMonth()+1).padStart(2,'0'),String(day.getDate()).padStart(2,'0')].join('-');})();
  async function seal(event){
    event.preventDefault();setBusySeal(true);
    change({data:{draft:undefined,sealed:today,opened:undefined,early:undefined}});await keep();setBusySeal(false);
    if(saving.settled()){close();say('Sealed until '+long(now.current.data.opens)+'.');}else{setSealing(false);change({data:{draft:true,sealed:undefined}});}
  }
  const favorites=()=>{const names=records.filter(item=>item.favorite||item.kind==='favorite').filter(item=>['favorite','book','movie','series','album','song','memory','trip'].includes(item.kind)).slice(0,12).map(item=>item.title);speak.current?.(names.length?'What I loved this year: '+names.join(', ')+'.':'');if(!names.length)say('Nothing is marked as a favorite yet.');};
  return <article className={'note-page letter-page'+(pen.on?' inking-page':'')} data-paper="letter" aria-label="Letter" onKeyDown={event=>{if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='s'){event.preventDefault();keep();return;}pen.keys(event);}}>
    <header className="leaf-bar page-top"><select className="letter-type" aria-label="Who it’s for" value={data.type||''} onChange={event=>change({data:{type:event.target.value}})}>{[...new Set([...letterTypes,data.type].filter(Boolean))].map(name=><option key={name}>{name}</option>)}</select>{!phone&&<SaveState saving={saving} busy={busy&&'Adding…'}/>}
      <span className="bar-group page-marks">{last.current&&<Drop bare arrow={false} icon={Ellipsis} name="More for this letter"><button type="button" onClick={()=>setSheet('details')}>Tags and connections</button>{!data.draft&&<button type="button" onClick={()=>change({data:{draft:true}})}>Put it back with the drafts</button>}<hr/><button type="button" className="danger-text" onClick={()=>setAsking(true)}>Delete this letter</button></Drop>}<SaveButton saving={saving}/>{data.opened?<button type="button" className="primary" onClick={async()=>{await keep();if(saving.settled())close();}}>Done</button>:<button type="button" className="primary" disabled={!worth(draft)} onClick={()=>setSealing(true)}>Finish</button>}</span></header>
    {saving.notes}{error&&<p className="page-note failure" role="alert">{error}</p>}
    {asking&&<div className="page-note" role="alertdialog" aria-label="Delete this letter"><span>Delete this letter?{assetIds(last.current||{}).length?' Its files go with it and can’t be brought back.':''}</span><span className="button-group"><button type="button" className="danger" onClick={async()=>{if(await saving.forget(kept=>remove(kept,true)))close();}}>Delete it</button><button type="button" className="button" onClick={()=>setAsking(false)}>Keep it</button></span></div>}
    <PageTools pen={pen} name={draft.title||'Letter'} slot={setBar} onType={()=>speak.current?.below(pen.low)}/>
    <div className="page-scroll"><div ref={paper} className={'page-sheet stationery'+(pen.on?' inking':'')} data-fingers={pen.fingers||undefined} onClick={event=>{if(!pen.on&&pen.low)speak.current?.at(event);}}><InkLayer pen={pen}/><p className="letter-date"><time>{long(draft.date||today)}</time></p>
      <label className="letter-to"><span>To</span><input maxLength={120} value={data.to||''} placeholder={aims[data.type]?.replace(/^To /,'')||'me, later'} onChange={event=>change({data:{to:event.target.value||undefined}})}/></label><input className="leaf-title" aria-label="Title" maxLength={300} value={draft.title} placeholder="A title, if it needs one" onChange={event=>change({title:event.target.value})}/>
      <RichEditor key={round} label="Your letter" tools={bar} insert={speak} placeholder={openers[data.type]||openers['Letter to future me']} html={data.html} text={draft.notes} onChange={({html,text})=>{if(text!==now.current.notes||html!==(now.current.data.html||''))change({notes:text,data:{html}});}}/>
      <Pieces page={draft} pick={setSheet}/></div></div>
    {tray==='voice'&&<div className="page-tray"><VoiceRecorder onSaved={file=>{attach(file.id);setTray('');}}/><button type="button" className="button plain" onClick={()=>setTray('')}>Cancel</button></div>}
    <footer className="leaf-foot page-foot"><Drop bare arrow={false} icon={Plus} label={<span className="foot-word">Add</span>} name="Add to this letter"><button type="button" onClick={()=>files.current.click()}><Paperclip size={15}/>Photos, sound or files</button><button type="button" onClick={()=>setTray('voice')}><Mic size={15}/>A voice note</button>{isCapsule&&<button type="button" onClick={favorites}><Plus size={15}/>My favorites right now</button>}</Drop>
      <Drop stay bare arrow={false} icon={Mail} label={<span className="foot-word">Envelope</span>} name="Envelope and stamp"><span className="sheet-title">Envelope</span><span className="envelope-colors">{Object.entries(envelopes).map(([id,[name,color]])=><button type="button" className="square" key={id} aria-label={name} title={name} aria-pressed={(data.color||'')===id} onClick={()=>change({data:{color:id||undefined}})}><i style={{background:color}}/></button>)}</span><span className="sheet-title">Stamp</span><span className="stamp-pick">{['',...stickers].map(name=><button type="button" className="square" key={name} aria-label={name?nameOf(name):'No stamp'} title={name?nameOf(name):'No stamp'} aria-pressed={(data.stamp||'')===name} onClick={()=>change({data:{stamp:name||undefined}})}>{name?<Pixel name={name} size={22}/>:'–'}</button>)}</span></Drop>
      <button type="button" aria-label="Details: tags and connections" title="Tags and connections" onClick={()=>setSheet('details')}><Tag size={15}/><span className="foot-word">Details</span></button>{phone&&<SaveState saving={saving} busy={busy&&'Adding…'}/>}<input ref={files} hidden type="file" multiple aria-label="Choose photos, sound or files" onChange={event=>{store([...event.target.files]);event.target.value='';}}/></footer>
    {sealing&&<SideSheet file="finish.exe" title="Finish this letter" close={()=>setSealing(false)}><form className="form" onSubmit={seal}><div className="seal-preview"><Envelope entry={{...draft,title:draft.title||plain,data:{...data,draft:undefined,opened:undefined}}} today={today}/></div>
      <label>Open it on<input type="date" required min={tomorrow} value={data.opens||''} onChange={event=>change({data:{opens:event.target.value||undefined}})}/></label><div className="button-group">{[['In a month',1],['In six months',6],['In a year',12],['In five years',60]].map(([name,months])=><button type="button" className="button" key={name} onClick={()=>change({data:{opens:addMonths(today,months)}})}>{name}</button>)}</div>
      <label className="inline"><input type="checkbox" checked={notices} onChange={event=>saveSettings({notices:{...profile.notices,off:event.target.checked?profile.notices.off.filter(item=>item!=='letters'):[...profile.notices.off,'letters']}})}/>Tell me when a letter is ready</label><p className="muted">The notice only says that a letter is ready, never what it’s called or what’s in it. This is for all your letters.</p>
      <p>Sealing hides the letter from the shelf, from search and from your companion until that day. It’s a promise to yourself, not encryption: someone with access to this computer’s files could still read it. You can open it early if you need to.</p>
      <div className="form-actions"><button className="primary" disabled={busySeal||!data.opens||data.opens<=today}><Lock size={14}/>{data.opens>today?'Seal it until '+shortDate(data.opens):'Choose a day to seal it'}</button><button type="button" className="button" onClick={async()=>{change({data:{draft:undefined,opens:undefined,sealed:undefined}});await keep();if(saving.settled()){close();say('Kept with your letters.');}}}>Keep it without a seal</button></div></form></SideSheet>}
    {sheet==='details'&&<SideSheet file="letter_details.txt" title="Tags and connections" close={()=>setSheet('')}><label>Written on<input type="date" value={draft.date} onChange={event=>event.target.value&&change({date:event.target.value})}/></label><RecordExtras kind="letter" draft={{...draft,id:last.current?.id}} update={(key,value)=>change(page=>({[key]:typeof value==='function'?value(page[key]):value}))} openByDefault onText={words=>speak.current?.(words)}/><button type="button" className="primary" onClick={()=>setSheet('')}>Done</button></SideSheet>}
    {sheet&&sheet!=='details'&&<PieceSheet page={draft} id={sheet} change={change} close={()=>setSheet('')}/>}</article>;
}
// Words and handwriting share one sheet, so a letter with both is read on the sheet it was written on.
const LaidOut=({entry,day})=><div className="note-page letter-page laid-out" data-paper="letter"><div className="page-sheet stationery"><InkSheet ink={entry.data.ink}/><p className="letter-date"><time>{day}</time></p>
  <div className="letter-to">{entry.data.to?<><span>To</span> {entry.data.to}</>:null}</div><h2 className="laid-title">{entry.title===plain?'':entry.title}</h2><div className="rich-editor"><div className="rich-area" dangerouslySetInnerHTML={{__html:cleanHtml(entry.data.html||textToHtml(entry.notes))}}/></div><Pieces page={entry}/></div></div>;
/* A letter brought close: still sealed, unfolding, being read or being written. */
export function LetterWindow({entry:given,defaults,close}) {
  const {records,today,zone,profile,save,edit,remove,say}=useDesk(),[id,setId]=useState(given?.id||''),entry=records.find(item=>item.id===id),state=entry?letterState(entry,today):'draft';
  const [writing,setWriting]=useState(!given||state==='draft'),[unfolded,setUnfolded]=useState(state==='opened'||state==='kept'),[sure,setSure]=useState(''),marked=useRef(false);
  // A letter whose day has come opens when someone takes it from the shelf, and remembers when.
  useEffect(()=>{
    if(writing||!entry||!['ready','opened','kept'].includes(state)||unfolded)return;
    const wait=setTimeout(()=>setUnfolded(true),quietly(profile)?0:620);
    return()=>clearTimeout(wait);
  },[state,writing,unfolded,Boolean(entry)]);
  useEffect(()=>{if(unfolded&&state==='ready'&&!writing&&!marked.current){marked.current=true;save({...entry,data:{...entry.data,opened:today}},true,true);}},[unfolded,state,writing]);
  if(writing)return <Writer entry={entry} start={defaults} onKept={saved=>setId(saved.id)} close={close}/>;
  if(!entry)return <p className="empty">This letter isn’t here any more.</p>;
  const erase=<HoldButton onConfirm={()=>remove(entry).catch(error=>say(error.message))}>Hold to delete</HoldButton>;
  if(state==='sealed')return <div className="letter-closed"><Envelope {...{entry,today}}/><h2>This letter is sealed.</h2><p>{entry.data.sealed||entry.date?'You closed it on '+long(entry.data.sealed||entry.date)+'. ':''}It opens on {long(entry.data.opens)}.</p>
    {sure==='open'?<div className="form-actions"><span>Open it before its day? It will say that it was opened early.</span><button type="button" className="primary" onClick={()=>save({...entry,data:{opened:today,early:true}},true,true)}>Open it now</button><button type="button" className="button" onClick={()=>setSure('')}>Leave it sealed</button></div>:sure==='delete'?<div className="form-actions"><span>Delete this letter without reading it?</span>{erase}<button type="button" className="button" onClick={()=>setSure('')}>Keep it</button></div>:<div className="form-actions"><button type="button" className="primary" onClick={close}>Put it back</button><button type="button" className="button plain" onClick={()=>setSure('open')}>Open it early</button><button type="button" className="button plain danger-text" onClick={()=>setSure('delete')}><Trash2 size={14}/>Delete</button></div>}</div>;
  if(!unfolded)return <div className="letter-closed unfolding" role="status"><Envelope {...{entry,today}}/><span className="visually-hidden">Opening the letter</span></div>;
  return <article className="letter-read" aria-label={entry.title}>{hasInk(entry.data.ink)?<LaidOut entry={entry} day={long(dayOf(entry,zone))}/>:<div className="stationery"><p className="letter-date"><time>{long(dayOf(entry,zone))}</time></p>{entry.data.to&&<p className="letter-to"><span>To</span> {entry.data.to}</p>}{entry.title!==plain&&<h2>{entry.title}</h2>}{entry.data.html?<RichView html={entry.data.html}/>:<div className="rich-view">{entry.notes.split('\n').map((line,index)=><p key={index}>{line}</p>)}</div>}<Pieces page={entry}/></div>}
    <p className="muted letter-facts">{[entry.data.type,entry.data.opened&&'Opened '+shortDate(entry.data.opened)+(entry.data.early?', before its day':''),entry.tags?.length&&entry.tags.map(tag=>'#'+tag).join(' ')].filter(Boolean).join(' · ')}</p>
    {sure==='delete'?<div className="form-actions"><span>Delete this letter?{assetIds(entry).length?' Its files go with it and can’t be brought back.':''}</span>{erase}<button type="button" className="button" onClick={()=>setSure('')}>Keep it</button></div>:<div className="form-actions"><button type="button" className="primary" onClick={()=>{close();edit('journal',null,{title:'Reply to “'+entry.title+'”',date:today,links:[entry.id]});}}>Write back</button><button type="button" className="button" onClick={()=>setWriting(true)}>Change it</button><Drop bare arrow={false} icon={Ellipsis} name="More for this letter"><button type="button" onClick={()=>download(pageToMarkdown(entry,zone),(entry.title+' '+dayOf(entry,zone)).replace(/[^\p{L}\p{N} _-]/gu,'').trim()+'.md','text/markdown')}>Save a copy as Markdown</button><button type="button" onClick={()=>print()}>Print</button><hr/><button type="button" className="danger-text" onClick={()=>setSure('delete')}>Delete this letter</button></Drop></div>}</article>;
}
