import React,{ useEffect,useLayoutEffect,useRef,useState } from 'react';
import { ArrowDown,ArrowLeft,ArrowRight,ArrowUp,LayoutList,Maximize2,Minimize2,Paintbrush,X } from './glyphs.js';
import { fileUrl } from './model';
import { useDesk } from './desk';
import { FilePicker } from './fields';
import { Friend,Pixel,PixelIcon,nameOf,spriteWidth,stickers } from './pixels';
import { paints,places,sizes } from './scenes';
import { enterRoom,viewOf } from './worlds';
import { Daylight,weathers } from './daylight';
import { useLayout,usePhone,useUpright } from './components';

// Rooms are drawn on a grid of 480 by 270 art pixels. `--u` is the size of one of them on this screen.
export const at=(x,y,w,h)=>({left:`calc(var(--u)*${x})`,top:`calc(var(--u)*${y})`,width:w===undefined?undefined:`calc(var(--u)*${w})`,height:h===undefined?undefined:`calc(var(--u)*${h})`});
export const placeOf=(room,name)=>places[room][name];
export function Sprite({name,x=0,y=0,scale=1,style,className='',...props}) {
  const [w,h]=sizes[name];
  return <img className={'sprite '+className} src={`/rooms/${name}.png`} alt="" draggable="false" style={{...at(x,y,w*scale,h*scale),...style}} {...props}/>;
}
// Remembers, on this device, whether someone likes a place as a room or as a list. Practical mode starts from the list.
export function useView(id) {
  const key='everforward-view:'+id;
  useLayout();
  const [view,setView]=useState('');
  // The third one opens a view for now. A door that leads to the list shouldn't change what someone prefers.
  return [view||viewOf(id),next=>{setView(next);try{localStorage.setItem(key,next);}catch{/* Storage may be turned off. */}},setView];
}
export function ViewSwitch({view,setView,list='List'}) {
  return <div className="tabs view-switch" role="group" aria-label="View">{[['room','Room'],['list',list]].map(([id,label])=><button type="button" key={id} aria-pressed={view===id} className={view===id?'active':''} onClick={()=>setView(id)}>{id==='list'&&<LayoutList size={13}/>}<span>{label}</span></button>)}</div>;
}
export function WallClock({room,place,clock}) {
  const [hour,minute]=clock.split(':').map(Number);
  return <span className="wall-clock" style={at(...placeOf(room,place))} aria-hidden="true"><i style={{transform:`rotate(${hour*30+minute/2}deg)`}}/><b style={{transform:`rotate(${minute*6}deg)`}}/></span>;
}
export const quietly=profile=>profile?.motion===false||matchMedia('(prefers-reduced-motion: reduce)').matches;
export const pause=(ms,profile)=>new Promise(resolve=>setTimeout(resolve,quietly(profile)?0:ms));

const lights={'':'Follow the day',painted:'As painted',morning:'Morning',golden:'Golden hour',evening:'Evening',night:'Night'};
const washes={'':'As painted',blue:'Powder blue',sage:'Sage',rose:'Rose',butter:'Butter',plum:'Plum',brick:'Brick'};
function Ornament({item,editing,selected,onSelect,onMove}) {
  const drag=useRef(null);
  const style={left:item.x+'%',top:item.y+'%',width:item.w+'%'};
  const face=item.asset?<img className="own-poster" src={fileUrl(item.asset)} alt="" draggable="false"/>:<Pixel name={item.sprite} size="100%"/>;
  if(!editing)return <span className="ornament" style={style} aria-hidden="true">{face}</span>;
  return <button type="button" className={'ornament'+(selected?' selected':'')} style={style} aria-pressed={selected} aria-label={(item.asset?'Your picture':nameOf(item.sprite))+'. Drag it, or use the arrow keys.'} onClick={onSelect}
    onPointerDown={event=>{onSelect();const box=event.currentTarget.parentElement.getBoundingClientRect();drag.current={box,dx:event.clientX,dy:event.clientY,x:item.x,y:item.y};event.currentTarget.setPointerCapture(event.pointerId);}}
    onPointerMove={event=>{const from=drag.current;if(from)onMove(from.x+(event.clientX-from.dx)*100/from.box.width,from.y+(event.clientY-from.dy)*100/from.box.height);}} onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}
    onKeyDown={event=>{const step={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1.5],ArrowDown:[0,1.5]}[event.key];if(step){event.preventDefault();onMove(item.x+step[0],item.y+step[1]);}}}>{face}</button>;
}
export const papers={'':'Powder blue',stars:'Little stars',gingham:'Gingham',notebook:'Notebook',hearts:'Hearts',night:'Night sky'};
function Decorating({draft,setDraft,selected,setSelected,done,save,flat,colors}) {
  const [busy,setBusy]=useState(false);
  const current=draft.items.find(item=>item.id===selected);
  const change=fields=>setDraft({...draft,items:draft.items.map(item=>item.id===selected?{...item,...fields}:item)});
  const add=fields=>{const id=crypto.randomUUID();setDraft({...draft,items:[...draft.items,{id,x:45,y:12,w:6,...fields}]});setSelected(id);};
  const full=draft.items.length>=24;
  return <div className="decorating"><div className="toolbar-fields"><label>{flat?'Background':'Light'}<select value={(flat?draft.paper:draft.light)||''} onChange={event=>setDraft({...draft,[flat?'paper':'light']:event.target.value})}>{Object.entries(flat?papers:lights).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>{!flat&&<label>Outside<select value={draft.weather||''} onChange={event=>setDraft({...draft,weather:event.target.value})}>{Object.entries(weathers).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>}{!flat&&<label>Walls<select value={colors.includes(draft.paper)?draft.paper:''} onChange={event=>setDraft({...draft,paper:event.target.value})}>{Object.entries(washes).filter(([id])=>!id||colors.includes(id)).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>}{!full&&<FilePicker photosOnly label="Hang a picture" onAdd={asset=>add({asset,w:9})}/>}
    {current&&<><label>Size<input type="range" min="2" max="40" step=".5" value={current.w} onChange={event=>change({w:Number(event.target.value)})}/></label><div className="button-group" role="group" aria-label="Move it">{[[ArrowLeft,-1,0,'left'],[ArrowRight,1,0,'right'],[ArrowUp,0,-1.5,'up'],[ArrowDown,0,1.5,'down']].map(([Icon,x,y,label])=><button type="button" className="square" key={label} aria-label={'Move '+label} onClick={()=>change({x:Math.max(0,Math.min(100,current.x+x)),y:Math.max(0,Math.min(100,current.y+y))})}><Icon size={13}/></button>)}</div><button type="button" className="button" onClick={()=>{setDraft({...draft,items:draft.items.filter(item=>item.id!==selected)});setSelected('');}}>Take it down</button></>}</div>
    <div className="sticker-shelf">{stickers.map(sprite=><button type="button" key={sprite} title={nameOf(sprite)} aria-label={'Add '+nameOf(sprite)} disabled={full} onClick={()=>add({sprite,w:Math.max(3,spriteWidth(sprite)/9)})}><Pixel name={sprite} size={26}/></button>)}</div>
    <div className="form-actions"><button className="primary" disabled={busy} onClick={async()=>{setBusy(true);await save();setBusy(false);}}>Keep it like this</button><button className="button" onClick={()=>setDraft({light:'',items:[]})}>{flat?'Clear the page':'Clear the walls'}</button><button className="button plain" onClick={done}>Cancel</button></div></div>;
}

// What someone hung on the walls of a room, and the tools to rearrange it.
export function useDecor(room) {
  const {profile,saveSettings}=useDesk();
  const [draft,setDraft]=useState(null);
  const [selected,setSelected]=useState('');
  const kept={light:'',items:[],...profile?.rooms?.[room]},decor=draft||kept,editing=Boolean(draft);
  const move=(id,x,y)=>setDraft(current=>({...current,items:current.items.map(item=>item.id===id?{...item,x:Math.max(0,Math.min(98,x)),y:Math.max(0,Math.min(98,y))}:item)}));
  return {decor,editing,begin:profile?()=>setDraft(kept):null,
    layer:decor.items.map(item=><Ornament key={item.id} item={item} editing={editing} selected={item.id===selected} onSelect={()=>setSelected(item.id)} onMove={(x,y)=>move(item.id,x,y)}/>),
    tools:editing&&<Decorating {...{draft,setDraft,selected,setSelected}} flat={room==='favorites'} colors={paints[room]||[]} done={()=>setDraft(null)} save={async()=>{if(await saveSettings({rooms:{...profile.rooms,[room]:draft}},'Room saved.'))setDraft(null);}}/>};
}
/* A room. `spots` are the things in it that open something. Each one is also listed underneath,
   so nothing depends on finding it in the picture. On a phone the whole room is a picture that fits the screen,
   and `shelf`, the things that stand in it, is set out underneath at a size a thumb can use. */
// What each thing in a room looks like as an icon in a folder.
const iconOf={
  planner:{planner:'planner',calendar:'calendar',board:'board',computer:'computer',clock:'clock',folders:'folder',inbox:'tray',notebooks:'journal',pencils:'pen',window:'globe',shelf:'library'},
  future:{board:'board',desk:'list',career:'suitcase',letters:'letter',drawers:'note',picture:'picture',window:'globe',folder1:'folder',folder2:'pinkfolder',folder3:'bluefolder',folder4:'folder',folder5:'pinkfolder'},
  journal:{diary:'journal',letters:'letter',pen:'pen',shelf:'library',drawers:'note',photos:'picture',boxes:'archive',window:'calendar',candle:'heart',lamp:'star',chair:'text'},
  wellness:{glass:'glass',habits:'calendar',meals:'meal',bed:'moon',mat:'heart',weights:'dumbbell',fruit:'basket',jars:'jar',mirror:'identity',plant:'plant',window:'globe',basket:'list'},
  budget:{ledger:'list',calculator:'stats',receipts:'text',envelopes:'letter',coins:'coins',chart:'stats',safe:'safe',jars:'jar',window:'globe'},
  archive:{albums:'picture',boxes:'archive',keepsakes:'gift',jar:'jar',drawers:'admin',booth:'camera',trunk:'archive',suitcase:'suitcase',polaroids:'picture',letters:'letter'},
  travel:{map:'map',passport:'identity',postcards:'letter',itinerary:'list',ticket:'ticket',suitcase:'suitcase',case2:'suitcase',souvenirs:'gift',photos:'picture'},
  study:{board:'board',computer:'computer',subjects:'library',cards:'cards',folders:'folder',shelf:'library',clock:'clock',certificate:'ticket',window:'globe',notes:'text'},
  admin:{wardrobe:'shirt',drawers:'admin',phone:'phone',calendar:'calendar',keys:'key',gifts:'gift',boxes:'archive',shelf:'heart',shopping:'basket',cleaning:'home',books:'library'},
  identity:{mirror:'identity',portrait:'picture',gallery:'picture',computer:'computer',box:'archive',objects:'star',books:'library',chair:'stats',stack:'text',window:'globe'},
  stats:{telescope:'star',charts:'stats',records:'list',scrolls:'text',moon:'moon',globe:'globe'},
  gazette:{paper:'gazette',radio:'radio',basket:'basket',coffee:'glass',stack:'text',breakfast:'meal'},
  hobbies:{easel:'palette',guitar:'music',camera:'camera',sewing:'shirt',yarn:'heart',game:'cards',tools:'text',books:'library'},
  music:{crate:'cassette',bed:'music',posters:'ticket'},cinema:{tv:'computer',player:'disc',sofa:'journal',popcorn:'list'},library:{chair:'journal',table:'text',stack:'library',globe:'star'},
};
/* The same room on the old computer: a folder with an icon for everything in it. */
function FolderRoom({room,label,spots,shelf,face,below,stage,whole,className}) {
  const [near,setNear]=useState('');
  const shown=spots.find(({id,name})=>(id||name)===near);
  return <section className={'scene folder-room '+className} aria-label={label} ref={whole}>
    {stage&&<div className="folder-stage">{stage}</div>}
    {/* What was in the folder stays there, out of sight, so the keyboard comes back to the same thing. */}
    <div className="folder-inside" hidden={Boolean(stage)}>
      {below&&<div className="scene-foot">{below}</div>}
      {face}
      {shelf}
      {spots.length>0&&<ul className="folder-icons" aria-label="In this folder">{spots.map(({id,place,name,detail,act,href})=>{const Tag=href?'a':'button',key=id||name;
        return <li key={key}><Tag type={href?undefined:'button'} href={href} onClick={act} onPointerEnter={()=>setNear(key)} onFocus={()=>setNear(key)}><PixelIcon name={iconOf[room]?.[place]||(room==='budget'?'jar':room==='music'?'disc':'folder')} size={48}/><strong>{name}</strong>{detail&&<small>{detail}</small>}</Tag></li>;})}</ul>}
      <p className="folder-status" aria-hidden="true">{spots.length>0&&<span>{spots.length} object{spots.length===1?'':'s'}</span>}<span>{shown?shown.name+(shown.detail?': '+shown.detail:''):label}</span></p></div>
  </section>;
}
export function Scene({room,label,spots=[],children,stage,below,plain,friend,shelf,face,className=''}) {
  const {look}=useLayout();
  const {profile}=useDesk();
  const [near,setNear]=useState('');
  const {decor,editing,begin,layer,tools}=useDecor(room);
  const touch=useRef(false),whole=useRef(),phone=usePhone(),upright=useUpright();
  const [large,setLarge]=useState(false),[listed,setListed]=useState(false);
  useEffect(()=>{if(!large)return;const press=event=>{if(event.key==='Escape'&&!event.defaultPrevented&&!document.querySelector('dialog[open],.stage'))setLarge(false);};document.addEventListener('keydown',press);return()=>document.removeEventListener('keydown',press);},[large]);
  useLayoutEffect(()=>whole.current.closest('main')?enterRoom():undefined,[]);
  const spotted=spots.filter(Boolean);
  if(look==='os')return <FolderRoom {...{room,label,shelf,face,below,stage,whole,className}} spots={spotted}/>;
  return <section className={'scene '+className+(large?' enlarged':'')} aria-label={label} ref={whole}>
    <div className="scene-layers"><div className="scene-scroll" inert={Boolean(stage)||phone&&Boolean(shelf)&&!editing}><div className="scene-size"><div className="scene-room" data-light={decor.light||undefined} style={{backgroundImage:`url(/rooms/${room}.png)`}}>
      {paints[room]?.includes(decor.paper)&&<span className="scene-paint" style={{backgroundImage:`url(/rooms/walls/${room}-${decor.paper}.png)`}} aria-hidden="true"/>}
      {children}
      {layer}
      {friend&&<span className="scene-friend" style={at(...friend.place)}><Friend kind={profile?.mascotKind} wears={profile?.mascotWears} mood={friend.mood}/></span>}
      <Daylight room={room} weather={decor.weather} off={Boolean(decor.light)}/>
      <span className="scene-light" aria-hidden="true"/>
      {!editing&&spotted.filter(spot=>spot.place).map(({id,place,name,detail,act,href,edge})=>{const box=typeof place==='string'?places[room][place]:place;const Tag=href?'a':'button';
        return <Tag key={id||name} type={href?undefined:'button'} href={href} className={'spot'+(near===(id||name)?' near':'')} data-edge={edge||(box[0]<70?'left':box[0]+box[2]>410?'right':undefined)} data-top={box[1]<36||undefined} style={at(...box)} aria-label={name+(detail?'. '+detail:'')}
          onPointerDown={event=>{touch.current=event.pointerType!=='mouse';}} onBlur={()=>setNear('')}
          onClick={event=>{const key=id||name;if(touch.current&&near!==key){event.preventDefault();setNear(key);return;}setNear('');act?.();}}><span className="spot-label" aria-hidden="true"><strong>{name}</strong>{' '}{detail&&<small>{detail}</small>}{' '}<em>Tap again to open</em></span></Tag>;})}
    </div></div></div>{stage}</div>
    {!plain&&(!phone||below)&&<div className="scene-foot">{below}{!editing&&!stage&&!phone&&<span className="scene-keys">{begin&&<button type="button" className="button plain decorate" onClick={begin}><Paintbrush size={14}/>Decorate</button>}<button type="button" className="button plain" aria-pressed={large} onClick={()=>setLarge(!large)}>{large?<Minimize2 size={14}/>:<Maximize2 size={14}/>}{large?'Back to the page':'Enlarge'}</button>{spotted.length>0&&<button type="button" className="button plain" aria-expanded={listed} onClick={()=>setListed(!listed)}><LayoutList size={14}/>In this room</button>}</span>}</div>}
    {tools}
    {phone&&!editing&&!stage&&shelf}
    {spotted.length>0&&!editing&&!(phone&&stage)&&(listed||phone||upright||plain)&&<ul className="scene-list" aria-label={'In this room'}>{spotted.map(({id,name,detail,act,href})=><li key={id||name}>{href?<a href={href}><strong>{name}</strong><small>{detail}</small></a>:<button type="button" onClick={act}><strong>{name}</strong><small>{detail}</small></button>}</li>)}</ul>}
    {phone&&!plain&&!editing&&!stage&&begin&&<div className="scene-foot decorate-last"><button type="button" className="button plain" onClick={begin}><Paintbrush size={14}/>Decorate this room</button></div>}
  </section>;
}
// Something taken off a shelf and brought close. Escape puts it back, and focus returns to where it was.
export function Stage({label,close,children,className=''}) {
  const box=useRef(),phone=usePhone();
  useEffect(()=>{const before=document.activeElement;box.current.focus({preventScroll:true});box.current.scrollIntoView({block:phone?'start':'nearest',behavior:'instant'});return()=>{if(before?.isConnected)setTimeout(()=>before.focus({preventScroll:true}));};},[]);
  // A button that goes away after it is pressed leaves the focus on the page itself, and Escape should still work from there.
  const leave=useRef(close);leave.current=close;
  useEffect(()=>{const press=event=>{if(event.key!=='Escape'||event.defaultPrevented||document.querySelector('dialog[open]')||document.activeElement!==document.body&&!box.current?.contains(document.activeElement))return;event.preventDefault();leave.current();};document.addEventListener('keydown',press);return()=>document.removeEventListener('keydown',press);},[]);
  return <div className={'stage '+className} role="group" aria-label={label} tabIndex={-1} ref={box}><button type="button" className="square stage-close" aria-label="Put it back" title="Put it back" onClick={close}><X size={16}/></button>{children}</div>;
}
// Every cover color is dark enough for its cream lettering.
const tones=[['#4d7391','#2c475d'],['#a05e4f','#6d392f'],['#5f7654','#415539'],['#886c35','#8a672a'],['#7c6795','#4f4064'],['#3d5268','#1f2d3b'],['#916464','#8a5353'],['#4e7776','#355b5a'],['#8a6748','#553c28']];
const sumOf=text=>[...text].reduce((sum,letter)=>(sum*31+letter.charCodeAt(0))>>>0,7);
export const toneOf=entry=>tones[sumOf(entry.title+(entry.creator||''))%tones.length];
export const coverOf=entry=>entry.assets?.[0]||'';
// A drawn cover stands in when there isn't one, so shelves never show a broken picture.
export function Jacket({entry,shape='book'}) {
  const [broken,setBroken]=useState(false);
  const [face,edge]=toneOf(entry),style=sumOf(entry.title)%4;
  return coverOf(entry)&&!broken?<img className={'jacket '+shape} src={fileUrl(coverOf(entry))} alt="" draggable="false" onError={()=>setBroken(true)}/>:<span className={'jacket drawn '+shape} data-style={style} style={{'--face':face,'--edge':edge}}><i/><strong>{entry.title}</strong><small>{entry.creator}</small></span>;
}
/* Sets real records on real shelves. `boxes` are the inside of each shelf, and `per` how many fit on one.
   A small collection is spread over every shelf with painted ornaments between, and closes up as it grows. */
export function Shelved({room,boxes,items,kind,onPick,per,note}) {
  const shown=items.slice(0,boxes.length*per),rows=boxes.map((_,row)=>Math.floor(shown.length/boxes.length)+(row<shown.length%boxes.length?1:0));
  let from=0;
  return boxes.flatMap((box,row)=>{
    const [x,y,w,h]=places[room][box],count=rows[row],first=from,right=row%2===1;
    from+=count;
    const slot=count?Math.max(w/per,Math.min(w/per*1.5,w*.55/count)):0,used=count*slot,free=w-used,start=right?x+free:x;
    const sprite=(index,middle)=><Sprite key={'ornament'+row+index} className="shelf-piece" name={'ornament'+((row+index*4+boxes.length)%8+1)} x={middle-20} y={y+h-35.5}/>;
    const spines=shown.slice(first,first+count).map((entry,place)=>{
      const index=first+place,left=start+place*slot,seed=sumOf(entry.title);
      const tall=kind==='book'?h*(.72+(seed%5)*.06):kind==='album'?h*.86:h*.8;
      const wide=kind==='book'?Math.min(slot-.4,(6.5+Math.min(4,(entry.data?.pages||240)/160))*slot*per/w):slot-.4;
      const [face,edge]=toneOf(entry);
      const size=kind==='album'?46:34,middle=left+wide/2;
      return <button type="button" key={entry.id} className={'spine '+kind} data-top={y<60||undefined} style={{...at(left,y+h-tall,wide,tall),'--face':face,'--edge':edge,'--size':size,'--shift':Math.max(-(middle-size/2-3),Math.min(0,477-(middle+size/2)))}} aria-label={entry.title+(entry.creator?' by '+entry.creator:'')+(note?', '+note(entry):'')} onClick={()=>onPick(entry)}
        onKeyDown={event=>{const step={ArrowRight:1,ArrowLeft:-1,ArrowDown:count,ArrowUp:-(rows[row-1]||count)}[event.key];if(!step)return;event.preventDefault();[...event.currentTarget.parentElement.querySelectorAll('.spine')][index+step]?.focus();}}>
        <span className="spine-face"><b>{entry.title}</b>{entry.favorite&&<i>★</i>}</span>
        <span className="peek" aria-hidden="true"><Jacket entry={entry} shape={kind}/><span className="peek-note"><strong>{entry.title}</strong><small>{[entry.creator,entry.data?.year].filter(Boolean).join(' · ')}</small></span></span></button>;
    });
    const far=right?x+22:x+w-22,near=right?x+free*.55:x+used+free*.45;
    return [free>46&&sprite(0,far),free>130&&shown.length>0&&sprite(1,near),...spines].filter(Boolean);
  });
}
// The same shelf on a phone: covers three across, with their names.
export function CoverShelf({items,kind,onPick,note,label,children}) {
  return items.length?<ul className="cover-shelf" aria-label={label}>{items.map(entry=><li key={entry.id}><button type="button" onClick={()=>onPick(entry)}><Jacket entry={entry} shape={kind}/><strong>{entry.title}</strong><small>{[entry.creator,note?.(entry)].filter(Boolean).join(' · ')}</small></button></li>)}</ul>:<div className="cover-shelf-empty">{children}</div>;
}
// The first thing someone reads on an empty shelf, with the way to fill it.
export const ShelfNote=({x,y,children,action,onClick})=><div className="shelf-note" style={{'--left':x/4.8+'%',top:y/2.7+'%'}}><p>{children}</p>{action&&<button type="button" className="primary" onClick={onClick}>{action}</button>}</div>;
export function Pager({page,pages,setPage,label}) {
  return pages>1&&<div className="button-group pager" role="group" aria-label={label}><button type="button" className="square" aria-label="Previous shelves" disabled={!page} onClick={()=>setPage(page-1)}><ArrowLeft size={14}/></button><span>{page+1} of {pages}</span><button type="button" className="square" aria-label="More shelves" disabled={page>=pages-1} onClick={()=>setPage(page+1)}><ArrowRight size={14}/></button></div>;
}
