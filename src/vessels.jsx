import React from 'react';
import { sizes } from './scenes';
import { useLayout } from './components';

// Jars, a glass and a piggy bank. Each is drawn in two halves so real notes, coins and water sit inside.
// `--v` is the size of one art pixel. Inside a room it follows the room, and elsewhere it is fixed.
const box=(x,y,w,h)=>({left:`calc(var(--v)*${x})`,top:`calc(var(--v)*${y})`,width:`calc(var(--v)*${w})`,height:`calc(var(--v)*${h})`});
const Half=({name})=><img src={`/rooms/${name}.png`} alt="" draggable="false" style={box(0,0,...sizes[name])}/>;
const frame=(name,unit,at)=>({'--v':typeof unit==='number'?unit+'px':unit,width:`calc(var(--v)*${sizes[name][0]})`,height:`calc(var(--v)*${sizes[name][1]})`,...at});
const jitter=(index,salt)=>((index*7919+salt*104729)%97)/97;
/* The old computer draws the same things flat, in ink and one colour, on a grid of 24 by 28.
   `out` is the outline, `room` is what can fill up, `more` is drawn on top. */
const flat={
  jar:{out:'M6 1h12v5h-1v1h2v1h1v1h1v16h-1v1h-1v1H5v-1H4v-1H3V9h1V8h1V7h2V6H6z',room:'M6 8h12v1h1v1h1v14h-1v1h-1v1H6v-1H5v-1H4V10h1V9h1z',more:<path fill="#d9435a" d="M7 2h10v3H7z"/>},
  piggy:{out:'M5 7h3v2h8v1h2v1h1v2h2v5h-2v2h-1v4h-4v-2H9v2H5v-4H4v-2H3v-7h1V9h1z',room:'M6 8h1v2h9v1h2v2h2v4h-2v2h-1v4h-2v-2H8v2H6v-4H5v-2H4v-5h1V9h1z',more:<><path fill="#1b1b22" d="M10 11h5v1h-5zM15 13h1v1h-1z"/><path fill="#f2a5b8" d="M19 14h1v3h-1z"/></>},
  case:{out:'M9 5h7v3h6v16H2V8h7zM10 6v2h5V6z',room:'M3 9h18v14H3z',more:<path fill="#1b1b22" d="M6 8h1v16H6zM17 8h1v16h-1z"/>},
  house:{out:'M12 2h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v2h-2v12H4V14H2v-2h1v-1h1v-1h1V9h1V8h1V7h1V6h1V5h1V4h1V3h1z',room:'M5 14h15v11H5z',more:<><path fill="#d9435a" d="M12 4h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1h1v1H4v-1h1v-1h1v-1h1V9h1V8h1V7h1V6h1V5h1z"/><path fill="#1b1b22" d="M10 19h5v7h-5z"/><path fill="#fbe9a4" d="M11 20h3v5h-3z"/></>},
  glass:{out:'M3 2h18v5h-1v7h-1v7h-1v5H6v-5H5v-7H4V7H3z',room:'M4 3h16v4h-1v7h-1v7h-1v4H7v-4H6v-7H5V7H4z'}};
function Flat({shape,level=0,fill='#f2c94c',notes=0,unit,at,label,wide}) {
  const {out,room,more}=flat[shape],tints=['#fbe9a4','#f2a5b8','#a9c6f2','#b9e0c0'],[,top,,tall]={jar:[4,8,16,18],piggy:[4,8,16,15],case:[3,9,18,14],house:[5,14,15,11],glass:[4,3,16,22]}[shape];
  const clip='flat-'+shape;
  return <svg className="vessel flat-vessel" viewBox="0 0 24 28" shapeRendering="crispEdges" style={{'--v':typeof unit==='number'?unit+'px':unit,width:`calc(var(--v)*${wide})`,height:'auto',...at}} role={label?'img':undefined} aria-label={label} aria-hidden={label?undefined:true}>
    <clipPath id={clip}><path d={room}/></clipPath><path fill="#1b1b22" fillRule="evenodd" d={out}/><path fill="#fffdf6" d={room}/>
    <g clipPath={`url(#${clip})`}>{level>0&&<><rect className="flat-level" x="0" width="24" y={top+tall*(1-Math.max(.06,level))} height={tall} fill={fill}/><rect x="0" width="24" y={top+tall*(1-Math.max(.06,level))} height=".7" fill="#fff8"/></>}
      {Array.from({length:Math.min(40,notes)},(_,index)=><g key={index} transform={`translate(${4.6+index%5*3} ${23-Math.floor(index/5)*2.1-(index%2?.5:0)})`}><rect width="3" height="2.2" fill="#1b1b22"/><rect x=".35" y=".35" width="2.3" height="1.5" fill={tints[(index*7)%4]}/></g>)}</g>{more}</svg>;
}
export function NoteJar({count,unit=1.6,at,className='',label}) {
  const old=useLayout().look==='os',shown=Math.min(45,count);
  if(old)return <Flat shape="jar" notes={count} wide={sizes.jarBack[0]} {...{unit,at,label}}/>;
  return <span className={'vessel '+className} style={frame('jarBack',unit,at)} role={label?'img':undefined} aria-label={label} aria-hidden={label?undefined:true}><Half name="jarBack"/>
    {Array.from({length:shown},(_,index)=>{const kind=1+Math.floor(jitter(index,3)*4),[w,h]=sizes['note'+kind];return <img key={index} className="jar-note-bit" src={`/rooms/note${kind}.png`} alt="" style={{...box(10+(index%5)*11.4+jitter(index,1)*8,96-Math.floor(index/5)*7.4-jitter(index,2)*4,w,h),'--turn':Math.round(jitter(index,5)*70-35)+'deg','--wait':-jitter(index,9)*6+'s'}}/>;})}
    <Half name="jarFront"/></span>;
}
const kinds={'Jam jar':['jarBack','jarFront',[9,37,72,72],'inset(0 round 0 0 20% 20%)'],'Piggy bank':['piggyBack','piggyFront',[16,20,88,65],'ellipse(50% 50%)'],Suitcase:['caseBack','caseFront',[11,29,98,59],'none'],'Little house':['houseBack','houseFront',[21,49,78,53],'none']};
export function SavingsVessel({style,filled,unit=1.2,at,label}) {
  const [back,front,[x,y,w,h],clip]=kinds[style]||kinds['Jam jar'],level=Math.min(1,Math.max(0,filled||0)),old=useLayout().look==='os';
  if(old)return <Flat shape={{'Piggy bank':'piggy',Suitcase:'case','Little house':'house'}[style]||'jar'} wide={90} {...{level,unit,at,label}}/>;
  return <span className="vessel" style={frame(back,unit,at)} role={label?'img':undefined} aria-label={label} aria-hidden={label?undefined:true}><Half name={back}/><span className="coins" style={{...box(x,y,w,h),clipPath:clip}}><i style={{height:level?Math.max(6,level*100)+'%':0}}/></span><Half name={front}/></span>;
}
export function WaterGlass({filled,unit=1.6,at,label}) {
  const level=Math.min(1,Math.max(0,filled||0)),old=useLayout().look==='os';
  if(old)return <Flat shape="glass" fill="#8fbcec" wide={sizes.glassBack[0]} {...{level,unit,at,label}}/>;
  return <span className="vessel" style={frame('glassBack',unit,at)} role={label?'img':undefined} aria-label={label} aria-hidden={label?undefined:true}><Half name="glassBack"/><span className="glass-water" style={box(4,13,68,95)}><i style={{height:level*100+'%'}}/></span><Half name="glassFront"/></span>;
}
