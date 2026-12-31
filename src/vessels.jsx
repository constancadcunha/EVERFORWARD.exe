import React from 'react';
import { sizes } from './scenes';

// Jars, a glass and a piggy bank. Each is drawn in two halves so real notes, coins and water sit inside.
// `--v` is the size of one art pixel. Inside a room it follows the room, and elsewhere it is fixed.
const box=(x,y,w,h)=>({left:`calc(var(--v)*${x})`,top:`calc(var(--v)*${y})`,width:`calc(var(--v)*${w})`,height:`calc(var(--v)*${h})`});
const Half=({name})=><img src={`/rooms/${name}.png`} alt="" draggable="false" style={box(0,0,...sizes[name])}/>;
const frame=(name,unit,at)=>({'--v':typeof unit==='number'?unit+'px':unit,width:`calc(var(--v)*${sizes[name][0]})`,height:`calc(var(--v)*${sizes[name][1]})`,...at});
const jitter=(index,salt)=>((index*7919+salt*104729)%97)/97;
export function NoteJar({count,unit=1.6,at,className='',label}) {
  const shown=Math.min(45,count);
  return <span className={'vessel '+className} style={frame('jarBack',unit,at)} role={label?'img':undefined} aria-label={label} aria-hidden={label?undefined:true}><Half name="jarBack"/>
    {Array.from({length:shown},(_,index)=>{const kind=1+Math.floor(jitter(index,3)*4),[w,h]=sizes['note'+kind];return <img key={index} className="jar-note-bit" src={`/rooms/note${kind}.png`} alt="" style={{...box(10+(index%5)*11.4+jitter(index,1)*8,96-Math.floor(index/5)*7.4-jitter(index,2)*4,w,h),'--turn':Math.round(jitter(index,5)*70-35)+'deg','--wait':-jitter(index,9)*6+'s'}}/>;})}
    <Half name="jarFront"/></span>;
}
const kinds={'Jam jar':['jarBack','jarFront',[9,37,72,72],'inset(0 round 0 0 20% 20%)'],'Piggy bank':['piggyBack','piggyFront',[16,20,88,65],'ellipse(50% 50%)'],Suitcase:['caseBack','caseFront',[11,29,98,59],'none'],'Little house':['houseBack','houseFront',[21,49,78,53],'none']};
export function SavingsVessel({style,filled,unit=1.2,at,label}) {
  const [back,front,[x,y,w,h],clip]=kinds[style]||kinds['Jam jar'],level=Math.min(1,Math.max(0,filled||0));
  return <span className="vessel" style={frame(back,unit,at)} role={label?'img':undefined} aria-label={label} aria-hidden={label?undefined:true}><Half name={back}/><span className="coins" style={{...box(x,y,w,h),clipPath:clip}}><i style={{height:level?Math.max(6,level*100)+'%':0}}/></span><Half name={front}/></span>;
}
export function WaterGlass({filled,unit=1.6,at,label}) {
  const level=Math.min(1,Math.max(0,filled||0));
  return <span className="vessel" style={frame('glassBack',unit,at)} role={label?'img':undefined} aria-label={label} aria-hidden={label?undefined:true}><Half name="glassBack"/><span className="glass-water" style={box(4,13,68,95)}><i style={{height:level*100+'%'}}/></span><Half name="glassFront"/></span>;
}
