import React,{ useEffect,useMemo,useState } from 'react';
import { LiquidHeart } from './motion';
import { Check,ExternalLink,Pencil,Play,Plus,RotateCcw,Search,Tv } from './glyphs.js';
import { api,plural,shortDate } from './model';
import { TextButton,pinnedFirst } from './components';
import { useDesk } from './desk';
import { Failure } from './forms';
import { CoverShelf,Jacket,Pager,Scene,ShelfNote,Shelved,Sprite,Stage,at,pause } from './scene';
import { Video,videoOf } from './media';

const shelves=['shelf1','shelf4','shelf2','shelf5','shelf3','shelf6'],per=10;
export const filmShelves=['Comfort movies','Classics','International','With friends'];
export const nextEpisode=(show,today)=>{const season=show.data?.season||1,episode=(show.data?.episode||0)+1;return {...show,state:'Watching',date:today,data:{...show.data,season,episode,watched:[...show.data?.watched||[],{season,episode,when:today}]}};};
export function Rate({value,onChange,label}) {
  return <div className="rate" role="group" aria-label={label}>{[1,2,3,4,5].map(star=><button type="button" key={star} aria-label={plural(star,'star')} aria-pressed={Math.ceil(value||0)===star} className={star<=(value||0)?'on':star-.5===value?'on half':''} onClick={()=>onChange(value===star?null:star)}>★</button>)}</div>;
}
function DiscStage({entry,close}) {
  const {profile,today,edit,save,say}=useDesk();
  const [step,setStep]=useState('case');
  const [playing,setPlaying]=useState(false);
  const [begin,setBegin]=useState(false);
  const [found,setFound]=useState(null);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [link,setLink]=useState('');
  const [review,setReview]=useState(entry.notes||'');
  const [replay,setReplay]=useState(0);
  const trailer=videoOf(entry.data?.trailer),show=entry.kind==='series',tv=step==='on';
  useEffect(()=>{let live=true;(async()=>{setStep('case');await pause(750,profile);if(live)setStep('open');await pause(900,profile);if(live)setStep('insert');await pause(950,profile);if(live)setStep('on');})();return()=>{live=false;};},[entry.id,replay]);
  const done=show?'Finished':'Watched';
  const mark=state=>save({...entry,state,done:state===done,date:state===done?entry.date||today:entry.date},true);
  const searchLink='https://www.youtube.com/results?search_query='+encodeURIComponent([entry.title,entry.data?.year,'official trailer'].filter(Boolean).join(' '));
  async function find() {
    setBusy(true);setError('');
    try{const result=await api('trailer?'+new URLSearchParams({title:entry.title,kind:entry.kind,...(entry.data?.year?{year:entry.data.year}:{})}));setFound(result);if(!result.videos.length)setError('No trailer is linked to this title. Open the official one yourself, or paste its link.');}
    catch(failure){setError(failure.message);}finally{setBusy(false);}
  }
  const keep=async id=>{const saved=await save({...entry,data:{...entry.data,trailer:'https://www.youtube.com/watch?v='+id}},true,true);if(saved){setFound(null);setError('');setBegin(true);say('Trailer saved with '+entry.title+'.');}};
  return <Stage label={entry.title+' in the player'} close={close} className="disc-stage">
    <div className="stage-art" data-step={step}><div className="stage-units" style={{'--wide':320}}>
      <Sprite name="television" x={10} y={2}/><div className={'tv-screen'+(tv?' on':'')} style={at(26,18,220,168)}>{tv&&(trailer&&begin?<Video id={trailer} title={'Trailer for '+entry.title} start onPlaying={setPlaying} onFail={()=>{setBegin(false);setError('YouTube doesn’t allow this trailer to play here. Open it on YouTube instead.');}}/>:<div className="tv-card"><small>{trailer?'READY':'NO TRAILER YET'}</small><strong>{entry.title}</strong>{trailer?<button type="button" className="primary" onClick={()=>setBegin(true)}><Play size={15}/>Watch trailer</button>:<button data-busy={busy||undefined} type="button" className="primary" disabled={busy} onClick={find}><Search size={15}/>{busy?'Looking…':'Find the trailer'}</button>}</div>)}</div>
      <Sprite name="player" x={60} y={216}/><i className={'player-light'+(tv?' on':'')} style={at(70,233,8,4)}/>
      <div className="dvd-case" style={at(96,48,104,144)}><span className="case-inside"/><span className="case-lid"><Jacket entry={entry} shape={entry.kind}/></span></div>
      <img className="case-disc" src="/rooms/dvd.png" alt="" style={at(114,86,70,70)}/>
    </div></div>
    <div className="stage-side form"><p className="eyebrow">{playing?'Trailer playing':show?'Series':'Film'}</p><h2>{entry.title}</h2><p>{[entry.creator,entry.data?.year,entry.data?.minutes&&entry.data.minutes+' min',entry.category].filter(Boolean).join(' · ')}</p>{entry.data?.cast?.length>0&&<small className="muted">With {entry.data.cast.join(', ')}</small>}{entry.data?.synopsis&&<p className="synopsis">{entry.data.synopsis}</p>}
      <div className="form-actions">{(show?['Watchlist','Watching','Finished']:['Watchlist','Watched']).map(state=><button key={state} className="button" aria-pressed={entry.state===state} onClick={()=>mark(state)}>{entry.state===state&&<Check size={13}/>}{state}</button>)}<button className="button" aria-pressed={Boolean(entry.favorite)} onClick={()=>save({...entry,favorite:!entry.favorite},true)}><LiquidHeart on={entry.favorite}/>Favorite</button></div>
      {show&&<div className="next-action"><p>Season {entry.data?.season||1}, episode {entry.data?.episode||0}{entry.data?.watched?.length?' · '+plural(entry.data.watched.length,'episode')+' logged':''}</p><div className="button-group"><button className="button" onClick={()=>save(nextEpisode(entry,today),true)}><Tv size={14}/>Watched episode {(entry.data?.episode||0)+1}</button><button className="button" onClick={()=>save({...entry,data:{...entry.data,season:(entry.data?.season||1)+1,episode:0}},true)}>Next season</button></div></div>}
      {!show&&entry.done&&<button className="button" onClick={()=>save({...entry,data:{...entry.data,rewatches:[...entry.data?.rewatches||[],{when:today}]}},true)}><RotateCcw size={14}/>Watched it again today{entry.data?.rewatches?.length?' ('+(entry.data.rewatches.length+1)+' times so far)':''}</button>}
      <Rate label="Your rating" value={entry.rating} onChange={rating=>save({...entry,rating},true,true)}/>
      <label>What did you think?<textarea rows={3} maxLength={20000} value={review} onChange={event=>setReview(event.target.value)}/></label>{review!==(entry.notes||'')&&<button className="button" onClick={()=>save({...entry,notes:review},true)}>Save my note</button>}
      <label>Shelf<input list="film-shelves" key={entry.data?.collection||''} defaultValue={entry.data?.collection||''} placeholder="Comfort movies, With friends…" maxLength={200} onBlur={event=>{const collection=event.target.value.trim();if(collection!==(entry.data?.collection||''))save({...entry,data:{...entry.data,collection}},true);}}/><datalist id="film-shelves">{filmShelves.map(name=><option key={name} value={name}/>)}</datalist></label>
      {found?.videos.length>0&&<div className="lookup-results"><p>Is one of these the trailer?</p>{found.videos.map(video=><button className="button" key={video.id} onClick={()=>keep(video.id)}><strong>{video.title}</strong><small>Published by {video.channel}</small></button>)}<small className="muted">Linked by {found.source}. Check that the publisher is the studio or distributor.</small></div>}
      <Failure text={error}/>
      <div className="form-actions"><a className="button" href={trailer?'https://www.youtube.com/watch?v='+trailer:searchLink} target="_blank" rel="noreferrer">{trailer?'Open the trailer on YouTube':'Search for the official trailer'}<ExternalLink size={14}/></a>{entry.url&&<a className="button" href={entry.url} target="_blank" rel="noreferrer">About it<ExternalLink size={14}/></a>}<button className="button" onClick={()=>edit(entry.kind,entry)}><Pencil size={14}/>Edit and cover</button></div>
      <form className="form-inline" onSubmit={event=>{event.preventDefault();const id=videoOf(link);if(id){keep(id);setLink('');}else setError('Paste a YouTube link, such as https://www.youtube.com/watch?v=…');}}><input aria-label="Trailer link" placeholder="Paste a YouTube trailer link" value={link} onChange={event=>setLink(event.target.value)}/><button className="button" disabled={!link.trim()}>{trailer?'Change':'Use it'}</button></form>
      {trailer&&begin&&<TextButton icon={RotateCcw} onClick={()=>{setBegin(false);setReplay(replay+1);}}>Take the disc out and start over</TextButton>}
      <small className="muted">{entry.date&&entry.done?'Watched '+shortDate(entry.date)+'. ':''}Only trailers play here. Films stay with the services that own them.</small></div>
  </Stage>;
}
export function CinemaRoom({lookup,onList}) {
  const {records,edit}=useDesk();
  const [picked,setPicked]=useState('');
  const [shelf,setShelf]=useState('');
  const [page,setPage]=useState(0);
  const all=records.filter(entry=>['movie','series'].includes(entry.kind));
  const seen=entry=>['Watched','Finished'].includes(entry.state);
  const names=[...new Set([...all.map(entry=>entry.data?.collection),...all.flatMap(entry=>entry.tags||[])].filter(Boolean))].sort(),genres=[...new Set(all.map(entry=>entry.category).filter(Boolean))].sort();
  const list=useMemo(()=>{
    const test={'':()=>true,watchlist:entry=>!entry.state||entry.state==='Watchlist',watching:entry=>entry.state==='Watching',watched:seen,favorites:entry=>entry.favorite||entry.pinned,films:entry=>entry.kind==='movie',series:entry=>entry.kind==='series'}[shelf]||(entry=>shelf.startsWith('g:')?entry.category===shelf.slice(2):entry.data?.collection===shelf.slice(2)||entry.tags?.includes(shelf.slice(2)));
    return pinnedFirst(all.filter(test).sort((a,b)=>a.title.localeCompare(b.title)));
  },[records,shelf]);
  const room=per*6,pages=Math.max(1,Math.ceil(list.length/room)),current=Math.min(page,pages-1);
  const entry=all.find(item=>item.id===picked),waiting=all.filter(item=>!item.state||item.state==='Watchlist'),watching=all.filter(item=>item.state==='Watching');
  const surprise=()=>{const from=waiting.length?waiting:all;if(from.length)setPicked(from[Math.floor(Math.random()*from.length)].id);else edit('movie',null,{date:''});};
  const emptyShelf=<ShelfNote x={214} y={104} action={all.length?'Add a film':'Add your first film'} onClick={()=>edit('movie')}>{all.length?'Nothing on this shelf yet.':'The house lights are up. What are we watching?'}</ShelfNote>;
  return <><Scene room="cinema" label="Cinema room" stage={entry&&<DiscStage key={entry.id} entry={entry} close={()=>setPicked('')}/>}
    shelf={<CoverShelf label="Films and series on this shelf" kind="movie" items={list.slice(current*room,(current+1)*room)} onPick={item=>setPicked(item.id)} note={item=>item.state||'Watchlist'}>{emptyShelf}</CoverShelf>}
    below={<div className="scene-tools"><label>Shelf<select value={shelf} onChange={event=>{setShelf(event.target.value);setPage(0);}}>{[['','Everything'],['watchlist','Watchlist'],['watching','Watching'],['watched','Watched'],['favorites','Favorites'],['films','Films'],['series','Series'],...names.map(name=>['c:'+name,name]),...genres.map(name=>['g:'+name,'Genre: '+name])].map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><Pager page={current} pages={pages} setPage={setPage} label="Shelves"/><button className="primary" onClick={()=>edit('movie',null,{date:'',state:'Watchlist'})}><Plus size={15}/>Film</button><button className="button" onClick={()=>edit('series',null,{state:'Watchlist'})}><Plus size={15}/>Series</button></div>}
    spots={[{place:'tv',name:'Television',detail:all.length?'Pick something for me from '+(waiting.length?'the watchlist':'the shelves'):'Add your first film',act:surprise},{place:'player',name:'Up next',detail:watching[0]?watching[0].title:'Nothing in progress',act:()=>watching[0]?setPicked(watching[0].id):surprise()},{place:'sofa',name:'Film diary and goals',detail:plural(all.filter(seen).length,'title')+' watched',act:onList},{place:'popcorn',name:'Watchlist',detail:plural(waiting.length,'title'),act:()=>{setShelf('watchlist');setPage(0);}}]}>
      {watching[0]&&!entry&&<span className="tv-idle" style={at(162,58,130,90)} aria-hidden="true"><small>UP NEXT</small><strong>{watching[0].title}</strong><small>S{watching[0].data?.season||1} E{(watching[0].data?.episode||0)+1}</small></span>}
      <Shelved room="cinema" boxes={shelves} per={per} items={list.slice(current*room,(current+1)*room)} kind="movie" onPick={item=>setPicked(item.id)} note={item=>item.state||'Watchlist'}/>
      {!list.length&&emptyShelf}
    </Scene>{!all.length&&lookup}</>;
}
