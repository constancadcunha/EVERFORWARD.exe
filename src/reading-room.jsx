import React,{ useEffect,useMemo,useState } from 'react';
import { LiquidHeart } from './motion';
import { ExternalLink,Heart,Pencil,Plus,Timer } from './glyphs.js';
import { plural,shortDate } from './model';
import { TextButton,pinnedFirst } from './components';
import { useDesk } from './desk';
import { Attachments,FilePicker,useFileTypes } from './fields';
import { CoverShelf,Jacket,Pager,Scene,Shelved,ShelfNote,Stage,pause } from './scene';
import { Rate } from './cinema';

const shelves=['shelf1','shelf2','shelf3','shelf4'],per=25;
const states=['To read','Reading','Read','Paused','Did not finish'];
// Moving the bookmark also writes a reading session, and finishing the last page finishes the book.
export async function turnTo(book,to,save,today) {
  const from=book.data?.page||0;
  if(!to)return null;
  if(to>from)await save({kind:'readingSession',title:book.title,date:today,data:{book:book.id,fromPage:from,toPage:to}},true,true);
  return save({...book,state:book.state==='Read'?'Read':'Reading',data:{...book.data,page:to,started:book.data?.started||today},...(book.data?.pages&&to>=book.data.pages?{state:'Read',done:true,date:book.date||today}:{})},true);
}
function BookStage({book,close}) {
  const {profile,records,today,edit,save,open}=useDesk();
  const [step,setStep]=useState('shut');
  const [page,setPage]=useState('');
  const [notes,setNotes]=useState(book.notes||'');
  const types=useFileTypes(book.assets||[]);
  const ebooks=(book.assets||[]).filter(id=>types[id]&&!types[id].startsWith('image/'));
  useEffect(()=>{let live=true;(async()=>{setStep('shut');await pause(750,profile);if(live)setStep('open');})();return()=>{live=false;};},[book.id]);
  const linked=kind=>records.filter(entry=>entry.kind===kind&&entry.data?.book===book.id);
  const passages=linked('passage'),sessions=linked('readingSession'),pages=book.data?.pages,at_=book.data?.page||0;
  const state=next=>save({...book,state:next,done:next==='Read',...(next==='Read'?{date:book.date||today}:{}),data:{...book.data,...(next==='Reading'&&!book.data?.started?{started:today}:{}),...(next==='Read'&&pages?{page:pages}:{})}},true);
  return <Stage label={book.title+', open'} close={close} className="book-stage"><div className="open-book" data-step={step}><img className="open-book-art" src="/rooms/book.png" alt=""/>
    <div className="book-front" aria-hidden="true"><Jacket entry={book}/></div>
    <div className="book-page left form"><div className="book-title"><Jacket entry={book}/><div><h2>{book.title}</h2><p>{book.creator}</p><small>{[book.category,pages&&pages+' pages',book.data?.format].filter(Boolean).join(' · ')}</small><Rate label="Your rating" value={book.rating} onChange={rating=>save({...book,rating},true,true)}/></div></div>
      {book.data?.summary&&<p>{book.data.summary}</p>}
      <label>My notes<textarea rows={4} maxLength={20000} value={notes} onChange={event=>setNotes(event.target.value)}/></label>{notes!==(book.notes||'')&&<button className="button" onClick={()=>save({...book,notes},true)}>Save my notes</button>}
      {passages.length>0&&<><h3>Lines I kept</h3>{passages.slice(0,4).map(entry=><button className="quote-button" key={entry.id} onClick={()=>edit('passage',entry)}><blockquote>{(entry.notes||entry.title).slice(0,220)}</blockquote><small>{entry.data?.page&&'p. '+entry.data.page}</small></button>)}</>}<TextButton icon={Plus} onClick={()=>edit('passage',null,{data:{book:book.id}})}>Keep a passage</TextButton></div>
    <div className="book-page right form"><div className="ribbon-row"><label>Shelf<select value={book.state||'To read'} onChange={event=>state(event.target.value)}>{states.map(name=><option key={name}>{name}</option>)}</select></label><button className="square" aria-label={book.favorite?'Remove from favorites':'Add to favorites'} aria-pressed={Boolean(book.favorite)} onClick={()=>save({...book,favorite:!book.favorite},true)}><LiquidHeart on={book.favorite}/></button></div>
      <h3>{pages?`Page ${at_} of ${pages}`:at_?'Page '+at_:'Not started'}</h3>{!!pages&&<progress aria-label="Reading progress" value={Math.min(at_,pages)} max={pages}/>}
      <form className="form-inline" onSubmit={async event=>{event.preventDefault();if(await turnTo(book,Number(page),save,today))setPage('');}}><input type="number" min="1" max={pages||undefined} aria-label="Page I’m on" placeholder="I’m on page" value={page} onChange={event=>setPage(event.target.value)}/><button className="button" disabled={!page}>Move the ribbon</button></form>
      {!pages&&<small className="muted">Add the page count to see how far along you are.</small>}
      <p className="muted">{[book.data?.started&&'Started '+shortDate(book.data.started),book.done&&book.date&&'finished '+shortDate(book.date),sessions.length&&plural(sessions.length,'reading session')].filter(Boolean).join(' · ')}</p>
      <div className="action-list"><TextButton icon={Timer} onClick={()=>open('focus',{seed:{choice:'Reading '+book.title}})}>Read for a while</TextButton><TextButton icon={Plus} onClick={()=>edit('readingSession',null,{title:book.title,date:today,data:{book:book.id,fromPage:at_||undefined}})}>Log a session</TextButton></div>
      <h3>Read it here</h3>{book.url&&<a className="button" href={book.url} target="_blank" rel="noreferrer">Open its link<ExternalLink size={14}/></a>}{ebooks.length>0&&<Attachments ids={ebooks}/>}{!book.url&&!ebooks.length&&<small className="muted">Attach an e-book you own, or link to where you read it.</small>}<FilePicker label="Attach my e-book" accept=".pdf,.epub,.txt,audio/*" onAdd={id=>save({...book,assets:[...book.assets||[],id]},true,true)}/>
      <button className="button" onClick={()=>edit('book',book)}><Pencil size={14}/>Edit everything</button></div>
  </div></Stage>;
}
export function ReadingRoom({lookup,onList}) {
  const {records,today,edit}=useDesk();
  const [picked,setPicked]=useState('');
  const [shelf,setShelf]=useState('');
  const [page,setPage]=useState(0);
  const books=records.filter(entry=>entry.kind==='book');
  const unique=pick=>[...new Set(books.flatMap(pick).filter(Boolean))].sort();
  const groups=[['','Everything'],...states.map(name=>['s:'+name,{Reading:'Currently reading','To read':'Want to read',Read:'Finished'}[name]||name]),['favorites','Favorites'],...unique(entry=>[entry.data?.collection,...entry.tags||[]]).map(name=>['c:'+name,name]),...unique(entry=>[entry.category]).map(name=>['g:'+name,'Genre: '+name]),...unique(entry=>entry.done?[entry.date?.slice(0,4)]:[]).reverse().map(year=>['y:'+year,'Read in '+year])];
  const list=useMemo(()=>{const [type,name]=[shelf.slice(0,2),shelf.slice(2)];const test=shelf==='favorites'?entry=>entry.favorite||entry.pinned:{'s:':entry=>(entry.state||'To read')===name,'c:':entry=>entry.data?.collection===name||entry.tags?.includes(name),'g:':entry=>entry.category===name,'y:':entry=>entry.done&&entry.date?.startsWith(name)}[type]||(()=>true);
    return pinnedFirst(books.filter(test).sort((a,b)=>(a.creator||'').localeCompare(b.creator||'')||a.title.localeCompare(b.title)));},[records,shelf]);
  const room=per*4,pages=Math.max(1,Math.ceil(list.length/room)),current=Math.min(page,pages-1);
  const book=books.find(entry=>entry.id===picked),reading=books.filter(entry=>entry.state==='Reading'),wanted=books.filter(entry=>(entry.state||'To read')==='To read'),read=books.filter(entry=>entry.done&&entry.date?.startsWith(today.slice(0,4)));
  const go=id=>{setShelf(id);setPage(0);};
  const emptyShelf=<ShelfNote x={166} y={104} action={books.length?'Add a book':'Add your first book'} onClick={()=>edit('book')}>{books.length?'Nothing on this shelf yet.':'Every library starts with one book. Which is yours?'}</ShelfNote>;
  return <><Scene room="library" label="Library room" stage={book&&<BookStage key={book.id} book={book} close={()=>setPicked('')}/>}
    shelf={<CoverShelf label="Books on this shelf" kind="book" items={list.slice(current*room,(current+1)*room)} onPick={entry=>setPicked(entry.id)} note={entry=>entry.state||'To read'}>{emptyShelf}</CoverShelf>}
    below={<div className="scene-tools"><label>Shelf<select value={shelf} onChange={event=>go(event.target.value)}>{groups.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><Pager page={current} pages={pages} setPage={setPage} label="Shelves"/><button className="primary" onClick={()=>edit('book',null,{date:'',state:'To read'})}><Plus size={15}/>Book</button></div>}
    spots={[{place:'chair',name:'Reading chair',detail:reading[0]?'Continue '+reading[0].title:'Nothing open right now',act:()=>reading[0]?setPicked(reading[0].id):go('s:To read')},{place:'table',name:'Passages and goals',detail:plural(records.filter(entry=>entry.kind==='passage').length,'passage'),act:onList},{place:'stack',name:'Want to read',detail:plural(wanted.length,'book'),act:()=>go('s:To read')},{place:'globe',name:'Finished this year',detail:plural(read.length,'book'),act:()=>go('y:'+today.slice(0,4))}]}>
      <Shelved room="library" boxes={shelves} per={per} items={list.slice(current*room,(current+1)*room)} kind="book" onPick={entry=>setPicked(entry.id)} note={entry=>entry.state||'To read'}/>
      {!list.length&&emptyShelf}
    </Scene>{!books.length&&lookup}</>;
}
