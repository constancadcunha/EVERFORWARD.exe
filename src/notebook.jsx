import React,{ useEffect,useMemo,useRef,useState } from 'react';
import { ArrowDown,ArrowLeft,BookOpen,Bookmark,Ellipsis,NotebookPen,Plus,Printer,Search } from './glyphs.js';
import { LiquidHeart } from './motion';
import { download,fileUrl,fullDate,localDate,plural,shortDate } from './model';
import { Drop,Empty,TextButton,usePhone } from './components';
import { useDesk } from './desk';
import { journalFormats } from './catalogue';
import { hasInk } from './strokes.js';
import { InkView } from './ink';
import { RichView } from './rich';
import { Page,SideSheet } from './page';
import { MoodFace,moodName } from './nightstand';
import { useMoods } from './moods';
import { Pieces } from './pieces';
import { DiaryPage,freshId,starters } from './diary';
import { byNewest,dayOf,draftsIn,meanMood,ownTitle,pageToMarkdown,sendWaiting,slotOf,worth } from './pages';

const nothing={text:'',book:'',format:'',tag:'',mood:'',month:'',from:'',to:'',favorite:false,pinned:false,pictures:false,away:false};
const monthName=month=>fullDate(localDate(month+'-01'),undefined,{month:'long',year:'numeric'});
const pictureOf=entry=>entry.assets?.find(id=>entry.data?.media?.some(row=>row.asset===id&&row.look))||entry.data?.html?.match(/\/api\/assets\/([0-9a-f-]{36})/)?.[1]||entry.assets?.[0]||'';
const hasPicture=entry=>Boolean(pictureOf(entry));
// The page that was open last, so coming back from the calendar or a letter leads to the same one.
const left={scope:'',id:''};
let startWith=null;
const spot=()=>{const [space,page,...rest]=location.hash.replace(/^#/,'').split('/');return space==='journal'&&page==='entries'?rest.join('/'):'';};

function useFound(entries,find,moods,zone) {
  return useMemo(()=>{
    const needle=find.text.trim().toLowerCase();
    return entries.filter(entry=>{
      const day=dayOf(entry,zone),data=entry.data||{};
      return Boolean(data.archived)===find.away&&(!find.book||(find.book==='-'?!data.notebook:data.notebook===find.book))&&(!find.format||data.format===find.format)&&(!find.tag||entry.tags?.includes(find.tag))&&(!find.mood||meanMood(moods.get(day))===Number(find.mood))&&(!find.month||day.startsWith(find.month))&&(!find.from||day>=find.from)&&(!find.to||day<=find.to)&&(!find.favorite||entry.favorite)&&(!find.pinned||entry.pinned)&&(!find.pictures||hasPicture(entry))&&(!needle||(entry.title+' '+entry.notes+' '+day+' '+(entry.tags||[]).join(' ')+' '+(data.media||[]).map(row=>row.caption).join(' ')).toLowerCase().includes(needle));
    });
  },[entries,find,moods,zone]);
}
function Row({entry,here,open,moods,zone,save}) {
  const day=dayOf(entry,zone),checks=moods.get(day)||[],own=checks.filter(check=>check.links?.includes(entry.id)).at(-1),mood=own?own.rating:meanMood(checks),picture=pictureOf(entry),title=ownTitle(entry),[bad,setBad]=useState(false);
  return <article className={'journal-entry'+(here?' here':'')} data-record={entry.id}><time dateTime={day}><b>{Number(day.slice(8))}</b><small>{fullDate(localDate(day),undefined,{weekday:'short'})}</small></time>
    <div className="entry-words"><button type="button" className="card-title" aria-current={here?'page':undefined} onClick={()=>open(entry.id)}>{title||entry.notes.split('\n')[0].slice(0,80)||entry.title}</button><p>{(title?entry.notes:entry.notes.split('\n').slice(1).join(' ')).replace(/\s+/g,' ').slice(0,110)||(hasInk(entry.data?.ink)?'Written by hand':!entry.notes&&entry.assets?.length?plural(entry.assets.length,'thing')+' kept here':'')}</p>{hasInk(entry.data?.ink)&&!entry.notes&&<InkView ink={entry.data.ink} className="ink-scrap"/>}</div>
    {picture&&!bad&&<img className="entry-picture" src={fileUrl(picture)} alt="" loading="lazy" onError={()=>setBad(true)}/>}
    <span className="entry-marks">{mood>0&&<span title={moodName(mood)}><MoodFace value={mood} size={16}/></span>}{entry.pinned&&<Bookmark size={12} fill="currentColor" aria-label="Bookmarked"/>}<button type="button" className="square plain" aria-label={(entry.favorite?'Remove ':'Add ')+entry.title+(entry.favorite?' from':' to')+' favorites'} aria-pressed={Boolean(entry.favorite)} onClick={()=>save({...entry,favorite:!entry.favorite},true,true)}><LiquidHeart size={13} on={entry.favorite}/></button></span></article>;
}
/* The left side: every page, newest first, with what it takes to find one. */
function Contents({entries,found,find,setFind,here,open,begin,waiting,show}) {
  const {zone,save,open:dialog,profile}=useDesk(),moods=useMoods(),phone=usePhone(),[limit,setLimit]=useState(40),[finding,setFinding]=useState(false),list=useRef();
  useEffect(()=>{setLimit(40);list.current?.scrollTo(0,0);},[find]);
  const tags=useMemo(()=>[...new Set(entries.flatMap(entry=>entry.tags||[]))].sort(),[entries]),months=useMemo(()=>[...new Set(entries.map(entry=>dayOf(entry,zone).slice(0,7)).filter(Boolean))],[entries]),books=useMemo(()=>[...new Set([...(profile?.notebooks||[]),...entries.map(entry=>entry.data?.notebook).filter(Boolean)])].sort(),[entries,profile?.notebooks]);
  const using=Object.entries(find).filter(([key,value])=>key!=='text'&&value).length,set=values=>setFind({...find,...values});
  const pick=(key,label,options)=>options.length>0&&<label>{label}<select value={find[key]} onChange={event=>set({[key]:event.target.value})}><option value="">Any</option>{options.map(([value,name])=><option key={value} value={value}>{name}</option>)}</select></label>;
  const tick=(key,label)=><label className="inline"><input type="checkbox" checked={find[key]} onChange={event=>set({[key]:event.target.checked})}/>{label}</label>;
  const pinned=found.filter(entry=>entry.pinned),rest=found.filter(entry=>!entry.pinned),shown=[...pinned,...rest].slice(0,limit);let heading='';
  const more=event=>{const box=event.currentTarget;if(found.length>limit&&box.scrollHeight-box.scrollTop-box.clientHeight<300)setLimit(limit+40);};
  return <section className="contents-leaf" aria-label="My journal"><header className="leaf-bar"><h3>{find.book&&find.book!=='-'?find.book:'My journal'}</h3><span className="bar-group">{phone&&<button type="button" className="square plain" aria-label="Find a page" title="Find a page" aria-pressed={finding} onClick={()=>{setFinding(!finding);if(finding)setFind(nothing);}}><Search size={15}/></button>}<Drop bare arrow={false} icon={Ellipsis} name="More for my journal"><span className="sheet-title">My journal</span><button type="button" onClick={()=>show('books')}>Notebooks</button><button type="button" onClick={()=>open('scrapbook')}>See it as a scrapbook</button><button type="button" onClick={()=>dialog('import',{seed:{format:'journal'}})}>Import pages</button><button type="button" disabled={!entries.length} onClick={()=>show('export')}>Export or print</button><button type="button" onClick={()=>show('privacy')}>Privacy and lock</button></Drop>
      <span className="split-button"><button type="button" className="primary" onClick={()=>begin()}><Plus size={14}/>New entry</button><Drop bare name="Begin with an idea" className="begin-with"><span className="sheet-title">Begin with an idea</span>{journalFormats.map(format=><button type="button" key={format} title={starters[format]} onClick={()=>begin(format)}>{format}</button>)}</Drop></span></span></header>
    {(!phone||finding)&&<div className="find-row"><label className="find"><Search size={14}/><span className="visually-hidden">Search your journal</span><input type="search" value={find.text} placeholder="Search" onChange={event=>set({text:event.target.value})}/></label>
      <Drop stay className="filter-drop" label={'Filters'+(using?' ('+using+')':'')}><span className="sheet-title">Show only</span>{pick('book','Notebook',books.length?[...books.map(book=>[book,book]),['-','In no notebook']]:[])}{pick('month','Month',months.map(month=>[month,monthName(month)]))}{pick('format','Kind',journalFormats.map(name=>[name,name]))}{pick('tag','Tag',tags.map(name=>[name,name]))}{pick('mood','Mood that day',[5,4,3,2,1].map(value=>[value,moodName(value)]))}<span className="filter-dates"><label>From<input type="date" value={find.from} onChange={event=>set({from:event.target.value})}/></label><label>To<input type="date" value={find.to} onChange={event=>set({to:event.target.value})}/></label></span>{tick('favorite','Favorites')}{tick('pinned','Bookmarked')}{tick('pictures','With pictures')}{tick('away','Put away')}{using>0&&<button type="button" className="button" onClick={()=>setFind({...nothing,text:find.text})}>Show everything</button>}</Drop></div>}
    <div className="contents-list" ref={list} onScroll={more}>
      {waiting.map(item=><article className="journal-entry unsent" key={item.slot}><time><b>{Number(item.draft.date.slice(8))}</b></time><div className="entry-words"><button type="button" className="card-title" onClick={()=>open('draft-'+item.id)}>{item.draft.title||item.draft.notes.split('\n')[0].slice(0,80)||'A page with no words yet'}</button><p>On this device only, not saved yet</p></div></article>)}
      {shown.map(entry=>{const day=dayOf(entry,zone),title=entry.pinned?'Bookmarked':day?monthName(day.slice(0,7)):'No date',first=title!==heading;heading=title;return <React.Fragment key={entry.id}>{first&&<h4>{title}</h4>}<Row {...{entry,open,moods,zone,save}} here={entry.id===here}/></React.Fragment>;})}
      {found.length>limit&&<TextButton icon={ArrowDown} onClick={()=>setLimit(limit+40)}>Show more</TextButton>}
      {!found.length&&!waiting.length&&<div className="no-pages">{entries.length?<><p>No page matches that.</p><button type="button" className="button" onClick={()=>setFind(nothing)}>Show everything</button></>:<p>Your pages will be listed here, newest first.</p>}</div>}</div>
    {(using>0||find.text)&&<p className="contents-count" role="status">{plural(found.length,'page')} of {entries.length}</p>}</section>;
}
function Notebooks({entries,close}) {
  const {profile,save,saveSettings,say}=useDesk(),[name,setName]=useState(''),[changing,setChanging]=useState(null),[busy,setBusy]=useState(false);
  const friend=profile?.mascot||'Mochi',kept=profile?.notebooks||[],closed=profile?.companion?.closedNotebooks||[],counts=entries.reduce((map,entry)=>entry.data?.notebook?map.set(entry.data.notebook,(map.get(entry.data.notebook)||0)+1):map,new Map()),books=[...new Set([...kept,...counts.keys()])].sort();
  const swap=(list,old,next)=>[...new Set(list.map(item=>item===old?next:item).filter(Boolean))];
  async function rename(old,next){
    setBusy(true);let failed=0;
    for(const entry of entries.filter(item=>item.data?.notebook===old))if(!await save({...entry,data:{...entry.data,notebook:next||undefined}},true,true))failed++;
    if(!failed)await saveSettings({notebooks:swap(kept,old,next),companion:{...profile.companion,closedNotebooks:swap(closed,old,next)}});
    setBusy(false);setChanging(null);say(failed?plural(failed,'page')+' couldn’t be changed. Try again.':next?'Renamed.':'The notebook is gone. Its pages are still in your journal.');
  }
  return <SideSheet file="notebooks.folder" title="Notebooks" close={close}><p className="muted">A notebook is a name you give to pages that belong together. A page can live without one.</p>
    <ul className="book-list">{books.map(book=><li key={book}>{changing?.book===book?<form className="form-inline" onSubmit={event=>{event.preventDefault();const next=changing.name.trim();if(next&&next!==book)rename(book,next);else setChanging(null);}}><input autoFocus aria-label={'New name for '+book} maxLength={60} value={changing.name} onChange={event=>setChanging({book,name:event.target.value})}/><button className="primary" disabled={busy}>{busy?'Changing…':'Rename'}</button><button type="button" className="button" disabled={busy} onClick={()=>setChanging(null)}>Cancel</button></form>:<><BookOpen size={16}/><span><strong>{book}</strong><small>{plural(counts.get(book)||0,'page')}{closed.includes(book)?' · away from '+friend:''}</small></span><Drop bare arrow={false} icon={Ellipsis} name={'More for '+book}><button type="button" onClick={()=>setChanging({book,name:book})}>Rename</button><button type="button" onClick={()=>saveSettings({companion:{...profile.companion,closedNotebooks:closed.includes(book)?closed.filter(item=>item!==book):[...closed,book]}})}>{closed.includes(book)?'Let '+friend+' read it when I ask':'Keep it away from '+friend}</button><button type="button" disabled={busy} onClick={()=>rename(book,'')}>Take the pages out of it</button></Drop></>}</li>)}</ul>
    <form className="form-inline" onSubmit={event=>{event.preventDefault();const next=name.trim();if(next&&!books.includes(next))saveSettings({notebooks:[...kept,next].slice(0,100)});setName('');}}><label>New notebook<input maxLength={60} value={name} placeholder="Summer, dreams, letters to no one" onChange={event=>setName(event.target.value)}/></label><button className="button" disabled={!name.trim()}>Add</button></form><button type="button" className="primary" onClick={close}>Done</button></SideSheet>;
}
function ExportSheet({entries,found,find,close,open}) {
  const {zone,open:dialog}=useDesk(),books=[...new Set(entries.map(entry=>entry.data?.notebook).filter(Boolean))].sort(),filtered=found.length!==entries.filter(entry=>!entry.data?.archived).length;
  const [which,setWhich]=useState(find.book&&find.book!=='-'?find.book:filtered&&found.length?'':'*'),chosen=which==='*'?entries:which?entries.filter(entry=>entry.data?.notebook===which):found;
  const files=chosen.filter(entry=>entry.assets?.length||hasInk(entry.data?.ink)).length;
  return <SideSheet file="take_a_copy.exe" title="Export or print" close={close}><label>What to take<select value={which} onChange={event=>setWhich(event.target.value)}><option value="*">The whole journal</option>{filtered&&<option value="">The pages I’m looking at</option>}{books.map(book=><option key={book} value={book}>Notebook: {book}</option>)}</select></label><p className="muted">{plural(chosen.length,'page')}.</p>
    <div className="export-ways"><section><h3>A printed diary</h3><p>Your pages set like a small book, with their dates, pictures and handwriting. Print it, or save it as a PDF from the print window.</p><button type="button" className="primary" disabled={!chosen.length} onClick={()=>{close();open(which==='*'?'print-all':which?'print-book/'+encodeURIComponent(which):'print-found');}}><Printer size={15}/>Open it</button></section>
      <section><h3>Markdown</h3><p>A plain text file any app can read, with dates, headings, lists and links.{files?' Photos, sound and handwriting on '+plural(files,'page')+' are only named in it.':''}</p><button type="button" className="button" disabled={!chosen.length} onClick={()=>download([...chosen].reverse().map(entry=>pageToMarkdown(entry,zone)).join('\n---\n\n'),'journal.md','text/markdown')}>Save the file</button></section>
      <section><h3>Everything, as a backup</h3><p>Every record with its photos, files and handwriting, ready to be restored here.</p><button type="button" className="button" onClick={()=>{close();dialog('settings',{start:'data'});}}>Go to backups</button></section></div></SideSheet>;
}
function PrivacySheet({close}) {
  const {profile,saveSettings,say}=useDesk(),name=profile?.mascot||'Mochi';
  return <SideSheet file="privacy.txt" title="Privacy and lock" close={close}>
    <label className="inline"><input type="checkbox" checked={Boolean(profile?.journalLock)} onChange={event=>{if(event.target.checked)dispatchEvent(new Event('everforward-journal-keep'));saveSettings({journalLock:event.target.checked},event.target.checked?'Your journal asks for your password the next time it’s opened.':'Your journal opens without a password.');}}/>Ask for my password before the journal opens</label>
    <p className="muted">It asks once in each window. While it’s closed, journal pages, letters and reflections are also left out of search and the home page. It keeps other people who use this device from reading over your shoulder. It isn’t encryption: whoever runs the computer this workspace is stored on could still open its files.</p>
    {profile?.journalLock&&<button type="button" className="button" onClick={()=>{close();say('');dispatchEvent(new Event('everforward-journal-lock'));}}>Close it now</button>}
    <h3>Who can read it</h3><p>Only your account. Pages are never published or shared. Two things can send words to another service, and both are off until you allow them: AI conversation, if you let it read the journal in Settings, and writing out a voice note, which asks every time.</p><h3>{name}</h3><p>Here, {name} only looks at a page when you ask for help with it. What {name} may read in a conversation is chosen in Settings. You can keep a single page away in its details, or a whole notebook in Notebooks.</p><button type="button" className="primary" onClick={close}>Done</button></SideSheet>;
}
function Scrapbook({entries,open}) {
  const {zone}=useDesk(),[limit,setLimit]=useState(12),pages=entries.filter(entry=>entry.assets?.length&&!entry.data?.archived);
  return <Page file="my_scrapbook.png" icon={NotebookPen} bar={<><button type="button" className="button plain back-to" onClick={()=>open('')}><ArrowLeft size={14}/>Entries</button><h3>Scrapbook</h3></>}>{pages.length?<><div className="scrap-pages">{pages.slice(0,limit).map(entry=><article key={entry.id} className="scrap-page"><Pieces page={{...entry,data:{...entry.data,layout:'scrapbook'}}}/><h3><button type="button" className="card-title" onClick={()=>open(entry.id)}>{entry.title}</button></h3><small>{shortDate(dayOf(entry,zone))}</small>{entry.notes&&<p>{entry.notes.slice(0,160)}{entry.notes.length>160?'…':''}</p>}</article>)}</div>{pages.length>limit&&<TextButton icon={ArrowDown} onClick={()=>setLimit(limit+12)}>Show more</TextButton>}</>:<Empty>Pages with photos, tickets, scans or sound will be laid out here. Use “Add” under any page.</Empty>}</Page>;
}
/* The journal as a small book, for paper or for a PDF. */
function PrintedDiary({entries,title,open}) {
  const {zone,profile}=useDesk(),years=[...new Set(entries.map(entry=>dayOf(entry,zone).slice(0,4)))],[year,setYear]=useState(entries.length>200?years[0]:''),pages=[...entries.filter(entry=>!year||dayOf(entry,zone).startsWith(year))].reverse(),days=pages.map(entry=>dayOf(entry,zone)).filter(Boolean);
  return <Page file="printed_diary.pdf" icon={Printer} bar={<><button type="button" className="button plain back-to no-print" onClick={()=>open(entries.length===1?entries[0].id:'')}><ArrowLeft size={14}/>Back</button><h3>Printed diary</h3><span className="bar-group bar-end">{years.length>1&&<select aria-label="Year" value={year} onChange={event=>setYear(event.target.value)}><option value="">Every year</option>{years.map(item=><option key={item}>{item}</option>)}</select>}<button type="button" className="primary" onClick={()=>print()}><Printer size={15}/>Print or save as PDF</button></span></>}>
    <div className="printed-diary">{pages.length>1&&<section className="printed-cover"><h1>{title}</h1><p>{profile?.name}</p><p>{days.length>0&&[...new Set([days[0],days.at(-1)].map(day=>fullDate(localDate(day),undefined,{day:'numeric',month:'long',year:'numeric'})))].join(' to ')}</p></section>}
      {pages.map(entry=><article key={entry.id} className="printed-page"><header><time>{fullDate(localDate(dayOf(entry,zone)),undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'})}</time>{ownTitle(entry)&&<h2>{ownTitle(entry)}</h2>}</header>{entry.data?.html?<RichView html={entry.data.html}/>:<div className="rich-view">{entry.notes.split('\n').map((line,index)=><p key={index}>{line}</p>)}</div>}<InkView ink={entry.data?.ink}/><Pieces page={entry}/>{entry.tags?.length>0&&<footer>{entry.tags.map(tag=>'#'+tag).join(' ')}</footer>}</article>)}</div></Page>;
}
export function Notebook() {
  const {records,today,zone,profile,scope,save}=useDesk(),phone=usePhone(),moods=useMoods();
  const entries=useMemo(()=>records.filter(entry=>entry.kind==='journal').sort(byNewest(zone)),[records,zone]);
  const [find,setFind]=useState(nothing),found=useFound(entries,find,moods,zone),[panel,show]=useState('');
  const shown=useRef(spot()),all=useRef(entries),turns=useRef(0);all.current=entries;
  // What the address asks for: one page, a clean one, or the one that makes most sense today.
  function wanted(part){
    const leaf=++turns.current;
    if(part==='scrapbook'||part.startsWith('print-'))return {leaf,view:part};
    if(part.startsWith('draft-'))return {leaf,id:'',slot:part.slice(6)};
    if(/^new(-|$)/.test(part)){
      const day=/^new-\d{4}-\d{2}-\d{2}$/.test(part)?part.slice(4):today,start={date:day,...startWith},slot='new-'+freshId();startWith=null;
      // The address names this very page from now on, so loading it again finds the same words.
      shown.current='draft-'+slot;history.replaceState(history.state,'','#journal/entries/draft-'+slot);
      return {leaf,id:'',slot,start};
    }
    if(part)return {leaf,id:part};
    if(phone)return {leaf,list:true};
    const last=left.scope===scope&&all.current.find(entry=>entry.id===left.id),mine=last||all.current.find(entry=>dayOf(entry,zone)===today&&!entry.data?.archived);
    return mine?{leaf,id:mine.id}:{leaf,id:'',slot:'new-'+freshId(),start:{date:today}};
  }
  const [at,setAt]=useState(()=>wanted(shown.current)),now=useRef();now.current=()=>setAt(wanted(shown.current));
  useEffect(()=>{const look=()=>{if(!/^#journal\/entries(\/|$)/.test(location.hash))return;const part=spot();if(part===shown.current)return;shown.current=part;now.current();};addEventListener('hashchange',look);return()=>removeEventListener('hashchange',look);},[]);
  // A workspace that has just opened, or a phone turned into something wider, looks again.
  const first=useRef(true);useEffect(()=>{if(first.current){first.current=false;return;}now.current();},[scope,phone]);
  const go=id=>{location.hash='journal/entries'+(id?'/'+id:'');};
  const begin=format=>{startWith=format?{data:{format}}:null;const book=find.book&&find.book!=='-'?find.book:'';if(book)startWith={data:{...startWith?.data,notebook:book}};go('new');};
  const current=entries.find(entry=>entry.id===at.id),order=found.includes(current)?found:entries,place=order.indexOf(current);
  useEffect(()=>{if(current){left.scope=scope;left.id=current.id;}},[current?.id,scope]);
  // Pages that were left behind are listed until they are saved, and sent as soon as there is a connection.
  const mine=at.slot&&slotOf(scope,at.slot),[tick,setTick]=useState(0),waiting=useMemo(()=>draftsIn(scope).filter(item=>item.id.startsWith('new-')&&item.slot!==mine&&worth(item.draft)),[scope,mine,tick,records]);
  useEffect(()=>{if(!profile)return;let busy=false;const run=async()=>{if(busy||!navigator.onLine)return;busy=true;const sent=await sendWaiting({scope,records:all.current,save,today,except:mine});busy=false;if(sent)setTick(value=>value+1);};const soon=setTimeout(run,1500);addEventListener('online',run);return()=>{clearTimeout(soon);removeEventListener('online',run);};},[scope,mine,Boolean(profile)]);
  const sheets=<>{panel==='books'&&<Notebooks entries={entries} close={()=>show('')}/>}{panel==='export'&&<ExportSheet {...{entries,found,find}} open={go} close={()=>show('')}/>}{panel==='privacy'&&<PrivacySheet close={()=>show('')}/>}</>;
  if(at.view==='scrapbook')return <Scrapbook entries={entries} open={go}/>;
  if(at.view){
    const which=at.view.slice(6),book=which.startsWith('book/')&&decodeURIComponent(which.slice(5)),list=which==='all'?entries:book?entries.filter(entry=>entry.data?.notebook===book):which==='found'?found:entries.filter(entry=>entry.id===which);
    return <PrintedDiary key={at.view} entries={list} title={book||'My journal'} open={go}/>;
  }
  const missing=at.id&&!current,page=!at.list&&(missing?<div className="note-page no-page"><Empty>{profile?'This page isn’t in your journal any more.':'Opening your journal…'}</Empty><button type="button" className="primary" onClick={()=>begin()}>Write a new one</button></div>:
    <DiaryPage key={at.leaf} entry={current} start={at.start} slot={at.slot} older={order[place+1]} newer={place>0?order[place-1]:null} turn={entry=>go(entry.id)} back={phone?()=>go(''):undefined} onKept={saved=>{if(turns.current!==at.leaf)return;shown.current=saved.id;if(/^#journal\/entries(\/|$)/.test(location.hash))history.replaceState(history.state,'','#journal/entries/'+saved.id);setAt(now=>now.leaf===at.leaf?{...now,id:saved.id}:now);}} onGone={()=>{left.id='';go(phone?'':'new');}}/>);
  return <><Page fill file="my_journal.txt" icon={NotebookPen} className={'journal-page'+(at.list?' listing':' writing')}><div className="journal-spread">{(!phone||at.list)&&<Contents {...{entries,found,find,setFind,begin,waiting,show}} here={at.id} open={go}/>}{page}</div></Page>{sheets}</>;
}
