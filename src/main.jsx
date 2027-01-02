import React, { Suspense, lazy, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react';
import { createRoot } from 'react-dom/client';
import { Pickers } from './pickers';
import { Lock,ArrowDownToLine,ArrowLeft,ArrowRight,Bell,House,Import,Monitor,PanelLeft,Plus,Search,UserRound,X } from './glyphs.js';
import { additionFor,api,calendarEntries,dateKey,datedTasks,example,fileUrl,fullDate,hiddenFromSearch,kinds,pictureFor,retired,route,spaces } from './model';
import { Dialog, Empty, Places, useLayout, usePhone, useUpright } from './components';
import { PhoneBar,PhoneTabs,useKeyboard } from './handheld';
import { arrange,currentTab,hidePages,modes,roomStore,sheets,tabsOf,worlds } from './worlds';
import { servingOf,waterEntry } from './wellbeing';
import { ContextMenu,FocusBar,Folders,stayOn,ModeMenu,SaveLight,StartMenu,WorldView,setMode } from './shell';
import { CallBack,CompanionCorner } from './corner';
import { SearchBox } from './search';
import { Tips } from './tips';
import { JournalGate,LockScreen,forgetLock,lockNow,useJournalLock,useLock } from './lock';
import { stopAmbience } from './ambience';
import { AccountRecovery,AuthForm,EntryForm,ImportHistory,NewMenu,RestoreForm,SyncPanel } from './forms';
import { needsYou,onPhone,PhoneCopy } from './twin';
import { cancelQueued,deactivateOffline,enableOffline,queueRecord,refreshWorkspace,savedWorkspace,supportsOffline } from './offline';
import { Desk } from './desk';
import { addDays,nextRepeat,setRegion } from './dates';
import { assetIds,referenceFields } from './catalogue';
import { dueNotices,goalProgress,quietNow,veiled } from './engine';
import { FocusRoom,FocusStatus,Notices,chime,elapsedOf,initialFocus,isRunning } from './focus';
import { Dashboard } from './home';
import { Pixel,PixelIcon } from './pixels';
import './styles.css';
import { Motion,Skeleton } from './motion';
import { allowDrafts,clearDrafts } from './pages';
import { dialogIcons,kindIcon } from './icons';

// Safari doesn't focus a button that is clicked, so a dialog wouldn't know where to send the keyboard when it closes.
document.addEventListener('click',event=>{
  const pressed=event.target.closest?.('button,a[href],summary');
  const held=document.activeElement;
  if(pressed&&!pressed.disabled&&held!==pressed&&(!held||held.contains(pressed)))pressed.focus({preventScroll:true});
},true);

// Rooms load when they are first opened, so the desktop itself stays quick on a phone.
const room=(load,name)=>lazy(()=>load().then(module=>({default:module[name]}),()=>({default:Unopened})));
// The connection dropped, or the app was updated while this tab was open. Everything else keeps working.
function Unopened() {
  return <div className="opening"><Empty>This page couldn’t be opened. Check your connection, then try again.</Empty><button className="primary" onClick={()=>location.reload()}>Try again</button></div>;
}
const rooms={
  planner:room(()=>import('./planner'),'Planner'),future:room(()=>import('./future'),'Future'),journal:room(()=>import('./journal'),'Journal'),wellness:room(()=>import('./wellness'),'Wellness'),
  budget:room(()=>import('./money'),'Budget'),library:room(()=>import('./library'),'Library'),archive:room(()=>import('./archive'),'ArchiveRoom'),study:room(()=>import('./study'),'Study'),admin:room(()=>import('./admin'),'Admin'),
  gazette:room(()=>import('./gazette'),'Gazette'),stats:room(()=>import('./stats'),'Stats'),identity:room(()=>import('./life-systems'),'Identity'),
};
const PlanDay=room(()=>import('./guided'),'PlanDay'),GetStarted=room(()=>import('./guided'),'GetStarted'),CatchUp=room(()=>import('./guided'),'CatchUp');
const RevisionHistory=room(()=>import('./life-systems'),'RevisionHistory'),ResetPanel=room(()=>import('./life-systems'),'ResetPanel');
const VisionPhoto=room(()=>import('./future'),'VisionPhoto'),CareerRoadmap=room(()=>import('./future'),'CareerRoadmap');
const Companion=room(()=>import('./companion'),'Companion'),Photobooth=room(()=>import('./photobooth'),'Photobooth');
const MoneyForm=room(()=>import('./moneyforms'),'MoneyForm'),moneyKinds=['transaction','transfer','contribution','debtPayment','recurring','account','saving','wish','debt','budgetLimit'];
const TrackerForm=room(()=>import('./trackers'),'TrackerForm'),TrackerEntryForm=room(()=>import('./trackers'),'TrackerEntryForm');
const PageWindow=room(()=>import('./diary'),'PageWindow'),LetterWindow=room(()=>import('./letters'),'LetterWindow'),ReflectionWindow=room(()=>import('./reflections'),'ReflectionWindow');
const ShareForm=room(()=>import('./share'),'ShareForm');
const ProfileForm=room(()=>import('./settings'),'ProfileForm'),ImportForm=room(()=>import('./importer'),'ImportForm');

const guest={profile:null,records:[]};
const stored=(key,fallback)=>{try{return JSON.parse(localStorage.getItem(key))??fallback;}catch{return fallback;}};
const store=(key,value)=>{try{if(value===null)localStorage.removeItem(key);else localStorage.setItem(key,JSON.stringify(value));}catch{/* Storage may be turned off. */}};
// Dark or light text, whichever is easier to read on a chosen accent.
function readableOn(color) {
  const [r,g,b]=[1,3,5].map(at=>parseInt(color.slice(at,at+2),16)/255).map(value=>value<=.04045?value/12.92:((value+.055)/1.055)**2.4);
  const light=.2126*r+.7152*g+.0722*b;
  return 1.05/(light+.05)>=(light+.05)/.056?'#ffffff':'#16202a';
}
// Parts of a page or a letter that a server started before they existed would drop without a word.
const later={journal:['notebook','media','layout','archived','jar','private'],letter:['draft','sealed','html','to','stamp','color'],reflection:['answers','private']};
// The same for the wellness pages: what an older server would drop.
const recent={habit:['icon','color','every','pausedUntil'],collection:['icon','color','shape','frequency','onToday','onHome','private'],challenge:['per','milestones','checkins','icon'],healthNote:['at','where','questions','event'],workout:['distance'],water:['at'],checkin:['at'],sleep:['zone']},money={recurring:['every','standing','settled','silent'],transaction:['repaid','splits','jar'],budgetLimit:['plan'],saving:['label','goal','icon'],contribution:['transfer'],wish:['why','bought','letGo'],account:['color','place'],debt:['dueDay'],vision:['cost','jar']},recentFields=['counter','measurement','duration','scale'];
const newerWellness=entry=>recent[entry.kind]?.some(field=>Array.isArray(entry.data?.[field])?entry.data[field].length:entry.data?.[field])||entry.fields?.some(field=>recentFields.includes(field.type));
const newerMoney=entry=>money[entry.kind]?.some(field=>Array.isArray(entry.data?.[field])?entry.data[field].length:entry.data?.[field]);
const newer=entry=>newerMoney(entry)||later[entry.kind]?.some(field=>Array.isArray(entry.data?.[field])?entry.data[field].length:entry.data?.[field]);
// These have a window for writing in, instead of a form.
const written=['journal','letter','reflection'];
const withoutUndo=['workout','meal','course','careerItem','collection','calendarFeed','milestone'];
const go=(space)=>{location.hash=space;};
const titleFor=(profile,id)=>profile?.labels[id]||spaces.find(space=>space[0]===id)[1];

function App() {
  const [tab,setTab]=useState(()=>currentTab());
  const {mode,status,panels,look,backdrop,...layout}=useLayout(),os=look==='os',upright=useUpright(),rail=layout.rail||(upright?'icons':''),compact=mode==='plain',focused=mode==='focus',phone=usePhone();
  // On a phone the companion sits at the foot of the page, so it never covers what is being read.
  const [spot,setSpot]=useState(null),[menuSpot,setMenuSpot]=useState(null);useKeyboard();
  const inRoom=useSyncExternalStore(roomStore.subscribe,roomStore.read);
  const [workspace,setWorkspace]=useState(guest);
  const [ready,setReady]=useState(false);
  const pendingAction=useRef(null);
  const choices=useRef({line:Promise.resolve(),waiting:[]});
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
  const [message,setNote]=useState(null);
  // A message belongs where it was said: one from the page doesn't follow into a window that opens after it.
  const windowOpen=useRef(false);
  useLayoutEffect(()=>{windowOpen.current=Boolean(modal);},[modal]);
  const say=(text,undo)=>setNote(text?{text,undo,inside:windowOpen.current}:null);
  useEffect(()=>{if(!message)return;const timer=setTimeout(()=>setNote(null),message.undo?20000:6000);return()=>clearTimeout(timer);},[message]);
  const [statsPeriod,setStatsPeriod]=useState('month');
  const [dismissed,setDismissed]=useState([]);
  const [online,setOnline]=useState(navigator.onLine);
  const [mac,setMac]=useState(null);
  const [now,setNow]=useState(()=>new Date());
  const [install,setInstall]=useState(null);
  const demo=Boolean(workspace.demo);
  const {profile,records,draftScope,offlineEnabled,pending=[],conflict,emailStatus}=workspace;
  const [shut,openJournal]=useJournalLock(!demo&&draftScope,Boolean(profile?.journalLock));
  const zone=profile?.timeZone;
  setRegion(profile?.region); // Set before anything below writes a date or an amount.
  const ownPicture=Boolean(profile?.wallpaper&&!profile.scenery);
  const [locked,unlock]=useLock(profile&&draftScope,profile?.lockMinutes||0);
  const today=dateKey(now,zone);
  const clock=new Intl.DateTimeFormat('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(now);
  const notices=useMemo(()=>dueNotices(records,today,clock,profile).filter(notice=>!dismissed.includes(notice.key)),[records,today,clock,profile,dismissed]);
  // What every page gets to see. A sealed letter is only its envelope, and a closed journal isn't there at all.
  const shown=useMemo(()=>records.filter(entry=>!shut||!['journal','letter','reflection'].includes(entry.kind)).map(entry=>veiled(entry,today)),[records,today,shut]);
  const notified=useRef(new Set());
  useEffect(()=>{
    if(!profile||quietNow(profile,today,clock)||typeof Notification==='undefined'||Notification.permission!=='granted')return;
    const fresh=notices.filter(notice=>!notified.current.has(notice.key));
    for(const notice of fresh)notified.current.add(notice.key);
    if(fresh.length)navigator.serviceWorker?.ready.then(registration=>registration.showNotification('EVERFORWARD.exe',{body:'Something is waiting in your workspace.',tag:'everforward-notice'})).catch(()=>{});
  },[notices]);
  // Sessions and dismissed notices belong to one account on one device.
  const loadedScope=useRef(null);
  useEffect(()=>{
    if(!draftScope){loadedScope.current=null;return;}
    if(loadedScope.current===draftScope)return;
    allowDrafts(draftScope);
    setFocus({...initialFocus,...stored('everforward-focus:'+draftScope,{})});
    setDismissed(stored('everforward-dismissed:'+draftScope,[]));
    loadedScope.current=draftScope;
  },[draftScope]);
  useEffect(()=>{if(draftScope&&loadedScope.current===draftScope)store('everforward-focus:'+draftScope,focus.started?focus:null);},[focus]);
  function dismiss(key){setDismissed(current=>{const next=[...current,key].slice(-300);store('everforward-dismissed:'+draftScope,next);return next;});}
  const [picked,setPicked]=useState('');
  const selected=picked||today;

  useEffect(()=>{
    history.replaceState({...history.state,everforwardIndex:history.state?.everforwardIndex||0},'');
    function navigation(){
      setScreen(route());setTab(currentTab());setMenu(false);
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
    }).catch(error=>say(error.message)).finally(()=>{
      pendingAction.current=null;
      setReady(true);
    });
  },[]);
  useEffect(()=>{
    if(!profile||demo||(modal&&modal.type!=='sync'))return;
    let active=true;
    async function refresh(){
      if(document.hidden||!navigator.onLine)return;
      if(onPhone)api('phone').then(state=>{if(active)setMac(state);}).catch(()=>{});
      try{const state=await refreshWorkspace();if(active)setWorkspace(state);}
      catch(failure){if(active)say(failure.message);}
    }
    const timer=setInterval(refresh,20000);
    window.addEventListener('focus',refresh);
    window.addEventListener('everforward-synced',refresh);
    window.addEventListener('online',refresh);
    return()=>{active=false;clearInterval(timer);window.removeEventListener('focus',refresh);window.removeEventListener('everforward-synced',refresh);window.removeEventListener('online',refresh);};
  },[Boolean(profile),demo,modal]);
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
    say('Your '+kinds[kind][0].toLowerCase()+' is saved.');
  }
  function open(type,fields={}) {
    if(!type){close();return;}
    if(type==='focus'&&fields.seed){
      if(focus.started&&(isRunning(focus)||elapsedOf(focus)>0)&&!focus.rest)say('Your current session is still open. Save or reset it before starting another.');
      else{
        const {autoStart,...seed}=fields.seed;
        const minutes=seed.minutes||25;
        setFocus({...initialFocus,...seed,minutes,remaining:minutes*60,...(autoStart?{started:true,startedAt:clock,deadline:Date.now()+minutes*60000}:{})});
      }
    }
    gated({type,...fields});
  }
  function edit(kind,entry,defaults={}){
    if(kind==='collection'){open('tracker',{entry});return;}
    if(kind==='collectionEntry'){open('trackerEntry',{entry,tracker:records.find(record=>record.id===entry?.parent)});return;}
    if(kind==='photostrip'&&!entry){open('photobooth');return;}
    if(kind==='attachment'&&!entry){gated({type:'import'});return;}
    const undated=['task','goal','milestone','habit','project','book','movie','attachment','vision','budgetLimit','challenge','trip','letter','course','assignment','exam','series','album','concert','outfit','bucket','decision','tripItem','workoutPlan','recipe','collage','yearbook'];
    const date=kind==='budgetLimit'?today.slice(0,8)+'01':undated.includes(kind)?'':screen==='planner'&&tab!=='today'?selected:today;
    // Inside the journal, a page opens in its own place beside the others.
    if(kind==='journal'&&screen==='journal'&&profile&&!shut&&(entry||!Object.keys(defaults).some(key=>key!=='date'))){close();location.hash='journal/entries/'+(entry?entry.id:'new-'+(defaults.date||today));return;}
    if(entry?.occurrence&&kind==='task')entry=records.find(record=>record.id===entry.id)||entry;
    gated({type:'entry',kind,entry,defaults:{date,...(kind==='reminder'?{time:clock}:{}),...(['transaction','budgetLimit','saving'].includes(kind)?{currency:profile?.currency}:{}),...defaults}});
  }
  // Resolves to the saved record, so other actions can build on it. `quiet` leaves the message to the caller.
  // A server started before handwriting existed would drop the strokes without a word, so it is asked first.
  const writes=useRef(false);
  async function canWrite(entry){
    if(writes.current)return;
    let health;try{health=await api('health');}catch{return;}
    if(entry.data.ink&&!health.handwriting)throw Object.assign(new Error('Your handwriting isn’t saved yet. Keep this open, restart EVERFORWARD.exe on your computer, then save again.'),{old:true});
    if(!health.journal&&!newerMoney(entry)&&newer(entry))throw Object.assign(new Error('This needs the newer version. Keep this open, restart EVERFORWARD.exe on your computer, then save again.'),{old:true});
    if(!health.colors&&entry.data.ink?.strokes?.some(line=>line[2]==='#'))throw Object.assign(new Error('Your own pen colours need the newer version. Keep this open, restart EVERFORWARD.exe on your computer, then save again.'),{old:true});
    if(!health.wellness&&newerWellness(entry))throw Object.assign(new Error('This needs the newer version. Keep this open, restart EVERFORWARD.exe on your computer, then save again.'),{old:true});
    if(!health.money&&newerMoney(entry))throw Object.assign(new Error('This needs the newer version. Keep this open, restart EVERFORWARD.exe on your computer, then save again.'),{old:true});
    writes.current=Boolean(health.journal&&health.colors&&health.wellness&&health.money);
  }
  async function save(entry,keepOpen=false,quiet=false){
    const previous=entry.id&&records.find(record=>record.id===entry.id);
    // Only the envelope of a sealed letter was in view, so what is inside stays exactly as it was.
    if(entry.veil){if(!previous)return null;entry={...previous,data:{...previous.data,...entry.data}};}
    try{
      let saved;
      if(demo){
        saved=(await import('./demo')).keep(entry);
        setWorkspace(current=>({...current,records:[saved,...current.records.filter(record=>record.id!==saved.id)]}));
        if(!quiet)say(kinds[saved.kind][0]+' added to the example. It goes when you leave.');
        if(!keepOpen)close();
        return saved;
      }
      if(entry.data?.ink||newer(entry))await canWrite(entry);
      if(offlineEnabled){
        const queued=await queueRecord(draftScope,entry);
        saved=entry.id?queued.records.find(record=>record.id===entry.id):queued.records[0];
        setWorkspace(queued);
        let state=queued;
        if(navigator.onLine){
          try{state=await refreshWorkspace();setWorkspace(state);saved=state.records.find(record=>record.id===saved.id)||saved;}
          catch(error){if(error.status)throw error;}
        }
        if(!quiet)say(state.pending?.length ? 'Saved on this device. Review sync status for pending edits.' : 'Your '+kinds[entry.kind][0].toLowerCase()+' is saved.');
      }else{
        saved=await api('records','POST',entry);
        setWorkspace(current=>({...current,records:[saved,...current.records.filter(record=>record.id!==saved.id)]}));
        // Finishing one of these can also update a habit, a skill or the budget.
        if(['workout','meal','course','careerItem'].includes(saved.kind))setWorkspace(await refreshWorkspace());
        if(!quiet)say('Your '+kinds[saved.kind][0].toLowerCase()+' is saved.',withoutUndo.includes(saved.kind)?undefined:async()=>{
          return previous?Boolean(await save({...previous,version:saved.version},true,true)):remove(saved,true,true);
        });
      }
      if(!keepOpen)close();
      return saved;
    }catch(error){if(keepOpen!==true)throw error;say(error.message);return null;}
  }
  async function restore(entry,linked){
    await api('restore','POST',{schema:1,records:[entry],assets:[]});
    const state=await refreshWorkspace();
    // Deleting clears links that pointed at the record, so put those back too.
    for(const old of linked){
      const current=state.records.find(record=>record.id===old.id);
      if(!current)continue;
      const fields=Object.fromEntries(['parent','project','trip','skill','dependencies','links'].map(field=>[field,old[field]]));
      const data={...current.data,...Object.fromEntries(referenceFields(old.kind).map(field=>[field.id,old.data?.[field.id]]))};
      await api('records','POST',{...current,...fields,data});
    }
    setWorkspace(await refreshWorkspace());
  }
  async function remove(entry,keepOpen=false,quiet=false){
    if(entry.veil)entry=records.find(record=>record.id===entry.id)||entry;
    if(demo){
      setWorkspace(current=>({...current,records:current.records.filter(record=>record.id!==entry.id&&record.parent!==entry.id)}));
      if(!quiet)say(kinds[entry.kind][0]+' removed from the example.');
      if(!keepOpen)close();
      return true;
    }
    try{
      if(!navigator.onLine||pending.length)throw new Error('Go online and resolve pending edits before deleting records.');
      const linked=records.filter(record=>record.id!==entry.id&&JSON.stringify(record).includes(entry.id));
      await api('records/'+entry.id+'?version='+entry.version,'DELETE');
      setWorkspace(await refreshWorkspace());
      if(!quiet)say('Your '+kinds[entry.kind][0].toLowerCase()+' is deleted.',assetIds(entry).length?undefined:()=>restore(entry,linked));
      if(!keepOpen)close();
      return true;
    }catch(error){if(!keepOpen)throw error;say(error.message);return false;}
  }
  async function undo(){
    const action=message.undo;
    say('');
    try{if(await action()!==false)say('Undone.');}catch(error){say(error.message);}
  }
  const refresh=async()=>{if(demo)return workspace;const state=await refreshWorkspace();setWorkspace(state);return state;};
  // Small preferences are saved as you change them, without closing anything.
  // Choices are sent one after another. An answer to the first never takes back the ones still on their way.
  async function saveSettings(values,note){
    if(!profile){setModal({type:'auth'});return null;}
    setWorkspace(current=>({...current,profile:{...current.profile,...values}}));
    if(demo){if(note)say(note);return {...profile,...values};}
    const queue=choices.current,ahead=()=>Object.assign({},...queue.waiting);queue.waiting.push(values);
    const done=()=>{queue.waiting=queue.waiting.filter(item=>item!==values);},sent=queue.line.then(()=>api('profile','PUT',values));queue.line=sent.catch(()=>{});
    try{
      const settings=await sent;done();
      setWorkspace(current=>({...current,profile:{...settings,...ahead()}}));
      if(note)say(note);
      return settings;
    }catch(error){done();setWorkspace(current=>({...current,profile:{...profile,...ahead()}}));say(error.message);return null;}
  }
  function quickWater(){
    if(!profile){edit('water');return;}
    save(waterEntry(servingOf(profile),today,profile,clock),true);
  }
  const progress=id=>{const goal=records.find(entry=>entry.id===id);return goal?goalProgress(goal,records):{done:0,total:0,unit:''};};
  // The example is made in this tab and thrown away. Real sign-ins always start from an empty slate.
  // Someone signed in can look around too: their own workspace waits here untouched, and nothing is written while the example is open.
  const [own,setOwn]=useState(null);
  async function enterExample(to='home'){
    if(profile&&!demo)setOwn(workspace);
    const {demoWorkspace}=await import('./demo');
    const place=Intl.DateTimeFormat().resolvedOptions().timeZone;
    example.on=true;
    setWorkspace(demoWorkspace(dateKey(new Date(),place),place));
    close();say('');go(typeof to==='string'?to:'home');
  }
  function endExample(){
    example.on=false;forgetLock('example');
    clearDrafts('example');
    store('everforward-focus:example',null);store('everforward-dismissed:example',null);store('everforward-read:example',null);
    setFocus(initialFocus);setDismissed([]);setPicked('');stopAmbience();
  }
  function leaveExample(next=null){endExample();if(own){setWorkspace(own);setOwn(null);setModal(null);refreshWorkspace().then(setWorkspace).catch(()=>{});return;}setWorkspace(guest);setModal(next);go('home');}
  function setAuth(state,isNew){
    if(demo)endExample();setOwn(null);
    forgetLock(state.draftScope);
    setWorkspace(state);
    refreshWorkspace().then(setWorkspace).catch(()=>{});
    const next=modal.after||null;
    setModal(isNew?{type:'onboarding',after:next}:next);
    say(isNew?'Your private workspace is ready.':'You’re signed in.');
  }
  const begun=useRef(0);
  async function saveProfile(value,first=[]){
    if(demo){setWorkspace(current=>({...current,profile:{...current.profile,...value}}));setModal(null);return;}
    const settings=await api('profile','PUT',value);
    setWorkspace(current=>({...current,profile:settings}));
    // Counting what was saved means a second try after a lost connection never makes duplicates.
    for(const entry of first.slice(begun.current)){
      const saved=await api('records','POST',entry);
      begun.current++;
      setWorkspace(current=>({...current,records:[saved,...current.records]}));
    }
    begun.current=0;
    if(offlineEnabled)setWorkspace(await refreshWorkspace());
    setModal(modal.after||null);say('Your settings are saved.');
  }
  async function signOut(password){
    if(password)await api('account','DELETE',{password});else await api('logout','POST');
    await deactivateOffline(draftScope,{clear:Boolean(password)||!pending.length}).catch(()=>{});
    clearDrafts(draftScope);
    store('everforward-focus:'+draftScope,null);if(password){store('everforward-dismissed:'+draftScope,null);store('everforward-read:'+draftScope,null);}
    forgetLock(draftScope);stopAmbience();
    setWorkspace(guest);setFocus(initialFocus);setDismissed([]);notified.current.clear();setPicked('');close();go('home');say(password?'Your account is deleted.':pending.length?'Signed out. Unsent edits stay on this device until you sign back in.':'You’re signed out.');
  }
  function toggle(entry){
    if(entry.kind==='task'&&entry.recurrence){
      const day=entry.occurrence||today;
      const occurrence=datedTasks(records,day,day).find(task=>task.id===entry.id);
      if(!occurrence){say('This task does not repeat on that date. Open the series to change its schedule.');return;}
      if(occurrence.check)remove(occurrence.check,true);
      else save({kind:'taskLog',title:entry.title,parent:entry.id,date:day,done:true},true);
      return;
    }
    if(entry.kind==='reminder'&&entry.recurrence&&entry.done){
      const next=nextRepeat(entry,[entry.date,today].sort()[1]);
      if(next){save({...entry,done:false,date:next},true);return;}
    }
    save(entry,true);
  }
  const currentLabel=titleFor(profile,screen);
  hidePages(profile?.wellness?.hidePeriod?['wellness/cycle']:[]);
  const addition=additionFor(screen,tab),page=worlds[screen]?.pages[tab],inWorld=mode==='room'&&!inRoom&&Boolean(page);
  // Each page keeps its place, so Back returns to the line someone was on, and a new page starts from its top.
  const places=useRef(new Map()),ground=useRef();
  useLayoutEffect(()=>{const box=ground.current;if(!box)return;box.scrollTop=places.current.get(historyIndex+screen+tab)||0;},[screen,tab]);
  const horizon=addDays(today,60);
  const upcoming=useMemo(()=>[...calendarEntries(records,today,horizon),...records.filter(entry=>entry.kind==='event'&&entry.date>horizon).map(entry=>({...entry,occurrence:entry.date})).sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time))],[records,today]);
  const hidden=profile?.hiddenSpaces||[];
  const desk={records:shown,profile,today,clock,zone,selected,setPicked,upcoming,focus,setFocus,edit,save,remove,toggle,open,progress,quickWater,say,refresh,saveSettings,demo,showExample:enterExample,scope:draftScope,statsPeriod,setStatsPeriod};
  const pins=(profile?.pinnedSpaces||[]).filter(id=>spaces.some(space=>space[0]===id));
  const rank=id=>id==='home'?-1:pins.includes(id)?pins.indexOf(id):99;
  const order=spaces.filter(([id])=>id===screen||!hidden.includes(id)).sort((a,b)=>rank(a[0])-rank(b[0]));
  const dialogTitle={auth:'workspace.setup',accountRecovery:'account_recovery.exe',onboarding:'first_run.exe',settings:'settings.ini',entry:modal?.kind==='journal'?'my_journal.txt':modal?.kind==='letter'?'letter.txt':modal?.kind==='reflection'?'reflection.txt':modal?.entry?'edit_record.txt':'new_record.txt',import:'import_wizard.exe',importHistory:'import_history.log',search:'find.exe',new:'new_file.exe',install:'install.exe',about:'about.txt',companion:'companion.room',visionPhoto:'vision_upload.exe',photobooth:'photobooth.exe',reminders:'notices.exe',planDay:'plan_my_day.exe',getStarted:'one_small_step.exe',catchUp:'from_earlier.txt',reset:'falling_forward.exe',history:'revisions.log',sync:'sync_status.log',career:'career_roadmap.exe',focus:'focus_room.exe',restore:'restore_backup.exe',share:'share_page.exe',tracker:'custom_tracker.exe',trackerEntry:'tracker_entry.txt'};
  const Section=rooms[screen];
  // Someone who has been away is welcomed, and never told what they missed.
  const latest=records.reduce((last,entry)=>entry.updated>last?entry.updated:last,'');
  const away=Boolean(latest)&&Date.now()-Date.parse(latest)>5*86400000;
  const visit=id=>()=>{close();go(id);};
  const commands=[
    ...(profile?[{label:'Plan my day',first:true,run:()=>open('planDay')}]:[]),{label:'Start a focus session',first:true,run:()=>open('focus')},{label:'Help me get started',first:true,run:()=>open('getStarted')},{label:'Look at what’s left from earlier',run:()=>open('catchUp')},{label:'Talk to '+(profile?.mascot||'my companion'),first:true,run:()=>open('companion')},
    ...['task','event','journal','checkin','transaction','idea'].map((kind,index)=>({label:'New '+kinds[kind][0].toLowerCase(),first:index<3,run:()=>edit(kind)})),
    ...spaces.filter(([id])=>!hidden.includes(id)).map(([id])=>({label:'Open '+titleFor(profile,id),run:visit(id)})),
    ...[['agenda','the agenda'],['year','the year view'],['week','this week'],['inbox','the inbox']].map(([tab,label])=>({label:'Open '+label,run:visit('planner/'+tab)})),
    ...Object.entries(worlds).filter(([id])=>!hidden.includes(id)).flatMap(([id,{pages}])=>Object.entries(pages).filter(([tab])=>tab!=='room').map(([tab,[name]])=>({label:'Open '+name,page:name,inside:titleFor(profile,id),run:visit(id+'/'+tab)}))),
    ...Object.keys(kinds).filter(kind=>!['task','event','journal','checkin','transaction','idea',...hiddenFromSearch,...retired,'reset','collectionEntry','companionMemory','media','debtPayment'].includes(kind)).map(kind=>({label:'New '+kinds[kind][0].toLowerCase(),run:()=>edit(kind)})),
    ...Object.entries(modes).map(([id,[name]])=>({label:'Switch to '+name.toLowerCase()+' mode',run:()=>{close();setMode(id);}})),{label:status==='off'?'Show the status bar':'Hide the status bar',run:()=>{close();arrange({status:status==='off'?'on':'off'});}},
    {label:'Open the photobooth',run:()=>open('photobooth')},{label:'Fall forward with a reset',run:()=>open('reset')},{label:'Open notices',run:()=>open('reminders')},{label:'Import something',run:()=>open('import')},{label:'Open settings',run:()=>open('settings')},{label:'Install the app',run:()=>setModal({type:'install'})},
    ...(profile?[{label:'Back up my workspace',run:()=>open('settings',{start:'data'})},{label:'Lock this workspace',run:()=>{close();lockNow(draftScope);}}]:[]),
  ];
  const accent=profile?.accent;
  // The strip above the app on a phone takes the color of the bar under it.
  useEffect(()=>{const shell=document.querySelector('.shell'),color=shell&&getComputedStyle(shell).getPropertyValue('--chrome').trim();if(/^#|^rgb/.test(color))document.querySelector('meta[name=theme-color]')?.setAttribute('content',color);},[profile?.theme,look,phone,ready]);
  if(locked&&profile)return <div className="shell" data-theme={profile.theme}><LockScreen name={profile.name} unlock={unlock} signOut={()=>signOut()}/></div>;
  const addHere=()=>edit(addition,null,screen==='planner'&&['task','event'].includes(addition)?tab==='inbox'?{state:'inbox'}:tab==='tasks'?{}:{date:tab==='today'?today:selected}:{}),add=addition&&!(worlds[screen]?.main&&(mode!=='room'||tab!=='room'))&&<button className="primary section-add" onClick={addHere}><Plus size={16}/>{kinds[addition][0]}</button>;
  const pageName=tabsOf(screen,clock)[tab],find=()=>{setQuery('');setModal({type:'search'});};
  const account=<button className="account-button" title={profile&&!demo?profile.name:own?'Back to my own':'Sign in'} onClick={()=>demo?leaveExample({type:'auth',initial:'login'}):profile?setModal({type:'settings'}):setModal({type:'auth',initial:'login'})}>{profile?.avatar?<img className="avatar" src={fileUrl(profile.avatar)} alt=""/>:<UserRound size={16}/>}<span>{profile&&!demo?profile.name:own?'Back to my own':'Sign in'}</span></button>;
  return <Desk.Provider value={desk}><div className="shell" data-theme={profile?.theme||'dear'} data-motion={profile?.motion??true} data-mode={mode} data-look={look} data-backdrop={os?backdrop:undefined} data-rail={rail||undefined} data-panels={panels} data-status={status} data-example={demo||undefined} data-compact={compact||undefined} style={accent?{'--navy':accent,'--on-accent':readableOn(accent)}:undefined}>
    <a className="skip-link" href="#page" onClick={event=>{event.preventDefault();document.getElementById('page')?.focus();}}>Skip to the page</a>
    {focused?<FocusBar place={pageName?currentLabel+' · '+pageName:currentLabel}>{add}<button className="square" aria-label="Search" title="Search" onClick={find}><Search size={16}/></button></FocusBar>:phone?<PhoneBar {...{screen,tab,label:currentLabel,clock,historyIndex,find,notices,gated,setSpot,setMenuSpot,account}}/>:<header className="toolbar" aria-label="Toolbar">
      <button className="square rail-toggle" aria-label="Folders" title="Folders" aria-expanded={rail!=='icons'} onClick={()=>arrange({rail:rail==='icons'?'open':'icons'})}><PanelLeft size={17}/></button>
      <a className="wordmark" href="#home" aria-label="EVERFORWARD.exe, home"><span className="app-icon">{profile?.iconImage?<img src={fileUrl(profile.iconImage)} alt=""/>:profile?.icon?<Pixel name={profile.icon} size={20}/>:<><Monitor size={17}/><i/></>}</span><strong>EVERFORWARD<span>.exe</span></strong></a>
      <div className="history-buttons"><button className="square" title="Go back" aria-label="Go back" disabled={historyIndex===0} onClick={()=>history.back()}><ArrowLeft size={17}/></button><button className="square go-forward" title="Go forward" aria-label="Go forward" disabled={historyIndex>=historyMax} onClick={()=>history.forward()}><ArrowRight size={17}/></button><a className="square go-home" aria-label="Go home" title="Home" href="#home" onClick={stayOn(screen==='home')}><House size={16}/></a></div>
      <button className="address" onClick={find}><Search size={15}/><span className="visually-hidden">Search. You are at </span><span className="address-root">my.life</span><span className="slash">/</span><strong>{currentLabel.toLowerCase()}</strong>{pageName&&<><span className="slash">/</span><span className="path-page">{pageName.toLowerCase()}</span></>}<kbd aria-hidden="true" data-keys={/Mac|iP/.test(navigator.platform)?'⌘ K':'Ctrl K'}/></button>
      <ModeMenu/>
      <button className="square toolbar-import" aria-label="Import" title="Import" onClick={()=>gated({type:'import'})}><Import size={16}/></button>
      <button className="square reminder-button" aria-label={'Notices'+(notices.length?', '+notices.length+' waiting':'')} title="Notices" onClick={()=>open('reminders')}><Bell size={16}/>{!!notices.length&&<i/>}</button>
      <button className="primary toolbar-new" aria-label="New" onClick={()=>setModal({type:'new'})}><Plus size={17}/><span>New</span></button>
      {account}
    </header>}
    {demo&&<section className="example-bar" aria-label="Fictional example"><p><strong>{phone?'A fictional example':'This is a fictional example.'}</strong> <span>{own?'Your own workspace is untouched, and nothing here is saved.':'Nothing here is real or saved, so try anything.'}</span></p>{own?<button className="primary" onClick={()=>leaveExample()}>Back to my own</button>:<><button className="primary" onClick={()=>leaveExample({type:'auth',initial:'signup'})}>Make my own</button><button className="button" onClick={()=>leaveExample()}>Leave</button></>}</section>}

    {profile&&!demo&&needsYou(mac)&&<button type="button" className="phone-sync" role="status" onClick={()=>open('sync')}>{mac.hold?'Many records are gone on one side. Choose what to keep':mac.kept.length?'Something changed in two places. Choose what to keep':'Your computer and this phone need a look'}</button>}
    {phone&&!demo&&(!online||pending.length>0||conflict)&&<button type="button" className="phone-sync" role="status" onClick={()=>profile&&open('sync')}>{conflict?'Something changed in two places. Choose what to keep':!online?'Offline. '+(pending.length?pending.length+(pending.length===1?' edit waits':' edits wait')+' on this device':'You can keep reading'):pending.length+(pending.length===1?' edit is':' edits are')+' on the way'}</button>}
    <div className="layout">
      {!focused&&!phone&&<>{menu&&<div className="sheet-shade" onClick={()=>setMenu(false)}/>}<aside className={'sidebar '+(menu?'mobile-open':'')} aria-label="Workspace folders">
        <nav className="folders" aria-label="Folders"><Folders {...{order,pins,screen,tab,clock}}/></nav>
        <div className="sidebar-lower">
          <button title="Settings" onClick={()=>gated({type:'settings'})}><PixelIcon name="settings"/><span>Settings</span></button>
          <button title="Falling Forward" onClick={()=>open('reset')}><PixelIcon name="reset"/><span>Falling Forward</span></button>
          <button title="Install app" onClick={()=>setModal({type:'install'})}><PixelIcon name="install"/><span>Install app</span></button>
          {status==='off'&&<CallBack/>}
        </div>
      </aside></>}

      {screen==='home'?<main id="page" ref={ground} onScroll={event=>places.current.set(historyIndex+screen+tab,event.currentTarget.scrollTop)} tabIndex={-1} className={'main home'+(ownPicture?' has-wallpaper':'')} style={ownPicture?{backgroundImage:`url("${fileUrl(profile.wallpaper)}")`}:undefined}>
        <Dashboard ownPicture={ownPicture} date={fullDate(now,zone,{weekday:'long',day:'numeric',month:'long'})} time={fullDate(now,zone,{hour:'2-digit',minute:'2-digit'})} away={away} guest={!profile&&ready} setSpot={setSpot} start={()=>setModal({type:'auth'})} enter={()=>setModal({type:'auth',initial:'login'})} example={()=>enterExample().catch(error=>say(error.message))} menuSpot={menuSpot}/>
      </main>:<main id="page" ref={ground} onScroll={event=>{if(event.target===event.currentTarget)places.current.set(historyIndex+screen+tab,event.currentTarget.scrollTop);}} tabIndex={-1} className={'main section-page'+(focused?' focus-page':compact?' plain-page':inWorld?' in-world':' in-room')+(inRoom?' has-room':'')} data-space={screen} data-surface={!os&&mode!=='plain'&&!inRoom&&page?page[1]:undefined}>
        {inWorld&&!os&&<WorldView picture={pictureFor(screen,['planner','journal'].includes(screen)?'':tab)}/>}
        {!focused&&!phone&&<header className="section-heading"><h1 className="nameplate">{os&&<PixelIcon name={screen} size={20}/>}{currentLabel}</h1><Places {...{space:screen,tab,inRoom,clock}}/>{add}</header>}
        <div className="world-object"><Suspense fallback={<div className="opening"><Skeleton/></div>}>{shut&&screen==='journal'?<JournalGate open={openJournal}/>:<Section key={screen} {...desk}/>}</Suspense></div>
      </main>}
    </div>
    {phone&&!focused&&<PhoneTabs here={screen!=='home'&&addition?{icon:kindIcon(addition),name:kinds[addition][0],add:addHere}:null} {...{screen,order,pins,profile,edit,open,water:quickWater,all:()=>setModal({type:'new'}),gated,install:()=>setModal({type:'install'})}}/>}
    {(status!=='off'&&!focused||focus.started)&&<footer className="statusbar">{os&&<StartMenu order={order} profile={profile} add={()=>setModal({type:'new'})} settings={()=>gated({type:'settings'})}/>}<span><Lock size={12} className="status-lock"/>{!ready?'Opening workspace':!online?'Offline':demo?'Fictional example':profile?'Private workspace':'Guest preview'}{profile&&!demo&&<button onClick={()=>open('sync')}>{pending.length?pending.length+' pending · Sync status':'Sync settings'}</button>}<SaveLight/><CallBack/></span>{focus.started?<FocusStatus session={focus} setSession={setFocus} pause={minutes=>{chime(profile?.sounds);say('You’ve been at it for '+minutes+' minutes. Stand up, drink something, rest your eyes.');}} finished={()=>{chime(profile?.sounds);say(focus.rest?'Rest is over. Come back when you’re ready.':'Time’s up. Save your session, then take a few minutes away from it.');}}/>:<button onClick={()=>setModal({type:'about'})}>EVERFORWARD.exe · Constança Cunha</button>}{os&&<time className="tray-clock">{clock}</time>}</footer>}
    <Tips/><Motion/>
    <ContextMenu startNew={()=>setModal({type:'new'})} find={find}/>
    {ready&&!focused&&<CompanionCorner resting={Boolean(modal)} spot={phone?spot:null}/>}
    {message&&!modal&&<div className="toast" role="status">{message.text}{message.undo&&<button className="undo" onClick={undo}>Undo</button>}<button aria-label="Dismiss message" onClick={()=>say('')}><X size={15}/></button></div>}
    {modal&&<Dialog key={modal.type+(modal.entry?.id||modal.kind||'')} title={dialogTitle[modal.type]} icon={modal.type==='entry'?kindIcon(modal.kind):dialogIcons[modal.type]} size={['entry','new','importHistory','history','search'].includes(modal.type)?'medium':['settings','onboarding','import','companion','tracker','career','planDay','reset','focus'].includes(modal.type)?'large':'small'} close={close} className={modal.type==='entry'&&written.includes(modal.kind)?'writing-window':undefined} sheet={!os&&mode==='room'&&modal.type==='entry'&&!written.includes(modal.kind)?sheets[modal.kind]:undefined}><Suspense fallback={<Skeleton lines={3}>One moment…</Skeleton>}>
      {modal.type==='auth'&&<AuthForm initial={modal.initial||(modal.after?'login':'signup')} complete={setAuth} onForgot={emailStatus?.enabled?()=>setModal({type:'accountRecovery',mode:'request'}):undefined}/>}
      {modal.type==='accountRecovery'&&<AccountRecovery {...modal} close={()=>setModal({type:'auth',initial:'login'})} complete={async mode=>{
        const state=await refreshWorkspace();
        setWorkspace(state);setModal(state.profile?null:{type:'auth',initial:'login'});
        say(mode==='verify'?'Your email is verified.':'Password reset. Sign in with your new password.');
      }}/>}
      {['settings','onboarding'].includes(modal.type)&&profile&&<ProfileForm profile={profile} emailStatus={emailStatus} onSave={saveProfile} onSkip={()=>setModal(modal.after||null)} onLogout={()=>signOut()} onDelete={signOut} onRestore={()=>open('restore')} start={modal.start} onboarding={modal.type==='onboarding'}/>}
      {modal.type==='entry'&&modal.kind==='journal'&&<PageWindow entry={modal.entry} defaults={modal.defaults} close={close}/>}
      {modal.type==='entry'&&modal.kind==='letter'&&<LetterWindow entry={modal.entry} defaults={modal.defaults} close={close}/>}
      {modal.type==='entry'&&modal.kind==='reflection'&&<ReflectionWindow entry={modal.entry} defaults={modal.defaults} close={close}/>}
      {modal.type==='entry'&&moneyKinds.includes(modal.kind)&&<MoneyForm key={modal.kind+(modal.entry?.id||'')} {...modal} draftScope={draftScope} onSave={save} onDelete={remove}/>}
      {modal.type==='entry'&&!written.includes(modal.kind)&&!moneyKinds.includes(modal.kind)&&<EntryForm {...modal} records={shown} draftScope={draftScope} onSave={save} onDelete={remove} onHistory={entry=>open('history',{entry})} onShare={entry=>open('share',{title:entry.title,items:[entry]})}/>}
      {modal.type==='history'&&<RevisionHistory entry={modal.entry} edit={edit}/>}
      {modal.type==='reset'&&<ResetPanel {...{records,today}} complete={async()=>{setWorkspace(await refreshWorkspace());close();say('Your fresh start is saved.');}}/>}
      {modal.type==='share'&&<ShareForm {...{title:modal.title,items:modal.items,picture:modal.picture}}/>}
      {modal.type==='getStarted'&&<GetStarted/>}
      {modal.type==='catchUp'&&<CatchUp close={close}/>}
      {modal.type==='planDay'&&<PlanDay day={modal.day} close={close}/>}
      {modal.type==='new'&&<NewMenu open={edit} space={screen} water={()=>{close();quickWater();}} timer={()=>open('focus')}/>}
      {modal.type==='search'&&<SearchBox {...{query,setQuery,records:shown,edit,commands}}/>}
      {modal.type==='tracker'&&<TrackerForm entry={modal.entry} onSave={save} onDelete={remove}/>}
      {modal.type==='trackerEntry'&&<TrackerEntryForm {...modal} today={today} onSave={save} onDelete={remove}/>}
      {modal.type==='sync'&&profile&&onPhone&&<div className="form"><h2>This phone and your computer</h2><PhoneCopy refresh={async()=>{setMac(await api('phone'));setWorkspace(await refreshWorkspace());}}/></div>}
      {modal.type==='sync'&&profile&&!onPhone&&<SyncPanel {...{supportsOffline:supportsOffline(),offlineEnabled,pending,conflict,online}} enable={async()=>setWorkspace(await enableOffline(draftScope))} disable={async()=>{if(pending.length)throw new Error('Resolve queued edits before removing local storage.');await deactivateOffline(draftScope,{clear:true});setWorkspace(await refreshWorkspace());}} retry={async()=>setWorkspace(await refreshWorkspace())} discard={async operation=>setWorkspace(await cancelQueued(draftScope,operation))}/>}
      {modal.type==='restore'&&<RestoreForm complete={async({added,skipped})=>{setWorkspace(await refreshWorkspace());say(added+' restored · '+skipped+' already in this workspace.');close();}}/>}
      {modal.type==='import'&&<ImportForm space={screen} timeZone={zone} close={close} seed={modal.money?{money:true}:modal.seed} history={()=>open('importHistory')} complete={async()=>setWorkspace(await refreshWorkspace())}/>}
      {modal.type==='importHistory'&&<ImportHistory changed={async()=>setWorkspace(await refreshWorkspace())}/>}
      {modal.type==='about'&&<div className="form"><h2>EVERFORWARD.exe</h2><p>My life, my archive and my becoming.</p><p>A personal life operating system by <strong>Constança Cunha</strong>.</p><blockquote>No falling behind. Only falling forward.</blockquote></div>}
      {modal.type==='companion'&&<Companion/>}
      {modal.type==='visionPhoto'&&<VisionPhoto category={modal.category} upload={upload} complete={close}/>}
      {modal.type==='photobooth'&&<Photobooth complete={close}/>}
      {modal.type==='career'&&<CareerRoadmap {...{profile}} year={modal.year||Number(today.slice(0,4))} complete={async result=>{setWorkspace(await refreshWorkspace());say(result.added.length?result.added.length/2+' years added to Future.':'Those goals are already in your roadmap.');close();}}/>}
      {modal.type==='focus'&&<FocusRoom session={focus} setSession={setFocus}/>}
      {modal.type==='reminders'&&<Notices notices={notices} dismiss={dismiss}/>}
      {modal.type==='install'&&<div className="form"><h2>Keep your desktop close.</h2>{install&&<button className="primary" onClick={async()=>{await install.prompt();setInstall(null);}}>Install EVERFORWARD.exe<ArrowDownToLine size={16}/></button>}<p>On iPhone or iPad, open the site in Safari, tap Share, then Add to Home Screen. On desktop or Android, look for Install or Add to Home Screen in your browser menu.</p><p>On Android, Chrome shows Install app in its menu. On a Mac, Safari has Add to Dock in the File menu.</p><p>The interface opens without a connection. To read and edit your records offline too, turn on offline editing in Sync settings on that device.</p></div>}
    </Suspense>{message?.inside&&<div className="dialog-note" role="status">{message.text}{message.undo&&<button className="undo" onClick={undo}>Undo</button>}<button aria-label="Dismiss message" onClick={()=>say('')}><X size={14}/></button></div>}</Dialog>}
  </div></Desk.Provider>;
}

createRoot(document.getElementById('root')).render(<><App/><Pickers/></>);
if(import.meta.env.PROD&&'serviceWorker' in navigator)navigator.serviceWorker.register('/sw.js').catch(console.error);
