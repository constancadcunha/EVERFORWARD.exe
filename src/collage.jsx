import React,{ useEffect,useMemo,useRef,useState } from 'react';
import { ArrowDownToLine,ArrowLeft,Copy,Image,Layers,Link2,Plus,RotateCcw,RotateCw,Share2,Sticker,StickyNote,Tag,Trash2,Undo2 } from './glyphs.js';
import { download,fileUrl,preparePhoto,uploadFile } from './model';
import { Actions,Empty,Window } from './components';
import { useDesk } from './desk';
import { Pixel,drawSprite,nameOf,spriteRatio,stickers } from './pixels';
import { canShareFiles,imagesToPdf,shareImage } from './pdf';
import { Failure } from './forms';

// Positions and sizes use one unit: a hundredth of the page width. Screen and export share the same numbers.
export const papers={cream:['Cream paper','#f7f1e5'],white:['White','#ffffff'],blue:['Powder blue','#d3e1ea'],grid:['Graph paper','#fdfbf4'],lined:['Letter paper','#fffaf0'],dots:['Dotted paper','#f8f4ea'],kraft:['Kraft paper','#cdb08a'],gingham:['Gingham','#fdf6ee'],rose:['Dusty rose','#efd9d8'],sage:['Sage','#d5dcc8'],night:['Midnight','#26314a']};
export const ratios={wide:['Wide board',.625],square:['Square',1],page:['Portrait page',1.294],postcard:['Postcard',.667]};
const frames={none:'No frame',polaroid:'Polaroid',border:'White border',tape:'Taped',film:'Film',stamp:'Stamp edge',round:'Rounded',postcard:'Postcard',backdrop:'Full background'};
const fonts={hand:['Handwritten','"Bradley Hand","Segoe Print","Noteworthy","Comic Sans MS",cursive'],serif:['Serif','Georgia,"Times New Roman",serif'],mono:['Typewriter','"SFMono-Regular",Consolas,monospace'],sans:['Simple','"Avenir Next",Avenir,"Segoe UI",sans-serif']};
const noteColors={yellow:'#f6e3a1',cream:'#fff8e8',pink:'#f0ccc8',blue:'#c9dce8',green:'#d0dabd',none:'transparent',dark:'#26394a'};
const uid=()=>Math.random().toString(36).slice(2,10);
const clamp=(value,low,high)=>Math.min(high,Math.max(low,value));
const note=(x,y,w,h,text,extra={})=>({id:uid(),type:'note',x,y,w,h,text,color:'yellow',font:'hand',size:3.2,...extra});
const sticker=(name,x,y,w,r=0)=>({id:uid(),type:'sticker',sticker:name,x,y,w,h:w*spriteRatio(name),r});
const heading=(text,x,y,w,size=7)=>note(x,y,w,size*1.5,text,{color:'none',font:'serif',size});
export const templates={
  blank:['Blank page',()=>[]],
  annual:['A year I’m looking forward to',year=>[heading(String(year),4,3,40,10),...['Work and learning','Home and rest','People I love','Something brave','Places','How I want to feel'].map((text,index)=>note(5+(index%3)*31.5,22+Math.floor(index/3)*19,27,14,text,{r:[-2,1,2,1,-1,-2][index],color:['yellow','blue','pink','green','cream','yellow'][index]})),sticker('sun',84,3,10)]],
  fiveYear:['Five years from now',year=>[heading('Where I’m going',4,3,60),...Array.from({length:5},(_,index)=>note(3+index*19.3,20+(index%2)*8,17,26,(year+index)+'\n',{color:['cream','blue','green','pink','yellow'][index],font:'serif',size:3})),sticker('suitcase',4,50,9),sticker('star',88,4,8)]],
  career:['The work I want to do',()=>[heading('The work I want to do',4,3,80,6),note(5,17,42,18,'People and places I admire',{color:'blue'}),note(53,17,42,18,'Skills I’m building',{color:'green'}),note(5,39,42,18,'Work I want to make',{color:'pink'}),note(53,39,42,18,'My next small step',{color:'yellow'})]],
  polaroids:['Polaroid wall',()=>[heading('Little moments',6,4,60),note(6,100,60,10,'What I want to remember',{color:'none'}),sticker('camera',80,5,12,8),sticker('heart',84,104,7)]],
  trip:['A trip to keep',()=>[heading('Postcards from',6,5,70),{id:uid(),type:'ticket',x:55,y:20,w:38,h:15,title:'ADMIT ONE',text:'Place and date',r:4},note(8,70,46,20,'The best part was…',{color:'cream'}),sticker('stamp',82,42,11,6),sticker('suitcase',10,98,14)]],
};
export function starterElements(template,year) {return templates[template][1](year);}

function wrap(context,text,width) {
  return String(text||'').split('\n').flatMap(paragraph=>{
    const lines=[];let line='';
    for(const word of paragraph.split(' ')){
      const next=line?line+' '+word:word;
      if(line&&context.measureText(next).width>width){lines.push(line);line=word;}else line=next;
    }
    return [...lines,line];
  });
}
const readImage=(id)=>new Promise((resolve,reject)=>{const image=new window.Image();image.onload=()=>resolve(image);image.onerror=()=>reject(new Error('A photo on this page could not be loaded.'));image.src=fileUrl(id);});
function cover(context,image,x,y,w,h) {
  const scale=Math.max(w/image.width,h/image.height),sw=w/scale,sh=h/scale;
  context.drawImage(image,(image.width-sw)/2,(image.height-sh)/2,sw,sh,x,y,w,h);
}
function drawPaper(context,paper,width,height,u) {
  context.fillStyle=papers[paper]?.[1]||papers.cream[1];context.fillRect(0,0,width,height);
  context.fillStyle='#9fb6c455';
  if(paper==='grid')for(let i=0;i<Math.max(width,height);i+=2.5*u){context.fillRect(i,0,.12*u,height);context.fillRect(0,i,width,.12*u);}
  if(paper==='lined')for(let y=8*u;y<height;y+=4*u)context.fillRect(0,y,width,.14*u);
  if(paper==='dots')for(let y=1.5*u;y<height;y+=2.5*u)for(let x=1.5*u;x<width;x+=2.5*u)context.fillRect(x,y,.3*u,.3*u);
  if(paper==='gingham'){context.fillStyle='#c9797022';for(let i=0;i<Math.max(width,height);i+=8*u){context.fillRect(i,0,4*u,height);context.fillRect(0,i,width,4*u);}}
  if(paper==='night'){context.fillStyle='#fff8d8';for(let i=0;i<90;i++)context.fillRect((i*37.7%100)*u,(i*61.3%(height/u))*u,.25*u,.25*u);}
}
export async function renderCollage({elements=[],paper,ratio},width=2400) {
  const canvas=document.createElement('canvas');
  const u=width/100;
  canvas.width=width;canvas.height=Math.round(width*(ratios[ratio]?.[1]||.625));
  const context=canvas.getContext('2d');
  drawPaper(context,paper,canvas.width,canvas.height,u);
  const images=new Map(await Promise.all([...new Set(elements.map(item=>item.asset).filter(Boolean))].map(async id=>[id,await readImage(id)])));
  for(const item of elements){
    const w=item.w*u,h=(item.h||item.w)*u;
    context.save();
    context.translate((item.x)*u+w/2,(item.y)*u+h/2);
    context.rotate((item.r||0)*Math.PI/180);
    context.translate(-w/2,-h/2);
    if(item.type==='photo'){
      const image=images.get(item.asset);
      const pad={polaroid:.055*w,border:.04*w,stamp:.05*w,film:.09*w,postcard:.03*w}[item.frame]||0;
      const foot=item.frame==='polaroid'?.18*w:pad;
      if(pad){context.shadowColor='#0003';context.shadowBlur=.7*u;context.shadowOffsetY=.25*u;context.fillStyle=item.frame==='film'?'#1f1d1c':'#fffdf6';context.fillRect(0,0,w,h);context.shadowColor='transparent';}
      if(item.frame==='film'){context.fillStyle='#e9e2d2';for(let y=.02*w;y<h-.04*w;y+=.09*w){context.fillRect(.025*w,y,.04*w,.05*w);context.fillRect(w-.065*w,y,.04*w,.05*w);}}
      if(item.frame==='stamp'){context.fillStyle=papers[paper]?.[1]||'#f7f1e5';for(let i=0;i<=20;i++)for(const [x,y] of [[i*w/20,0],[i*w/20,h],[0,i*h/20],[w,i*h/20]]){context.beginPath();context.arc(x,y,.015*w,0,7);context.fill();}}
      if(item.frame==='round'){context.beginPath();context.roundRect(0,0,w,h,.06*w);context.clip();}
      cover(context,image,pad,item.frame==='film'?.02*w:pad,w-2*pad,h-(item.frame==='film'?.04*w:pad+foot));
      if(item.frame==='tape'){context.fillStyle='#f2dfb2cc';context.translate(w/2,0);context.rotate(-.05);context.fillRect(-.16*w,-.045*w,.32*w,.09*w);context.rotate(.05);context.translate(-w/2,0);}
      if(item.text){context.fillStyle='#3b332f';context.textAlign='center';context.font=`${.065*w}px ${fonts.hand[1]}`;if(['polaroid','postcard'].includes(item.frame))context.fillText(item.text,w/2,h-foot*.38,w*.9);}
    }else if(item.type==='sticker')drawSprite(context,item.sticker,0,0,w);
    else if(item.type==='tape'){context.globalAlpha=.8;context.fillStyle=item.color||'#afc7d9';context.fillRect(0,0,w,h);context.fillStyle='#ffffff66';for(let x=0;x<w;x+=1.6*u)context.fillRect(x,0,.8*u,h);}
    else{
      const ticket=item.type==='ticket';
      const color=ticket?'#f2dfb2':noteColors[item.color]??item.color??'transparent';
      if(color!=='transparent'){context.shadowColor='#0002';context.shadowBlur=.6*u;context.shadowOffsetY=.25*u;context.fillStyle=color;context.fillRect(0,0,w,h);context.shadowColor='transparent';}
      if(ticket){context.strokeStyle='#a56151';context.lineWidth=.25*u;context.strokeRect(.8*u,.8*u,w-1.6*u,h-1.6*u);}
      const size=(ticket?2.6:item.size||3.2)*u;
      context.fillStyle=ticket?'#7d4639':item.color==='dark'||item.color==='none'&&paper==='night'?'#fff8e8':'#33424d';
      context.textBaseline='top';context.font=`${size}px ${(fonts[ticket?'mono':item.font]||fonts.hand)[1]}`;
      let y=1.6*u;
      if(ticket&&item.title){context.font=`bold ${size*1.15}px ${fonts.mono[1]}`;context.fillText(item.title,2*u,2*u,w-4*u);context.font=`${size}px ${fonts.mono[1]}`;y=2*u+size*1.6;}
      for(const line of wrap(context,item.text,w-3.2*u)){if(y+size>h+.5*u)break;context.fillText(line,ticket?2*u:1.6*u,y);y+=size*1.3;}
    }
    context.restore();
  }
  return canvas;
}
const canvasBlob=(canvas,type='image/png')=>new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('The page could not be exported.')),type,.94));

function Element({item,selected,select,begin,keys,goalTitle}) {
  const unit=value=>value+'cqw';
  const box={left:unit(item.x),top:unit(item.y),width:unit(item.w),height:unit(item.h||item.w),transform:`rotate(${item.r||0}deg)`};
  const names={photo:'Photo'+(item.text?' “'+item.text+'”':''),note:'Note “'+(item.text||'').slice(0,40)+'”',sticker:nameOf(item.sticker||'heart')+' sticker',ticket:'Ticket “'+(item.title||'')+'”',tape:'Decorative tape'};
  return <div role="button" tabIndex={0} aria-pressed={selected} aria-label={names[item.type]+(goalTitle?', linked to '+goalTitle:'')} className={'collage-item type-'+item.type+' frame-'+(item.frame||'none')+(selected?' selected':'')} style={box}
    onPointerDown={event=>{select();begin(event,'move');}} onFocus={select} onKeyDown={keys}>
    {item.type==='photo'&&<><img src={fileUrl(item.asset)} alt={item.text||''} draggable={false}/>{item.text&&['polaroid','postcard'].includes(item.frame)&&<span className="photo-caption" style={{fontSize:unit(item.w*.065)}}>{item.text}</span>}</>}
    {item.type==='sticker'&&<Pixel name={item.sticker} size={100}/>}
    {item.type==='tape'&&<span className="washi" style={{'--washi':item.color||'#afc7d9'}}/>}
    {['note','ticket'].includes(item.type)&&<div className="collage-text" data-color={item.color||'none'} style={{fontFamily:fonts[item.type==='ticket'?'mono':item.font||'hand'][1],fontSize:unit(item.type==='ticket'?2.6:item.size||3.2),background:item.type==='ticket'?undefined:noteColors[item.color]}}>{item.title&&<strong>{item.title}</strong>}{item.text}</div>}
    {selected&&<span className="resize-handle" aria-hidden="true" onPointerDown={event=>{event.stopPropagation();begin(event,'resize');}}/>}
  </div>;
}

export function CollageEditor({record,close}) {
  const {records,save,edit,say,open}=useDesk();
  const [page,setPage]=useState(()=>({title:record.title,paper:record.data.paper||'cream',ratio:record.data.ratio||'wide',elements:record.data.elements||[]}));
  const latest=useRef(record);
  const [past,setPast]=useState([]);
  const [chosen,setChosen]=useState('');
  const [status,setStatus]=useState('Saved');
  const [panel,setPanel]=useState('');
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const area=useRef();
  const drag=useRef(null);
  const pending=useRef(null);
  const height=100*(ratios[page.ratio]?.[1]||.625);
  const item=page.elements.find(entry=>entry.id===chosen);
  const goals=records.filter(entry=>entry.kind==='goal');
  const photos=useMemo(()=>[...new Set(records.flatMap(entry=>['vision','photostrip','memory','trip','hobbyEntry','collage'].includes(entry.kind)?[entry.kind==='vision'||entry.kind==='photostrip'?entry.asset:'',...entry.kind==='collage'?[]:entry.assets||[],...(entry.data?.elements||[]).map(part=>part.asset)]:[]).filter(Boolean))],[records]);
  async function store(next){
    clearTimeout(pending.current);pending.current=null;setStatus('Saving…');
    const used=[...new Set(next.elements.map(part=>part.asset).filter(Boolean))];
    const saved=await save({...latest.current,title:next.title.trim()||'Untitled page',assets:used,data:{surface:record.data.surface,paper:next.paper,ratio:next.ratio,elements:next.elements}},true,true);
    if(saved){latest.current=saved;setStatus('Saved');}else setStatus('Not saved yet');
    return saved;
  }
  const newest=useRef(page);newest.current=page;
  const storing=useRef(Promise.resolve());
  function schedule(){setStatus('Unsaved changes');clearTimeout(pending.current);pending.current=setTimeout(()=>{storing.current=storing.current.then(()=>store(newest.current));},1200);}
  useEffect(()=>()=>{if(pending.current){clearTimeout(pending.current);storing.current.then(()=>store(newest.current));}},[]);
  function change(update,remember=true){
    const before=newest.current;
    if(remember)setPast(list=>[...list,before].slice(-60));
    setPage(current=>({...current,...(typeof update==='function'?update(current):update)}));schedule();
  }
  const patch=(id,values,remember=true)=>change(current=>({elements:current.elements.map(part=>part.id===id?{...part,...values}:part)}),remember);
  const add=part=>{change(current=>({elements:[...current.elements,part]}));setChosen(part.id);setPanel('');};
  function start(part,event,mode){
    if(event.button)return;
    const width=area.current.getBoundingClientRect().width;
    drag.current={id:part.id,mode,x:event.clientX,y:event.clientY,part,unit:width/100,moved:false,before:page};
    area.current.setPointerCapture(event.pointerId);
  }
  function move(event){
    const active=drag.current;if(!active)return;
    const dx=(event.clientX-active.x)/active.unit,dy=(event.clientY-active.y)/active.unit;
    if(!active.moved&&Math.hypot(dx,dy)<.4)return;
    if(!active.moved){active.moved=true;setPast(list=>[...list,active.before].slice(-60));}
    const {part}=active;
    if(active.mode==='move')patch(part.id,{x:clamp(part.x+dx,-part.w*.7,100-part.w*.3),y:clamp(part.y+dy,-(part.h||part.w)*.7,height-(part.h||part.w)*.3)},false);
    else{const w=clamp(part.w+dx,4,120);const free=['note','ticket','tape'].includes(part.type);patch(part.id,{w,h:free?clamp((part.h||part.w)+dy,2,160):(part.h||part.w)*w/part.w},false);}
  }
  function keys(part,event){
    const step=event.shiftKey?5:1;
    const move={ArrowLeft:{x:part.x-step},ArrowRight:{x:part.x+step},ArrowUp:{y:part.y-step},ArrowDown:{y:part.y+step},'+':{w:part.w*1.08,h:(part.h||part.w)*1.08},'=':{w:part.w*1.08,h:(part.h||part.w)*1.08},'-':{w:Math.max(4,part.w*.93),h:Math.max(2,(part.h||part.w)*.93)},'[':{r:(part.r||0)-5},']':{r:(part.r||0)+5}}[event.key];
    if(move){event.preventDefault();patch(part.id,move);}
    if(event.key==='Delete'||event.key==='Backspace'){event.preventDefault();remove(part.id);}
  }
  const remove=id=>{change(current=>({elements:current.elements.filter(part=>part.id!==id)}));setChosen('');};
  const layer=direction=>change(current=>{const list=[...current.elements],from=list.findIndex(part=>part.id===chosen),to=clamp(from+direction,0,list.length-1);list.splice(to,0,list.splice(from,1)[0]);return {elements:list};});
  async function placePhoto(id){
    try{
      const image=await readImage(id);const index=newest.current.elements.length;
      const w=30,frame=record.data.surface==='scrapbook'?'polaroid':'border';
      add({id:uid(),type:'photo',asset:id,x:8+(index*13)%55,y:12+(index*9)%30,w,h:w*clamp(image.height/image.width,.5,1.6)*.89+w*.23*(frame==='polaroid'?1:.35),r:[-3,2,-1,4][index%4],frame});
    }catch(failure){setError(failure.message);}
  }
  async function upload(files){
    setBusy(true);setError('');
    try{for(const file of files)await placePhoto((await uploadFile(await preparePhoto(file),true)).id);}
    catch(failure){setError(failure.message);}
    finally{setBusy(false);}
  }
  async function exportAs(kind){
    setBusy(true);setError('');
    try{
      const canvas=await renderCollage(page);const name=(page.title||'page').replace(/[^\p{L}\p{N}]+/gu,'-').toLowerCase();
      if(kind==='pdf')download(await imagesToPdf([{canvas,width:10,height:10*canvas.height/canvas.width}]),name+'.pdf');
      else if(kind==='share'){if(!await shareImage(await canvasBlob(canvas),name+'.png'))say('Sharing isn’t available in this browser. Download the image instead.');}
      else download(await canvasBlob(canvas,kind==='jpg'?'image/jpeg':'image/png'),name+'.'+kind);
    }catch(failure){setError(failure.message);}
    finally{setBusy(false);}
  }
  return <Window title={(record.data.surface==='scrapbook'?'scrapbook':'collage')+'.canvas'} icon="photos" collapsible={false}><div className="window-body collage-editor">
    <div className="widget-heading"><button className="button" onClick={async()=>{if(pending.current)await store(newest.current);close();}}><ArrowLeft size={14}/>All pages</button><input className="page-title" aria-label="Page title" value={page.title} maxLength={200} onChange={event=>change({title:event.target.value},false)}/><small role="status" className="muted">{status}</small></div>
    <div className="collage-tools" role="toolbar" aria-label="Add to the page">
      <button className="button" aria-expanded={panel==='photos'} onClick={()=>setPanel(panel==='photos'?'':'photos')}><Image size={14}/>Photos</button>
      <button className="button" onClick={()=>add(note(12,14,30,16,'Write something'))}><StickyNote size={14}/>Note</button>
      <button className="button" aria-expanded={panel==='stickers'} onClick={()=>setPanel(panel==='stickers'?'':'stickers')}><Sticker size={14}/>Stickers</button>
      <button className="button" onClick={()=>add({id:uid(),type:'ticket',x:20,y:18,w:36,h:14,title:'ADMIT ONE',text:'Where and when',r:-3})}><Tag size={14}/>Ticket</button>
      <button className="button" onClick={()=>add({id:uid(),type:'tape',x:20,y:10,w:24,h:4,r:-6,color:'#afc7d9'})}><Plus size={14}/>Tape</button>
      <button className="square" title="Undo" aria-label="Undo" disabled={!past.length} onClick={()=>{setPage(past.at(-1));setPast(past.slice(0,-1));schedule();}}><Undo2 size={14}/></button>
      <label className="compact">Paper<select value={page.paper} onChange={event=>change({paper:event.target.value})}>{Object.entries(papers).map(([id,[name]])=><option key={id} value={id}>{name}</option>)}</select></label>
      <label className="compact">Shape<select value={page.ratio} onChange={event=>change({ratio:event.target.value})}>{Object.entries(ratios).map(([id,[name]])=><option key={id} value={id}>{name}</option>)}</select></label>
    </div>
    {panel==='photos'&&<div className="tool-panel"><label className="file-picker">{busy?'Uploading…':'Upload photos, scans or screenshots'}<input type="file" accept="image/*" multiple disabled={busy} onChange={event=>{upload([...event.target.files]);event.target.value='';}}/></label>{!!photos.length&&<><p className="muted">Or reuse something you’ve already saved.</p><div className="photo-shelf">{photos.slice(0,60).map(id=><button key={id} aria-label="Add this photo" onClick={()=>{placePhoto(id);setPanel('');}}><img src={fileUrl(id)} alt="" loading="lazy"/></button>)}</div></>}</div>}
    {panel==='stickers'&&<div className="tool-panel sticker-shelf">{stickers.map(name=><button key={name} title={nameOf(name)} aria-label={'Add '+nameOf(name)+' sticker'} onClick={()=>add(sticker(name,40,18,10))}><Pixel name={name} size={32}/></button>)}</div>}
    <Failure text={error}/>
    <div className="collage-page" data-paper={page.paper} ref={area} style={{aspectRatio:String(1/(ratios[page.ratio]?.[1]||.625))}} onPointerMove={move} onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}} onPointerDown={event=>{if(event.target===area.current)setChosen('');}}>
      {!page.elements.length&&<Empty>Add a photo, a note or a sticker to begin.</Empty>}
      {page.elements.map(part=><Element key={part.id} item={part} selected={part.id===chosen} select={()=>setChosen(part.id)} begin={(event,mode)=>start(part,event,mode)} keys={event=>keys(part,event)} goalTitle={goals.find(goal=>goal.id===part.goal)?.title}/>)}
    </div>
    {item?<div className="item-tools" role="group" aria-label="Selected item">
      {item.type==='photo'&&<><label>Frame<select value={item.frame||'none'} onChange={event=>patch(item.id,event.target.value==='backdrop'?{frame:'backdrop',x:0,y:0,w:100,h:height,r:0}:{frame:event.target.value})}>{Object.entries(frames).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label><label>Caption<input value={item.text||''} maxLength={200} onChange={event=>patch(item.id,{text:event.target.value})}/></label></>}
      {['note','ticket'].includes(item.type)&&<label className="grow">Text<textarea rows={2} value={item.text||''} maxLength={4000} onChange={event=>patch(item.id,{text:event.target.value})}/></label>}
      {item.type==='ticket'&&<label>Heading<input value={item.title||''} maxLength={300} onChange={event=>patch(item.id,{title:event.target.value})}/></label>}
      {item.type==='note'&&<><label>Lettering<select value={item.font||'hand'} onChange={event=>patch(item.id,{font:event.target.value})}>{Object.entries(fonts).map(([id,[name]])=><option key={id} value={id}>{name}</option>)}</select></label><label>Paper<select value={item.color} onChange={event=>patch(item.id,{color:event.target.value})}>{Object.keys(noteColors).map(name=><option key={name} value={name}>{name==='none'?'No paper':name[0].toUpperCase()+name.slice(1)}</option>)}</select></label><label>Text size<input type="range" min="1.6" max="12" step=".2" value={item.size||3.2} onChange={event=>patch(item.id,{size:Number(event.target.value)})}/></label></>}
      {item.type==='tape'&&<label>Color<input type="color" value={item.color||'#afc7d9'} onChange={event=>patch(item.id,{color:event.target.value})}/></label>}
      <label>Linked goal<select value={item.goal||''} onChange={event=>patch(item.id,{goal:event.target.value})}><option value="">None</option>{goals.map(goal=><option key={goal.id} value={goal.id}>{goal.title}</option>)}</select></label>
      <div className="button-group">
        <button className="square" title="Smaller" aria-label="Smaller" onClick={()=>patch(item.id,{w:Math.max(4,item.w*.9),h:Math.max(2,(item.h||item.w)*.9)})}>−</button><button className="square" title="Larger" aria-label="Larger" onClick={()=>patch(item.id,{w:item.w*1.1,h:(item.h||item.w)*1.1})}>+</button>
        <button className="square" title="Rotate left" aria-label="Rotate left" onClick={()=>patch(item.id,{r:(item.r||0)-5})}><RotateCcw size={14}/></button><button className="square" title="Rotate right" aria-label="Rotate right" onClick={()=>patch(item.id,{r:(item.r||0)+5})}><RotateCw size={14}/></button>
        <button className="button" onClick={()=>layer(1)}><Layers size={13}/>Forward</button><button className="button" onClick={()=>layer(-1)}>Back</button>
        <button className="square" title="Duplicate" aria-label="Duplicate" onClick={()=>add({...item,id:uid(),x:item.x+3,y:item.y+3})}><Copy size={13}/></button><button className="square" title="Remove" aria-label="Remove from page" onClick={()=>remove(item.id)}><Trash2 size={13}/></button>
        {item.goal&&goals.some(goal=>goal.id===item.goal)&&<button className="button" onClick={()=>edit('goal',goals.find(goal=>goal.id===item.goal))}>Open goal</button>}
      </div>
    </div>:<p className="muted">Choose an item to change it. With the keyboard, arrows move it, + and − resize it, and [ and ] turn it.</p>}
    <div className="form-actions"><button className="button" disabled={busy} onClick={()=>exportAs('png')}><ArrowDownToLine size={14}/>PNG</button><Actions name="More ways to keep this page"><button className="button" disabled={busy} onClick={()=>exportAs('jpg')}>JPG</button><button className="button" disabled={busy} onClick={()=>exportAs('pdf')}>PDF</button>{canShareFiles()&&<button className="button" disabled={busy} onClick={()=>exportAs('share')}><Share2 size={14}/>Share</button>}<button className="button" disabled={busy||!page.elements.length} onClick={()=>open('share',{title:page.title||'A page',picture:async()=>canvasBlob(await renderCollage(newest.current,1800))})}><Link2 size={14}/>Share a link</button><button className="button plain danger-text" onClick={()=>edit('collage',latest.current)}>Page details or delete</button></Actions></div>
  </div></Window>;
}
export function CollageThumb({record}) {
  const elements=record.data?.elements||[];
  return <span className="collage-page thumb" data-paper={record.data?.paper||'cream'} style={{aspectRatio:String(1/(ratios[record.data?.ratio]?.[1]||.625))}}>{elements.map(part=><span key={part.id} className={'collage-item type-'+part.type+' frame-'+(part.frame||'none')} style={{left:part.x+'cqw',top:part.y+'cqw',width:part.w+'cqw',height:(part.h||part.w)+'cqw',transform:`rotate(${part.r||0}deg)`}}>{part.type==='photo'?<img src={fileUrl(part.asset)} alt="" loading="lazy"/>:part.type==='sticker'?<Pixel name={part.sticker} size={100}/>:part.type==='tape'?<span className="washi" style={{'--washi':part.color}}/>:<span className="collage-text" data-color={part.color||'none'} style={{fontSize:(part.size||2.6)+'cqw',background:noteColors[part.color]}}>{part.title}{part.text}</span>}</span>)}</span>;
}
export function CollageShelf({surface,today,intro}) {
  const {records,save}=useDesk();
  const [open,setOpen]=useState('');
  const [error,setError]=useState('');
  const pages=records.filter(entry=>entry.kind==='collage'&&entry.data?.surface===surface);
  const year=Number(today.slice(0,4));
  const choices=surface==='scrapbook'?['blank','polaroids','trip']:['blank','annual','fiveYear','career'];
  const current=pages.find(entry=>entry.id===open);
  if(current)return <CollageEditor key={current.id} record={current} close={()=>setOpen('')}/>;
  async function create(template){
    setError('');
    const saved=await save({kind:'collage',title:template==='blank'?(surface==='scrapbook'?'New scrapbook page':'New collage'):templates[template][0],data:{surface,paper:surface==='scrapbook'?'kraft':'cream',ratio:surface==='scrapbook'?'page':'wide',elements:starterElements(template,year)}},true,true);
    if(saved)setOpen(saved.id);else setError('The page could not be created. Check your connection and try again.');
  }
  return <Window title={surface==='scrapbook'?'scrapbook.folder':'collages.folder'} icon="photos" collapsible={false}><div className="window-body">
    <p className="muted">{intro}</p><Failure text={error}/>
    <div className="action-list">{choices.map(id=><button className="button" key={id} onClick={()=>create(id)}><Plus size={14}/>{templates[id][0]}</button>)}</div>
    {pages.length?<div className="page-shelf">{pages.map(entry=><button key={entry.id} onClick={()=>setOpen(entry.id)}><CollageThumb record={entry}/><strong>{entry.title}</strong></button>)}</div>:<Empty>Your pages will appear here.</Empty>}
  </div></Window>;
}
