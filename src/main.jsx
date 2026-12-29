import React, { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { ArrowDownToLine, ArrowLeft, ArrowRight, Bell, CalendarDays, Check, ChevronRight, ClipboardList, Clock3, Droplets, FileText, FolderClosed, Heart, House, Import, Menu, Monitor, Moon, Plus, Search, Settings, Sparkles, Star, UserRound, X } from 'lucide-react';
import { api,calendarEntries,dateKey,datedTasks,downloadCalendar,fullDate,kinds,localDate,route,spaces } from './model';
import { Calendar, Cat, Dialog, Empty, RecordList, SearchBox, TaskRow, TextButton, Window } from './components';
import { AccountRecovery,AuthForm,EntryForm,ImportForm,ImportHistory,NewMenu,ProfileForm,RestoreForm,SyncPanel } from './forms';
import { ArchiveRoom,BookShelf,Budget,CareerRoadmap,Companion,FocusRoom,Future,Gazette,Photobooth,Reminders,Stats,TrackerEntryForm,TrackerForm,Trackers,VisionPhoto } from './workspaces';
import { cancelQueued,deactivateOffline,enableOffline,queueRecord,refreshWorkspace,savedWorkspace,supportsOffline } from './offline';
import { GetStarted,Identity,ResetPanel,RevisionHistory,TaskDesk } from './life-systems';
import './style.css';

const guest={profile:null,records:[]};
const initialFocus={minutes:25,choice:'',project:'',deadline:null,remaining:1500,started:false,notes:'',distractions:[]};
const flags={planner:CalendarDays,future:Sparkles,journal:FileText,wellness:Heart};
const go=(space)=>{location.hash=space;};
const titleFor=(profile,id)=>profile?.labels[id]||spaces.find(space=>space[0]===id)[1];

function App() {
  const [workspace,setWorkspace]=useState(guest);
  const [ready,setReady]=useState(false);
  const pendingAction=useRef(null);
  const [screen,setScreen]=useState(route);
  const [historyIndex,setHistoryIndex]=useState(()=>history.state?.everforwardIndex||0);
  const [historyMax,setHistoryMax]=useState(historyIndex);
  const [modal,setModal]=useState(()=>{
    const link=location.hash.match(/^#(verify|recover)=([a-f0-9]{64})$/);
    if(!link)return null;
    history.replaceState(history.state,'','#home');
    return {type:'accountRecovery',mode:link[1],token:link[2]};
  });
  const [query,setQuery]=useState('');
  const [focus,setFocus]=useState(initialFocus);
  const [menu,setMenu]=useState(false);
  const [message,setMessage]=useState('');
  const [online,setOnline]=useState(navigator.onLine);
  const [now,setNow]=useState(()=>new Date());
  const [install,setInstall]=useState(null);
  const {profile,records,draftScope,offlineEnabled,pending=[],conflict,emailStatus}=workspace;
  const zone=profile?.timeZone;
  const today=dateKey(now,zone);
  const clock=new Intl.DateTimeFormat('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now);
  const due=records.filter(entry=>entry.kind==='reminder'&&!entry.done&&entry.date+entry.time<=today+clock);
  const notified=useRef(new Set());
  useEffect(()=>{
    for(const entry of due){
      if(notified.current.has(entry.id))continue;
      notified.current.add(entry.id);
      if(typeof Notification!=='undefined'&&Notification.permission==='granted'){
        navigator.serviceWorker?.ready.then(registration=>registration.showNotification('EVERFORWARD.exe',{body:'You have a reminder in your workspace.',tag:entry.id})).catch(()=>{});
      }
    }
  },[records,clock,today]);
  const [picked,setPicked]=useState('');
  const selected=picked||today;

  useEffect(()=>{
    history.replaceState({...history.state,everforwardIndex:history.state?.everforwardIndex||0},'');
    function navigation(){
      setScreen(route());setMenu(false);
      if (typeof history.state?.everforwardIndex === 'number') {
        setHistoryIndex(history.state.everforwardIndex);
      } else {
        setHistoryIndex(previous=>{
          const next=previous+1;
          history.replaceState({...history.state,everforwardIndex:next},'');
          setHistoryMax(next);
          return next;
        });
      }
    }
    const interval=setInterval(()=>setNow(new Date()),15000);
    function connection(){setOnline(navigator.onLine);}
    function installPrompt(event){event.preventDefault();setInstall(event);}
    window.addEventListener('hashchange',navigation);
    window.addEventListener('online',connection);
    window.addEventListener('offline',connection);
    window.addEventListener('beforeinstallprompt',installPrompt);
    return ()=>{
      clearInterval(interval);
      window.removeEventListener('hashchange',navigation);
      window.removeEventListener('online',connection);
      window.removeEventListener('offline',connection);
      window.removeEventListener('beforeinstallprompt',installPrompt);
    };
  },[]);
  useEffect(()=>{
    refreshWorkspace().catch(async error=>{
      if(error.status)throw error;
      const cached=await savedWorkspace().catch(()=>null);
      if(!cached)throw error;
      return cached;
    }).then(state=>{
      setWorkspace(state);
      const next=pendingAction.current;
      if(next)setModal(state.profile?next:{type:'auth',after:next});
    }).catch(error=>setMessage(error.message)).finally(()=>{
      pendingAction.current=null;
      setReady(true);
    });
  },[]);
  useEffect(()=>{
    if(!profile||(modal&&modal.type!=='sync'))return;
    let active=true;
    async function refresh(){
      if(document.hidden||!navigator.onLine)return;
      try{const state=await refreshWorkspace();if(active)setWorkspace(state);}
      catch(failure){if(active)setMessage(failure.message);}
    }
    const timer=setInterval(refresh,20000);
    window.addEventListener('focus',refresh);
    window.addEventListener('online',refresh);
    return()=>{active=false;clearInterval(timer);window.removeEventListener('focus',refresh);window.removeEventListener('online',refresh);};
  },[Boolean(profile),modal]);
  useEffect(()=>{
    function shortcut(event){
      if((event.metaKey||event.ctrlKey)&&event.key.toLowerCase()==='k'){
        event.preventDefault();setQuery('');setModal({type:'search'});
      }
    }
    window.addEventListener('keydown',shortcut);
    return()=>window.removeEventListener('keydown',shortcut);
  },[]);

  const close=()=>setModal(null);
  function gated(next){
    if(!ready){pendingAction.current=next;return;}
    setModal(profile?next:{type:'auth',after:next});
  }
  async function upload(file,{kind,title,date,category}) {
    const params=new URLSearchParams({kind,name:file.name||'everforward-photo.png'});
    for(const [key,value] of Object.entries({title,date,category}))if(value)params.set(key,value);
    const record=await api('assets?'+params,'POST',file);
    setWorkspace(current=>({...current,records:[record,...current.records]}));
    setMessage(kinds[kind][0]+' saved.');
  }
  function open(type,fields={}) {
    if(type==='focus'&&fields.seed&&!focus.started){
      const minutes=fields.seed.minutes||25;
      setFocus({...initialFocus,...fields.seed,remaining:minutes*60});
    }
    gated({type,...fields});
  }
  function edit(kind,entry,defaults={}){
    if(kind==='collection'){open('tracker',{entry});return;}
    if(kind==='collectionEntry'){open('trackerEntry',{entry,tracker:records.find(record=>record.id===entry?.parent)});return;}
    if(kind==='photostrip'&&!entry){open('photobooth');return;}
    if(kind==='attachment'&&!entry){gated({type:'import'});return;}
    const date=['event','identity','lifeArea','careerItem','journal','transaction','water','sleep','memory','workout','meal','checkin','reminder','reflection','intention','trip','focus','planNote'].includes(kind)?(screen==='planner'?selected:today):'';
    if(entry?.occurrence&&kind==='task')entry=records.find(record=>record.id===entry.id)||entry;
    gated({type:'entry',kind,entry,defaults:{date,...(kind==='reminder'?{time:clock}:{}),...(['transaction','budgetLimit','saving'].includes(kind)?{currency:profile?.currency}:{}),...defaults}});
  }
  async function save(entry,keepOpen=false){
    try{
      if(offlineEnabled){
        const queued=await queueRecord(draftScope,entry);
        setWorkspace(queued);
        let state=queued;
        if(navigator.onLine){
          try{state=await refreshWorkspace();setWorkspace(state);}
          catch(error){if(error.status)throw error;}
        }
        setMessage(state.pending?.length ? 'Saved on this device. Review sync status for pending edits.' : kinds[entry.kind][0]+' saved.');
      }else{
        const saved=await api('records','POST',entry);
        setWorkspace(current=>({...current,records:[saved,...current.records.filter(record=>record.id!==saved.id)]}));
        setMessage(kinds[saved.kind][0]+' saved.');
      }
      if(!keepOpen)close();
      return entry;
    }catch(error){if(!keepOpen)throw error;setMessage(error.message);return null;}
  }
  async function remove(entry,keepOpen=false){
    try{
      if(!navigator.onLine||pending.length)throw new Error('Go online and resolve pending edits before deleting records.');
      await api('records/'+entry.id+'?version='+entry.version,'DELETE');
      setWorkspace(await refreshWorkspace());
      setMessage('Record deleted.');
      if(!keepOpen)close();
    }catch(error){if(!keepOpen)throw error;setMessage(error.message);}
  }
  function quickWater(){
    if(!profile){edit('water');return;}
    save({kind:'water',title:'Water log',date:today,amount:1},true);
  }
  function progress(id){
    const steps=records.filter(entry=>entry.parent===id&&entry.kind==='milestone');
    const linked=records.filter(entry=>entry.parent===id&&['task','goal','project','book'].includes(entry.kind)&&entry.state!=='archived');
    const milestones=steps.length>0;
    const items=milestones?steps:linked;
    return {done:items.filter(entry=>entry.done).length,total:items.length,unit:milestones?'milestones':'linked steps'};
  }
  function setAuth(state,isNew){
    setWorkspace(state);
    refreshWorkspace().then(setWorkspace).catch(()=>{});
    const next=modal.after||null;
    setModal(isNew?{type:'onboarding',after:next}:next);
    setMessage(isNew?'Your private workspace is ready.':'Signed in.');
  }
  async function saveProfile(value){
    const settings=await api('profile','PUT',value);
    setWorkspace(current=>({...current,profile:settings}));
    if(offlineEnabled)setWorkspace(await refreshWorkspace());
    setModal(modal.after||null);setMessage('Settings saved.');
  }
  async function signOut(password){
    if(password)await api('account','DELETE',{password});else await api('logout','POST');
    await deactivateOffline(draftScope,{clear:Boolean(password)||!pending.length}).catch(()=>{});
    try{for(const key of Object.keys(sessionStorage))if(key.startsWith('everforward-draft:'+draftScope+':'))sessionStorage.removeItem(key);}catch{}
    setWorkspace(guest);setFocus(initialFocus);notified.current.clear();setPicked('');close();go('home');setMessage(password?'Account deleted.':pending.length?'Signed out. Unsent edits stay on this device until you sign back in.':'Signed out.');
  }
  function toggle(entry){
    if(entry.kind==='task'&&entry.recurrence){
      const day=entry.occurrence||today;
      const occurrence=datedTasks(records,day,day).find(task=>task.id===entry.id);
      if(!occurrence){setMessage('This task does not repeat on that date. Open the series to change its schedule.');return;}
      if(occurrence.check)remove(occurrence.check,true);
      else save({kind:'taskLog',title:entry.title,parent:entry.id,date:day,done:true},true);
      return;
    }
    save(entry,true);
  }
  const opts={edit,toggle,profile,progress};
  const [,,SpaceIcon,description,options]=spaces.find(space=>space[0]===screen);
  const currentLabel=titleFor(profile,screen);
  const horizon=localDate(today);horizon.setDate(horizon.getDate()+60);
  const upcoming=calendarEntries(records,today,dateKey(horizon));
  const futureEvents=records.filter(entry=>entry.kind==='event'&&entry.date>dateKey(horizon)).map(entry=>({...entry,occurrence:entry.date}));
  upcoming.push(...futureEvents.sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)));
  const folderLinks=spaces.map(([id,label,Icon])=><a href={'#'+id} key={id} className={screen===id?'active':''} aria-current={screen===id?'page':undefined}><Icon size={17}/><span>{profile?.labels[id]||label}</span>{screen===id&&<ChevronRight size={14} className="folder-arrow"/>}</a>);
  const dialogTitle={auth:'workspace.setup',accountRecovery:'account_recovery.exe',onboarding:'first_run.exe',settings:'settings.ini',entry:modal?.entry?'edit_record.txt':'new_record.txt',import:'import_wizard.exe',importHistory:'import_history.log',search:'find.exe',new:'new_file.exe',install:'install.exe',about:'about.txt',companion:'companion.room',visionPhoto:'vision_upload.exe',photobooth:'photobooth.exe',reminders:'reminders.exe',career:'career_roadmap.exe',focus:'focus_room.exe',restore:'restore_backup.exe',tracker:'custom_tracker.exe',trackerEntry:'tracker_entry.txt'};
  const special={future:Future,budget:Budget,archive:ArchiveRoom,library:BookShelf,gazette:Gazette,stats:Stats,identity:Identity};
  const Section=special[screen];
  return <div className="shell" data-theme={profile?.theme||'dear'} data-motion={profile?.motion??true}>
    <header className="appbar">
      <a className="wordmark" href="#home"><span className="app-icon"><Monitor size={17}/><i/></span><strong>EVERFORWARD<span>.exe</span></strong></a>
      <span className="tagline">MY LIFE. MY ARCHIVE. MY BECOMING.</span>
      <div className="appbar-right"><button onClick={()=>setModal({type:'about'})} title="About EVERFORWARD.exe">by Constança Cunha</button><button className="account-button" onClick={()=>profile?setModal({type:'settings'}):setModal({type:'auth',initial:'login'})}><UserRound size={15}/><span>{profile?profile.name:'Sign in'}</span></button></div>
    </header>
    <div className="toolbar">
      <div className="history-buttons"><button className="square" title="Go back" aria-label="Go back" disabled={historyIndex===0} onClick={()=>history.back()}><ArrowLeft size={17}/></button><button className="square" title="Go forward" aria-label="Go forward" disabled={historyIndex>=historyMax} onClick={()=>history.forward()}><ArrowRight size={17}/></button><a className="square" aria-label="Go home" href="#home"><House size={16}/></a></div>
      <button className="square mobile-menu" aria-label="Folders" aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X size={18}/>:<Menu size={18}/>}</button>
      <div className="address"><span className="address-root">my.life</span><span className="slash">/</span><strong>{currentLabel.toLowerCase()}</strong></div>
      <button className="button toolbar-search" onClick={()=>{setQuery('');setModal({type:'search'});}} aria-label="Search"><Search size={16}/><span>Search</span><kbd>⌘ K</kbd></button>
      <button className="button toolbar-import" aria-label="Import" onClick={()=>gated({type:'import'})}><Import size={16}/><span>Import</span></button>
      <button className="square reminder-button" aria-label="Reminders" title="Reminders" onClick={()=>open('reminders')}><Bell size={16}/>{!!due.length&&<i aria-label={due.length+' due'}/>}</button>
      <button className="primary toolbar-new" onClick={()=>setModal({type:'new'})}><Plus size={17}/><span>New</span></button>
    </div>

    <div className="layout">
      <aside className={'sidebar '+(menu?'mobile-open':'')} aria-label="Workspace folders">
        <p className="sidebar-label"><FolderClosed size={14}/> MY WORKSPACE</p>
        <nav className="folders">{folderLinks}</nav>
        <div className="sidebar-lower">
          <button onClick={()=>gated({type:'settings'})}><Settings size={16}/> Settings</button>
          <button onClick={()=>open('reset')}><Sparkles size={16}/> Falling Forward</button>
          <button onClick={()=>setModal({type:'install'})}><ArrowDownToLine size={16}/> Install app</button>
        </div>
        <div className="side-note"><Sparkles size={16}/><p>No falling behind.<br/>Only falling forward.</p></div>
      </aside>

      {screen==='home'?<main className="main home">
        <div className="home-heading"><div><p className="eyebrow"><Monitor size={15}/> MY PERSONAL DESKTOP</p><h1>Home</h1></div><div className="date-stamp"><span><CalendarDays size={15}/>{fullDate(now,zone)}</span><span><Clock3 size={15}/>{fullDate(now,zone,{hour:'2-digit',minute:'2-digit'})}</span></div></div>
        <Window title="welcome.exe" icon={Monitor} className="hero-window">
          <div className="hero"><div className="hero-copy"><p className="eyebrow"><span aria-hidden="true">✦</span> YOUR LITTLE CORNER OF THE INTERNET</p><h2>{profile?'Welcome home, '+profile.name+'.':'Welcome home.'}</h2><p>{profile?.chapter||'A place for your plans, your memories, and the person you’re becoming.'}</p>{!profile&&<button className="button" onClick={()=>setModal({type:'auth'})}>Make it yours <ArrowRight size={15}/></button>}</div></div>
        </Window>
        <Dashboard {...{records,today,selected,setPicked,upcoming,quickWater,remove,zone}} {...opts} open={setModal}/>
      </main>:<main className="main section-page">
        <div className="section-heading"><span className="large-icon"><SpaceIcon size={27}/></span><div><h1>{currentLabel}</h1><p>{description}</p></div>{options&&<div className="section-actions"><button className="button" onClick={()=>gated({type:'import'})}><Import size={15}/>Import</button><button className="primary" onClick={()=>edit(options[0],null,screen==='planner'?{date:selected}:{})}><Plus size={17}/>{kinds[options[0]][0]}</button></div>}</div>
        {Section?<Section key={screen} {...{records,today,open,save}} {...opts}/>:<Space key={screen} {...{screen,options,records,today,selected,setPicked,remove,quickWater,open,save}} {...opts}/>}
      </main>}
    </div>
    <nav className="mobile-tabs" aria-label="Quick navigation">{spaces.filter(([id])=>['home','planner','future','journal'].includes(id)).map(([id,label,Icon])=><a key={id} href={'#'+id} aria-current={screen===id?'page':undefined} className={screen===id?'active':''}><Icon size={18}/>{profile?.labels[id]||label}</a>)}<button aria-expanded={menu} onClick={()=>setMenu(!menu)}><Menu size={18}/>More</button></nav>
    <footer className="statusbar"><span><i className={online?'':'offline'}/>{!ready?'Opening workspace':!online?'Offline':profile?'Private workspace':'Guest preview'}{profile&&<button onClick={()=>open('sync')}>{pending.length?pending.length+' pending · Sync status':'Sync settings'}</button>}</span><button onClick={()=>focus.started?open('focus'):setModal({type:'about'})}>{focus.started?'Focus session · Open timer':'EVERFORWARD.exe · Constança Cunha'}</button></footer>
    {message&&<div className="toast" role="status">{message}<button aria-label="Dismiss message" onClick={()=>setMessage('')}><X size={15}/></button></div>}
    {modal&&<Dialog key={modal.type+(modal.entry?.id||modal.kind||'')} title={dialogTitle[modal.type]} close={close}>
      {modal.type==='auth'&&<AuthForm initial={modal.initial||(modal.after?'login':'signup')} complete={setAuth} onForgot={emailStatus?.enabled?()=>setModal({type:'accountRecovery',mode:'request'}):undefined}/>}
      {modal.type==='accountRecovery'&&<AccountRecovery {...modal} close={()=>setModal({type:'auth',initial:'login'})} complete={async mode=>{
        const state=await refreshWorkspace();
        setWorkspace(state);setModal(state.profile?null:{type:'auth',initial:'login'});
        setMessage(mode==='verify'?'Email verified.':'Password reset. Sign in with your new password.');
      }}/>}
      {['settings','onboarding'].includes(modal.type)&&profile&&<ProfileForm profile={profile} emailStatus={emailStatus} onSave={saveProfile} onSkip={()=>setModal(modal.after||null)} onLogout={()=>signOut()} onDelete={signOut} onRestore={()=>open('restore')} onboarding={modal.type==='onboarding'}/>}
      {modal.type==='entry'&&<EntryForm {...modal} records={records} draftScope={draftScope} onSave={save} onDelete={remove} onHistory={entry=>open('history',{entry})}/>}
      {modal.type==='history'&&<RevisionHistory entry={modal.entry} edit={edit}/>}
      {modal.type==='reset'&&<ResetPanel {...{records,today}} complete={async()=>{setWorkspace(await refreshWorkspace());close();setMessage('Reset saved.');}}/>}
      {modal.type==='getStarted'&&<GetStarted {...{records,today,save,open}}/>}
      {modal.type==='new'&&<NewMenu open={edit} space={screen}/>}
      {modal.type==='search'&&<SearchBox {...{query,setQuery,records,edit}}/>}
      {modal.type==='tracker'&&<TrackerForm entry={modal.entry} onSave={save} onDelete={remove}/>}
      {modal.type==='trackerEntry'&&<TrackerEntryForm {...modal} today={today} onSave={save} onDelete={remove}/>}
      {modal.type==='sync'&&profile&&<SyncPanel {...{supportsOffline:supportsOffline(),offlineEnabled,pending,conflict,online}} enable={async()=>setWorkspace(await enableOffline(draftScope))} disable={async()=>{if(pending.length)throw new Error('Resolve queued edits before removing local storage.');await deactivateOffline(draftScope,{clear:true});setWorkspace(await refreshWorkspace());}} retry={async()=>setWorkspace(await refreshWorkspace())} discard={async operation=>setWorkspace(await cancelQueued(draftScope,operation))}/>}
      {modal.type==='restore'&&<RestoreForm complete={async({added,skipped})=>{setWorkspace(await refreshWorkspace());setMessage(added+' restored · '+skipped+' already in this workspace.');close();}}/>}
      {modal.type==='import'&&<ImportForm space={screen} timeZone={zone} history={()=>open('importHistory')} complete={async()=>setWorkspace(await refreshWorkspace())}/>}
      {modal.type==='importHistory'&&<ImportHistory changed={async()=>setWorkspace(await refreshWorkspace())}/>}
      {modal.type==='about'&&<div className="form"><h2>EVERFORWARD.exe</h2><p>My life. My archive. My becoming.</p><p>A personal life operating system by <strong>Constança Cunha</strong>.</p><blockquote>No falling behind. Only falling forward.</blockquote></div>}
      {modal.type==='companion'&&<><div className="room small-room"><Cat/></div><Companion name={profile?.mascot||'Mochi'} {...{today,records,edit,close,profile,save}} changed={async()=>setWorkspace(await refreshWorkspace())}/></>}
      {modal.type==='visionPhoto'&&<VisionPhoto category={modal.category} upload={upload} complete={close}/>}
      {modal.type==='photobooth'&&<Photobooth {...{today,upload}} complete={close}/>}
      {modal.type==='career'&&<CareerRoadmap {...{profile}} year={modal.year||Number(today.slice(0,4))} complete={async result=>{setWorkspace(await refreshWorkspace());setMessage(result.added.length?result.added.length/2+' years added to Future.':'Those goals are already in your roadmap.');close();}}/>}
      {modal.type==='focus'&&<FocusRoom {...{today,records,save}} session={focus} setSession={setFocus}/>}
      {modal.type==='reminders'&&<Reminders {...{due,today,clock,edit}} toggle={opts.toggle}/>}
      {modal.type==='install'&&<div className="form"><h2>Keep your desktop close.</h2>{install&&<button className="primary" onClick={async()=>{await install.prompt();setInstall(null);}}>Install EVERFORWARD.exe<ArrowDownToLine size={16}/></button>}<p>On iPhone or iPad, open the site in Safari, tap Share, then Add to Home Screen. On desktop or Android, look for Install or Add to Home Screen in your browser menu.</p><p>The app can reopen its interface offline. Viewing and changing private records requires a connection.</p></div>}
    </Dialog>}
  </div>;
}

function Dashboard({records,profile,progress,today,selected,setPicked,upcoming,quickWater,edit,toggle,remove,open}) {
  const visible=(id)=>profile?.desktopWidgets?.includes(id)??true;
  const tasks=[...datedTasks(records,today,today),...records.filter(entry=>entry.kind==='task'&&!entry.date)].filter(entry=>entry.state!=='archived'&&entry.state!=='inbox');
  const priorities=tasks.filter(entry=>entry.priority).slice(0,3);
  const goal=records.find(entry=>entry.kind==='goal');
  const journal=records.find(entry=>entry.kind==='journal');
  const sleep=records.find(entry=>entry.kind==='sleep'&&entry.date===today);
  const habits=records.filter(entry=>entry.kind==='habit').slice(0,4);
  const glasses=records.filter(entry=>entry.kind==='water'&&entry.date===today).reduce((sum,entry)=>sum+entry.amount,0);
  const target=profile?.waterTarget||8;
  const onDay=calendarEntries(records,selected,selected);
  const showsUpcoming=selected===today&&onDay.length===0;
  return <div className="desktop-grid">
    <div className="desktop-work">
      {visible('today')&&<Window title="today.txt" icon={ClipboardList}>
        <div className="window-body today-panel"><div className="widget-heading"><div><h3>Today’s priorities</h3></div><button className="square" title="Add priority" aria-label="Add priority" onClick={()=>edit('task',null,{date:today,priority:true})}><Plus size={16}/></button></div>
          <div className="priority-list">{Array.from({length:3},(_,index)=>priorities[index]?<TaskRow key={priorities[index].id} entry={priorities[index]} edit={edit} toggle={toggle}/>:<button className="priority-placeholder" key={index} onClick={()=>edit('task',null,{date:today,priority:true})}><span className="checkbox" aria-hidden="true"/>{['Choose your first priority','Add a second priority','Add a third priority'][index]}</button>)}</div>
          <div className="widget-heading task-heading"><h3>To-do list</h3><span className="stat-label">{tasks.filter(entry=>entry.done).length}/{tasks.length} done</span></div>
          {tasks.filter(entry=>!priorities.includes(entry)).slice(0,5).map(entry=><TaskRow key={entry.id} entry={entry} edit={edit} toggle={toggle}/>)}
          <TextButton icon={Plus} onClick={()=>edit('task',null,{date:today})}>Add a task</TextButton>
        </div>
      </Window>}
      {(visible('wellness')||visible('future'))&&<div className="paired">
        {visible('wellness')&&<Window title="wellness.log" icon={Droplets}>
          <div className="window-body"><div className="widget-heading"><h3>Water</h3><span className="stat-label">{glasses} / {target} glasses</span></div><div className="water-drops" aria-hidden="true">{Array.from({length:Math.min(target,10)},(_,index)=><Droplets key={index} size={19} className={index<Math.ceil(glasses*Math.min(target,10)/target)?'filled':''}/>)}</div><TextButton icon={Plus} onClick={quickWater}>Log a glass</TextButton><div className="sleep-row"><Moon size={16}/><span>{sleep?`${sleep.amount} h sleep`:'Sleep'}</span><TextButton onClick={()=>edit('sleep',sleep)}> {sleep?'Edit':'Log sleep'}</TextButton></div></div>
        </Window>}
        {visible('future')&&<Window title="future.folder" icon={FolderClosed}>
          <div className="window-body future-widget"><span className="future-emblem"><Star size={20}/></span><h3>{goal?.title||'My five-year plan'}</h3>{goal&&progress(goal.id).total?<progress aria-label={'Completed '+progress(goal.id).unit} value={progress(goal.id).done} max={progress(goal.id).total}/>:<p>{profile?.ambition||'What would you love to be working toward?'}</p>}<TextButton onClick={()=>go('future')}>Open Future</TextButton></div>
        </Window>}
      </div>}
      {visible('journal')&&<Window title="journal.txt" icon={FileText}>
        <div className="window-body"><div className="widget-heading"><h3>{journal?.title||'A moment to reflect'}</h3><TextButton icon={Plus} onClick={()=>edit('journal')}>New entry</TextButton></div>{journal?<p className="journal-preview">{journal.notes}</p>:<p className="muted">What do you want to remember about today?</p>}</div>
      </Window>}
    </div>
    <div className="desktop-side">
      {visible('calendar')&&<Window title="calendar.exe" icon={CalendarDays}><Calendar {...{today,selected,records}} onSelect={setPicked}/><div className="agenda"><div className="widget-heading"><h3>{showsUpcoming?'Coming up':fullDate(localDate(selected),undefined,{day:'numeric',month:'long'})}</h3><button className="square" aria-label="Add event" onClick={()=>edit('event',null,{date:selected})}><Plus size={15}/></button></div>{(showsUpcoming?upcoming:onDay).slice(0,3).map(entry=><button className="agenda-event" key={entry.id+entry.occurrence} onClick={()=>edit('event',entry)}><span>{entry.title}</span><small>{entry.occurrence===today?(entry.time||'All day'):entry.occurrence+(entry.time?' · '+entry.time:'')}</small></button>)}{!(showsUpcoming?upcoming:onDay).length&&<Empty>No events scheduled.</Empty>}</div></Window>}
      {visible('companion')&&<Window title="companion.room" icon={Heart}><button className="room" onClick={()=>open({type:'companion'})} aria-label="Open companion room"><span className="room-window"/><span className="room-plant">✿</span><Cat/><span className="room-rug"/></button><div className="room-caption"><strong>{profile?.mascot||'Mochi'}</strong><span>Keeping you company.</span></div></Window>}
      {visible('habits')&&<Window title="little_habits.txt" icon={Check}>
        <div className="window-body">{habits.length?habits.map(entry=><Habit key={entry.id} {...{entry,today,records,edit,remove}}/>):<Empty>Pick one habit to make time for.</Empty>}<TextButton icon={Plus} onClick={()=>edit('habit')}>Add a habit</TextButton></div>
      </Window>}
    </div>
  </div>;
}
function Habit({entry,today,records,edit,remove}){
  const done=records.find(record=>record.kind==='habitLog'&&record.parent===entry.id&&record.date===today);
  return <div className="task-line"><button className="checkbox" aria-label={(done?'Undo ':'Log ')+entry.title} aria-pressed={Boolean(done)} onClick={()=>done?remove(done,true):edit('habitLog',null,{parent:entry.id,date:today})}>{done&&<Check size={14}/>}</button><button className="task-name" onClick={()=>edit('habit',entry)}>{entry.title}</button></div>;
}
function Space({screen,options,records,today,selected,setPicked,remove,quickWater,open,save,...opts}){
  const [tab,setTab]=useState(options[0]);
  const {edit}=opts;
  const [view,setView]=useState('all');
  const [taskView,setTaskView]=useState('list');
  let entries=records.filter(entry=>entry.kind===tab);
  const period=new Date(selected+'T12:00:00');
  const monday=new Date(period);monday.setDate(period.getDate()-(period.getDay()+6)%7);
  const sunday=new Date(monday);sunday.setDate(monday.getDate()+6);
  if(screen==='planner'&&view!=='all'){
    const monthStart=selected.slice(0,7)+'-01';
    const monthEnd=dateKey(new Date(period.getFullYear(),period.getMonth()+1,0,12));
    const [start,end]={
      day:[selected,selected],week:[dateKey(monday),dateKey(sunday)],month:[monthStart,monthEnd],
      year:[selected.slice(0,4)+'-01-01',selected.slice(0,4)+'-12-31'],
    }[view];
    entries=tab==='event'?calendarEntries(records,start,end):tab==='task'?datedTasks(records,start,end):entries.filter(entry=>entry.date>=start&&entry.date<=end);
  }
  if(screen==='planner')entries=[...entries].sort((a,b)=>((a.occurrence||a.date)+a.time).localeCompare((b.occurrence||b.date)+b.time));
  const layout=['planner','wellness'].includes(screen)?' space-split':'';
  return <div className={'space-content'+layout}>
    <Window title={screen+'.folder'} icon={flags[screen]||FolderClosed} collapsible={false}>
      <div className="window-body module-body">
        {options.length>1&&<div className="tabs" aria-label="Record types">{options.map(key=><button aria-pressed={key===tab} className={key===tab?'active':''} key={key} onClick={()=>{setTab(key);setView('all');}}>{kinds[key][0]}{({water:'',sleep:'',journal:'',checkin:'',challenge:'s'})[key]??'s'}</button>)}</div>}
        {screen==='planner'&&['task','event','reminder','planNote','focus'].includes(tab)&&<div className="filters">{[['all','All dates'],['day','Day'],['week','Week'],['month','Month'],['year','Year']].map(([key,label])=><button key={key} className="button" aria-pressed={view===key} onClick={()=>setView(key)}>{label}</button>)}</div>}
        {screen==='journal'&&tab==='reflection'&&<div className="action-list"><TextButton onClick={()=>edit('reflection',null,{title:'Weekly reflection',date:today})}>Weekly review</TextButton><TextButton onClick={()=>edit('reflection',null,{title:'Monthly reflection',date:today})}>Monthly review</TextButton></div>}
        {screen==='planner'&&tab==='planNote'&&<div className="action-list">{['Daily','Weekly','Monthly'].map(period=><TextButton key={period} onClick={()=>edit('planNote',null,{title:period+' plan',category:period,date:selected})}>{period} plan</TextButton>)}</div>}
        {tab==='task'?<TaskDesk {...{entries,edit,save,today}} toggle={opts.toggle} view={taskView} setView={setTaskView}/>:tab==='collection'?<Trackers {...{records,open}}/>:tab==='habit'?entries.length?<div className="record-list">{entries.map(entry=><Habit key={entry.id} {...{entry,today,records,edit,remove}}/>)}</div>:<Empty>No habits yet.</Empty>:<RecordList {...opts} entries={entries} empty={view==='day'?'No records for this date.':'No records here yet.'}/>}
        {tab==='project'&&entries.map(project=>{
          const linked=records.filter(entry=>entry.project===project.id);
          const tasks=linked.filter(entry=>entry.kind==='task');
          const minutes=linked.filter(entry=>entry.kind==='focus').reduce((sum,entry)=>sum+entry.amount,0);
          return <details key={project.id}><summary>{project.title} · {tasks.filter(entry=>entry.done).length}/{tasks.length} tasks · {Math.round(minutes)} focus min</summary><RecordList {...opts} entries={linked} empty="No project records yet."/><TextButton icon={Plus} onClick={()=>edit('task',null,{project:project.id,date:selected})}>Add project task</TextButton></details>;
        })}
        <TextButton icon={Plus} onClick={()=>edit(tab,null,screen==='planner'?{date:selected}:{})}>{tab==='attachment'?'Upload attachment':'Add '+kinds[tab][0].toLowerCase()}</TextButton>
      </div>
    </Window>
    {screen==='planner'&&<Window title="calendar.exe" icon={CalendarDays}><Calendar {...{today,selected,records}} onSelect={date=>{setPicked(date);setView('day');}} onSchedule={(id,date)=>{
      const task=records.find(record=>record.id===id&&record.kind==='task');
      if(task)edit('task',{...task,date});
    }}/><div className="agenda"><TextButton icon={Plus} onClick={()=>edit('event',null,{date:selected})}>Add an event</TextButton><br/><TextButton onClick={()=>open('focus')}>Open focus room</TextButton><br/><TextButton onClick={()=>open('getStarted')}>Help me get started</TextButton><br/><TextButton onClick={()=>open('reset')}>Falling Forward reset</TextButton>{records.some(entry=>entry.kind==='event')&&<><br/><TextButton icon={ArrowDownToLine} onClick={()=>downloadCalendar(records)}>Export calendar</TextButton></>}</div></Window>}
    {screen==='planner'&&records.some(entry=>entry.kind==='reset')&&<Window title="reset_history.log" icon={Sparkles}><div className="window-body">{records.filter(entry=>entry.kind==='reset').map(entry=><details key={entry.id}><summary>{entry.title} · {entry.date}</summary>{entry.notes&&<p className="muted">{entry.notes}</p>}<ul>{entry.resetChanges?.map(item=><li key={item.id}>{item.title} · previously {item.date||'undated'}</li>)}</ul></details>)}</div></Window>}
    {screen==='future'&&<Window title="roadmap.txt" icon={Sparkles}><div className="window-body"><h3>Goals and milestones</h3><p className="muted">Break a goal into steps. Link tasks to that goal to keep your next actions close.</p><TextButton icon={Plus} onClick={()=>edit('milestone')}>Add milestone</TextButton></div></Window>}
    {screen==='wellness'&&<Window title="daily.log" icon={Droplets}><div className="window-body"><h3>Today’s check-in</h3><p className="muted">{fullDate(localDate(today))}</p><TextButton icon={Plus} onClick={quickWater}>Log a glass</TextButton><TextButton icon={Plus} onClick={()=>edit('sleep')}>Log sleep</TextButton><TextButton icon={Plus} onClick={()=>edit('checkin')}>Log mood and energy</TextButton></div></Window>}
  </div>;
}

createRoot(document.getElementById('root')).render(<App/>);
if(import.meta.env.PROD&&'serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(console.error);
