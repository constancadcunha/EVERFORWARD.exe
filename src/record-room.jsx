import React,{ useEffect,useMemo,useRef,useState } from 'react';
import { LiquidHeart } from './motion';
import { Disc3,ExternalLink,Pause,Pencil,Play,Plus,SkipBack,SkipForward,Volume2 } from './glyphs.js';
import { api,fileUrl,kinds,plural,shortDate } from './model';
import { RecordList,Stars,TextButton,Window,pinnedFirst,useLayout } from './components';
import { CassetteDeck } from './cassette';
import { useDesk } from './desk';
import { Failure } from './forms';
import { FilePicker,useFileTypes } from './fields';
import { CoverShelf,Jacket,Pager,Scene,ShelfNote,Shelved,Sprite,Stage,at,coverOf,pause } from './scene';
import { Spotify,Video,clockText,spotifyOf,usePlayer,videoOf } from './media';
import { sizes } from './scenes';

const of=(records,...wanted)=>records.filter(entry=>wanted.includes(entry.kind));
const shelves=['shelf1','shelf2','shelf3'],per=18;
const lastHeard=entry=>(entry.data?.listens||[]).map(item=>item.when).filter(Boolean).sort().at(-1)||'';
function useStep(id,profile,before) {
  // The record leaves its sleeve, crosses the room and settles on the platter.
  const [step,setStep]=useState(before?'returning':'sleeve');
  useEffect(()=>{let live=true;(async()=>{
    // Whatever was on the platter goes back into its own sleeve first.
    if(before){setStep('returning');await pause(120,profile);if(live)setStep('lifted');await pause(800,profile);if(live)setStep('home');await pause(700,profile);}
    if(!live)return;setStep('sleeve');await pause(700,profile);if(live)setStep('out');await pause(850,profile);if(live)setStep('platter');})();return()=>{live=false;};},[id]);
  return step;
}
function RecordStage({album,before,player,close,find,busy,error}) {
  const {profile,edit,save,say}=useDesk(),old=useLayout().look==='os';
  const step=useStep(album.id,profile,before),returning=['returning','lifted','home'].includes(step),shown=returning?before:album;
  const types=useFileTypes(album.assets||[]);
  const own=(album.assets||[]).filter(id=>types[id]?.startsWith('audio/')).map((id,index)=>({title:'My file '+(index+1),src:fileUrl(id)}));
  const previews=(album.data?.tracks||[]).filter(track=>track.preview).map(track=>({title:track.title,src:track.preview,full:track.seconds}));
  const spotify=spotifyOf(album.url),clip=videoOf(album.url);
  const ways=[own.length&&['files','My files'],previews.length&&['previews','Previews'],clip&&['video','YouTube'],spotify&&['spotify','Spotify']].filter(Boolean);
  const [way,setWay]=useState('');
  const [videoPlaying,setVideoPlaying]=useState(false);
  const chosen=ways.some(([id])=>id===way)?way:ways[0]?.[0]||'';
  const tracks=chosen==='files'?own:chosen==='previews'?previews:[];
  const mine=player.owner===album.id&&tracks.length>0;
  const playing=chosen==='video'?videoPlaying:mine&&player.playing;
  const share=mine&&player.length?player.time/player.length:0;
  const down=playing||mine&&player.time>0;
  const place={sleeve:[9,35],out:[70,35],platter:[161,30],returning:[161,30],lifted:[70,35],home:[9,35]}[step];
  const play=index=>player.start(tracks,index,album.id);
  const listens=album.data?.listens||[];
  return <Stage label={album.title+(old?' in the cassette deck':' on the turntable')} close={close} className="record-stage">
    {old?<div className="stage-art"><CassetteDeck title={shown.title} maker={shown.creator} playing={Boolean(playing)} ready={Boolean(chosen)} share={share} time={mine?player.time:0}/></div>:<div className="stage-art" data-step={step}><div className="stage-units" style={{'--wide':360}}>
      <Sprite name="turntable" x={130} y={12}/>
      <span className="sleeve" key={shown.id} style={at(8,34,112,112)}><Jacket entry={shown} shape="album"/></span>
      <span className="disc-spot" key={'disc'+shown.id} style={{width:'calc(var(--u)*110)',height:'calc(var(--u)*110)',transform:`translate(calc(var(--u)*${place[0]}),calc(var(--u)*${place[1]}))`}}><span className={'vinyl'+(playing?' spinning':'')}><img src="/rooms/disc.png" alt=""/>{coverOf(shown)?<img className="vinyl-label" src={fileUrl(coverOf(shown))} alt="" onError={event=>{event.currentTarget.hidden=true;}}/>:null}<i/></span></span>
      <Sprite name="tonearm" x={279} y={25} className="tonearm" style={{transformOrigin:`${31/sizes.tonearm[0]*100}% ${16/sizes.tonearm[1]*100}%`,transform:`rotate(${step==='platter'&&down?22+share*16:0}deg)`}}/>
    </div></div>}
    <div className="stage-side form"><p className="eyebrow">{returning?'Putting '+before.title+' back in its sleeve':playing?'Now playing':mine&&player.waiting?'Waiting for the sound…':chosen?(old?'In the deck':'On the turntable'):'In your collection'}</p><h2>{album.title}</h2><p>{[album.creator,album.data?.year,album.category].filter(Boolean).join(' · ')}</p><Stars value={album.rating}/>
      {ways.length>1&&<div className="tabs" role="group" aria-label="Play from">{ways.map(([id,label])=><button type="button" key={id} className={chosen===id?'active':''} aria-pressed={chosen===id} onClick={()=>{player.pause();setWay(id);}}>{label}</button>)}</div>}
      {tracks.length>0&&<div className="deck">
        <div className="deck-keys"><button className="square" aria-label="Previous track" disabled={!mine||tracks.length<2} onClick={()=>player.go(-1)}><SkipBack size={16}/></button><button className="deck-play" aria-label={playing?'Pause':'Play'} disabled={step!=='platter'} onClick={()=>mine&&player.track?player.toggle():play(0)}>{playing?<Pause size={22}/>:<Play size={22}/>}</button><button className="square" aria-label="Next track" disabled={!mine||tracks.length<2} onClick={()=>player.go(1)}><SkipForward size={16}/></button><label className="volume"><Volume2 size={15}/><input type="range" aria-label="Volume" min="0" max="1" step=".05" value={player.volume} onChange={event=>player.setVolume(Number(event.target.value))}/></label></div>
        <div className="deck-line"><span>{clockText(mine?player.time:0)}</span><input type="range" aria-label="Position in the track" min="0" max={mine&&player.length||1} step=".1" value={mine?Math.min(player.time,player.length||1):0} disabled={!mine||!player.length} onChange={event=>player.seek(Number(event.target.value))}/><span>{clockText(mine?player.length:0)}</span></div>
        <ol className="track-list">{tracks.map((track,index)=><li key={index}><button type="button" aria-current={mine&&player.index===index?'true':undefined} disabled={step!=='platter'} onClick={()=>play(index)}><span>{track.title}</span>{track.full&&<small>{clockText(track.full)}</small>}</button><button type="button" className="heart" aria-label={(album.data?.songs?.includes(track.title)?'Remove from':'Add to')+' favorite tracks: '+track.title} aria-pressed={Boolean(album.data?.songs?.includes(track.title))} onClick={()=>{const songs=album.data?.songs||[],title=track.title.slice(0,60);save({...album,data:{...album.data,songs:songs.includes(title)?songs.filter(name=>name!==title):[...songs,title]}},true,true);}}><LiquidHeart size={13} on={album.data?.songs?.includes(track.title.slice(0,60))}/></button></li>)}</ol>
        {chosen==='previews'&&<small className="muted">Official 30-second previews, courtesy of Apple Music. The full album is one click away below.</small>}</div>}
      {chosen==='video'&&<Video className="clip" id={clip} title={album.title+' on YouTube'} onPlaying={setVideoPlaying}/>}
      {chosen==='spotify'&&<><Spotify path={spotify} title={album.title+' on Spotify'}/><small className="muted">Spotify’s player doesn’t tell this room when it is playing, so the record stays still.</small></>}
      {!ways.length&&<p>Nothing to play yet. Look for official previews, add audio files you own, or paste a Spotify or YouTube link into the record.</p>}
      <Failure text={error}/>
      <div className="form-actions">{!previews.length&&<button data-busy={busy||undefined} className="primary" disabled={busy} onClick={find}><Disc3 size={15}/>{busy?'Looking…':'Find official previews'}</button>}{album.url&&<a className="button" href={album.url} target="_blank" rel="noreferrer">Open the album<ExternalLink size={14}/></a>}<FilePicker label="Add my audio" accept="audio/*" onAdd={id=>save({...album,assets:[...album.assets||[],id]},true,true).then(done=>done&&say('Audio added to '+album.title+'.'))}/></div>
      <div className="form-actions"><button className="button" aria-pressed={Boolean(album.favorite)} onClick={()=>save({...album,favorite:!album.favorite},true)}><LiquidHeart on={album.favorite}/>{album.favorite?'A favorite':'Favorite'}</button><button className="button" onClick={()=>edit('album',album)}><Pencil size={14}/>Edit, cover and shelf</button></div>
      <small className="muted">{listens.length?'Listened on '+plural(listens.length,'day')+', last '+shortDate(lastHeard(album))+'.':'Days you play it here are added to its listening history.'}{album.notes?' “'+album.notes.slice(0,160)+'”':''}</small></div>
  </Stage>;
}
export function RecordRoom({lookup}) {
  const {records,today,edit,save,say}=useDesk();
  const albums=of(records,'album');
  const [picked,setPicked]=useState('');
  const [drawer,setDrawer]=useState('');
  const [shelf,setShelf]=useState('');
  const [page,setPage]=useState(0);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const latest=useRef(records);latest.current=records;
  const drawerBox=useRef();
  const player=usePlayer({
    onHeard:async id=>{const album=latest.current.find(entry=>entry.id===id);if(album&&!album.data?.listens?.some(item=>item.when===today))await save({...album,data:{...album.data,listens:[...album.data?.listens||[],{when:today}].slice(-400)}},true,true);},
    onFail:()=>setError('This track could not be played. The preview may have moved. Look for previews again, or open the album in its own service.'),
  });
  const groups=useMemo(()=>{
    const unique=pick=>[...new Set(albums.flatMap(pick).filter(Boolean))].sort((a,b)=>a.localeCompare(b));
    return [['','Everything'],['favorites','Pinned favorites'],['recent','Recently played'],['repeat','On repeat'],...unique(entry=>[entry.data?.collection]).map(name=>['c:'+name,name]),...unique(entry=>[entry.category]).map(name=>['g:'+name,name]),...unique(entry=>entry.data?.mood||[]).map(name=>['m:'+name,'Mood: '+name])];
  },[records]);
  const list=useMemo(()=>{
    if(shelf==='favorites')return albums.filter(entry=>entry.favorite||entry.pinned);
    if(shelf==='recent')return albums.filter(lastHeard).sort((a,b)=>lastHeard(b).localeCompare(lastHeard(a)));
    if(shelf==='repeat')return albums.filter(entry=>entry.data?.obsession);
    const [type,name]=[shelf.slice(0,2),shelf.slice(2)];
    const chosen=type==='c:'?albums.filter(entry=>entry.data?.collection===name):type==='g:'?albums.filter(entry=>entry.category===name):type==='m:'?albums.filter(entry=>entry.data?.mood?.includes(name)):albums;
    return pinnedFirst([...chosen].sort((a,b)=>(a.creator||'').localeCompare(b.creator||'')||a.title.localeCompare(b.title)));
  },[records,shelf]);
  const pages=Math.max(1,Math.ceil(list.length/(per*3))),current=Math.min(page,pages-1);
  const album=albums.find(entry=>entry.id===picked),onDeck=albums.find(entry=>entry.id===player.owner);
  const [before,setBefore]=useState(null);
  const pick=entry=>{const other=player.owner&&player.owner!==entry.id;setBefore(other?onDeck:null);setError('');setPicked(entry.id);if(other)player.eject();};
  const show=id=>{setDrawer(drawer===id?'':id);setTimeout(()=>drawerBox.current?.scrollIntoView({block:'nearest',behavior:'smooth'}));};
  async function find() {
    setBusy(true);setError('');
    try{
      const found=await api('tracks?'+new URLSearchParams({title:album.title,artist:album.creator||''}));
      if(!found.tracks.some(track=>track.preview))throw new Error('Apple Music lists this album without previews.');
      let assets=album.assets||[];
      if(!assets.length&&found.cover)try{assets=[(await api('lookup/cover','POST',{url:found.cover,name:found.title.slice(0,140)})).id];}catch{/* The record is fine without a cover. */}
      const saved=await save({...album,assets,url:album.url||found.url||'',creator:album.creator||found.artist||'',category:album.category||found.genre,data:{...album.data,year:album.data?.year||found.year,apple:found.id,tracks:found.tracks}},true,true);
      if(saved)say('Found “'+found.title+'” by '+found.artist+'.');
    }catch(failure){setError(failure.message);}
    finally{setBusy(false);}
  }
  const drawers={playlists:['playlists.crate',['playlist'],'Playlists open in the service you already use.'],songs:['songs_and_artists.txt',['song','artist'],'Songs and artists you want to remember.'],concerts:['concerts.tickets',['concert'],'Keep the ticket stub here.']};
  const emptyShelf=<ShelfNote x={214} y={122} action={albums.length?'Add an album':'Add your first album'} onClick={()=>edit('album')}>{albums.length?'Nothing on this shelf yet.':'These shelves are waiting for the first record you love.'}</ShelfNote>;
  return <><Scene room="music" label="Record room" stage={album&&<RecordStage key={album.id} {...{album,before,player,find,busy,error}} close={()=>setPicked('')}/>}
    shelf={<CoverShelf label="Records on this shelf" kind="album" items={list.slice(current*per*3,(current+1)*per*3)} onPick={pick} note={entry=>entry.favorite?'favorite':''}>{emptyShelf}</CoverShelf>}
    below={<div className="scene-tools"><label>Shelf<select value={shelf} onChange={event=>{setShelf(event.target.value);setPage(0);}}>{groups.map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><Pager page={current} pages={pages} setPage={setPage} label="Shelves"/><button className="primary" onClick={()=>edit('album',null,{date:''})}><Plus size={15}/>Album</button></div>}
    spots={[{place:[24,96,92,50],name:onDeck?onDeck.title:'Turntable',detail:onDeck?(player.playing?'Playing '+player.track.title:'Paused'):albums.length?'Pick a record from the shelf':'Add your first album',act:()=>onDeck?pick(onDeck):albums.length?pick(list[0]||albums[0]):edit('album')},
      {place:'crate',name:'Playlists',detail:plural(of(records,'playlist').length,'playlist'),act:()=>show('playlists')},{place:'posters',name:'Concerts',detail:plural(of(records,'concert').length,'ticket'),act:()=>show('concerts')},{place:'bed',name:'Songs and artists',detail:plural(of(records,'song','artist').length,'entry','entries'),act:()=>show('songs')}]}>
      <Sprite name={onDeck?'deckOn':'deck'} x={34} y={115} className={player.playing?'deck-playing':''}/>
      <Shelved room="music" boxes={shelves} per={per} items={list.slice(current*per*3,(current+1)*per*3)} kind="album" onPick={pick} note={entry=>entry.favorite?'favorite':''}/>
      {!list.length&&emptyShelf}
    </Scene>
    {!albums.length&&lookup}
    <div ref={drawerBox}>{drawer&&<Window title={drawers[drawer][0]} icon={drawer==='concerts'?'ticket':'music'} collapsible={false} tools={<button className="window-button" onClick={()=>setDrawer('')} aria-label="Close this drawer">×</button>}><div className="window-body"><p className="muted">{drawers[drawer][2]}</p><RecordList entries={of(records,...drawers[drawer][1]).sort((a,b)=>(b.date||'').localeCompare(a.date||''))} empty="Empty for now."/><div className="action-list">{drawers[drawer][1].map(kind=><TextButton key={kind} icon={Plus} onClick={()=>edit(kind)}>{kinds[kind][0]}</TextButton>)}</div></div></Window>}</div>
  </>;
}
