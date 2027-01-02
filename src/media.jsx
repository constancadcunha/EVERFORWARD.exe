import React,{ useEffect,useRef,useState } from 'react';
import { onPhone } from './twin';

const video=/(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#]*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/;
export const videoOf=url=>String(url||'').match(video)?.[1]||'';
export const spotifyOf=url=>{const found=String(url||'').match(/^https:\/\/open\.spotify\.com\/(?:intl-[a-z]+\/)?(album|playlist|track|artist|episode|show)\/([A-Za-z0-9]{10,40})/);return found?found[1]+'/'+found[2]:'';};
const host='https://www.youtube-nocookie.com';
// Inside the iPhone app, YouTube's player opens in a sheet of its own over the room. What it is doing there can't be heard here, so the room stays still.
function SheetVideo({id,title,start,className}) {
  const play=()=>onPhone.play(id);
  useEffect(()=>{if(start)play();},[id]);
  return <div className={'sheet-video '+className}><button type="button" className="button" aria-label={'Play '+title} onClick={play}>{start?'Play again':'Play the video'}</button></div>;
}
export function Video(props) {return onPhone?.play?<SheetVideo {...props}/>:<PageVideo {...props}/>;}
/* YouTube's own player. It reports what it is really doing, so the room only moves when something is playing. */
function PageVideo({id,title,onPlaying,onFail,start,className=''}) {
  const frame=useRef(),report=useRef({});
  report.current={onPlaying,onFail};
  useEffect(()=>{
    const hear=event=>{
      if(event.origin!==host||event.source!==frame.current?.contentWindow)return;
      let data;try{data=JSON.parse(event.data);}catch{return;}
      const state=data.event==='onStateChange'?data.info:data.info?.playerState;
      if(typeof state==='number')report.current.onPlaying?.(state===1);
      if(data.event==='onError'||data.info?.videoData?.errorCode)report.current.onFail?.();
    };
    window.addEventListener('message',hear);
    return()=>{window.removeEventListener('message',hear);report.current.onPlaying?.(false);};
  },[id]);
  const listen=()=>{
    const send=message=>frame.current?.contentWindow?.postMessage(JSON.stringify({id:'room',channel:'widget',...message}),host);
    send({event:'listening'});send({event:'command',func:'addEventListener',args:['onStateChange']});send({event:'command',func:'addEventListener',args:['onError']});
  };
  return <iframe ref={frame} className={className} title={title} onLoad={listen} allow="autoplay; encrypted-media; fullscreen; picture-in-picture" referrerPolicy="strict-origin-when-cross-origin" src={`${host}/embed/${id}?enablejsapi=1&playsinline=1&rel=0${start?'&autoplay=1':''}&origin=${encodeURIComponent(location.origin)}`}/>;
}
export function Spotify({path,title}) {
  return <iframe className="spotify" title={title} src={'https://open.spotify.com/embed/'+path} allow="encrypted-media; fullscreen; clipboard-write" loading="lazy" referrerPolicy="strict-origin-when-cross-origin"/>;
}
// One audio element for the whole room. `playing` is true only while the sound is really moving forward.
// A browser can announce “playing” when the speakers are stuck, so its word alone isn’t enough.
export function usePlayer({onHeard,onFail}) {
  const audio=useRef(null),heard=useRef({key:'',seconds:0,last:0}),calls=useRef({});
  calls.current={onHeard,onFail};
  const [state,setState]=useState({tracks:[],index:0,playing:false,time:0,length:0,volume:.8,owner:'',waiting:false});
  const live=useRef(state);live.current=state;
  const change=fields=>setState(current=>({...current,...fields}));
  if(!audio.current&&typeof Audio!=='undefined'){audio.current=new Audio();audio.current.preload='none';audio.current.volume=.8;}
  function start(tracks,index,owner,begin=true) {
    const next=(index+tracks.length)%tracks.length;
    change({tracks,index:next,owner,time:0,length:0,waiting:begin});
    audio.current.src=tracks[next].src;
    if(begin)audio.current.play().catch(failure=>{change({playing:false,waiting:false});if(failure.name!=='AbortError')calls.current.onFail?.();});
  }
  useEffect(()=>{
    const element=audio.current;
    const on={
      playing:()=>change({waiting:true}),pause:()=>change({playing:false,waiting:false}),waiting:()=>change({playing:false,waiting:true}),
      loadedmetadata:()=>change({length:Number.isFinite(element.duration)?element.duration:0}),
      error:()=>{if(element.getAttribute('src'))change({playing:false,waiting:false});},
      timeupdate:()=>{
        change({time:element.currentTime});
        const now=heard.current,owner=live.current.owner,step=element.currentTime-now.last;now.last=element.currentTime;
        if(now.key!==owner)Object.assign(now,{key:owner,seconds:0,told:false});
        if(step>0&&step<2)now.seconds+=step;
        if(now.seconds>10&&!now.told){now.told=true;calls.current.onHeard?.(owner);}
      },
      ended:()=>{const {tracks,index,owner}=live.current;if(index<tracks.length-1)start(tracks,index+1,owner);else change({playing:false,time:0});},
    };
    for(const [name,run] of Object.entries(on))element.addEventListener(name,run);
    let last=0;
    const watch=setInterval(()=>{
      const moving=!element.paused&&!element.ended&&element.currentTime>last,open=!element.paused&&!element.ended;last=element.currentTime;
      if(open&&(moving!==live.current.playing||moving===live.current.waiting))change({playing:moving,waiting:!moving});
    },350);
    return()=>{clearInterval(watch);for(const [name,run] of Object.entries(on))element.removeEventListener(name,run);element.pause();element.removeAttribute('src');};
  },[]);
  return {...state,track:state.tracks[state.index],start,
    toggle:()=>audio.current.paused?audio.current.play().catch(()=>calls.current.onFail?.()):audio.current.pause(),
    pause:()=>audio.current.pause(),
    go:step=>start(state.tracks,state.index+step,state.owner),
    seek:time=>{audio.current.currentTime=time;change({time});},
    volume:state.volume,setVolume:volume=>{audio.current.volume=volume;change({volume});},
    eject:()=>{audio.current.pause();audio.current.removeAttribute('src');change({tracks:[],index:0,owner:'',playing:false,time:0,length:0});}};
}
export const clockText=seconds=>Number.isFinite(seconds)?Math.floor(seconds/60)+':'+String(Math.floor(seconds%60)).padStart(2,'0'):'0:00';
