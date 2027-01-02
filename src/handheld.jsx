import React,{ useEffect,useSyncExternalStore } from 'react';
import { ArrowLeft,Bell,Ellipsis,Import,Plus,Search } from './glyphs.js';
import { fileUrl,pictureFor,spaces } from './model';
import { useDesk } from './desk';
import { Pixel,PixelIcon } from './pixels';
import { Drop,useLayout } from './components';
import { appsOf,arrange,modes,tabsOf,worlds } from './worlds';
import { modeIcons,setMode,stayOn } from './shell';
import { CallBack } from './corner';
import { pageIcon } from './icons';

/* The little computer in a pocket. One bar at the top says where you are and leads to the pages beside it, and five keys
   at the bottom are the same on every page: Home, Planner, New, Journal and Rooms. Everything else waits in a sheet. */

// A keyboard on the screen covers the page on an iPhone instead of making it shorter. The page is told how much is left.
const keysStore={subscribe:tell=>{const view=window.visualViewport;view?.addEventListener('resize',tell);view?.addEventListener('scroll',tell);return()=>{view?.removeEventListener('resize',tell);view?.removeEventListener('scroll',tell);};},read:()=>{const view=window.visualViewport;if(!view||view.scale>1.02)return 0;const gone=Math.round(innerHeight-view.height-view.offsetTop);return gone>90?gone:0;}};
export function useKeyboard() {
  const keys=useSyncExternalStore(keysStore.subscribe,keysStore.read);
  useEffect(()=>{const root=document.documentElement;root.style.setProperty('--keys',keys+'px');root.toggleAttribute('data-typing',keys>0);if(keys)document.activeElement?.scrollIntoView?.({block:'nearest'});},[keys]);
  return keys;
}

/* The pages of one section, in the order they are used. A section with main places shows those as large keys and the pages inside them as
   short lines; the others keep the drawers they are filed in. */
function directory(space,names) {
  const {main,groups}=worlds[space]||{},has=ids=>ids.filter(id=>names[id]);
  if(main)return {keys:Object.entries(main).map(([name,ids])=>({name,id:has(ids)[0],ids:has(ids)})),rest:worlds[space].apps?[]:[['Straight to',Object.values(main).flatMap(ids=>has(ids).slice(1))]].filter(([,ids])=>ids.length)};
  const drawers=Object.entries(groups||{Pages:Object.keys(names)}).map(([name,ids])=>[name,has(ids).filter(id=>id!=='room')]).filter(([,ids])=>ids.length);
  return {keys:[],rest:drawers};
}
function PageList({space,tab,clock}) {
  const names=tabsOf(space,clock),{keys,rest}=directory(space,names),{mode}=useLayout(),to=id=>({href:'#'+space+'/'+id,onClick:stayOn(tab===id),'aria-current':tab===id?'page':undefined});
  return <span className="page-list">
    {names.room&&mode==='room'&&<a className="room-door" {...to('room')}><i aria-hidden="true" style={{backgroundImage:`url(/rooms/small/${pictureFor(space,'')}.jpg)`}}/><span>{names.room==='The room'?worlds[space].room.replace(/^the /,'').replace(/^./,letter=>letter.toUpperCase()):names.room}</span></a>}
    {keys.length>0&&<span className="page-keys">{keys.map(({name,id,ids})=><a key={id} {...to(id)} aria-current={ids.includes(tab)?'page':undefined}><PixelIcon name={pageIcon(space+'/'+id)}/><span>{name}</span></a>)}</span>}
    {rest.map(([name,ids])=><span className="page-lines" role="group" aria-label={name} key={name}>{<small aria-hidden="true">{name}</small>}{ids.map(id=><a key={id} {...to(id)}><PixelIcon name={pageIcon(space+'/'+id)}/>{names[id]}</a>)}</span>)}
    {appsOf(space).map(([name,list])=><span className="page-lines" role="group" aria-label={name} key={name}><small aria-hidden="true">{name}</small>{list.map(({id,name:title,href,icon})=><a key={id} href={href} aria-current={id===location.hash.split('/').slice(1,3).join('/')?'page':undefined}><PixelIcon name={icon}/>{title}</a>)}</span>)}</span>;
}

export function PhoneBar({screen,tab,label,clock,historyIndex,find,notices,gated,setSpot,setMenuSpot,account}) {
  const {profile,open}=useDesk(),{mode,panels,start}=useLayout(),names=tabsOf(screen,clock),page=names[tab],home=screen==='home',many=Object.keys(names).length>1;
  const back=()=>{if(historyIndex>0)history.back();else location.hash=!home&&tab!=='room'&&names.room&&mode==='room'?screen+'/room':'home';};
  const title=<><small>{page?label:'my.life'}</small><strong>{page==='The room'?worlds[screen].room.replace(/^the /,'').replace(/^./,letter=>letter.toUpperCase()):page||label}</strong></>;
  return <header className="phone-bar" aria-label="Toolbar">
    {home?<span className="app-icon" aria-hidden="true">{profile?.iconImage?<img src={fileUrl(profile.iconImage)} alt=""/>:<Pixel name={profile?.icon||'computer'} size={26}/>}</span>:<button type="button" className="bar-key" aria-label="Go back" onClick={back}><ArrowLeft size={20}/></button>}
    <h1>{home?<span className="home-name" ref={setMenuSpot}>{(!profile)&&<span className="app-name">EVERFORWARD<span>.exe</span></span>}</span>:many?<Drop bare className="page-drop" name={'Pages in '+label} label={<span>{title}</span>}><span className="sheet-title">{label}</span><PageList {...{space:screen,tab,clock}}/></Drop>:<span className="page-alone">{title}</span>}</h1>
    {!home&&<span className="friend-spot" ref={setSpot}/>}
    {home&&<button type="button" className="bar-key" aria-label="Search" onClick={find}><Search size={19}/></button>}
    <Drop bare arrow={false} className="bar-more" name={'More'+(notices.length?', '+notices.length+' waiting':'')} label={<><Ellipsis size={20}/>{notices.length>0&&<i className="waiting-dot"/>}</>}><span className="sheet-title">More</span>
      <button type="button" onClick={find}><Search size={17}/><span>Search everything</span></button>
      <button type="button" onClick={()=>open('reminders')}><Bell size={17}/><span>Notices</span>{notices.length>0&&<small>{notices.length} waiting</small>}</button>
      <button type="button" onClick={()=>gated({type:'import'})}><Import size={17}/><span>Import</span></button>
      <span className="mode-keys" role="group" aria-label="View">{Object.entries(modes).map(([id,[name]])=>{const Icon=modeIcons[id];return <button type="button" key={id} aria-pressed={mode===id} onClick={()=>setMode(id)}><Icon size={17}/><span>{name}</span></button>;})}</span>
      <label className="inline"><input type="checkbox" checked={start==='list'} onChange={event=>arrange({start:event.target.checked?'list':'room'})}/>Open sections on the last page, not the room</label><label className="inline"><input type="checkbox" checked={panels==='open'} onChange={event=>arrange({panels:event.target.checked?'open':'calm'})}/>Start with every window open</label>
      <button type="button" onClick={()=>gated({type:'settings'})}><PixelIcon name="settings" size={20}/><span>Settings</span></button><CallBack/>{account}</Drop>
  </header>;
}

// What someone reaches for while standing up. Water is added at once; the others open a short form.
function QuickKeys({edit,open,water,all,here}) {
  const {today}=useDesk();
  const keys=[['tasks','Task',()=>edit('task')],['calendar','Event',()=>edit('event')],['journal','Journal entry',()=>edit('journal')],['water','Water',water],['mood','Mood',()=>edit('checkin',null,{date:today})],['coins','Expense',()=>edit('transaction')],['photos','Memory',()=>edit('memory')],['focus','Focus',()=>open('focus')]];
  return <>{here&&!keys.some(([,name])=>name===here.name)&&<button type="button" className="button add-here" onClick={here.add}><PixelIcon name={here.icon}/>{here.name}<small>for this page</small></button>}<span className="quick-keys">{keys.map(([icon,name,act])=><button type="button" key={name} aria-label={name==='Water'?'Water. Adds a glass now':name} onClick={act}><i className="desk-icon" aria-hidden="true"><PixelIcon name={icon} size={24}/></i><span>{name}</span></button>)}</span><button type="button" className="button" onClick={all}><Plus size={16}/>Something else</button></>;
}
export function PhoneTabs({here,screen,order,pins,profile,edit,open,water,all,gated,install}) {
  const tab=id=>{const label=profile?.labels[id]||spaces.find(space=>space[0]===id)[1];return <a href={'#'+id} onClick={stayOn(screen===id)} aria-current={screen===id?'page':undefined}><PixelIcon name={id}/><span>{label}</span></a>;};
  const elsewhere=!['home','planner','journal'].includes(screen);
  return <nav className="mobile-tabs" aria-label="Quick navigation">{tab('home')}{tab('planner')}
    <Drop bare arrow={false} className="tab-new" name="New" label={<><i><Plus size={22}/></i><span>New</span></>}><span className="sheet-title">New</span><QuickKeys {...{edit,open,water,all,here}}/></Drop>
    {tab('journal')}
    <Drop bare arrow={false} className={'tab-rooms'+(elsewhere?' chosen':'')} name="Rooms" label={<><PixelIcon name={elsewhere?screen:'archive'}/><span>Rooms</span></>}><span className="sheet-title">Rooms</span>
      <span className="room-cards">{order.filter(([id])=>id!=='home').map(([id,label])=><a key={id} href={'#'+id} onClick={stayOn(screen===id)} aria-current={screen===id?'page':undefined}><i aria-hidden="true" style={{backgroundImage:`url(/rooms/small/${pictureFor(id,'')}.jpg)`}}/><span><PixelIcon name={id} size={20}/>{profile?.labels[id]||label}{pins.includes(id)&&<small>Pinned</small>}</span></a>)}</span>
      <span className="room-ends"><button type="button" onClick={()=>gated({type:'settings'})}><PixelIcon name="settings"/><span>Settings</span></button><button type="button" onClick={()=>open('reset')}><PixelIcon name="reset"/><span>Falling Forward</span></button><button type="button" onClick={install}><PixelIcon name="install"/><span>Install app</span></button></span></Drop></nav>;
}
