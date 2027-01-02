import React,{ useEffect,useRef,useState } from 'react';
import { ArrowDownToLine,FileText,Image,Link2,Pencil,Pin,Plus,Printer,RotateCw } from './glyphs.js';
import { download,fileUrl } from './model';
import { Actions,Empty,Floating,Window } from './components';
import { useDesk } from './desk';
import { renderCollage } from './collage';
import { imagesToPdf } from './pdf';
import { PictureDrop } from './fields';
import { cents,jarTotal } from './engine';
import { useAmounts } from './moneykit';

const looks={'':'As it comes',polaroid:'Polaroid',note:'Sticky note',index:'Index card',scrap:'Torn paper',taped:'Taped up'};
const pins=['#a56151','#4d7391','#6b7f4e','#d9ae55','#8c7ba6'];
const seedOf=id=>[...String(id)].reduce((sum,letter)=>(sum*31+letter.charCodeAt(0))%997,7);
const clamp=(value,low,high)=>Math.min(high,Math.max(low,value));
const startBoards=['Five-year vision','Career','Home','Travel','Wellness'];
const boardOf=entry=>entry.category||startBoards[0];
/* The wall itself. A card is pinned with its own small tilt, and can be carried by its pin, by hand or by arrow keys. */
function Wall({cards}) {
  const {edit,save,records}=useDesk();
  const area=useRef(),held=useRef(),drag=useRef(null);
  const [moving,setMoving]=useState(null);
  const [picked,setPicked]=useState('');
  const height=Math.max(560,Math.ceil(cards.length/3)*230+90);
  const place=(entry,index)=>entry.position||{x:4+index%3*32,y:(24+Math.floor(index/3)*230)*100/height,width:27};
  const front=Math.max(0,...cards.map(entry=>entry.data?.top||0));
  function adjust(entry,index,{x=0,y=0,width=0,...values}){
    const from=place(entry,index),size=clamp(from.width+width,15,75);
    save({...entry,position:{width:size,x:clamp(from.x+x,0,100-size),y:clamp(from.y+y,0,88)},data:{...entry.data,...values}},true,true);
  }
  return <div className="cork-wall" ref={area} style={{'--wall':height+'px'}}>
    {!cards.length&&<div className="bare-wall"><Empty>An empty wall is a good beginning. Pin up a photo, a line you like, or the name of a place.</Empty></div>}
    {cards.map((entry,index)=>{
      const seed=seedOf(entry.id),at=moving?.id===entry.id?moving.position:place(entry,index),look=entry.data?.look||(entry.asset?'polaroid':['note','index','scrap'][seed%3]),goal=records.find(item=>item.id===entry.data?.goal);
      return <article className={'pinned look-'+look+(picked===entry.id?' picked':'')} key={entry.id} data-record={entry.id} style={{left:at.x+'%',top:at.y+'%',width:at.width+'%','--tilt':(entry.data?.tilt??seed%9-4)+'deg','--pin':entry.data?.pin||pins[seed%pins.length],'--note':['#f6e3a1','#d3e1ea','#efd9d8','#d5dcc8'][seed%4],zIndex:moving?.id===entry.id?99:Math.min(40,entry.data?.top||0)}}>
        <button type="button" className="push-pin" aria-label={'Move '+entry.title+'. Drag, or use the arrow keys.'} aria-expanded={picked===entry.id} ref={picked===entry.id?held:undefined}
          onPointerDown={event=>{const rect=area.current.getBoundingClientRect();drag.current={rect,x:event.clientX,y:event.clientY,from:place(entry,index),far:false};event.currentTarget.setPointerCapture(event.pointerId);}}
          onPointerMove={event=>{const held=drag.current;if(!held)return;const dx=event.clientX-held.x,dy=event.clientY-held.y;if(Math.abs(dx)+Math.abs(dy)>4)held.far=true;if(held.far)setMoving({id:entry.id,position:{...held.from,x:clamp(held.from.x+dx*100/held.rect.width,0,100-held.from.width),y:clamp(held.from.y+dy*100/held.rect.height,0,88)}});}}
          onPointerUp={async()=>{const held=drag.current;drag.current=null;if(held?.far&&moving){const position=moving.position;await save({...entry,position,data:{...entry.data,top:front+1}},true,true);setMoving(null);}}} onPointerCancel={()=>{drag.current=null;setMoving(null);}}
          onClick={event=>{if(event.detail===0||!moving)setPicked(picked===entry.id?'':entry.id);}} onKeyDown={event=>{const step={ArrowLeft:[-3,0],ArrowRight:[3,0],ArrowUp:[0,-3],ArrowDown:[0,3]}[event.key];if(step){event.preventDefault();adjust(entry,index,{x:step[0],y:step[1]});}}}><Pin size={12} aria-hidden="true"/></button>
        {entry.asset&&<img src={fileUrl(entry.asset)} alt={entry.title} draggable={false}/>}
        <button type="button" className="card-title" onClick={()=>edit('vision',entry)}>{entry.title}</button>{entry.notes&&<p>{entry.notes}</p>}{goal&&<small>For {goal.title}</small>}<PinCost entry={entry}/>{entry.url&&<a href={entry.url} target="_blank" rel="noreferrer">Open inspiration</a>}
        {picked===entry.id&&<Floating anchor={held} close={()=>setPicked('')} className="pin-tools" label={'Arrange '+entry.title}><button type="button" className="square" aria-label={'Shrink '+entry.title} onClick={()=>adjust(entry,index,{width:-4})}>−</button><button type="button" className="square" aria-label={'Enlarge '+entry.title} onClick={()=>adjust(entry,index,{width:4})}>+</button><button type="button" className="square" aria-label={'Turn '+entry.title} onClick={()=>adjust(entry,index,{tilt:((entry.data?.tilt??seed%9-4)+3+15)%31-15})}><RotateCw size={13}/></button><button type="button" className="button" onClick={()=>adjust(entry,index,{top:front+1})}>Bring forward</button><button type="button" className="button" onClick={()=>adjust(entry,index,{pin:pins[(pins.indexOf(entry.data?.pin||pins[seed%pins.length])+1)%pins.length]})}>Another pin</button><label><span className="visually-hidden">How it looks</span><select value={entry.data?.look||''} onChange={event=>adjust(entry,index,{look:event.target.value||undefined})}>{Object.entries(looks).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label></Floating>}
      </article>;})}
  </div>;
}
// The picture that leaves the app is drawn from the same places on the wall, with the collage page's own pen.
function picture(cards) {
  const height=Math.max(560,Math.ceil(cards.length/3)*230+90),wide=1000;
  return renderCollage({paper:'kraft',ratio:height/wide>1?'page':height/wide>.8?'square':'wide',elements:cards.flatMap((entry,index)=>{
    const at=entry.position||{x:4+index%3*32,y:(24+Math.floor(index/3)*230)*100/height,width:27},tall=height/wide>1?129.4:height/wide>.8?100:62.5,y=at.y*tall/100,r=entry.data?.tilt??seedOf(entry.id)%9-4,seed=seedOf(entry.id);
    return entry.asset?[{type:'photo',asset:entry.asset,frame:'polaroid',text:entry.title.slice(0,40),x:at.x,y,w:at.width,h:at.width*.95,r}]:[{type:'note',text:entry.title+(entry.notes?'\n'+entry.notes.slice(0,160):''),color:['yellow','blue','pink','green'][seed%4],font:'hand',size:2.4,x:at.x,y,w:at.width,h:at.width*.62,r}];
  })},2000);
}
// What a dream might cost, and how full its jar is. Only for a card someone gave a price or a jar.
function PinCost({entry}) {
  const {records,profile}=useDesk(),{cash}=useAmounts(),jar=records.find(item=>item.kind==='saving'&&item.id===entry.data?.jar),share=jar?.target?Math.min(100,Math.max(0,Math.floor(jarTotal(jar,records)/cents(jar.target)*100))):null;
  if(!entry.data?.cost&&!jar)return null;
  return <small className="pin-cost">{entry.data.cost>0&&<span>Around {cash(cents(entry.data.cost),jar?.currency||profile?.currency)}</span>}{jar&&<button type="button" className="inline-link" onClick={()=>{location.hash='budget/savings/main/'+jar.id;}}>{jar.title}{share===null?'':', '+share+'% saved'}</button>}</small>;
}
export function Board() {
  const {records,edit,open,say,save}=useDesk();
  const cards=records.filter(entry=>entry.kind==='vision'&&!entry.data?.statement);
  const [board,setBoard]=useState(()=>{try{return sessionStorage.getItem('everforward-board')||startBoards[0];}catch{return startBoards[0];}});
  const [naming,setNaming]=useState(null);
  const [busy,setBusy]=useState('');
  useEffect(()=>{try{sessionStorage.setItem('everforward-board',board);}catch{/* Storage may be turned off. */}},[board]);
  const boards=[...new Set([...startBoards,...cards.map(boardOf),board])],mine=cards.filter(entry=>boardOf(entry)===board);
  async function take(kind){setBusy(kind);try{const canvas=await picture(mine),name=board.toLowerCase().replace(/[^a-z0-9]+/g,'-')||'board';if(kind==='pdf')download(await imagesToPdf([{canvas,width:10,height:10*canvas.height/canvas.width}]),name+'.pdf','application/pdf');else{const blob=await new Promise(done=>canvas.toBlob(done,'image/png'));download(blob,name+'.png','image/png');}}catch(failure){say(failure.message||'The board could not be drawn.');}finally{setBusy('');}}
  return <Window title="vision_board.canvas" icon="corkboard" collapsible={false} className="board-window"><div className="window-body">
    <div className="widget-heading board-actions"><label>Board<select aria-label="Board" value={board} onChange={event=>setBoard(event.target.value)}>{boards.map(name=><option key={name}>{name}</option>)}</select></label>
      {naming!==null&&<form className="button-group" onSubmit={event=>{event.preventDefault();const name=naming.trim();if(name)setBoard(name);setNaming(null);}}><input aria-label="Name of the new board" autoFocus maxLength={80} value={naming} onChange={event=>setNaming(event.target.value)}/><button className="button">Hang it up</button></form>}
      <div className="button-group"><Actions name="Board tools"><button className="button" onClick={()=>setNaming('')}><Pencil size={14}/>New board</button>{!!mine.length&&<><button className="button" disabled={Boolean(busy)} onClick={()=>take('png')}><ArrowDownToLine size={15}/>{busy==='png'?'Drawing…':'PNG'}</button><button className="button" disabled={Boolean(busy)} onClick={()=>take('pdf')}><FileText size={15}/>{busy==='pdf'?'Drawing…':'PDF'}</button><button className="button" onClick={()=>window.print()}><Printer size={15}/>Print board</button><button className="button" onClick={()=>open('share',{title:board,items:mine})}><Link2 size={15}/>Share a link</button></>}<small className="wall-hint">Carry a card by its pin, or press the pin for size, tilt and paper. Pictures can be dropped or pasted onto the board.</small></Actions><button className="button" onClick={()=>open('visionPhoto',{category:board})}><Image size={15}/>Add image</button><button className="primary" onClick={()=>edit('vision',null,{category:board})}><Plus size={15}/>Add note</button></div></div>
    <PictureDrop hint={'Pin it to '+board} onAdd={async(id,file)=>{if(await save({kind:'vision',title:(file.name||'').replace(/\.[^.]+$/,'').slice(0,200)||'A picture',category:board,asset:id},true,true))say('Pinned to '+board+'.');}}><Wall key={board} cards={mine}/></PictureDrop>
  </div></Window>;
}
