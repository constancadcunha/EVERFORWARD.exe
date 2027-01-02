import React,{ useRef,useState } from 'react';
import { BookOpen,Film,Heart,Lightbulb,Link2,Music,Plus,Search,Star,Tv,Trophy } from './glyphs.js';
import { api,downloadTable,fileUrl,kinds,plural,shortDate } from './model';
import { Actions,Empty,Fold,Photo,RecordList,Stars,Tabs,TextButton,Waiting,Window,pinnedFirst,useTab } from './components';
import { Extras,Name,Pile,Slip } from './slips';
import { useDesk } from './desk';
import { addDays } from './dates';
import { bucketsFor,mediaGoalProgress,series } from './engine';
import { cultureTypes,favoriteTopics } from './catalogue';
import { BarList,Meter,TimeChart } from './charts';
import { Failure } from './forms';
import { Friend,Pixel } from './pixels';
import { Scene,ViewSwitch,at,useView } from './scene';
import { useDecor } from './decorate';
import { RecordRoom } from './record-room';
import { CinemaRoom,nextEpisode } from './cinema';
import { ReadingRoom,turnTo } from './reading-room';

const of=(records,kind)=>records.filter(entry=>entry.kind===kind);
const hue=text=>[...text].reduce((sum,letter)=>(sum*31+letter.charCodeAt(0))%360,7);
const covers=['#436f8e','#955141','#4f6e49','#7a573e','#6b5987','#34495a','#86602b'];
function Cover({entry,onClick,wide}) {
  const id=entry.assets?.[0];
  return <button className={'cover'+(wide?' square-cover':'')} onClick={onClick} title={entry.title}>{id?<img src={fileUrl(id)} alt="" loading="lazy"/>:<span className="plain-cover" style={{background:covers[hue(entry.title)%covers.length]}}><strong>{entry.title}</strong><small>{entry.creator}</small></span>}<span className="cover-title">{entry.title}</span>{!!entry.rating&&<Stars value={entry.rating}/>}</button>;
}
// Looks a title up in an open catalog. The search text is the only thing sent, and nothing is saved until you do.
function Lookup({kind}) {
  const {edit}=useDesk();
  const [query,setQuery]=useState('');
  const [found,setFound]=useState(null);
  const [busy,setBusy]=useState('');
  const [error,setError]=useState('');
  const states={book:'To read',movie:'Watchlist',series:'Watchlist'};
  return <><form className="form-inline" onSubmit={async event=>{event.preventDefault();setBusy('search');setError('');try{setFound(await api('lookup?'+new URLSearchParams({kind,q:query})));}catch(failure){setFound(null);setError(failure.message);}finally{setBusy('');}}}><input required maxLength={200} aria-label={'Find a '+kinds[kind][0].toLowerCase()} placeholder={'Find a '+kinds[kind][0].toLowerCase()+' by title'} value={query} onChange={event=>setQuery(event.target.value)}/><button className="button" disabled={Boolean(busy)}><Search size={14}/>{busy==='search'?'Looking…':'Look up'}</button></form><Failure text={error}/>
    {found&&<div className="lookup-results">{found.results.map((item,index)=><button key={index} className="button" disabled={Boolean(busy)} onClick={async()=>{
      setBusy('cover');let assets=[];
      if(item.cover)try{assets=[(await api('lookup/cover','POST',{url:item.cover,name:item.title.slice(0,150)})).id];}catch{/* The record is still useful without a cover. */}
      setBusy('');setFound(null);setQuery('');
      edit(kind,null,{title:item.title,creator:item.creator||'',category:item.category||'',url:item.url||'',date:'',assets,state:states[kind]||'',data:kind==='book'?{pages:item.pages||undefined,isbn:item.isbn||undefined}:{year:item.year||undefined,...(kind==='album'?{}:{synopsis:item.synopsis||undefined,cast:item.cast?.length?item.cast:undefined,minutes:item.minutes||undefined})}});
    }}><strong>{item.title}</strong><small>{[item.creator,item.year].filter(Boolean).join(' · ')}</small></button>)}{!found.results.length&&<Empty>No match. You can add it yourself.</Empty>}<small className="muted">From {found.source}</small></div>}</>;
}
function Goals({measures}) {
  const {records,today,edit}=useDesk();
  const goals=of(records,'mediaGoal').filter(entry=>measures.includes(entry.data?.measure||'Books'));
  return <>{goals.map(goal=>{const state=mediaGoalProgress(goal,records);return <button className="meter-button" key={goal.id} onClick={()=>edit('mediaGoal',goal)}><Meter label={goal.title} value={state.value} max={state.target||1} text={state.value+' of '+state.target}/></button>;})}<TextButton icon={Plus} onClick={()=>edit('mediaGoal',null,{title:(measures[0]==='Books'?'Books':'Films')+' in '+today.slice(0,4),data:{measure:measures[0],year:Number(today.slice(0,4))}})}>Set a goal</TextButton></>;
}
function Shelf({kind,states}) {
  const {records,edit,open}=useDesk();
  const [filter,setFilter]=useState('');
  const [find,setFind]=useState('');
  const [genre,setGenre]=useState('');
  const all=of(records,kind);
  const genres=[...new Set(all.map(entry=>entry.category).filter(Boolean))].sort();
  const collections=[...new Set(all.flatMap(entry=>[entry.data?.collection,...entry.tags||[]]).filter(Boolean))].sort();
  const [collection,setCollection]=useState('');
  const [view,setView]=useState('covers');
  const list=all.filter(entry=>(!filter||entry.state===filter)&&(!genre||entry.category===genre)&&(!collection||entry.data?.collection===collection||entry.tags?.includes(collection))&&(!find.trim()||(entry.title+' '+entry.creator).toLowerCase().includes(find.trim().toLowerCase())));
  const groups=states.map(state=>[state,pinnedFirst(list.filter(entry=>(entry.state||states[0])===state))]).filter(([,items])=>items.length);
  return <><div className="toolbar-fields"><label>Shelf<select value={filter} onChange={event=>setFilter(event.target.value)}><option value="">All</option>{states.map(state=><option key={state}>{state}</option>)}</select></label>{!!genres.length&&<label>Genre<select value={genre} onChange={event=>setGenre(event.target.value)}><option value="">All</option>{genres.map(name=><option key={name}>{name}</option>)}</select></label>}{!!collections.length&&<label>Collection<select value={collection} onChange={event=>setCollection(event.target.value)}><option value="">All</option>{collections.map(name=><option key={name}>{name}</option>)}</select></label>}{all.length>8&&<label>Find<input value={find} onChange={event=>setFind(event.target.value)}/></label>}{!!all.length&&<label>Show as<select value={view} onChange={event=>setView(event.target.value)}><option value="covers">Covers</option><option value="list">List</option></select></label>}<Actions name={{book:'Book',movie:'Film',series:'Series'}[kind]+' shelf tools'}>{!!list.length&&<button className="button" onClick={()=>open('share',{title:{book:'My reading list',movie:'Films I’d recommend',series:'Series I’d recommend'}[kind],items:list})}><Link2 size={14}/>Share a list</button>}<button className="button" disabled={!all.length} onClick={()=>downloadTable(all.map(({title,creator,category,state,rating,date,notes,url})=>({title,creator,category,state,rating:rating||'',date,notes,url})),kind+'s.csv')}>Download as CSV</button></Actions></div><Fold label={'Find a '+{book:'book',movie:'film',series:'series'}[kind]+' to add'} open={!all.length}><Lookup kind={kind}/><TextButton icon={Plus} onClick={()=>edit(kind,null,{date:'',state:states[0]})}>Write it in yourself</TextButton></Fold>
    {groups.map(([state,items])=><section key={state}><h3 className="shelf-name">{state} · {items.length}</h3>{view==='list'?items.slice(0,300).map(entry=><button className="agenda-event" key={entry.id} onClick={()=>edit(kind,entry)}><span>{entry.title}{entry.creator?' · '+entry.creator:''}</span><small>{[entry.rating?entry.rating+' of 5':'',shortDate(entry.date)].filter(Boolean).join(' · ')}</small></button>):<div className="shelf">{items.slice(0,120).map(entry=><Cover key={entry.id} entry={entry} onClick={()=>edit(kind,entry)}/>)}</div>}</section>)}{!list.length&&<Empty>There’s room on this shelf for your first entry.</Empty>}</>;
}
function Books() {
  const {records,today,edit,save}=useDesk();
  const [page,setPage]=useState({});
  const books=of(records,'book'),reading=books.filter(entry=>entry.state==='Reading'),sessions=of(records,'readingSession');
  const read=books.filter(entry=>entry.done),buckets=bucketsFor(addDays(today,-364),today);
  const pagesRead=entry=>Math.max(0,(entry.data?.toPage||0)-(entry.data?.fromPage||0));
  return <><Window title="the_library.catalogue" icon={BookOpen} collapsible={false}><div className="window-body">{reading.length>0&&<section><h3 className="shelf-name">On the nightstand</h3>{reading.map(book=><div className="reading-now" key={book.id}><Photo entry={book}/><div><button className="card-title" onClick={()=>edit('book',book)}>{book.title}</button>{!!book.data?.pages&&<Meter label={(book.data.page||0)+' of '+book.data.pages+' pages'} value={book.data.page||0} max={book.data.pages} text={Math.round((book.data.page||0)/book.data.pages*100)+'%'}/>}
      <form className="form-inline" onSubmit={async event=>{event.preventDefault();if(await turnTo(book,Number(page[book.id]),save,today))setPage({...page,[book.id]:''});}}><input type="number" min="1" max={book.data?.pages||undefined} aria-label={'Page reached in '+book.title} placeholder="I’m on page" value={page[book.id]||''} onChange={event=>setPage({...page,[book.id]:event.target.value})}/><button className="button">Update</button></form>
      <div className="action-list"><TextButton onClick={()=>edit('readingSession',null,{title:book.title,date:today,data:{book:book.id,fromPage:book.data?.page}})}>Log a session</TextButton><TextButton onClick={()=>edit('passage',null,{data:{book:book.id}})}>Keep a passage</TextButton><TextButton onClick={()=>save({...book,state:'Read',done:true,date:today,data:{...book.data,page:book.data?.pages||book.data?.page}},true)}>I finished it</TextButton></div></div></div>)}</section>}
    <Shelf kind="book" states={['To read','Reading','Read','Paused','Did not finish']}/></div></Window>
  <div className="two-windows"><Window title="reading_goals.dat" icon={Trophy} fold="Goals and pace"><div className="window-body"><h3>Goals and pace</h3><Goals measures={['Books','Pages']}/><p>{plural(read.filter(entry=>entry.date?.startsWith(today.slice(0,4))).length,'book')} finished this year{sessions.length?', '+sessions.filter(entry=>entry.date.startsWith(today.slice(0,4))).reduce((sum,entry)=>sum+pagesRead(entry),0)+' pages logged':''}.</p><TimeChart title="Books finished" note="Last twelve months" labels={buckets.map(item=>item.label)} series={[{name:'Books',values:series(read.filter(entry=>entry.date),buckets)}]}/><BarList title="Genres you finish" items={counts(read.map(entry=>entry.category))} limit={6}/></div></Window>
    <Window title="passages.txt" icon={BookOpen} fold="Kept passages"><div className="window-body"><div className="widget-heading"><h3>Kept passages</h3><TextButton icon={Plus} onClick={()=>edit('passage')}>Add a passage</TextButton></div>{of(records,'passage').slice(0,12).map(entry=><button className="quote-button" key={entry.id} onClick={()=>edit('passage',entry)}><blockquote>{entry.notes||entry.title}</blockquote><small>{[books.find(book=>book.id===entry.data?.book)?.title,entry.data?.page&&'p. '+entry.data.page].filter(Boolean).join(' · ')}</small></button>)}{!of(records,'passage').length&&<Empty>Sentences you’d like to find again.</Empty>}</div></Window></div></>;
}
const counts=values=>[...new Set(values.filter(Boolean))].map(name=>({name,value:values.filter(value=>value===name).length})).sort((a,b)=>b.value-a.value);
function Screen() {
  const {records,today,edit,save}=useDesk();
  const films=of(records,'movie'),shows=of(records,'series'),watched=films.filter(entry=>entry.done);
  const next=show=>save(nextEpisode(show,today),true);
  return <><Window title="cinema.reel" icon={Film} collapsible={false}><div className="window-body"><Shelf kind="movie" states={['Watchlist','Watching','Watched']}/></div></Window>
    <Window title="television.guide" icon={Tv} fold="Television"><div className="window-body">{shows.filter(entry=>entry.state==='Watching').map(show=><div className="reading-now" key={show.id}><Photo entry={show}/><div><button className="card-title" onClick={()=>edit('series',show)}>{show.title}</button><small>Season {show.data?.season||1}, episode {show.data?.episode||0} · {plural(show.data?.watched?.length||0,'episode')} logged</small><div className="action-list"><TextButton onClick={()=>next(show)}>Watched the next episode</TextButton><TextButton onClick={()=>save({...show,data:{...show.data,season:(show.data?.season||1)+1,episode:0}},true)}>Start next season</TextButton></div></div></div>)}<Shelf kind="series" states={['Watchlist','Watching','Finished','Paused','Did not finish']}/></div></Window>
    <div className="two-windows"><Window title="film_goals.dat" icon={Trophy} fold="Goals and tastes"><div className="window-body"><Goals measures={['Movies','Episodes']}/><BarList title="Directors you return to" items={counts(watched.map(entry=>entry.creator)).filter(item=>item.value>1)} limit={6}/><BarList title="Genres" items={counts(watched.map(entry=>entry.category))} limit={6}/>{!watched.length&&<Empty>Watched films will show patterns here.</Empty>}</div></Window>
      <Window title="film_diary.txt" icon={Film} fold="Film diary"><div className="window-body"><h3>Diary</h3>{watched.flatMap(film=>[{film,when:film.date},...(film.data?.rewatches||[]).map(item=>({film,when:item.when,again:true}))]).filter(item=>item.when).sort((a,b)=>b.when.localeCompare(a.when)).slice(0,20).map((item,index)=><button className="agenda-event" key={index} onClick={()=>edit('movie',item.film)}><span>{item.film.title}{item.again?' · again':''}</span><small>{shortDate(item.when)}</small></button>)}{!watched.some(entry=>entry.date)&&<Empty>Films with a watch date appear here.</Empty>}</div></Window></div></>;
}
function MusicRoom() {
  const {records,today,edit}=useDesk();
  const [style,setStyle]=useState('cassette');
  const [index,setIndex]=useState(0);
  const playable=records.filter(entry=>['playlist','song','album'].includes(entry.kind));
  const obsessions=records.filter(entry=>['song','album'].includes(entry.kind)&&entry.data?.obsession);
  const deck=[...obsessions,...playable.filter(entry=>!obsessions.includes(entry))];
  const current=deck[index%Math.max(1,deck.length)];
  return <><Window title="now_playing.exe" icon={Music} collapsible={false}><div className="window-body"><div className="widget-heading"><h3>Listening corner</h3><Tabs items={{cassette:'Cassette',cd:'CD player'}} value={style} onChange={setStyle} label="Player"/></div>
    <div className={'retro-player '+style}><div className="player-art" aria-hidden="true"><img className="player-body" src={`/rooms/${style==='cassette'?'walkman':'discman'}.png`} alt=""/>{style==='cd'&&current?.assets?.[0]&&<img className="disc-label" src={fileUrl(current.assets[0])} alt=""/>}</div><div className="player-display"><strong>{current?.title||'No tape inside'}</strong><small>{current?.creator||(current?kinds[current.kind][0]:'Add a playlist, song or album')}</small></div>
      <div className="player-keys"><button className="square" aria-label="Previous" disabled={deck.length<2} onClick={()=>setIndex((index+deck.length-1)%deck.length)}>⏮</button>{current?.url?<a className="primary" href={current.url} target="_blank" rel="noreferrer">▶ Play in its app</a>:<button className="primary" onClick={()=>current?edit(current.kind,current):edit('playlist')}>{current?'Add a link':'Add music'}</button>}<button className="square" aria-label="Next" disabled={deck.length<2} onClick={()=>setIndex((index+1)%deck.length)}>⏭</button></div></div>
    <p className="muted">Links open the music in the service you already use. Nothing is streamed from here.</p>
    <div className="action-list">{['playlist','song','artist','concert'].map(kind=><TextButton key={kind} icon={Plus} onClick={()=>edit(kind)}>{kinds[kind][0]}</TextButton>)}</div></div></Window>
    <Window title="albums.crate" icon={Music} fold="Albums"><div className="window-body"><Lookup kind="album"/><div className="shelf">{of(records,'album').map(entry=><Cover key={entry.id} entry={entry} wide onClick={()=>edit('album',entry)}/>)}</div>{!of(records,'album').length&&<Empty>Albums you love, with what you thought of them.</Empty>}</div></Window>
    <div className="two-windows"><Window title="songs_and_artists.txt" icon={Music} fold="Songs, artists and playlists"><div className="window-body"><RecordList entries={records.filter(entry=>['song','artist','playlist'].includes(entry.kind))} limit={15} empty="Songs, artists and playlists."/></div></Window><Window title="concerts.tickets" icon={Star} fold="Concerts"><div className="window-body">{of(records,'concert').sort((a,b)=>(b.date||'').localeCompare(a.date||'')).map(entry=><button className="ticket-stub" key={entry.id} onClick={()=>edit('concert',entry)}><strong>{entry.creator||entry.title}</strong><small>{[entry.data?.venue,shortDate(entry.date),entry.date>today?'Coming up':''].filter(Boolean).join(' · ')}</small></button>)}{!of(records,'concert').length&&<Empty>Keep the ticket stub here.</Empty>}</div></Window></div></>;
}
function Ideas() {
  const {records,today,edit}=useDesk();
  const [type,setType]=useState('');
  const list=records.filter(entry=>entry.kind==='culture'&&(!type||entry.data?.type===type)||entry.kind==='media'&&!type);
  return <Window title="commonplace_book.txt" icon={Lightbulb} collapsible={false}><div className="window-body"><div className="toolbar-fields"><label>Collection<select value={type} onChange={event=>setType(event.target.value)}><option value="">Everything</option>{cultureTypes.map(name=><option key={name}>{name}</option>)}</select></label><button className="primary" onClick={()=>edit('culture',null,{date:today,data:{type:type||undefined}})}><Plus size={15}/>Add</button></div><p className="muted">Essays, podcasts, exhibitions, philosophy, and thoughts worth keeping.</p><Pile entries={list} as="commonplace">{entry=><Slip key={entry.id} entry={entry} as="commonplace"><small className="slip-label">{entry.data?.type||entry.category||'Kept'}</small>{entry.data?.idea&&<blockquote>{entry.data.idea.length>400?entry.data.idea.slice(0,400)+'…':entry.data.idea}</blockquote>}<Name entry={entry}/><small>{[entry.creator,entry.data?.source,entry.state].filter(Boolean).join(' · ')}</small>{!!entry.rating&&<Stars value={entry.rating}/>}<Extras entry={entry}/></Slip>}</Pile>{!list.length&&<Waiting as="cards">Start with something you can’t stop thinking about.</Waiting>}</div></Window>;
}
const hobbyParts=['Activity','Project','Resource','Photograph','Note','Progress'];
function Hobbies({start=''}) {
  const {records,today,edit,open}=useDesk();
  const [chosen,setChosen]=useState(start);
  const hobbies=of(records,'hobby');
  const hobby=hobbies.find(entry=>entry.id===chosen)||hobbies[0];
  const entries=hobby?of(records,'hobbyEntry').filter(entry=>entry.data?.hobby===hobby.id).sort((a,b)=>(b.date||'').localeCompare(a.date||'')):[];
  const minutes=entries.reduce((sum,entry)=>sum+(entry.data?.minutes||0),0);
  const addPart=type=><TextButton key={type} icon={Plus} onClick={()=>edit('hobbyEntry',null,{date:today,title:type==='Activity'?hobby.title:'',data:{hobby:hobby.id,type}})}>{type}</TextButton>;
  return <Window title="hobbies.folder" icon={Heart} collapsible={false}><div className="window-body">    {!hobbies.length&&<Empty>Things you do because you like them. No goals required.</Empty>}
    {hobby&&<><Tabs items={hobbies.map(entry=>[entry.id,entry.title])} value={hobby.id} onChange={setChosen} label="Hobbies"/><div className="hobby-room"><div className="reading-now"><Photo entry={hobby}/><div><h3>{hobby.title}</h3>{(hobby.data?.why||hobby.notes)&&<p>{hobby.data?.why||hobby.notes}</p>}{hobby.data?.goal&&<p className="muted">Hoping to: {hobby.data.goal}</p>}<small>{plural(entries.filter(entry=>entry.data?.type==='Activity'||!entry.data?.type).length,'session')}{minutes?' · '+Math.round(minutes/6)/10+' hours':''}{entries[0]?.date?' · last on '+shortDate(entries[0].date):''}</small></div></div>
      <div className="action-list">{hobbyParts.slice(0,2).map(addPart)}<TextButton onClick={()=>open('focus',{seed:{choice:hobby.title}})}>Make time for it</TextButton><Actions name="More for this hobby">{hobbyParts.slice(2).map(addPart)}<TextButton onClick={()=>edit('hobby',hobby)}>Edit hobby</TextButton></Actions></div>
      {hobby.data?.resources&&<details><summary>Resources</summary><p style={{whiteSpace:'pre-wrap'}}>{hobby.data.resources}</p></details>}
      <div className="memory-grid">{entries.filter(entry=>entry.assets?.length).slice(0,12).map(entry=><button className="memory-card" key={entry.id} onClick={()=>edit('hobbyEntry',entry)}><Photo entry={entry}/><strong>{entry.title}</strong></button>)}</div>{['Project','Resource','Progress'].map(type=>{const list=entries.filter(entry=>entry.data?.type===type);return !!list.length&&<Fold key={type} label={{Project:'Projects',Resource:'Inspiration and resources',Progress:'Progress'}[type]} note={list.length}><RecordList entries={list} limit={10}/></Fold>;})}<Fold label="Everything you’ve kept" note={entries.length||''} open={entries.length<6}><RecordList entries={entries} limit={20} empty="Your history with this hobby will grow here."/></Fold></div></>}
  </div></Window>;
}
// Each hobby gets the object that suits it best. The rest take whichever is still free.
const corners=[['camera',/photo|camera|film/i],['easel',/paint|draw|art|sketch|illustrat|design|collage|ceramic|pottery/i],['guitar',/guitar|music|sing|piano|violin|bass|drum|ukulele/i],['sewing',/sew|fashion|cloth|embroider/i],['yarn',/knit|crochet|yarn|weav/i],['game',/game|chess|gaming|puzzle/i],['books',/read|writ|book|language|poet/i],['tools',/./]];
const suited=hobbies=>{const free=[...corners],placed=[];for(const hobby of hobbies){let index=free.findIndex(([name,test])=>name!=='tools'&&test.test(hobby.title));if(index<0)index=placed.length+1>=corners.length?-1:free.findIndex(([name])=>name!=='tools');if(index<0)continue;placed.push([hobby,free[index][0]]);free.splice(index,1);}return placed;};
function HobbyRoom() {
  const {records,edit}=useDesk();
  const [chosen,setChosen]=useState('');
  const box=useRef();
  const hobbies=of(records,'hobby'),entries=of(records,'hobbyEntry');
  const made=entries.filter(entry=>entry.assets?.length).sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const open=id=>{setChosen(id);setTimeout(()=>box.current?.scrollIntoView({block:'nearest',behavior:'smooth'}));};
  return <><Scene room="hobbies" label="Hobby room" spots={[...suited(hobbies).map(([hobby,place])=>({id:hobby.id,place,name:hobby.title,detail:plural(entries.filter(entry=>entry.data?.hobby===hobby.id).length,'entry','entries'),act:()=>open(hobby.id)})),{place:'tools',name:'Start something new',detail:hobbies.length?plural(hobbies.length,'hobby','hobbies')+' so far':'Things you do because you like them',act:()=>edit('hobby')}]}>
    {made[0]&&<span className="easel-work" style={at(308,74,78,60)}><Photo entry={made[0]}/></span>}</Scene>
    <div ref={box}>{chosen&&<Hobbies key={chosen} start={chosen}/>}</div></>;
}
const lookOf={Song:'cassette',Album:'record',Movie:'ticket',Quotation:'quote',Photo:'polaroid',Place:'postcard',Outfit:'polaroid',Food:'card',Drink:'card','Note to self':'sticky','Something to look forward to':'sticky',Book:'book',Game:'card',Hobby:'card',Aesthetic:'polaroid'};
function Loved({entry,topic}) {
  const {edit,save,today}=useDesk();
  const look=lookOf[topic]||'card',photo=entry.assets?.[0]&&<Photo entry={entry}/>;
  return <article className={'loved '+look} data-tilt={hue(entry.title)%5}><button type="button" onClick={()=>edit('favorite',entry)}><small>{topic}</small>
    {look==='cassette'&&<span className="tape" aria-hidden="true"><i/><i/></span>}{look==='record'?<span className="loved-record">{photo||<b/>}</span>:photo}{look==='quote'?<blockquote>{entry.title}</blockquote>:<strong>{entry.title}</strong>}{entry.notes&&<p>{entry.notes.slice(0,140)}</p>}</button>
    <div className="loved-foot">{entry.url&&<a href={entry.url} target="_blank" rel="noreferrer">visit</a>}<button type="button" className="text-button" aria-label={'Not anymore. Move '+entry.title+' to past favorites'} onClick={()=>save({...entry,data:{...entry.data,until:today}},true)}>not anymore</button></div></article>;
}
function Favorites() {
  const {records,today,edit,save,say,profile}=useDesk();
  const {decor,editing,begin,layer,tools}=useDecor('favorites');
  const all=of(records,'favorite'),current=all.filter(entry=>!entry.data?.until),past=all.filter(entry=>entry.data?.until);
  const topicOf=entry=>entry.data?.topic||'Hobby',obsession=current.find(entry=>topicOf(entry)==='Current obsession');
  const shown=pinnedFirst(current.filter(entry=>entry!==obsession)),name=profile?.name||'me';
  const [every,setEvery]=useState(false),[many,setMany]=useState(()=>{try{return Number(localStorage.getItem('everforward-favorites'))||9;}catch{return 9;}});
  const keepMany=value=>{setMany(value);try{localStorage.setItem('everforward-favorites',value);}catch{/* Storage may be turned off. */}};
  const add=topic=>edit('favorite',null,{date:today,data:{topic}});
  const snapshot=async()=>{const lines=current.map(entry=>topicOf(entry)+': '+entry.title);if(await save({kind:'memory',title:'My favorites · '+shortDate(today),date:today,notes:lines.join('\n'),assets:[...new Set(current.flatMap(entry=>entry.assets||[]))].slice(0,12),links:current.map(entry=>entry.id).slice(0,20),data:{type:'Personal milestone'}},true,true))say('A snapshot of this page is in the Archive.');};
  return <div className="homepage-2003" data-paper={decor.paper||undefined}><header><Pixel name="star" size={30}/><div><h2>~ {name==='me'?'my':name+'’s'} little homepage ~</h2><small>est. {(all.map(entry=>entry.created?.slice(0,10)).filter(Boolean).sort()[0]||today).slice(0,4)} · last updated {shortDate(all.map(entry=>entry.updated?.slice(0,10)).filter(Boolean).sort().at(-1)||today)}</small></div><Pixel name="heart" size={30}/></header>
    <div className="marquee"><span>{obsession||current[0]?'★ currently obsessed with '+(obsession||current[0]).title+' ★':'★ what are you loving lately? ★'}</span></div>
    <div className="homepage-columns"><aside><div className="about-box"><h3>about me</h3>{profile?.avatar?<img src={fileUrl(profile.avatar)} alt=""/>:<Friend kind={profile?.mascotKind} wears={profile?.mascotWears} mood="window" size={110}/>}<strong>{profile?.name||'Your name here'}</strong><p>{profile?.chapter||'Write what this chapter is about in Settings.'}</p></div>
      <div className="about-box"><h3>right now</h3>{obsession?<button className="obsession" onClick={()=>edit('favorite',obsession)}><Photo entry={obsession}/><strong>{obsession.title}</strong><small>current obsession</small></button>:<button className="text-button" onClick={()=>add('Current obsession')}>+ current obsession</button>}</div>
      <div className="about-box"><h3>add to the page</h3><Fold label="choose a kind" open={!current.length}><div className="topic-chips">{favoriteTopics.filter(topic=>topic!=='Current obsession').map(topic=><button type="button" key={topic} onClick={()=>add(topic)}>+ {topic.toLowerCase()}</button>)}</div></Fold></div></aside>
      <div className="loved-wall">{layer}{shown.slice(0,every?undefined:many).map(entry=><Loved key={entry.id} entry={entry} topic={topicOf(entry)}/>)}{shown.length>many&&<button type="button" className="button loved-more" onClick={()=>setEvery(!every)}>{every?'Show fewer':'View all '+shown.length}</button>}{!shown.length&&<div className="empty-scene"><Friend kind={profile?.mascotKind} wears={profile?.mascotWears} mood="think" size={120}/><p>This page is under construction.</p><button className="primary" onClick={()=>add('Song')}><Plus size={15}/>Add a song you love</button></div>}</div></div>
    <footer><label className="compact">Favorites in view<select value={many} onChange={event=>keepMany(Number(event.target.value))}>{[3,6,9,15,30,300].map(value=><option key={value} value={value}>{value===300?'All of them':value}</option>)}</select></label>{begin&&!editing&&<button className="button" onClick={begin}>Change background and stickers</button>}<button className="button" disabled={!current.length} onClick={snapshot}>Keep a snapshot in the Archive</button><small>best viewed with your favorite song on</small></footer>{tools}
    <details className="past-favorites"><summary>Past favorites ({past.length})</summary>{[...new Set(past.map(entry=>entry.data.until.slice(0,4)))].sort().reverse().map(year=><section key={year}><h3 className="shelf-name">{year}</h3>{past.filter(entry=>entry.data.until.startsWith(year)).map(entry=><button className="agenda-event" key={entry.id} onClick={()=>edit('favorite',entry)}><span>{entry.title}</span><small>{entry.data.topic} · until {shortDate(entry.data.until)}</small></button>)}</section>)}{!past.length&&<Empty>When a favorite changes, the old one is kept here.</Empty>}</details>
  </div>;
}
const roomLists={books:Books,screen:Screen,music:MusicRoom,hobbies:Hobbies};
function InRoom({id}) {
  const [view,setView,glance]=useView(id);
  const List=roomLists[id];
  const lookup=kind=><Window title="find_the_first_one.exe" icon={Search} collapsible={false}><div className="window-body"><Lookup kind={kind}/></div></Window>;
  return <><div className="room-switch"><ViewSwitch {...{view,setView}}/></div>{view==='list'?<List/>:id==='books'?<ReadingRoom lookup={lookup('book')} onList={()=>glance('list')}/>:id==='screen'?<CinemaRoom lookup={lookup('movie')} onList={()=>glance('list')}/>:id==='music'?<RecordRoom lookup={lookup('album')}/>:<HobbyRoom/>}</>;
}
export function Library() {
  const [tab,setTab]=useTab('library');
  const Page={ideas:Ideas,favorites:Favorites}[tab];
  return <div className="workbench">{Page?<Page/>:<InRoom key={tab} id={tab}/>}</div>;
}
