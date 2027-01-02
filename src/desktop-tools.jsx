import React,{ useEffect,useLayoutEffect,useRef,useState } from 'react';
import { ArrowDown,ArrowRight,ArrowUp,ChevronLeft,ChevronRight,FolderClosed,Plus,Trash2,LayoutDashboard } from './glyphs.js';
import { fileUrl } from './model';
import { Dialog,Drop,Empty,TextButton,useLayout,usePhone } from './components';
import { Sample,dragging } from './desk-window';
import { firstShortcuts,launchers,lights,mostDesktops,placeOf,places,sceneries,shortcutsOf,windowSizes } from './desktop.js';
import { useDesk } from './desk';
import { Pixel,PixelIcon } from './pixels';
import { PhotoSetting,starterLayouts,widgets as widgetNames } from './settings';
import { worlds } from './worlds';

const device={read:key=>{try{return localStorage.getItem(key);}catch{return null;}},write:(key,value)=>{try{localStorage.setItem(key,value);}catch{/* Storage may be turned off. */}}};
const swap=(list,index,to)=>{const next=[...list];next.splice(to,0,next.splice(index,1)[0]);return next;};
const Arrows=({name,index,length,move})=><><button type="button" className="square" aria-label={'Move '+name+' earlier'} disabled={index<=0} onClick={()=>move(index-1)}><ArrowUp size={13}/></button><button type="button" className="square" aria-label={'Move '+name+' later'} disabled={index<0||index===length-1} onClick={()=>move(index+1)}><ArrowDown size={13}/></button></>;

/* ---------- Shortcuts ---------- */
export function Shortcut({item}) {
  const {open}=useDesk(),{look}=useLayout(),[label,drawing,flat,path]=placeOf(item.id,worlds);
  return <button type="button" className="shortcut" title={item.name||label} onClick={()=>{if(path[0]==='!')open(path.slice(1));else location.hash=path;}}><span className="shortcut-art">{look==='os'?<PixelIcon name={flat} size={26}/>:<Pixel name={drawing} size={26}/>}</span><span className="shortcut-name">{item.name||label}</span></button>;
}
/* The strip near the top. It shows as many shortcuts as there is room for, whole, and keeps the rest in its folder. */
export function QuickLaunch({bare,arrange}) {
  const {profile,saveSettings}=useDesk(),items=bare?[]:shortcutsOf(profile,worlds),[open,setOpen]=useState(()=>device.read('everforward-launch')!=='shut');
  const box=useRef(),ghost=useRef(),phone=usePhone(),[fits,setFits]=useState(items.length),[held,setHeld]=useState(null);
  const names=items.map(item=>item.id+item.name).join();
  useLayoutEffect(()=>{const look=()=>{let room=box.current.clientWidth-(phone?62:88),count=0;for(const item of ghost.current.children){room-=item.offsetWidth+2;if(room<0)break;count++;}setFits(count);};look();const watch=new ResizeObserver(look);watch.observe(box.current);for(const item of ghost.current.children)watch.observe(item);return()=>watch.disconnect();},[names,open,phone]);
  const shown=items.slice(0,fits),kept=items.slice(fits),others=Object.keys(places).filter(id=>!items.some(item=>item.id===id));
  const drag=index=>dragging({start:()=>profile&&[...box.current.querySelectorAll('.launch-item')].map(item=>{const at=item.getBoundingClientRect();return at.left+at.width/2;}),
    move:(middles,dx)=>{const x=middles[index]+dx;let to=index;while(to<middles.length-1&&x>middles[to+1])to++;while(to>0&&x<middles[to-1])to--;setHeld({index,dx,to});return to;},
    end:to=>{setHeld(null);if(to!==null&&to!==undefined&&to!==index)saveSettings({shortcuts:swap(items,index,to)});}});
  return <div className="launch-room" ref={box}><div className="launch-ghost" ref={ghost} aria-hidden="true" inert>{items.map(item=><div key={item.id}><Shortcut item={item}/></div>)}</div>
    <nav className={'quick-launch'+(open?'':' shut')} aria-label="Desktop shortcuts">{!bare&&<button type="button" className="launch-handle" aria-expanded={open} aria-label={open?'Collapse Quick Launch':'Open Quick Launch'} title={open?'Collapse':'Open'} onClick={()=>{device.write('everforward-launch',open?'shut':'open');setOpen(!open);}}>{open?<ChevronLeft size={13}/>:<><ChevronRight size={13}/><span>Quick Launch</span></>}</button>}
      {open&&shown.map((item,index)=><div key={item.id} className={'launch-item'+(held?.index===index?' held':held&&(held.to<held.index?index>=held.to&&index<held.index:index<=held.to&&index>held.index)?' aside '+(held.to<held.index?'on':'back'):'')} style={held?.index===index?{transform:`translateX(${held.dx}px)`}:undefined} onPointerDown={drag(index)}><Shortcut item={item}/></div>)}
      {open&&<Drop bare className="launch-more" name="More shortcuts" arrow={false} icon={FolderClosed} label="More">{kept.length>0&&<><span className="sheet-title">Your shortcuts</span><span className="launch-folder">{kept.map(item=><Shortcut key={item.id} item={item}/>)}</span></>}<span className="sheet-title">More places</span><span className="launch-folder">{others.map(id=><Shortcut key={id} item={{id,name:''}}/>)}</span>{profile&&<button type="button" className="launch-arrange" onClick={arrange}>Arrange or pin shortcuts</button>}</Drop>}
    </nav></div>;
}

/* ---------- The widget library ---------- */
const library={
  Productivity:{today:'Three priorities, with the rest of your list folded underneath.',calendar:'The month, and what happens on the day you pick.',schedule:'Only today’s appointments, in order.',plan:'What fits into today, and the kind of day it is.',morning:'An intention, three priorities and today’s appointments on one page.',focus:'Start a timer straight away, or see the one that’s running.',projects:'What you’re making, and the next step of each.',inbox:'Set a thought down and sort it later.',pinned:'Records you’ve pinned.'},
  Wellness:{rituals:'Water, habits and sleep together.',wellness:'Water and sleep.',habits:'The habits planned for today.',mood:'How today feels, in two presses.',grocery:'What’s left to buy.'},
  Finance:{money:'What came in and went out this month.'},
  Future:{ahead:'The next date to look forward to, beside a long-term goal.',future:'Your five-year plan and how far along it is.',goalsteps:'The next small step of each goal.',countdown:'Days until trips, birthdays and events.',vision:'Four cards from your vision board.'},
  Entertainment:{shelf:'The book, the record and the film of the moment, with their covers.',reading:'Books under way, with your page.',listening:'The last record you played.',news:'A few headlines, and the way to the Gazette.'},
  Memories:{evening:'How today went, your mood and a thought for tomorrow.',daymemory:'One photo or memory from today.',random:'Something you kept, by surprise.',memory:'The same day in other years.',jar:'A note from your memory jar.',reflection:'One line about today.',journal:'Your latest page.'},
  'Personal tools':{favorites:'What you’re loving lately.',companion:'Your companion’s room, as a window.',horoscope:'A few lines for your sign, from where the moon is today, just for fun.',quote:'A passage or intention you kept.',weather:'The weather where you are.'},
};
const sizeWords={compact:'Compact',standard:'Standard',expanded:'Expanded'};
function Library({ids,sizes,change,render}) {
  const {profile,saveSettings}=useDesk(),phone=usePhone(),[pick,setPick]=useState(()=>phone?'':'today'),[want,setWant]=useState('');
  const view=useRef();useEffect(()=>{if(phone&&pick)view.current?.scrollIntoView({block:'nearest'});},[pick]);
  const shown=ids.filter(id=>id!=='quick'),on=shown.includes(pick),size=on?sizes(pick):want||sizes(pick),index=shown.indexOf(pick),name=widgetNames[pick];
  const about=Object.values(library).find(group=>group[pick])?.[pick];
  const panel=pick&&<section ref={view} className="library-preview" aria-label={'Preview of '+name}><h3>{name}</h3><p className="muted">{about}</p>
    <div className="sample-desk"><Sample key={pick+size} name={name} size={size}>{render(pick)}</Sample></div>
    <div className="segmented" role="group" aria-label={'Size of '+name}>{Object.keys(windowSizes).map(id=><button type="button" key={id} aria-pressed={size===id} onClick={()=>{setWant(id);if(on)change({sizes:{[pick]:id}});}}>{sizeWords[id]}</button>)}</div>
    <div className="button-group"><button type="button" className={on?'button':'primary'} onClick={()=>change(on?{ids:ids.filter(id=>id!==pick)}:{ids:[...ids,pick],sizes:{[pick]:size}})}>{on?'Remove':'Add'} {name}</button>{on&&<Arrows name={name} index={index} length={shown.length} move={to=>change({ids:[...ids.filter(id=>id==='quick'),...swap(shown,index,to)]})}/>}</div>
    {pick==='companion'&&<label className="inline"><input type="checkbox" checked={Boolean(profile?.companionBoth)} onChange={event=>saveSettings({companionBoth:event.target.checked})}/>Keep the one in the corner too</label>}</section>;
  return <><div className="library"><div className="library-list">{Object.entries(library).map(([group,items])=><section key={group}><h3>{group}</h3>{Object.keys(items).map(id=><React.Fragment key={id}><button type="button" aria-pressed={pick===id} onClick={()=>{setPick(phone&&pick===id?'':id);setWant('');}}><span>{widgetNames[id]}</span>{shown.includes(id)&&<small>On this desktop</small>}</button>{phone&&pick===id&&panel}</React.Fragment>)}</section>)}</div>{!phone&&panel}</div>
    <label className="inline"><input type="checkbox" checked={ids.includes('quick')} onChange={event=>change({quick:event.target.checked})}/>Show the quick add strip</label></>;
}

/* ---------- Arranging the desktop: widgets, shortcuts, wallpaper and the desktops themselves ---------- */
export function Customize({start,close,desk,desktops,ids,sizes,change,render,show,reset,tidy,auto,setAuto,make,drop,wear}) {
  const {profile,saveSettings,open}=useDesk(),[tab,setTab]=useState(start),[busy,setBusy]=useState(false),dress=profile?.deskLooks?.[desk.key]||{},[only,setOnly]=useState(Boolean(dress.scenery));
  // What one desktop wears on its own. An empty choice goes back to sharing.
  const wearing=next=>{const {[desk.key]:_,...rest}=profile.deskLooks||{},kept=Object.fromEntries(Object.entries({...dress,...next}).filter(([,value])=>value));saveSettings({deskLooks:Object.keys(kept).length?{...rest,[desk.key]:kept}:rest});};
  const shared=profile?.scenery||(profile?.wallpaper?'mine':'countryside'),scene=only?dress.scenery||shared:shared,choose=id=>only?wearing({scenery:id}):saveSettings({scenery:id==='mine'?null:id}),evening=desk.key==='evening';
  const chosen=shortcutsOf(profile,worlds),keep=shortcuts=>saveSettings({shortcuts}),label=id=>placeOf(id,worlds)[0];
  const layouts=[...profile?.layouts||[],...starterLayouts.filter(item=>!profile?.layouts?.some(saved=>saved.name===item.name))];
  const rename=(key,name)=>{const own=profile.desktops?.some(item=>item.id===key);if(own){if(name)saveSettings({desktops:profile.desktops.map(item=>item.id===key?{...item,name}:item)});return;}const {[key]:_,...rest}=profile.deskNames||{};saveSettings({deskNames:name?{...rest,[key]:name}:rest});};
  return <Dialog title="my_desktop.ini" icon="settings" size="large" close={close}><div className={'form desk-settings on-'+tab}><h2>{tab==='widgets'?'Widgets for '+desk.name:tab==='shortcuts'?'Shortcuts':tab==='wallpaper'?'Wallpaper':'Desktops'}</h2>
    <div className="tabs">{[['widgets','Widget library'],['shortcuts','Shortcuts'],['wallpaper','Wallpaper'],['desktops','Desktops']].map(([id,name])=><button type="button" key={id} aria-pressed={tab===id} className={tab===id?'active':''} onClick={()=>setTab(id)}>{name}</button>)}</div>
    {tab==='widgets'&&<Library {...{ids,sizes,change,render}}/>}
    {tab==='shortcuts'&&<><label className="inline">Show them as<select value={profile?.launcher||'bar'} onChange={event=>saveSettings({launcher:event.target.value})}>{Object.entries(launchers).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>{profile?.launcher==='icons'&&<p className="muted">Drag an icon to any free square. Windows make room for them. On a phone they stay in the strip.</p>}
      <ul className="arrange-list">{chosen.map((item,index)=><li key={item.id}><Pixel name={placeOf(item.id,worlds)[1]} size={22}/><input aria-label={'Name for '+label(item.id)} defaultValue={item.name} placeholder={label(item.id)} maxLength={24} onBlur={event=>{const name=event.target.value.trim();if(name!==item.name)keep(chosen.map(other=>other.id===item.id?{...other,name}:other));}}/><Arrows name={item.name||label(item.id)} index={index} length={chosen.length} move={to=>keep(swap(chosen,index,to))}/><button type="button" className="button" aria-label={'Remove '+(item.name||label(item.id))} onClick={()=>keep(chosen.filter(other=>other.id!==item.id))}>Remove</button></li>)}</ul>
      {!chosen.length&&<Empty>No shortcuts for now.</Empty>}
      <label>Pin any page<select value="" disabled={chosen.length>=24} onChange={event=>event.target.value&&keep([...chosen,{id:event.target.value,name:''}])}><option value="">Choose a page…</option><optgroup label="Favorites">{Object.keys(places).filter(id=>!chosen.some(item=>item.id===id)).map(id=><option key={id} value={id}>{label(id)}</option>)}</optgroup>{Object.entries(worlds).map(([space,{pages}])=><optgroup key={space} label={profile?.labels?.[space]||space[0].toUpperCase()+space.slice(1)}>{Object.entries(pages).filter(([page])=>page!=='room'&&!chosen.some(item=>item.id===space+'/'+page||places[item.id]?.[3]===space+'/'+page)&&!Object.values(places).some(place=>place[3]===space+'/'+page)).map(([page,[name]])=><option key={page} value={space+'/'+page}>{name}</option>)}</optgroup>)}</select></label>
      {profile?.shortcuts&&<div className="action-list"><TextButton onClick={()=>keep(null)}>Back to the first {firstShortcuts.length}</TextButton></div>}</>}
    {tab==='wallpaper'&&<><div className="segmented" role="group" aria-label="Where this wallpaper goes"><button type="button" aria-pressed={!only} onClick={()=>{setOnly(false);if(dress.scenery)wearing({scenery:''});}}>Every desktop</button><button type="button" aria-pressed={only} onClick={()=>setOnly(true)}>Only {desk.name}</button></div>
      <div className="scenery-choices" role="group" aria-label="Wallpaper">{Object.entries(sceneries).map(([id,name])=><button type="button" key={id} data-scenery={id} aria-pressed={scene===id} onClick={()=>choose(id)}><i/><span>{name}</span></button>)}{profile?.wallpaper&&<button type="button" data-scenery="mine" aria-pressed={scene==='mine'} style={{backgroundImage:`url("${fileUrl(profile.wallpaper)}")`}} onClick={()=>choose('mine')}><span>My picture</span></button>}</div>
      <label className="inline">Light on {desk.name}<select value={dress.light||(evening&&profile?.eveningLight!==false?'':'hour')} onChange={event=>{const light=event.target.value;if(evening&&!light)saveSettings({eveningLight:true});wearing({light:light==='hour'&&!evening?'':light});}}>{evening&&<option value="">Golden by day, then the hour</option>}{Object.entries(lights).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>
      <PhotoSetting working={setBusy} label="Use a picture of mine" value={profile?.wallpaper} onChange={wallpaper=>saveSettings({wallpaper,...(only&&wallpaper?{scenery:profile?.scenery||(profile?.wallpaper?null:'countryside'),deskLooks:{...profile?.deskLooks,[desk.key]:{...dress,scenery:'mine'}}}:{scenery:null})})} hint="Only you can see it."/>{busy&&<p role="status">Hanging it up…</p>}</>}
    {tab==='desktops'&&<><ul className="arrange-list">{desktops.map(item=><li key={item.key}><input aria-label={'Name of the '+item.name+' desktop'} key={item.name} defaultValue={item.name} maxLength={24} onBlur={event=>{const name=event.target.value.trim();if(name!==item.name)rename(item.key,name);}}/>{item.key===desk.key?<small className="muted">Open now</small>:<button type="button" className="button" aria-label={'Open '+item.name} onClick={()=>show(item.key)}>Open</button>}{item.own&&<button type="button" className="square" aria-label={'Delete '+item.name} onClick={()=>drop(item)}><Trash2 size={13}/></button>}</li>)}</ul>
      <div className="action-list"><TextButton icon={Plus} onClick={make} disabled={(profile?.desktops||[]).length>=mostDesktops}>New desktop, from this one</TextButton><TextButton icon={LayoutDashboard} onClick={tidy}>Tidy up {desk.name}</TextButton><TextButton onClick={reset}>Reset {desk.name}</TextButton></div>
      <p className="muted">Resetting brings back the first windows and places. Your records stay as they are.</p>
      <label className="inline"><input type="checkbox" checked={auto} onChange={event=>setAuto(event.target.checked)}/>Change desktops with the hour</label><p className="muted">Morning until 11, Focused Work on weekdays until 18, then Evening. If you choose one yourself, it stays until the next day. This is set for this device only.</p>
      <label className="inline">Use a saved layout here<select aria-label="Switch desktop" value="" onChange={event=>wear(layouts.find(item=>item.name===event.target.value))}><option value="">Choose…</option>{layouts.map(layout=><option key={layout.name}>{layout.name}</option>)}</select></label>
      <TextButton icon={ArrowRight} onClick={()=>{close();open('settings',{start:'desktop'});}}>More options</TextButton></>}
  </div></Dialog>;
}
