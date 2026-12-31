// Background sound made on this device, so nothing is streamed or licensed. It keeps playing while you move between pages.
export const ambiences={rain:'Rain on the window',waves:'Slow waves',hum:'Low, soft hum'};
let playing=null;
export const nowPlaying=()=>playing?.name||'';
const listeners=new Set();
export const ambienceStore={read:nowPlaying,subscribe:tell=>{listeners.add(tell);return()=>listeners.delete(tell);}};
const changed=()=>listeners.forEach(tell=>tell());
export function stopAmbience() {
  if(!playing)return;
  const {audio,level}=playing;playing=null;changed();
  level.gain.linearRampToValueAtTime(0,audio.currentTime+.4);
  setTimeout(()=>audio.close(),500);
}
export function playAmbience(name) {
  stopAmbience();
  if(!ambiences[name])return;
  const audio=new AudioContext();
  const buffer=audio.createBuffer(1,audio.sampleRate*6,audio.sampleRate),samples=buffer.getChannelData(0);
  let last=0;
  for(let i=0;i<samples.length;i++){const white=Math.random()*2-1;last=(last+.02*white)/1.02;samples[i]=name==='rain'?white*.35:last*3.2;}
  // Blend the end into the beginning so the loop has no click.
  const blend=audio.sampleRate/2;
  for(let i=0;i<blend;i++)samples[samples.length-blend+i]=samples[samples.length-blend+i]*(1-i/blend)+samples[i]*(i/blend);
  const noise=audio.createBufferSource();noise.buffer=buffer;noise.loop=true;noise.loopStart=.5;
  const filter=audio.createBiquadFilter();filter.type=name==='rain'?'bandpass':'lowpass';filter.frequency.value={rain:2600,waves:700,hum:220}[name];filter.Q.value=.4;
  const level=audio.createGain();level.gain.setValueAtTime(0,audio.currentTime);level.gain.linearRampToValueAtTime(.16,audio.currentTime+1);
  noise.connect(filter).connect(level).connect(audio.destination);
  if(name==='waves'){const swell=audio.createOscillator(),depth=audio.createGain();swell.frequency.value=.09;depth.gain.value=.09;swell.connect(depth).connect(level.gain);swell.start();}
  noise.start();
  playing={name,audio,level};changed();
}
