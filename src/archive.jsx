import React,{ Suspense,lazy,useEffect,useMemo,useRef,useState } from 'react';
import { Skeleton } from './motion';
import { ArrowDownToLine,ArrowLeft,ArrowRight,BookOpen,Camera,Image,Link2,MapPin,Plus,Printer,Shuffle } from './glyphs.js';
import { api,download,fileUrl,kinds,plural,shortDate } from './model';
import { Actions,Filters,Empty,Fold,Photo,RecordList,Tabs,TextButton,Waiting,Window,describe,useLayout,useTab } from './components';
import { ArchiveHall,TravelRoom } from './rooms';
import { useDesk } from './desk';
import { daysBetween,daysIn } from './dates';
import { useAmounts } from './moneykit';
import { cents,jarTotal,keptInJar,onThisDay,yearRecords } from './engine';
import { tripItemTypes } from './catalogue';
import { CollageShelf } from './collage';
import { Attachments,FilePicker,PictureDrop,useFileTypes } from './fields';
import { imagesToPdf } from './pdf';
import { Failure } from './forms';
import { Pixel } from './pixels';
import { Jacket,ViewSwitch,quietly,useView } from './scene';
import { isCompact } from './worlds';
import { NoteJar } from './vessels';

const of=(records,...kindList)=>records.filter(entry=>kindList.includes(entry.kind));

export function MemoryJar({small}) {
  const {records,profile,edit,today}=useDesk();
  const kept=keptInJar(records,today);
  const [drawn,setDrawn]=useState(null);
  const [shaking,setShaking]=useState(false);
  const draw=()=>{
    if(!kept.length||shaking)return;
    const pool=kept.length>1?kept.filter(entry=>entry.id!==drawn?.id):kept;
    setShaking(true);setDrawn(null);
    setTimeout(()=>{setDrawn(pool[Math.floor(Math.random()*pool.length)]);setShaking(false);},profile?.motion===false?0:900);
  };
  if(profile?.resurfacing===false)return <Empty>Old memories stay in the Archive until you turn them back on in Settings.</Empty>;
  return <div className={'memory-jar'+(small?' small':'')}><button className={'jar-button'+(shaking?' shaking':'')} onClick={draw} aria-label="Draw a memory from the jar" disabled={!kept.length}><NoteJar count={kept.length} unit={small?.9:2.2} className={shaking?'stirred':''}/></button>
    <div aria-live="polite">{drawn?<article className="jar-note"><Photo entry={drawn}/><button className="card-title" onClick={()=>edit(drawn.kind,drawn)}>{drawn.title}</button><small>{[kinds[drawn.kind][0],shortDate(drawn.date)].filter(Boolean).join(' · ')}</small>{drawn.notes&&<p>{drawn.notes.slice(0,small?120:400)}</p>}</article>:<p className="muted">{kept.length?(shaking?'Shaking the jar…':plural(kept.length,'memory','memories')+' inside. You can draw one.'):'Memories you save will fill this jar.'}</p>}{!kept.length&&!small&&<button className="primary" onClick={()=>edit('memory')}>Add your first memory</button>}</div></div>;
}

const photosOf=entry=>[...(['vision','photostrip'].includes(entry.kind)&&entry.asset?[entry.asset]:[]),...entry.assets||[]];
function Memories() {
  const {records,today,edit,open,save,say,profile}=useDesk();
  const [filter,setFilter]=useState({text:'',collection:'',year:'',person:'',place:'',tag:'',favorite:false});
  const [view,setView]=useState(()=>{try{return localStorage.getItem('everforward-memories')||(isCompact()?'gallery':'album');}catch{return 'album';}});
  const pick=id=>{setView(id);try{localStorage.setItem('everforward-memories',id);}catch{/* Storage may be turned off. */}};
  const all=of(records,'memory','photostrip').sort((a,b)=>(b.date||'').localeCompare(a.date||''));
  const unique=pick=>[...new Set(all.flatMap(pick).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
  const choices={collection:['Collection',unique(entry=>[entry.category,entry.data?.type])],year:['Year',unique(entry=>[entry.date?.slice(0,4)]).reverse()],person:['Person',unique(entry=>entry.data?.people||[])],place:['Place',unique(entry=>[entry.data?.place])],tag:['Tag',unique(entry=>entry.tags||[])]};
  const test={collection:(entry,value)=>[entry.category,entry.data?.type].includes(value),year:(entry,value)=>entry.date?.startsWith(value),person:(entry,value)=>entry.data?.people?.includes(value),place:(entry,value)=>entry.data?.place===value,tag:(entry,value)=>entry.tags?.includes(value)};
  const shown=all.filter(entry=>Object.entries(test).every(([id,check])=>!filter[id]||check(entry,filter[id]))&&(!filter.favorite||entry.favorite)&&(!filter.text.trim()||(entry.title+' '+entry.notes).toLowerCase().includes(filter.text.trim().toLowerCase())));
  const past=profile?.resurfacing===false?[]:onThisDay(records,today);
  const [limit,setLimit]=useState(24),using=Object.values(filter).filter(value=>value&&value!==filter.text).length;
  return <>{!!past.length&&<Window title="on_this_day.jpg" icon="calendar" fold="On this day"><div className="window-body"><h3>On this day</h3><div className="memory-grid">{past.slice(0,6).map(entry=><MemoryCard key={entry.id} entry={entry} note={plural(Number(today.slice(0,4))-Number(entry.date.slice(0,4)),'year')+' ago'}/>)}</div></div></Window>}
    <Window title="memories.folder" icon="photos" collapsible={false}><div className="window-body"><div className="toolbar-fields"><label>Find<input value={filter.text} onChange={event=>setFilter({...filter,text:event.target.value})}/></label><Filters using={using}>{Object.entries(choices).filter(([,[,list]])=>list.length).map(([id,[label,list]])=><label key={id}>{label}<select value={filter[id]} onChange={event=>setFilter({...filter,[id]:event.target.value})}><option value="">All</option>{list.map(value=><option key={value}>{value}</option>)}</select></label>)}<label className="inline"><input type="checkbox" checked={filter.favorite} onChange={event=>setFilter({...filter,favorite:event.target.checked})}/>Favorites</label></Filters><button className="button" disabled={!shown.length} onClick={()=>{const entry=shown[Math.floor(Math.random()*shown.length)];edit(entry.kind,entry);}}><Shuffle size={14}/>Random</button><Tabs items={{album:'Album',gallery:'Gallery',list:'List'}} value={view} onChange={pick} label="View"/><FilePicker photosOnly label="Add photos" onAdd={(id,file)=>save({kind:'memory',title:file.name.replace(/\.[^.]+$/,'').slice(0,200)||'Photo',date:today,assets:[id]},true,true).then(saved=>saved&&say('Photo added to the Archive.'))}/></div>
      <PictureDrop hint="Put it in the album" onAdd={async(id,file)=>{if(await save({kind:'memory',title:(file.name||'').replace(/\.[^.]+$/,'').slice(0,200)||'Photo',date:today,assets:[id]},true,true))say('Photo added to the Archive.');}}>{!shown.length&&(all.length?<Empty>Nothing matches these filters.</Empty>:<Waiting as="photos">Keep a photo, a sentence, a ticket, a sound.</Waiting>)}
      {view==='list'?<RecordList entries={shown}/>:view==='album'?!!shown.length&&<AlbumBook key={JSON.stringify(filter)} entries={shown}/>:<div className="memory-grid">{shown.slice(0,limit).map(entry=><MemoryCard key={entry.id} entry={entry}/>)}</div>}{view==='gallery'&&shown.length>limit&&<TextButton icon={Plus} onClick={()=>setLimit(limit+24)}>Show more</TextButton>}
      </PictureDrop></div></Window></>;
}
// A photo album you leaf through. Four pictures to a page, two pages at a time, one on a phone.
function AlbumBook({entries}) {
  const {profile}=useDesk(),[at,setAt]=useState(0),[turning,setTurning]=useState(''),wait=useRef();
  const pages=Array.from({length:Math.ceil(entries.length/4)},(_,index)=>entries.slice(index*4,index*4+4)),last=Math.max(0,Math.ceil(pages.length/2)*2-2),spread=Math.min(at,last);
  useEffect(()=>()=>clearTimeout(wait.current),[]);
  const turn=step=>{const next=spread+step*2;if(next<0||next>last||turning)return;if(quietly(profile)){setAt(next);return;}setTurning(step>0?'on':'back');wait.current=setTimeout(()=>{setAt(next);setTurning('');},420);};
  const leaf=(list,side)=><div className={'album-page '+side}>{list?.map((entry,index)=><div className="mounted" key={entry.id} style={{'--tilt':[-1.6,1.3,.9,-1.2][index%4]+'deg'}}><MemoryCard entry={entry}/></div>)}{!list&&<p className="muted">The next pages are waiting.</p>}</div>;
  return <section className="album-book" data-turning={turning||undefined} aria-label="Photo album" tabIndex={-1} onKeyDown={event=>{if(event.key==='ArrowRight')turn(1);if(event.key==='ArrowLeft')turn(-1);}}><div className="album-spread">{leaf(pages[spread],'left')}{leaf(pages[spread+1],'right')}{turning&&<div className="album-leaf" aria-hidden="true"/>}</div>
    <div className="album-foot"><button className="button" disabled={!spread} onClick={()=>turn(-1)}><ArrowLeft size={14}/>Turn back</button><small role="status">Pages {spread+1}{pages.length>spread+1?' and '+(spread+2):''} of {pages.length}</small><button className="button" disabled={spread>=last} onClick={()=>turn(1)}>Turn the page<ArrowRight size={14}/></button></div></section>;
}
function MemoryCard({entry,note}) {
  const {edit}=useDesk();
  const id=photosOf(entry)[0];
  return <button className="memory-card" onClick={()=>edit(entry.kind,entry)}>{id&&<MediaThumb id={id}/>}<strong>{entry.title}</strong><small>{note||shortDate(entry.date)}{entry.data?.place?' · '+entry.data.place:''}</small>{!id&&entry.notes&&<p>{entry.notes.slice(0,140)}</p>}</button>;
}
function MediaThumb({id}) {
  const type=useFileTypes([id])[id]||'';
  return type.startsWith('video/')?<video src={fileUrl(id)} muted preload="metadata"/>:type.startsWith('audio/')?<span className="sound-card"><Pixel name="cassette" size={58}/></span>:type&&!type.startsWith('image/')?null:<img src={fileUrl(id)} alt="" loading="lazy"/>;
}
function Strips() {
  const {records,open,edit}=useDesk();
  const list=of(records,'photostrip');
  return <Window title="photobooth.folder" icon="photobooth" collapsible={false}><div className="window-body"><div className="widget-heading"><h3>Your strips</h3><button className="primary" onClick={()=>open('photobooth')}><Camera size={16}/>Open the photobooth</button></div><div className="strip-gallery">{list.map(entry=><article key={entry.id}><img src={fileUrl(entry.asset)} alt={entry.title} loading="lazy"/><button className="card-title" onClick={()=>edit('photostrip',entry)}>{entry.title}</button><a className="file-link" href={'/api/assets/'+entry.asset}><ArrowDownToLine size={14}/>Download strip</a><button className="text-button" onClick={()=>open('share',{title:entry.title,items:[entry]})}>Share a link<Link2 size={14}/></button></article>)}</div>{!list.length&&<Waiting as="strips">Your first strip is four photos away.</Waiting>}</div></Window>;
}

/* ---------- Travel ---------- */
const WorldMap=lazy(()=>import('./map'));
const placed=trip=>Number.isFinite(trip.data?.lat)&&Number.isFinite(trip.data?.lon);
// Looks up one place name when someone asks. Coordinates are saved with the trip and never sent again.
function FindPlace({trip,place}) {
  const {save}=useDesk();
  const [found,setFound]=useState(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  if(placed(trip)||!place)return null;
  return <div className="find-place"><button data-busy={busy||undefined} className="button" disabled={busy} onClick={async()=>{setBusy(true);setError('');try{setFound((await api('place?'+new URLSearchParams({q:place}))).places);}catch(failure){setError(failure.message);}finally{setBusy(false);}}}><MapPin size={14}/>{busy?'Looking…':'Put it on my map'}</button>
    {found?.map(spot=><button className="button" key={spot.lat+','+spot.lon} onClick={()=>save({...trip,data:{...trip.data,lat:spot.lat,lon:spot.lon}},true)}>{spot.name}</button>)}
    {found&&!found.length&&<p className="muted">No match. You can write the latitude and longitude in the trip’s details.</p>}<Failure text={error}/><small className="muted">Only “{place}” is sent to Open-Meteo to find it.</small></div>;
}
const mapLink=place=>'https://www.openstreetmap.org/search?query='+encodeURIComponent(place);
function Trip({trip,back}) {
  const {records,today,edit,save,open,toggle,profile}=useDesk(),{cash}=useAmounts(),jars=of(records,'saving').filter(entry=>entry.trip===trip.id);
  const [type,setType]=useState('Itinerary');
  const items=of(records,'tripItem').filter(entry=>entry.trip===trip.id).sort((a,b)=>((a.date||'9')+a.time).localeCompare((b.date||'9')+b.time));
  const linked=records.filter(entry=>entry.trip===trip.id&&entry.kind!=='tripItem');
  const spending=linked.filter(entry=>entry.kind==='transaction');
  const totals=new Map();
  for(const row of spending)totals.set(row.currency||profile?.currency||'EUR',(totals.get(row.currency||profile?.currency||'EUR')||0)-cents(row.amount));
  const expected=items.reduce((sum,entry)=>sum+(entry.data?.cost||0),0);
  const photos=[...new Set([trip,...linked].flatMap(photosOf))];
  const list=items.filter(entry=>(entry.data?.type||'Itinerary')===type);
  const days=trip.date&&trip.data?.ends&&daysBetween(trip.date,trip.data.ends)<60?[...daysIn(trip.date,trip.data.ends)]:[...new Set(list.map(entry=>entry.date).filter(Boolean))];
  const line=entry=><div className="trip-line" key={entry.id}><button className="checkbox" aria-label={(entry.done?'Reopen ':'Complete ')+entry.title} aria-pressed={entry.done} onClick={()=>toggle({...entry,done:!entry.done})}>{entry.done?'✓':''}</button><button className="card-title" onClick={()=>edit('tripItem',entry)}>{entry.time&&<small>{entry.time} </small>}{entry.title}</button><small>{[entry.data?.place,entry.data?.reference&&'Ref '+entry.data.reference,entry.data?.cost&&cash(cents(entry.data.cost),profile?.currency)].filter(Boolean).join(' · ')}</small>{entry.data?.place&&<a href={mapLink(entry.data.place)} target="_blank" rel="noreferrer" aria-label={'Find '+entry.data.place+' on a map'}><MapPin size={13}/></a>}{entry.url&&<a href={entry.url} target="_blank" rel="noreferrer">Link</a>}</div>;
  const place=[trip.data?.city,trip.data?.country].filter(Boolean).join(', ')||trip.category;
  return <><Window title="travel_journal.folder" icon="trips" collapsible={false}><div className="window-body">
    <div className="widget-heading"><button className="button" onClick={back}><ArrowLeft size={14}/>All trips</button><div className="button-group"><button className="button" onClick={()=>edit('trip',trip)}>Trip details</button><button className="button" onClick={()=>open('import',{seed:{format:'itinerary',trip:trip.id}})}>Import an itinerary</button></div></div>
    <h2 className="page-heading">{trip.title}</h2><p className="muted">{[place,trip.date&&shortDate(trip.date)+(trip.data?.ends?' to '+shortDate(trip.data.ends):''),trip.date>today?plural(daysBetween(today,trip.date),'day')+' to go':''].filter(Boolean).join(' · ')} {place&&<a href={mapLink(place)} target="_blank" rel="noreferrer">Open a map</a>}</p>
    <FindPlace trip={trip} place={place}/>
    {trip.notes&&<p>{trip.notes}</p>}
    <Tabs items={tripItemTypes.map(name=>[name,name+(items.some(entry=>entry.data?.type===name)?' ('+items.filter(entry=>entry.data?.type===name).length+')':'')])} value={type} onChange={setType} label="Trip lists"/>
    {type==='Itinerary'&&days.length?<>{days.map(day=><section className="trip-day" key={day}><h4>{shortDate(day)}</h4>{list.filter(entry=>entry.date===day).map(line)}<TextButton icon={Plus} onClick={()=>edit('tripItem',null,{trip:trip.id,date:day,data:{type}})}>Add</TextButton></section>)}{list.filter(entry=>!days.includes(entry.date)).map(line)}</>:list.map(line)}
    {!list.length&&(type!=='Itinerary'||!days.length)&&<Empty>Nothing under {type.toLowerCase()} yet.</Empty>}
    <TextButton icon={Plus} onClick={()=>edit('tripItem',null,{trip:trip.id,data:{type}})}>Add to {type.toLowerCase()}</TextButton>
  </div></Window>
  <div className="two-windows"><Window title="trip_money.xls" icon="coins" fold="Trip money"><div className="window-body">{totals.size?[...totals].map(([currency,total])=><p key={currency}><strong>{cash(total,currency)}</strong> spent{trip.data?.budget&&currency===(profile?.currency||'EUR')?' of a '+cash(cents(trip.data.budget),currency)+' budget':''}</p>):<Empty>No expenses linked yet.</Empty>}{expected>0&&<p className="muted">{cash(cents(expected),profile?.currency)} expected from your lists.</p>}{jars.map(jar=><p key={jar.id}><button type="button" className="inline-link" onClick={()=>{location.hash='budget/savings/main/'+jar.id;}}>{jar.title}</button> holds {cash(jarTotal(jar,records),jar.currency)}{jar.target?' of '+cash(cents(jar.target),jar.currency):''}.</p>)}<TextButton icon={Plus} onClick={()=>edit('transaction',null,{trip:trip.id,category:'Travel',date:today})}>Add an expense</TextButton>{!jars.length&&!trip.done&&<TextButton icon={Plus} onClick={()=>edit('saving',null,{title:trip.title,trip:trip.id,currency:profile?.currency,...(trip.data?.budget?{target:trip.data.budget}:{}),data:{style:'Suitcase',...(trip.date>today?{until:trip.date}:{})}})}>Save for this trip</TextButton>}</div></Window>
    <Window title="moments.folder" icon="photos" fold="Moments and memories"><div className="window-body"><Attachments ids={photos.slice(0,24)}/><RecordList entries={linked.filter(entry=>entry.kind!=='transaction')} limit={10} empty="Memories, events and journal entries you link will gather here."/><div className="action-list"><TextButton icon={Plus} onClick={()=>edit('memory',null,{trip:trip.id})}>Memory</TextButton><TextButton icon={Plus} onClick={()=>edit('journal',null,{trip:trip.id})}>Travel journal</TextButton><TextButton icon={Plus} onClick={()=>edit('event',null,{trip:trip.id,date:trip.date||today})}>Event</TextButton><TextButton icon={Plus} onClick={()=>edit('task',null,{trip:trip.id})}>Task</TextButton></div>
      {!trip.done&&trip.date&&trip.date<=today&&<button className="button" onClick={()=>save({...trip,done:true,state:'Visited'},true)}>Mark as visited</button>}{trip.done&&!trip.data?.reflection&&<TextButton onClick={()=>edit('trip',trip)}>Write what stayed with you</TextButton>}{trip.data?.reflection&&<blockquote>{trip.data.reflection}</blockquote>}</div></Window></div></>;
}
// One stamp for each country on a trip that has happened, inked with the first visit.
function Passport({visited}) {
  const stamps=new Map(),cities=new Set(visited.map(entry=>entry.data?.city).filter(Boolean));
  for(const entry of [...visited].reverse()){const country=entry.data?.country?.trim();if(!country)continue;const key=country.toLocaleLowerCase(),known=stamps.get(key);if(known)known.trips+=1;else stamps.set(key,{country,trips:1,city:entry.data.city,date:entry.date});}
  const list=[...stamps.values()];
  return <section className="passport" aria-label="Passport"><header><h4>Passport</h4><p>{list.length||cities.size?plural(list.length,'country','countries')+' and '+plural(cities.size,'city','cities')+' so far':'A trip you’ve taken adds a stamp here when it has a country.'}</p></header>
    {list.length>0&&<ul>{list.map((stamp,index)=><li key={stamp.country} data-shape={index%3} data-ink={index%4}><strong>{stamp.country}</strong>{stamp.city&&<span>{stamp.city}</span>}<small>{[shortDate(stamp.date),stamp.trips>1&&plural(stamp.trips,'trip')].filter(Boolean).join(' · ')}</small></li>)}</ul>}
    <a href="#admin/papers">Travel documents are in Life admin</a></section>;
}
function Trips() {
  const {records,today,edit}=useDesk();
  const [chosen,setChosen]=useState('');
  const trips=of(records,'trip');
  const [view,setView,glance]=useView('trips');
  const trip=trips.find(entry=>entry.id===chosen);
  if(trip)return <Trip trip={trip} back={()=>setChosen('')}/>;
  const groups=[['Coming up',trips.filter(entry=>!entry.done&&entry.date&&(entry.data?.ends||entry.date)>=today).sort((a,b)=>a.date.localeCompare(b.date))],['Someday',trips.filter(entry=>!entry.done&&!entry.date)],['Been there',trips.filter(entry=>entry.done||entry.date&&(entry.data?.ends||entry.date)<today).sort((a,b)=>b.date.localeCompare(a.date))]];
  const visited=groups[2][1];
  const mapped=trips.filter(placed).map(entry=>({id:entry.id,title:entry.title,lat:entry.data.lat,lon:entry.data.lon,visited:visited.includes(entry)}));
  const missing=visited.filter(entry=>!placed(entry)).length;
  if(view==='room')return <><div className="room-switch"><ViewSwitch {...{view,setView}}/></div><TravelRoom onPick={id=>id?setChosen(id):glance('list')}/></>;
  return <><div className="room-switch"><ViewSwitch {...{view,setView}}/></div><Window title="travel_journal.folder" icon="trips" collapsible={false}><div className="window-body">    {groups.map(([label,list])=>!!list.length&&<section key={label}><h4>{label}</h4><div className="postcards">{list.map(entry=><button key={entry.id} onClick={()=>setChosen(entry.id)}><Photo entry={entry}/>{!entry.assets?.length&&<Pixel name="suitcase" size={54}/>}<strong>{entry.title}</strong><small>{[entry.data?.city||entry.category,entry.data?.country,shortDate(entry.date)].filter(Boolean).join(' · ')}</small></button>)}</div></section>)}
    <Fold label="Passport" note={visited.length?plural(visited.length,'trip'):''}><Passport visited={visited}/></Fold>
    {!!mapped.length&&<Fold label="The map" note={plural(mapped.length,'place')}><Suspense fallback={<Skeleton>Unfolding the map…</Skeleton>}><WorldMap places={mapped} onPick={setChosen}/></Suspense></Fold>}
    {missing>0&&<p className="muted">{plural(missing,'visited place')} {missing===1?'isn’t':'aren’t'} on the map yet. Open the trip and choose “Put it on my map”.</p>}
    {!trips.length&&<Empty>Where would you go next? A wish without a date counts too.</Empty>}</div></Window></>;
}

/* ---------- Yearbook ---------- */
// Each chapter opens under a painting of the room its records come from.
const chapterArt={memories:'archive',photos:'archive',achievements:'future',goals:'future',trips:'travel',books:'library',screen:'cinema',music:'music',hobbies:'hobbies',skills:'study',meals:'wellness',discoveries:'identity'};
const chapterView={library:.8,cinema:.92,music:.5,hobbies:.5,wellness:.6,travel:.16};
async function yearbookPages(book,sections,records,name) {
  const width=1500,height=1941,pages=[];
  const page=()=>{const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;const context=canvas.getContext('2d');context.fillStyle='#f7f1e5';context.fillRect(0,0,width,height);context.strokeStyle='#a0afb4';context.lineWidth=3;context.strokeRect(50,50,width-100,height-100);context.fillStyle='#26394a';context.textBaseline='top';pages.push(canvas);return context;};
  const wrap=(context,text,max)=>{const lines=[];for(const paragraph of String(text||'').split('\n')){let line='';for(const word of paragraph.split(' ')){if(line&&context.measureText(line+' '+word).width>max){lines.push(line);line=word;}else line=line?line+' '+word:word;}lines.push(line);}return lines;};
  const image=id=>new Promise(resolve=>{const next=new window.Image();next.onload=()=>resolve(next);next.onerror=()=>resolve(null);next.src=id.startsWith('/')?id:fileUrl(id);});
  // Fills a box with a picture, cropping whatever does not fit.
  const cover=(context,picture,x,y,w,h,from=.5)=>{if(!picture)return;const scale=Math.max(w/picture.width,h/picture.height),sw=w/scale,sh=h/scale;context.imageSmoothingEnabled=scale<1;context.drawImage(picture,(picture.width-sw)/2,(picture.height-sh)*from,sw,sh,x,y,w,h);context.imageSmoothingEnabled=true;};
  let context=page();
  cover(context,await image('/countryside.jpg'),53,1090,width-106,height-1143);
  context.textAlign='center';context.font='500 190px Georgia,serif';context.fillText(String(book.data.year),width/2,420);context.font='italic 54px Georgia,serif';context.fillText(book.title,width/2,680,width-240);context.font='30px monospace';context.fillText(name,width/2,790);
  const banner=async(context,id)=>cover(context,await image('/rooms/'+(chapterArt[id]||'archive')+'.png'),53,53,width-106,340,chapterView[chapterArt[id]]??.34);
  for(const section of sections){
    context=page();await banner(context,section.id);context.textAlign='left';context.font='500 82px Georgia,serif';context.fillText(section.title,120,450,width-240);
    let y=580;
    const room=need=>{if(y+need>height-130){context=page();context.textAlign='left';y=130;}};
    if(section.text){context.font='italic 34px Georgia,serif';for(const line of wrap(context,section.text,width-240)){room(48);context.font='italic 34px Georgia,serif';context.fillText(line,120,y);y+=48;}y+=26;}
    const items=section.ids.map(id=>records.find(entry=>entry.id===id)).filter(Boolean);
    const pictures=(await Promise.all(items.flatMap(photosOf).slice(0,12).map(image))).filter(Boolean);
    for(let index=0;index<pictures.length;index+=3){room(390);pictures.slice(index,index+3).forEach((picture,column)=>{const w=390,h=350,x=120+column*430,scale=Math.max(w/picture.width,h/picture.height),sw=w/scale,sh=h/scale;context.fillStyle='#fffdf6';context.fillRect(x-12,y-12,w+24,h+24);context.drawImage(picture,(picture.width-sw)/2,(picture.height-sh)/2,sw,sh,x,y,w,h);context.fillStyle='#26394a';});y+=390;}
    for(const entry of items){room(72);context.font='600 34px Georgia,serif';context.fillText(entry.title,120,y,width-240);y+=42;context.font='22px monospace';context.fillStyle='#506471';context.fillText(describe({...entry,recurrence:''}),120,y,width-240);context.fillStyle='#26394a';y+=44;}
  }
  if(book.data.letter){context=page();context.textAlign='left';context.font='500 70px Georgia,serif';context.fillText('A letter to next year',120,130);let y=260;context.font='34px Georgia,serif';for(const line of wrap(context,book.data.letter,width-240)){if(y>height-150){context=page();context.textAlign='left';context.font='34px Georgia,serif';y=130;}context.fillText(line,120,y);y+=50;}}
  return pages;
}
function Yearbook() {
  const {records,today,profile,save,edit,say}=useDesk();
  const [year,setYear]=useState(Number(today.slice(0,4)));
  const book=of(records,'yearbook').find(entry=>entry.data?.year===year);
  const found=useMemo(()=>yearRecords(records,year),[records,year]);
  const [draft,setDraft]=useState(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  useEffect(()=>{setDraft(null);},[year]);
  const years=[...new Set([Number(today.slice(0,4)),...records.map(entry=>Number(entry.date?.slice(0,4))).filter(value=>value>1900&&value<=Number(today.slice(0,4)))])].sort((a,b)=>b-a);
  const base=draft||(book?{title:book.title,letter:book.data.letter||'',pages:book.data.pages||[]}:{title:'My '+year,letter:'',pages:[]});
  // Saved choices are laid over the records themselves, so deleted records disappear and new ones can join.
  const sections=found.map(([id,label,items])=>{const kept=base.pages.find(page=>page.id===id);const hidden=new Set(kept?.ids||[]);return {id,title:kept?.title||label,text:kept?.text||'',hide:Boolean(kept?.hide),items,off:hidden,ids:items.filter(entry=>!hidden.has(entry.id)).map(entry=>entry.id)};});
  const change=(section,values)=>{const next={id:section.id,type:'section',x:0,y:0,w:1,title:section.title,text:section.text,hide:section.hide,ids:[...section.off],...values};setDraft({...base,pages:[...base.pages.filter(page=>page.id!==section.id),next]});};
  const store=async()=>{setBusy(true);setError('');try{const saved=await save({...book,kind:'yearbook',title:base.title.trim()||'My '+year,data:{year,letter:base.letter,pages:base.pages}},true,true);if(!saved)throw new Error('The yearbook could not be saved.');setDraft(null);say('Your yearbook is saved.');}catch(failure){setError(failure.message);}finally{setBusy(false);}};
  const exportPages=async make=>{setBusy(true);setError('');try{await make(await yearbookPages({title:base.title,data:{year,letter:base.letter}},visible,records,profile?.name||''));}catch(failure){setError(failure.message);}finally{setBusy(false);}};
  const [chapter,setChapter]=useState(''),[every,setEveryChapter]=useState(false),whole=useLayout().panels==='open',everyChapter=every||whole;
  const at=Math.max(0,sections.findIndex(section=>section.id===chapter)),current=sections[at]?.id;
  const visible=sections.filter(section=>!section.hide&&(section.ids.length||section.text));
  return <Window title={year+'_yearbook.book'} icon="library" collapsible={false}><div className="window-body yearbook">
    <div className="toolbar-fields no-print"><label>Year<select value={year} onChange={event=>setYear(Number(event.target.value))}>{years.map(value=><option key={value}>{value}</option>)}</select></label><label>Title<input value={base.title} maxLength={300} onChange={event=>setDraft({...base,title:event.target.value})}/></label><button className="primary" disabled={busy||!draft&&Boolean(book)} onClick={store}>{book?'Save changes':'Keep this yearbook'}</button><button className="button" disabled={busy||!visible.length} onClick={()=>exportPages(async pages=>download(await imagesToPdf(pages.map(canvas=>({canvas,width:8.5,height:11}))),'yearbook-'+year+'.pdf'))}><ArrowDownToLine size={14}/>PDF</button><button className="button" disabled={busy||!visible.length} onClick={()=>exportPages(async pages=>{const {zipSync}=await import('fflate');const files={};for(const [index,canvas] of pages.entries())files['page-'+String(index+1).padStart(2,'0')+'.jpg']=new Uint8Array(await (await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.92))).arrayBuffer());download(new Blob([zipSync(files,{level:0})]),'yearbook-'+year+'-pages.zip');})}><ArrowDownToLine size={14}/>Pictures</button><button className="button" onClick={()=>window.print()}><Printer size={14}/>Print</button></div>
    <Failure text={error}/><div className="yearbook-cover"><div><small>{profile?.name}</small><h2>{year}</h2><p>{base.title}</p></div>{!!visible.length&&<ol aria-label="In this yearbook">{visible.map((section,index)=><li key={section.id}><button type="button" aria-pressed={chapter===section.id} onClick={()=>{setChapter(section.id);setTimeout(()=>document.getElementById('chapter-'+section.id)?.scrollIntoView({block:'nearest',behavior:profile?.motion===false?'auto':'smooth'}));}}><i>{index+1}</i>{section.title}</button></li>)}</ol>}</div>
    <p className="muted no-print">Everything here comes from records you saved. Leave out whatever you like.</p>
    {sections.map(section=><section key={section.id} id={'chapter-'+section.id} data-open={everyChapter||section.id===current||undefined} className={section.hide?'yearbook-section hidden-section no-print':'yearbook-section'}><div className="chapter-art" aria-hidden="true" style={{backgroundImage:`url(/rooms/${chapterArt[section.id]||'archive'}.png)`,backgroundPositionY:(chapterView[chapterArt[section.id]]??.34)*100+'%'}}/><div className="widget-heading"><input className="page-title" aria-label={'Title for '+section.title} value={section.title} maxLength={300} onChange={event=>change(section,{title:event.target.value})}/><button className="button no-print" onClick={()=>change(section,{hide:!section.hide})}>{section.hide?'Include':'Leave out'}</button></div>
      {!section.hide&&<><textarea rows={2} className="no-print-empty" aria-label={'Words for '+section.title} placeholder="Add a few words about this" maxLength={4000} value={section.text} onChange={event=>change(section,{text:event.target.value})}/><div className="memory-grid">{section.items.map(entry=><div className={'yearbook-item'+(section.off.has(entry.id)?' off no-print':'')} key={entry.id}>{['book','movie','series','album'].includes(entry.kind)?<button className="memory-card with-jacket" onClick={()=>edit(entry.kind,entry)}><Jacket entry={entry} shape={entry.kind==='book'?'book':entry.kind==='album'?'album':'movie'}/><strong>{entry.title}</strong><small>{[entry.creator,entry.rating&&'★'.repeat(Math.floor(entry.rating))+(entry.rating%1?'½':'')].filter(Boolean).join(' · ')}</small></button>:<MemoryCard entry={entry}/>}<button className="text-button no-print" onClick={()=>change(section,{ids:section.off.has(entry.id)?[...section.off].filter(id=>id!==entry.id):[...section.off,entry.id]})}>{section.off.has(entry.id)?'Put back':'Leave out'}</button></div>)}</div></>}</section>)}
    {sections.length>1&&!whole&&<div className="chapter-turn no-print"><button className="button" disabled={!at} onClick={()=>setChapter(sections[at-1].id)}><ArrowLeft size={14}/>Earlier chapter</button><small role="status">Chapter {at+1} of {sections.length}</small><button className="button" disabled={at>=sections.length-1} onClick={()=>setChapter(sections[at+1].id)}>Next chapter<ArrowRight size={14}/></button><TextButton icon={BookOpen} onClick={()=>setEveryChapter(!everyChapter)}>{everyChapter?'One chapter at a time':'Open every chapter'}</TextButton></div>}
    {!sections.length&&<Empty>Dated memories, trips, finished books and films from {year} will appear here.</Empty>}
    <label className={"field-block yearbook-letter"+(base.letter?"":" no-print")}>A letter to next year’s self<textarea rows={5} maxLength={20000} value={base.letter} onChange={event=>setDraft({...base,letter:event.target.value})}/></label>
    <div className="no-print"><TextButton onClick={()=>edit('letter',null,{title:'To the me of '+(year+1),date:today,notes:base.letter,data:{opens:(year+1)+'-12-31',type:'Letter to next year’s self'}})}>Seal it as a letter to open later</TextButton></div>
  </div></Window>;
}
// Files hang in drawers by what they belong to.
function Files() {
  const {records,open,edit}=useDesk(),[drawer,setDrawer]=useState(''),[find,setFind]=useState('');
  const list=records.filter(entry=>entry.asset&&!['vision','photostrip'].includes(entry.kind)||entry.kind!=='collage'&&entry.assets?.length&&['document','attachment','warranty','studyNote','project','transaction','careerItem'].includes(entry.kind));
  const label=entry=>entry.category||kinds[entry.kind]?.[0]||'Loose papers',drawers=[...list.reduce((map,entry)=>map.set(label(entry),[...(map.get(label(entry))||[]),entry]),new Map())].sort((a,b)=>a[0].localeCompare(b[0]));
  const needle=find.trim().toLowerCase(),shown=needle?list.filter(entry=>(entry.title+' '+entry.notes).toLowerCase().includes(needle)):drawers.find(([name])=>name===drawer)?.[1];
  return <div className="filing"><div className="filing-top"><label>Find a paper<input value={find} onChange={event=>setFind(event.target.value)}/></label><button className="primary" onClick={()=>open('import')}><Plus size={15}/>Upload</button></div>
    <div className="cabinet">{(drawers.length?drawers:[['Nothing filed yet',[]]]).map(([name,entries])=><button type="button" key={name} aria-expanded={!needle&&drawer===name} disabled={!entries.length} onClick={()=>setDrawer(drawer===name?'':name)}><span>{name}</span><i aria-hidden="true"/><small>{entries.length||''}</small></button>)}</div>
    {shown?<div className="hanging">{shown.slice(0,80).map((entry,index)=><button type="button" key={entry.id} data-record={entry.id} style={{'--tab':index%4}} onClick={()=>edit(entry.kind,entry)}><b>{entry.title}</b><small>{describe(entry)}</small></button>)}{!shown.length&&<Empty>No paper by that name.</Empty>}</div>:<p className="filing-hint">{drawers.length?'Pull out a drawer.':'Documents you upload or attach are kept here, filed by category.'}</p>}</div>;
}
export function ArchiveRoom() {
  const {today}=useDesk();
  const [tab,setTab]=useTab('archive');
  return <div className="workbench">
    {tab==='room'&&<ArchiveHall go={setTab}/>}{tab==='memories'&&<Memories/>}{tab==='jar'&&<Window title="memory_jar.exe" icon="jar" collapsible={false}><div className="window-body"><MemoryJar/></div></Window>}
    {tab==='scrapbook'&&<CollageShelf surface="scrapbook" today={today} intro="Paste in photos, tickets, notes and little decorations. Pages save as you work."/>}
    {tab==='photobooth'&&<Strips/>}{tab==='trips'&&<Trips/>}{tab==='yearbook'&&<Yearbook/>}{tab==='files'&&<Files/>}</div>;
}
