import React,{ useState } from 'react';
import { Plus } from './glyphs.js';
import { useDesk } from './desk';
import { inkColors,inkHex } from './strokes.js';

const part=value=>Math.round(value).toString(16).padStart(2,'0');
export function hexFrom([hue,strength,light]) {
  const s=strength/100,l=light/100,reach=s*Math.min(l,1-l),at=step=>{const k=(step+hue/30)%12;return 255*(l-reach*Math.max(-1,Math.min(k-3,9-k,1)));};
  return '#'+part(at(0))+part(at(8))+part(at(4));
}
export function slidersFrom(hex) {
  const [r,g,b]=[1,3,5].map(at=>parseInt(hex.slice(at,at+2),16)/255),high=Math.max(r,g,b),low=Math.min(r,g,b),l=(high+low)/2,wide=high-low;
  if(!wide)return [0,0,Math.round(l*100)];
  const hue=high===r?(g-b)/wide+(g<b?6:0):high===g?(b-r)/wide+2:(r-g)/wide+4;
  return [Math.round(hue*60),Math.round(wide/(1-Math.abs(2*l-1))*100),Math.round(l*100)];
}
export const isHex=value=>/^#[0-9a-f]{6}$/.test(value||'');
const typed=text=>{const value=text.trim().toLowerCase().replace(/^#?/,'#'),whole=/^#[0-9a-f]{3}$/.test(value)?'#'+[...value.slice(1)].map(letter=>letter+letter).join(''):value;return isHex(whole)?whole:'';};
/* Three sliders and a code: any colour there is, the same on every screen. */
export function ColorMaker({value,onChange,children}) {
  const [slides,setSlides]=useState(()=>slidersFrom(isHex(value)?value:'#1f4fa8')),[code,setCode]=useState(null);
  const hex=isHex(value)?value:hexFrom(slides),[hue,strength,light]=slides;
  const slide=(at,next)=>{const all=slides.map((old,index)=>index===at?Number(next):old);setSlides(all);setCode(null);onChange(hexFrom(all));};
  const tracks=[['Colour',360,'linear-gradient(90deg,'+[0,60,120,180,240,300,360].map(step=>`hsl(${step} 85% 50%)`).join()+')'],['Strength',100,`linear-gradient(90deg,hsl(${hue} 0% ${light}%),hsl(${hue} 100% ${light}%))`],['Lightness',100,`linear-gradient(90deg,#000,hsl(${hue} ${strength}% 50%),#fff)`]];
  return <div className="color-maker"><span className="color-now" style={{background:hex}} aria-hidden="true"/>
    {tracks.map(([name,max,track],at)=><label key={name}>{name}<input type="range" min="0" max={max} value={slides[at]} style={{'--track':track}} onChange={event=>slide(at,event.target.value)}/></label>)}
    <label className="color-code">Code<input maxLength={7} spellCheck="false" autoCapitalize="none" value={code??hex} onChange={event=>{setCode(event.target.value);const next=typed(event.target.value);if(next){setSlides(slidersFrom(next));onChange(next);}}} onBlur={()=>setCode(null)} onKeyDown={event=>{if(event.key==='Enter')event.preventDefault();}}/></label>{children}</div>;
}
export const Swatch=({color})=><i className={isHex(color)?undefined:'ink-'+color} style={isHex(color)?{background:color}:undefined}/>;
export const colorName=color=>inkColors[color]||color;
/* The colours that come with the app, the ones someone made, and a way to make another. */
export function Palette({title,colors,value,onPick,none}) {
  const {profile,saveSettings}=useDesk(),mine=profile?.inks||[],[making,setMaking]=useState('');
  const swatch=color=><button type="button" className="square ink-color" key={color} title={colorName(color)} aria-label={colorName(color)} aria-pressed={value===color} onMouseDown={event=>event.preventDefault()} onClick={()=>onPick(color)}><Swatch color={color}/></button>;
  if(making)return <div className="palette" role="group" aria-label="New colour"><span className="sheet-title">New colour</span><ColorMaker value={making} onChange={setMaking}><span className="button-group"><button type="button" className="primary" onClick={()=>{if(!mine.includes(making))saveSettings({inks:[...mine,making].slice(-24)});onPick(making);}}>Keep and use it</button><button type="button" className="button" onClick={()=>setMaking('')}>Back</button></span></ColorMaker></div>;
  return <div className="palette" role="group" aria-label={title}><span className="sheet-title">{title}</span><span className="ink-row">{none&&<button type="button" className="square ink-color" title={none} aria-label={none} aria-pressed={!value} onMouseDown={event=>event.preventDefault()} onClick={()=>onPick('')}><i className="ink-none"/></button>}{colors.map(swatch)}</span>
    {mine.length>0&&<><span className="sheet-title">My colours</span><span className="ink-row">{mine.map(swatch)}</span></>}
    <button type="button" onClick={()=>setMaking(isHex(value)?value:inkHex[value==='ink'?'blue':value]||inkHex.blue)}><Plus size={15}/>New colour</button>
    {mine.includes(value)&&<button type="button" onClick={()=>saveSettings({inks:mine.filter(color=>color!==value)})}>Take {value} out of my colours</button>}</div>;
}
