import React,{ useEffect,useRef,useState } from 'react';
import { swinging } from './motion';
import { ArrowDown,ArrowLeft,ArrowRight,ArrowUp,ChevronDown,ChevronUp,Paintbrush,RotateCcw,RotateCw,Trash2,X } from './glyphs.js';
import { fileUrl } from './model';
import { useDesk } from './desk';
import { FilePicker } from './fields';
import { Pixel,furniture,nameOf,spriteWidth,stickers } from './pixels';
import { paints } from './scenes';
import { weathers } from './daylight';

export const papers={'':'Powder blue',stars:'Little stars',gingham:'Gingham',notebook:'Notebook',hearts:'Hearts',night:'Night sky'};
const lights={'':'Follow the day',painted:'As painted',morning:'Morning',golden:'Golden hour',evening:'Evening',night:'Night'};
const washes={'':'As painted',blue:'Powder blue',sage:'Sage',rose:'Rose',butter:'Butter',plum:'Plum',brick:'Brick'};
const frames={'':'Wooden frame',white:'White frame',print:'White border',none:'No frame'};
const kindsOfThings={Furniture:furniture.furniture,Plants:furniture.plants,'Little things':furniture.decorations};
const between=(value,low,high)=>Math.max(low,Math.min(high,value));
const most=24,round=value=>Math.round(value*10)/10;

/* One thing on the wall. While the room is being decorated it can be carried, pulled larger from its corner and turned
   from the handle above it. The arrow keys, + and −, [ and ] and Delete do the same. */
function Ornament({item,grow=1,editing,selected,onSelect,change,remove}) {
  const spot=useRef(),style={left:item.x+'%',top:item.y+'%',width:item.w*grow+'%',transform:item.r?`rotate(${item.r}deg)`:undefined};
  const face=item.asset?<img className="own-poster" data-frame={item.frame||undefined} src={fileUrl(item.asset)} alt="" draggable="false"/>:<Pixel name={item.sprite} size="100%"/>;
  if(!editing)return <span className="ornament" style={style} aria-hidden="true">{face}</span>;
  // Follows a finger from the moment it lands until it lets go. Everything in one movement is undone together.
  const follow=(event,move)=>{
    event.preventDefault();event.stopPropagation();onSelect();
    const held=event.currentTarget,stroke=crypto.randomUUID(),from={x:event.clientX,y:event.clientY},room=spot.current.parentElement.getBoundingClientRect(),box=spot.current.getBoundingClientRect();
    const swing=held.matches('.ornament-hold')?swinging(spot.current,9):null;held.setPointerCapture(event.pointerId);held.focus({preventScroll:true});
    const go=next=>{swing?.move(next);if(Math.abs(next.clientX-from.x)+Math.abs(next.clientY-from.y)>2)change(move({next,from,room,box}),stroke);},end=()=>{swing?.rest();held.removeEventListener('pointermove',go);held.removeEventListener('pointerup',end);held.removeEventListener('pointercancel',end);};
    held.addEventListener('pointermove',go);held.addEventListener('pointerup',end);held.addEventListener('pointercancel',end);
  };
  const name=item.asset?'Your picture':nameOf(item.sprite);
  return <span className={'ornament loose'+(selected?' selected':'')} style={style} ref={spot}>
    <button type="button" className="ornament-hold" aria-pressed={selected} aria-label={name+'. Drag it, or use the arrow keys.'} onClick={onSelect} onPointerDown={event=>follow(event,({next,from,room})=>({x:item.x+(next.clientX-from.x)*100/room.width,y:item.y+(next.clientY-from.y)*100/room.height}))}
      onKeyDown={event=>{const step={ArrowLeft:{x:item.x-1},ArrowRight:{x:item.x+1},ArrowUp:{y:item.y-1.5},ArrowDown:{y:item.y+1.5},'+':{w:item.w+1},'=':{w:item.w+1},'-':{w:item.w-1},'[':{r:(item.r||0)-5},']':{r:(item.r||0)+5}}[event.key];if(step){event.preventDefault();change(step);}else if(['Delete','Backspace'].includes(event.key)){event.preventDefault();remove();}}}>{face}</button>
    {selected&&<><span className="ornament-pull" aria-hidden="true" onPointerDown={event=>follow(event,({next,from,room})=>({w:item.w+(next.clientX-from.x)*100/room.width/grow}))}/>
      <span className="ornament-turn" aria-hidden="true" onPointerDown={event=>follow(event,({next,box})=>{const angle=Math.round(Math.atan2(next.clientX-box.left-box.width/2,-(next.clientY-box.top-box.height/2))*180/Math.PI);return {r:Math.abs(angle)<4?0:angle};})}><RotateCw size={12}/></span></>}</span>;
}
const tidy=item=>({...item,x:round(between(item.x,0,98)),y:round(between(item.y,0,98)),w:round(between(item.w,2,40)),...(item.r===undefined?{}:{r:((Math.round(item.r)+180)%360+360)%360-180})});
// A row of choices that show what they do, in place of a list of names.
const Swatches=({label,items,value,onChange,kind})=><div className="swatches" role="group" aria-label={label}>{items.map(([id,name])=><button type="button" key={id} aria-pressed={value===id} onClick={()=>onChange(id)}><i data-swatch={kind+'-'+(id||'plain')} aria-hidden="true"/><span>{name}</span></button>)}</div>;
const Shelf=({names,add,full})=><div className="sticker-shelf">{names.map(sprite=><button type="button" key={sprite} title={nameOf(sprite)} aria-label={'Add '+nameOf(sprite)} disabled={full} onClick={()=>add({sprite,w:Math.max(3,Math.round(spriteWidth(sprite)/9))})}><Pixel name={sprite} size={30}/></button>)}</div>;
/* The little toolbox beside the room. The room stays in sight and changes at once; nothing is kept until someone says so. */
function Toolbox({draft,change,begin,current,selected,setSelected,undo,canUndo,done,save,flat,colors}) {
  const {records}=useDesk(),[busy,setBusy]=useState(false),[small,setSmall]=useState(false),parts=flat?['Background','Photos','Stickers']:['Light','Weather',...colors.length?['Walls']:[],'Furniture','Photos','Stickers'],[part,setPart]=useState(parts[0]),box=useRef();
  const edit=(fields,stroke)=>change({...draft,items:draft.items.map(item=>item.id===selected?tidy({...item,...fields}):item)},stroke);
  const add=fields=>{const id=crypto.randomUUID(),step=draft.items.length%6*3;change({...draft,items:[...draft.items,{id,x:42+step,y:14+step,w:6,...fields}]});setSelected(id);},full=draft.items.length>=most;
  const mine=[...new Set(records.flatMap(entry=>entry.assets?.length&&['memory','journal','favorite','vision','trip','hobbyEntry'].includes(entry.kind)?entry.assets.slice(0,1):entry.asset&&['vision','photostrip'].includes(entry.kind)?[entry.asset]:[]))].slice(0,24);
  useEffect(()=>{box.current?.focus({preventScroll:true});},[]);
  const row=draft.items.findIndex(item=>item.id===selected);
  return <section className={'decorating'+(small?' small':'')+(flat?' loose-box':'')} aria-label="Decorating" tabIndex={-1} ref={box}>
    <header className="window-title"><Paintbrush size={14}/><h2>decorate.exe</h2><span className="window-lines" aria-hidden="true"/><div className="window-controls"><button type="button" className="window-button" aria-expanded={!small} aria-label={small?'Open the toolbox':'Fold the toolbox away'} title={small?'Open the toolbox':'Fold the toolbox away'} onClick={()=>setSmall(!small)}>{small?<ChevronUp size={12}/>:<ChevronDown size={12}/>}</button><button type="button" className="window-button shut" aria-label="Stop decorating" title="Stop decorating" onClick={done}><X size={12}/></button></div></header>
    {!small&&<div className="toolbox-inside"><div className="toolbox-tabs" role="group" aria-label="What to change">{parts.map(name=><button type="button" key={name} aria-pressed={part===name} onClick={()=>setPart(name)}>{name}</button>)}</div>
      <div className="toolbox-part">{part==='Light'&&<Swatches label="Light" kind="light" items={Object.entries(lights)} value={draft.light||''} onChange={light=>change({...draft,light})}/>}
        {part==='Weather'&&<Swatches label="Outside" kind="weather" items={Object.entries(weathers)} value={draft.weather||''} onChange={weather=>change({...draft,weather})}/>}
        {part==='Walls'&&<Swatches label="Walls" kind="wall" items={Object.entries(washes).filter(([id])=>!id||colors.includes(id))} value={colors.includes(draft.paper)?draft.paper:''} onChange={paper=>change({...draft,paper})}/>}
        {part==='Background'&&<Swatches label="Background" kind="paper" items={Object.entries(papers)} value={draft.paper||''} onChange={paper=>change({...draft,paper})}/>}
        {part==='Furniture'&&Object.entries(kindsOfThings).map(([name,names])=><React.Fragment key={name}><h3>{name}</h3><Shelf {...{names,add,full}}/></React.Fragment>)}
        {part==='Stickers'&&<Shelf names={stickers} {...{add,full}}/>}
        {part==='Photos'&&<><p>A photo or a picture you made. It stays private to you.</p>{!full&&<FilePicker photosOnly label="Hang a picture" onAdd={asset=>add({asset,w:12})}/>}{mine.length>0&&<><h3>From your pages</h3><div className="photo-shelf">{mine.map((asset,at)=><button type="button" key={asset} disabled={full} aria-label={'Hang picture '+(at+1)+' from your pages'} onClick={()=>add({asset,w:12})}><img src={fileUrl(asset)} alt="" loading="lazy"/></button>)}</div></>}</>}
        {full&&<p role="status">The walls are full. Take something down to make room.</p>}</div>
      {current&&<div className="toolbox-item" role="group" aria-label={'Arrange '+(current.asset?'your picture':nameOf(current.sprite).toLowerCase())}><h3>{current.asset?'Your picture':nameOf(current.sprite)}</h3>
        <label>Size<input type="range" min="2" max="40" step=".1" value={current.w} onChange={event=>edit({w:Number(event.target.value)},'size'+selected)}/></label><label>Tilt<input type="range" min="-180" max="180" step="1" value={current.r||0} onChange={event=>edit({r:Number(event.target.value)},'tilt'+selected)}/></label>
        {current.asset&&<label>Frame<select value={current.frame||''} onChange={event=>edit({frame:event.target.value||undefined})}>{Object.entries(frames).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>}
        <div className="toolbox-keys"><span className="button-group" role="group" aria-label="Move it">{[[ArrowLeft,-1,0,'left'],[ArrowUp,0,-1.5,'up'],[ArrowDown,0,1.5,'down'],[ArrowRight,1,0,'right']].map(([Icon,x,y,label])=><button type="button" className="square" key={label} aria-label={'Move '+label} onClick={()=>edit({x:current.x+x,y:current.y+y})}><Icon size={13}/></button>)}</span>
          <button type="button" className="button" disabled={row===draft.items.length-1} onClick={()=>change({...draft,items:[...draft.items.filter(item=>item.id!==selected),current]})}>To the front</button><button type="button" className="button" onClick={()=>{change({...draft,items:draft.items.filter(item=>item.id!==selected)});setSelected('');}}><Trash2 size={13}/>Take it down</button></div></div>}</div>}
    <footer><button type="button" className="square" aria-label="Undo" title="Undo" disabled={!canUndo} onClick={undo}><RotateCcw size={14}/></button>{!small&&(draft.items.length>0||draft.light||draft.paper||draft.weather)&&<button type="button" className="button plain" aria-label={flat?'Clear the page':'Clear the walls'} title={flat?'Clear the page':'Clear the walls'} onClick={()=>change({light:'',items:[]})}>Clear</button>}<span/><button type="button" className="button" onClick={done}>Cancel</button><button data-busy={busy||undefined} type="button" className="primary" aria-label="Keep it like this" disabled={busy} onClick={async()=>{setBusy(true);await save();setBusy(false);}}>{busy?'Saving…':'Keep'}</button></footer></section>;
}
// What someone hung on the walls of a room, and the tools to rearrange it.
export function useDecor(room,art=room,grow=1) {
  const {profile,saveSettings,say}=useDesk(),[draft,setDraft]=useState(null),[past,setPast]=useState([]),[selected,setSelected]=useState(''),last=useRef({stroke:'',time:0});
  const kept={light:'',items:[],...profile?.rooms?.[room]},decor=draft||kept,editing=Boolean(draft),current=decor.items.find(item=>item.id===selected);
  // A long movement with the same hand is one step back, not a hundred.
  const change=(next,stroke='')=>{const same=stroke&&last.current.stroke===stroke&&Date.now()-last.current.time<1500;last.current={stroke,time:Date.now()};if(!same)setPast([...past.slice(-60),draft]);setDraft(next);};
  const undo=()=>{const before=past.at(-1);if(!before)return;last.current={stroke:'',time:0};setPast(past.slice(0,-1));setDraft(before);};
  const begin=()=>{say('');setPast([]);setSelected('');setDraft(kept);},leave=()=>{const left=draft,steps=past;setDraft(null);setSelected('');if(steps.length)say('The room is as it was.',()=>{setDraft(left);setPast(steps);});};
  const latest=useRef();latest.current=undo;
  useEffect(()=>{if(!editing)return;const press=event=>{if((event.metaKey||event.ctrlKey)&&!event.shiftKey&&event.key.toLowerCase()==='z'&&!event.target.closest('input:not([type=range]),textarea,dialog')){event.preventDefault();latest.current();}};document.addEventListener('keydown',press);return()=>document.removeEventListener('keydown',press);},[editing]);
  return {decor,editing,begin:profile?begin:null,
    layer:decor.items.map(item=><Ornament key={item.id} item={item} grow={grow} editing={editing} selected={item.id===selected} onSelect={()=>setSelected(item.id)} change={(fields,stroke)=>change({...draft,items:draft.items.map(other=>other.id===item.id?tidy({...other,...fields}):other)},stroke)} remove={()=>{change({...draft,items:draft.items.filter(other=>other.id!==item.id)});setSelected('');}}/>),
    tools:editing&&<Toolbox {...{draft,change,current,selected,setSelected,undo}} canUndo={past.length>0} flat={room==='favorites'} colors={paints[art]||[]} done={leave} save={async()=>{if(await saveSettings({rooms:{...profile.rooms,[room]:draft}},'Your room is saved.')){setDraft(null);setSelected('');}}}/>};
}
