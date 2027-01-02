import React,{ useEffect,useState } from 'react';
import { ArrowDown,ArrowDownToLine,ArrowLeft,ArrowRight,ArrowUp,Copy } from './glyphs.js';
import { api,fileUrl,isWide,lifeAreas as defaultAreas,preparePhoto,spaces,themes,uploadFile } from './model';
import { digests,insightTopics,noticeTopics,nudgeTypes,topics } from './engine';
import { regions } from './dates';
import { PhoneReadings } from './connections';
import { SharedPages } from './share';
import { ConnectedPhones,onPhone,outsideOrigin,PhoneCopy } from './twin';
import { Failure } from './forms';
import { TagInput } from './fields';
import { Mascot,Pixel,mascots,nameOf,outfits,stickers } from './pixels';
import { Fold,useLayout } from './components';
import { arrange,backdrops,looks,modes } from './worlds';
import { calmDesktop } from './desktop.js';
import { useDesk } from './desk';
import { lockNow } from './lock';
import { choicesOf,waterUnits } from './wellbeing';

export const widgets={today:'Today’s priorities',plan:'Plan my day',inbox:'Quick inbox',wellness:'Water and sleep',future:'Future folder',goalsteps:'Steps toward goals',journal:'Journal',calendar:'Calendar',companion:'Companion room',habits:'Little habits',mood:'Mood check-in',reading:'Currently reading',memory:'On this day',jar:'Memory jar',news:'Morning headlines',countdown:'Countdowns',quick:'Quick add',money:'This month’s money',quote:'A passage or intention',favorites:'My favorites right now',grocery:'Grocery list',pinned:'Pinned',projects:'Projects under way',listening:'Last on the turntable',reflection:'A line about today',random:'A random memory',rituals:'Daily rituals',focus:'Focus timer',weather:'Weather',vision:'Vision board',morning:'Morning page',schedule:'Today’s schedule',evening:'Evening notebook',daymemory:'A memory from today',horoscope:'Horoscope',shelf:'Books, music and films',ahead:'Looking forward'};
export const personalities={gentle:'Gentle',witty:'Witty',scholarly:'Scholarly',direct:'Direct',encouraging:'Encouraging',quiet:'Brief'};
import { signs } from './horoscope.js';
export const quickChoices={task:'Task',journal:'Journal entry',water:'Glass of water',transaction:'Expense',checkin:'Mood check-in',event:'Appointment',idea:'Idea',memory:'Memory',focus:'Focus timer',photobooth:'Photobooth',reminder:'Reminder',grocery:'Grocery item',sleep:'Sleep',workout:'Workout',habit:'Habit',book:'Book',movie:'Film',meal:'Meal'};
export const quickDefaults=['task','water','transaction','journal','event','focus'];
// Until someone chooses their own, quick adding leaves out what already has a shortcut beside it.
export const fewerQuick=profile=>{const chosen=profile?.quickActions||quickDefaults,there=(profile?.launcher||'bar')==='hidden'?[]:profile?.shortcuts?.map(item=>item.id)||['journal','focus'];return chosen.join()===quickDefaults.join()?chosen.filter(action=>!['journal','focus'].includes(action)||!there.includes(action)):chosen;};
export const starterLayouts=[
  {name:'Calm',widgets:calmDesktop,sizes:{}},
  {name:'Everything close by',widgets:['quick','today','wellness','future','journal','calendar','companion','habits'],sizes:{}},
  {name:'Study',widgets:['quick','today','calendar','goalsteps','reading','plan','companion'],sizes:{}},
  {name:'Work',widgets:['quick','plan','today','calendar','inbox','goalsteps','countdown'],sizes:{}},
  {name:'Weekend',widgets:['quick','favorites','memory','jar','habits','reading','companion','grocery'],sizes:{favorites:'wide'}},
  {name:'Relaxation',widgets:['quick','companion','mood','quote','jar','reading','wellness','favorites'],sizes:{favorites:'wide'}},
];
const size=bytes=>bytes>=1e9?(bytes/1e9).toFixed(1)+' GB':bytes>=1e6?(bytes/1e6).toFixed(1)+' MB':Math.ceil(bytes/1e3)+' KB';

export function PhotoSetting({label,value,onChange,hint,working}) {
  const [busy,setBusy]=useState(false);
  // Saving waits for the upload, so a chosen photo is never left behind.
  useEffect(()=>{working(busy);return()=>working(false);},[busy]);
  const [error,setError]=useState('');
  return <div className="photo-setting">{value&&<img src={fileUrl(value)} alt=""/>}<div><label className="file-picker">{busy?'Uploading…':label}<input type="file" accept="image/*" disabled={busy} onChange={async event=>{
    const file=event.target.files[0];event.target.value='';
    if(!file)return;
    setBusy(true);setError('');
    try{onChange((await uploadFile(await preparePhoto(file,label.includes('icon')?256:label.includes('picture')?600:2400),true)).id);}
    catch(failure){setError(failure.message);}
    finally{setBusy(false);}
  }}/></label>{value&&<button type="button" className="text-button" onClick={()=>onChange('')}>Remove</button>}{hint&&<small className="muted">{hint}</small>}</div><Failure text={error}/></div>;
}
function Choices({legend,hint,options,value,onChange}) {
  return <fieldset className="choice-field"><legend>{legend}</legend>{hint&&<p className="muted">{hint}</p>}{Object.entries(options).map(([id,label])=><label className="inline" key={id}><input type="checkbox" checked={value.includes(id)} onChange={event=>onChange(event.target.checked?[...value,id]:value.filter(item=>item!==id))}/>{label}</label>)}</fieldset>;
}
function DesktopSettings({draft,set}) {
  const [name,setName]=useState('');
  const shown=draft.desktopWidgets;
  const move=(index,step)=>{const next=[...shown];next.splice(index+step,0,next.splice(index,1)[0]);set({desktopWidgets:next});};
  const layouts=[...draft.layouts,...starterLayouts.filter(item=>!draft.layouts.some(saved=>saved.name===item.name))];
  return <>
    <h3>Widgets on Home</h3>
    <ul className="arrange-list">{shown.map((id,index)=><li key={id}><span>{widgets[id]}</span><button type="button" className="button" aria-pressed={isWide(id,draft.widgetSizes)} onClick={()=>set({widgetSizes:{...draft.widgetSizes,[id]:isWide(id,draft.widgetSizes)?'small':'wide'}})}>{isWide(id,draft.widgetSizes)?'Wide':'Small'}</button><button type="button" className="square" aria-label={'Move '+widgets[id]+' up'} disabled={!index} onClick={()=>move(index,-1)}><ArrowUp size={13}/></button><button type="button" className="square" aria-label={'Move '+widgets[id]+' down'} disabled={index===shown.length-1} onClick={()=>move(index,1)}><ArrowDown size={13}/></button><button type="button" className="button" onClick={()=>set({desktopWidgets:shown.filter(item=>item!==id)})}>Hide</button></li>)}</ul>
    {Object.keys(widgets).some(id=>!shown.includes(id))&&<div className="tag-list">{Object.entries(widgets).filter(([id])=>!shown.includes(id)).map(([id,label])=><button type="button" className="button" key={id} onClick={()=>set({desktopWidgets:[...shown,id]})}>+ {label}</button>)}</div>}
    <h3>Saved desktops</h3>
    <div className="tag-list">{layouts.map(layout=><span className="tag" key={layout.name}><button type="button" className="card-title" onClick={()=>set({desktopWidgets:layout.widgets,widgetSizes:layout.sizes||{},desk:{...draft.desk,mine:layout.spots||{}}})}>{layout.name}</button>{draft.layouts.includes(layout)&&<button type="button" aria-label={'Delete the '+layout.name+' desktop'} onClick={()=>set({layouts:draft.layouts.filter(item=>item!==layout)})}>×</button>}</span>)}</div>
    <div className="form-inline"><input aria-label="Name this desktop" placeholder="Name this desktop" maxLength={40} value={name} onChange={event=>setName(event.target.value)}/><button type="button" className="button" disabled={!name.trim()||draft.layouts.length>=12} onClick={()=>{set({layouts:[...draft.layouts.filter(item=>item.name!==name.trim()),{name:name.trim(),widgets:shown,sizes:draft.widgetSizes,spots:draft.desk?.mine||{}}]});setName('');}}>Keep this layout</button></div>
    <Choices legend="Quick actions" options={quickChoices} value={draft.quickActions} onChange={value=>set({quickActions:value.slice(0,12)})}/>
    <Fold label="Rename, hide or pin folders">{spaces.map(([id,label])=><div className="folder-setting" key={id}><label>{label}<input value={draft.labels[id]||''} placeholder={label} maxLength={24} onChange={event=>{const next={...draft.labels};if(event.target.value.trim())next[id]=event.target.value;else delete next[id];set({labels:next});}}/></label>{id!=='home'&&<label className="inline"><input type="checkbox" checked={!draft.hiddenSpaces.includes(id)} onChange={event=>set({hiddenSpaces:event.target.checked?draft.hiddenSpaces.filter(item=>item!==id):[...draft.hiddenSpaces,id]})}/>Show</label>}{id!=='home'&&<label className="inline"><input type="checkbox" aria-label={'Pin '+label} checked={draft.pinnedSpaces.includes(id)} disabled={!draft.pinnedSpaces.includes(id)&&draft.pinnedSpaces.length>=4} onChange={event=>set({pinnedSpaces:event.target.checked?[...draft.pinnedSpaces,id]:draft.pinnedSpaces.filter(item=>item!==id)})}/>Pin</label>}</div>)}
    <p className="muted">Hiding a folder keeps everything inside it. Pin up to four to keep them at the top of the list and in the bar on your phone.</p></Fold>
  </>;
}
function LookSettings() {
  const layout=useLayout();
  return <fieldset className="choice-field"><legend>Look</legend><div className="toolbar-fields"><label>Style<select value={layout.look} onChange={event=>arrange({look:event.target.value})}>{Object.entries(looks).map(([id,[name,about]])=><option key={id} value={id}>{name+'. '+about}</option>)}</select></label>
    {layout.look==='os'&&<label>Desktop background<select value={layout.backdrop} onChange={event=>arrange({backdrop:event.target.value})}>{Object.entries(backdrops).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label>}</div></fieldset>;
}
// How the workspace is arranged. It belongs to this device, so it changes straight away and isn’t part of the profile.
function WorkspaceSettings() {
  const layout=useLayout();
  const box=(name,on,off,label)=><label className="inline"><input type="checkbox" checked={layout[name]===on} onChange={event=>arrange({[name]:event.target.checked?on:off})}/>{label}</label>;
  return <fieldset className="choice-field"><legend>On this device</legend><label>Workspace<select value={layout.mode} onChange={event=>arrange({mode:event.target.value})}>{Object.entries(modes).map(([id,[name,about]])=><option key={id} value={id}>{name+'. '+about}</option>)}</select></label>{box('start','list','room','Open each section on the page I used last')}{box('panels','open','calm','Start with every window open')}{box('status','on','off','Show the bar at the bottom')}</fieldset>;
}
function PushSetting() {
  const [state,setState]=useState('checking');
  const [error,setError]=useState('');
  const supported='serviceWorker' in navigator&&'PushManager' in window&&typeof Notification!=='undefined';
  useEffect(()=>{
    if(!supported){setState('unsupported');return;}
    navigator.serviceWorker.getRegistration().then(async registration=>setState(registration?(await registration.pushManager.getSubscription())?'on':'off':'unsupported')).catch(()=>setState('unsupported'));
  },[]);
  async function change(on){
    setError('');setState('checking');
    try{
      const registration=await navigator.serviceWorker.ready;
      if(on){
        if(await Notification.requestPermission()!=='granted')throw new Error('Notifications are blocked. Allow them for this site in your browser settings.');
        const {publicKey}=await api('push');
        const subscription=await registration.pushManager.subscribe({userVisibleOnly:true,applicationServerKey:publicKey});
        try{await api('push','POST',{endpoint:subscription.endpoint});}catch(failure){await subscription.unsubscribe();throw failure;}
      }else{
        const subscription=await registration.pushManager.getSubscription();
        if(subscription){await api('push','DELETE',{endpoint:subscription.endpoint});await subscription.unsubscribe();}
      }
      setState(on?'on':'off');
    }catch(failure){setError(failure.message);setState(on?'off':'on');}
  }
  return <div><h3>Notices on this device</h3>
    <p className="muted">{state==='unsupported'?onPhone?'This app shows what is waiting when you open it. Notices while it is closed come from your computer, to a browser that has them turned on.':'This browser can’t receive notices while the app is closed. On iPhone and iPad, add the app to your Home Screen first and open it from there.':'Get a notice even when the app is closed. It only says that something is waiting, never what it is.'}</p>
    {state!=='unsupported'&&<button type="button" className="button" disabled={state==='checking'} onClick={()=>change(state!=='on')}>{state==='checking'?'Checking…':state==='on'?'Turn off on this device':'Turn on for this device'}</button>}
    <Failure text={error}/></div>;
}
function DataSettings({emailStatus,onRestore,onLogout,onDelete}) {
  const {profile,saveSettings,scope,open,refresh}=useDesk();
  const [storage,setStorage]=useState(null);
  const [link,setLink]=useState(null);
  const [address,setAddress]=useState('');
  const [error,setError]=useState('');
  const [sent,setSent]=useState(false);
  const [confirm,setConfirm]=useState(false);
  const [password,setPassword]=useState('');
  const [busy,setBusy]=useState(false);
  useEffect(()=>{
    api('storage').then(setStorage).catch(()=>{});
    api('calendar-link').then(result=>setLink(result.active)).catch(()=>{});
  },[]);
  const run=async action=>{setBusy(true);setError('');try{await action();}catch(failure){setError(failure.message);}finally{setBusy(false);}};
  return <>
    {onPhone?<Fold label="This phone and your computer" open><PhoneCopy refresh={refresh}/></Fold>:<Fold label="Phones with a copy"><ConnectedPhones/></Fold>}
    <Fold label="Storage">{storage&&<><progress aria-label="Storage used" value={storage.used} max={storage.workspace}/><p className="muted">{size(storage.used)} of {size(storage.workspace)} used by {storage.count} {storage.count===1?'file':'files'}. Each file can be up to {size(storage.file)}.</p></>}</Fold>
    <Fold label="Lock screen"><p className="muted">Asks for your password after a while without use. It keeps passing eyes out, but it doesn’t encrypt what this browser stores, so lock your device too.</p>
    <div className="form-inline"><select aria-label="Lock after" value={profile.lockMinutes} onChange={event=>saveSettings({lockMinutes:Number(event.target.value)},'Lock setting saved.')}>{[[0,'Never lock by itself'],[5,'After 5 minutes'],[15,'After 15 minutes'],[60,'After an hour'],[480,'After 8 hours']].map(([value,label])=><option key={value} value={value}>{label}</option>)}</select><button type="button" className="button" onClick={()=>{open('');lockNow(scope);}}>Lock now</button></div></Fold>
    <h3>Backups</h3>
    <p className="muted">A full backup holds your records, history, settings and files. The JSON export is easier to open in other tools.</p>
    <div className="form-actions"><a className="button" href="/api/backup"><ArrowDownToLine size={14}/>Full backup</a><a className="button" href="/api/export">JSON export</a><button type="button" className="button" onClick={onRestore}>Restore a backup</button></div>
    <Fold label="Share your calendar with another app"><p className="muted">Creates a private address that Apple, Google or Outlook calendars can subscribe to. It includes event titles and times, never your notes. Anyone with the address can see them.</p>
    {address&&<div className="form-inline"><input readOnly aria-label="Private calendar address" value={address} onFocus={event=>event.target.select()}/><button type="button" className="square" aria-label="Copy address" onClick={()=>navigator.clipboard?.writeText(address)}><Copy size={14}/></button></div>}
    {address&&<small className="muted">Copy this now. It won’t be shown again.</small>}
    <div className="form-actions"><button type="button" className="button" disabled={busy} onClick={()=>run(async()=>{const result=await api('calendar-link','POST',{});setAddress(outsideOrigin()+result.path);setLink(true);})}>{link?'Replace the address':'Create an address'}</button>{link&&<button type="button" className="button" disabled={busy} onClick={()=>run(async()=>{await api('calendar-link','DELETE');setAddress('');setLink(false);})}>Turn off</button>}</div></Fold>
    <Fold label="Readings from your phone"><PhoneReadings/></Fold>
    <Fold label="Pages you’ve shared"><SharedPages/></Fold>
    {emailStatus?.enabled&&<><h3>Email</h3><p className="muted">{emailStatus.verified?'Your email is verified, so you can recover this account.':'Verify your email so you can recover this account.'}</p>{!emailStatus.verified&&<button type="button" className="button" disabled={busy||sent} onClick={()=>run(async()=>{await api('account/resend-verification','POST',{});setSent(true);})}>{sent?'Email sent':'Send a verification email'}</button>}</>}
    <Failure text={error}/>
    <div className="account-actions"><button type="button" className="button" onClick={onLogout}>Sign out</button><button type="button" className="button plain danger-text" onClick={()=>setConfirm(!confirm)}>Delete account</button></div>
    {confirm&&<div className="form"><p>{onPhone?'This permanently deletes the copy on this phone. What is on your computer stays there, and anything not synced yet is lost.':'This permanently deletes your workspace and its files. Download a backup first if you want to keep a copy.'}</p><label>Your password<input type="password" value={password} autoComplete="current-password" onChange={event=>setPassword(event.target.value)}/></label><button type="button" className="danger" disabled={password.length<12||busy} onClick={()=>run(()=>onDelete(password))}>Delete everything</button></div>}
  </>;
}

export function firstRecords(hopes,today) {
  const year=Number(today.slice(0,4));
  const text=value=>value.trim();
  return [
    text(hopes.fiveYear)&&{kind:'goal',title:text(hopes.fiveYear),goalPeriod:'five-year',year:year+5},
    text(hopes.career)&&{kind:'goal',title:text(hopes.career),goalPeriod:'five-year',year:year+5,category:'Career'},
    text(hopes.goal)&&{kind:'goal',title:text(hopes.goal),goalPeriod:'annual',year},
    ...hopes.values.map(title=>({kind:'identity',title,category:'Personal values',date:today})),
    ...hopes.habits.map(title=>({kind:'habit',title,data:{frequency:'Every day',measure:'Done or not'}})),
    ...[['Book',hopes.book],['Movie',hopes.movie],['Song',hopes.song],['Aesthetic',hopes.aesthetic]].map(([topic,title])=>text(title)&&{kind:'favorite',title:text(title),date:today,data:{topic}}),
  ].filter(Boolean);
}
const sections={you:'You',look:'Look',desktop:'Desktop',companion:'Companion',notices:'Notices',data:'Privacy and data'};
export function ProfileForm({profile,emailStatus,onSave,onSkip,onLogout,onDelete,onRestore,onboarding,start='you'}) {
  const {today}=useDesk();
  const [draft,setDraft]=useState(profile);
  const [tab,setTab]=useState(start);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [uploading,setUploading]=useState(false);
  const steps=['you','dreams','look','companion','desktop'];
  const [hopes,setHopes]=useState({fiveYear:'',career:'',goal:'',values:[],habits:[],book:'',movie:'',song:'',aesthetic:''});
  const hope=values=>setHopes(current=>({...current,...values}));
  const step=steps.indexOf(tab);
  const set=values=>setDraft(current=>({...current,...values}));
  const about=values=>set({about:{...draft.about,...values}});
  const notices=values=>set({notices:{...draft.notices,...values}});
  const companion=values=>set({companion:{...draft.companion,...values}});
  async function submit(event){
    event.preventDefault();
    if(onboarding&&step<steps.length-1){setTab(steps[step+1]);return;}
    setBusy(true);setError('');
    try{await onSave({...draft,name:draft.name.trim(),mascot:draft.mascot.trim(),onboarded:true},onboarding?firstRecords(hopes,today):[]);}
    catch(failure){setError(failure.message);}
    finally{setBusy(false);}
  }
  const field=(label,value,change,extra={})=><label>{label}<input value={value} onChange={event=>change(event.target.value)} {...extra}/></label>;
  return <form className="form settings-form" onSubmit={submit}>
    <h2>{onboarding?['Hello. Tell me about you.','What are you growing toward?','Choose how it feels.','Meet your companion.','Set up your desktop.'][step]:'Settings'}</h2>
    {onboarding?<p>Step {step+1} of {steps.length}. Everything here is optional except your name, and you can change it later.</p>:<div className="tabs">{Object.entries(sections).map(([id,label])=><button type="button" key={id} aria-pressed={tab===id} className={tab===id?'active':''} onClick={()=>setTab(id)}>{label}</button>)}</div>}
    {tab==='you'&&<>
      {field('Preferred name',draft.name,name=>set({name}),{required:true,maxLength:80})}
      <PhotoSetting working={setUploading} label="Choose a profile picture" value={draft.avatar} onChange={avatar=>set({avatar})}/>
      {field('Your current chapter',draft.chapter,chapter=>set({chapter}),{maxLength:200,placeholder:'A sentence about this part of your life'})}
      {field('What would you love to be working toward?',draft.ambition,ambition=>set({ambition}),{maxLength:500,placeholder:'A role, a project, a way of living'})}
      <div className="form-grid">{field('Birthday',draft.about.birthday,birthday=>about({birthday}),{type:'date'})}{field('What you do',draft.about.occupation,occupation=>about({occupation}),{maxLength:200})}</div>
      <label>Star sign, for the horoscope on Home<select value={draft.sign||''} onChange={event=>set({sign:event.target.value})}><option value="">Not chosen</option>{Object.entries(signs).map(([id,[name]])=><option key={id} value={id}>{name}</option>)}</select></label>
      <Fold label="More about me" open={Boolean(onboarding)}>{field('What keeps you going?',draft.about.motivation,motivation=>about({motivation}),{maxLength:500,placeholder:'People, curiosity, a deadline, a good playlist'})}
      {field('Interests',draft.about.interests,interests=>about({interests}),{maxLength:500})}
      <label>What makes days harder?<textarea rows={2} maxLength={1000} value={draft.about.difficulties} onChange={event=>about({difficulties:event.target.value})}/></label>
      <label>Routines you like<textarea rows={2} maxLength={1000} value={draft.about.routines} onChange={event=>about({routines:event.target.value})}/></label></Fold>
      <Fold label="My day, currency and region" open={Boolean(onboarding)}><div className="form-grid">{field('My day usually starts',draft.workHours.from,from=>set({workHours:{...draft.workHours,from}}),{type:'time',required:true})}{field('and winds down',draft.workHours.to,to=>set({workHours:{...draft.workHours,to}}),{type:'time',required:true})}
        <label>Currency<select value={draft.currency} onChange={event=>set({currency:event.target.value})}>{['EUR','USD','GBP','CAD','AUD','JPY','BRL'].map(code=><option key={code}>{code}</option>)}</select></label>
        {field('Time zone',draft.timeZone||'',timeZone=>set({timeZone}),{list:'time-zones'})}<datalist id="time-zones">{(Intl.supportedValuesOf?.('timeZone')||[]).map(zone=><option key={zone}>{zone}</option>)}</datalist>
        <label>Write dates and numbers in<select value={draft.region} onChange={event=>set({region:event.target.value})}>{Object.entries(regions).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
        <label>Temperature<select value={draft.temperature} onChange={event=>set({temperature:event.target.value})}><option value="C">Celsius</option><option value="F">Fahrenheit</option></select></label></div></Fold>
      <p className="muted">The words in the app are in English for now. You can write in any language.</p>
      {!onboarding&&<><Fold label="Wellness, food and allergies"><div className="form-grid">
        <label>Daily water target in glasses, or 0 for none<input type="number" min="0" max="40" step="any" required value={draft.waterTarget} onChange={event=>set({waterTarget:Number(event.target.value)})}/></label>
        <label>Glass size in ml<input type="number" min="50" max="2000" required value={draft.waterServing} onChange={event=>set({waterServing:Number(event.target.value)})}/></label>
        <label>Show water in<select value={draft.waterUnit} onChange={event=>set({waterUnit:event.target.value})}>{waterUnits.map(unit=><option key={unit}>{unit}</option>)}</select></label></div>
        <label className="inline"><input type="checkbox" checked={!choicesOf(draft).hidePeriod} onChange={event=>set({wellness:{...choicesOf(draft),hidePeriod:!event.target.checked}})}/>Show the period calendar in the menus</label>
        {field('Dietary preferences',draft.dietary,dietary=>set({dietary}),{maxLength:500})}
        {field('Allergies to check recipes for',draft.allergies,allergies=>set({allergies}),{maxLength:500,placeholder:'nuts, shellfish'})}</Fold>
      <TagInput label="My life areas" value={draft.lifeAreas.length?draft.lifeAreas:defaultAreas} onChange={areas=>set({lifeAreas:areas.slice(0,24)})}/></>}
    </>}
    {tab==='dreams'&&<>
      <p className="muted">Fill in only what you already know. Each answer becomes a record you can change, connect or delete.</p>
      {field('A dream for five years from now',hopes.fiveYear,fiveYear=>hope({fiveYear}),{maxLength:300,placeholder:'Where would you love to be?'})}
      {field('A career ambition',hopes.career,career=>hope({career}),{maxLength:300,placeholder:'A role, a craft, a place to work'})}
      {field('One goal for this year',hopes.goal,goal=>hope({goal}),{maxLength:300})}
      <TagInput label="Values that matter to you" value={hopes.values} onChange={values=>hope({values:values.slice(0,8)})} hint="curiosity, kindness"/>
      <TagInput label="Habits you’d like to begin" value={hopes.habits} onChange={habits=>hope({habits:habits.slice(0,5)})} hint="read before bed"/>
      <div className="form-grid">{field('A favorite book',hopes.book,book=>hope({book}),{maxLength:200})}{field('A favorite film',hopes.movie,movie=>hope({movie}),{maxLength:200})}{field('A favorite song',hopes.song,song=>hope({song}),{maxLength:200})}{field('An aesthetic you love',hopes.aesthetic,aesthetic=>hope({aesthetic}),{maxLength:200})}</div>
    </>}
    {tab==='look'&&<>
      {!onboarding&&<LookSettings/>}
      <div className="theme-choices" role="group" aria-label="Theme">{Object.entries(themes).map(([id,label])=><button type="button" key={id} data-swatch={id} aria-pressed={draft.theme===id} onClick={()=>set({theme:id})}><i/><span>{label}</span></button>)}</div>
      <label>Accent color<span className="form-inline"><input type="color" value={draft.accent||'#253d50'} onChange={event=>set({accent:event.target.value})}/>{draft.accent&&<button type="button" className="button" onClick={()=>set({accent:''})}>Use the theme’s color</button>}</span></label>
      <Fold label="Wallpaper and desktop icon"><PhotoSetting working={setUploading} label="Choose a wallpaper" value={draft.wallpaper} onChange={wallpaper=>set({wallpaper,scenery:null})} hint="Shown on your Home screen."/>
      <fieldset className="choice-field"><legend>My desktop icon</legend><div className="sticker-shelf">{stickers.map(name=><button type="button" key={name} aria-label={nameOf(name)} aria-pressed={draft.icon===name} onClick={()=>set({icon:draft.icon===name?'':name})}><Pixel name={name} size={26}/></button>)}</div></fieldset>
      <PhotoSetting working={setUploading} label="Use my own icon" value={draft.iconImage} onChange={iconImage=>set({iconImage})} hint="A small square picture works best. It replaces the pixel icon."/></Fold>
      <label className="inline"><input type="checkbox" checked={draft.motion} onChange={event=>set({motion:event.target.checked})}/>Animations</label>
      <label className="inline"><input type="checkbox" checked={draft.sounds} onChange={event=>set({sounds:event.target.checked})}/>Little sounds, like the camera and the end of a timer</label>
      {!onboarding&&<WorkspaceSettings/>}
    </>}
    {tab==='desktop'&&<DesktopSettings draft={draft} set={set}/>}
    {tab==='companion'&&<>
      <div className="mascot-choices" role="group" aria-label="Companion">{Object.entries(mascots).map(([id,label])=><button type="button" key={id} aria-pressed={draft.mascotKind===id} onClick={()=>set({mascotKind:id})}><Mascot kind={id} wears={draft.mascotWears} size={44}/><small>{label}</small></button>)}</div>
      <div className="mascot-choices" role="group" aria-label="Something to wear">{Object.entries(outfits).map(([id,label])=><button type="button" key={id} aria-pressed={(draft.mascotWears||'none')===id} onClick={()=>set({mascotWears:id})}><Mascot kind={draft.mascotKind} wears={id} size={44}/><small>{label}</small></button>)}</div>
      <div className="form-grid">{field('Name',draft.mascot,mascot=>set({mascot}),{required:true,maxLength:40})}<label>Personality<select value={draft.personality} onChange={event=>set({personality:event.target.value})}>{Object.entries(personalities).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label></div>
      <label>When you put something off<select value={draft.about.accountability} onChange={event=>about({accountability:event.target.value})}><option value="">Say nothing</option><option value="gentle">Ask me gently</option><option value="direct">Be direct</option></select></label>
      <Choices legend="What the companion can read" hint="Nothing is shared until you choose it. These permissions apply to guided replies on this server and, when you turn AI on for a conversation, to the AI provider." options={Object.fromEntries(Object.entries(topics).map(([id,[label]])=>[id,label]))} value={draft.companion.topics} onChange={value=>companion({topics:value})}/>
      {!onboarding&&<><label className="inline"><input type="checkbox" checked={draft.companion.memory} onChange={event=>companion({memory:event.target.checked})}/>Use the memories I’ve approved</label>
        <label className="inline"><input type="checkbox" checked={draft.companion.history} onChange={event=>companion({history:event.target.checked})}/>Keep my conversations</label>
        {draft.companion.history&&<label>Keep them for<select value={draft.companion.retentionDays} onChange={event=>companion({retentionDays:Number(event.target.value)})}><option value={0}>Until I delete them</option><option value={30}>30 days</option><option value={90}>90 days</option><option value={365}>One year</option></select></label>}
        <Choices legend="Patterns I’d like to see" hint="Insights are worked out from your own records on this device. They appear in Who I Am, with the records behind them." options={Object.fromEntries(Object.entries(insightTopics).map(([id,[label]])=>[id,label]))} value={draft.insights} onChange={insights=>set({insights})}/>
        <label className="inline"><input type="checkbox" checked={draft.resurfacing} onChange={event=>set({resurfacing:event.target.checked})}/>Bring back old memories</label></>}
    </>}
    {tab==='notices'&&<>
      <PushSetting/>
      <Choices legend="Tell me about" options={noticeTopics} value={Object.keys(noticeTopics).filter(id=>!draft.notices.off.includes(id))} onChange={value=>notices({off:Object.keys(noticeTopics).filter(id=>!value.includes(id))})}/>
      <div className="form-grid">{field('Daily notices from',draft.notices.morning,morning=>notices({morning}),{type:'time',required:true})}<label>A summary of what’s ahead<select value={draft.notices.digest} onChange={event=>notices({digest:event.target.value})}>{Object.entries(digests).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>{field('Pause everything until',draft.notices.pausedUntil,pausedUntil=>notices({pausedUntil}),{type:'date'})}{field('No notices from',draft.notices.quietStart,quietStart=>notices({quietStart}),{type:'time'})}{field('No notices until',draft.notices.quietEnd,quietEnd=>notices({quietEnd}),{type:'time'})}</div>
      <Fold label="Gentle nudges"><fieldset className="choice-field nudge-field"><legend>Gentle nudges</legend><p className="muted">All of these are off until you choose them. They stop once the thing is done, and most rest when you mark a rest day.</p>{Object.entries(nudgeTypes).map(([id,[label,usual]])=>{const at=draft.notices.nudges[id];const change=value=>{const next={...draft.notices.nudges};if(value)next[id]=value;else delete next[id];notices({nudges:next});};return <div className="nudge-line" key={id}><label className="inline"><input type="checkbox" checked={Boolean(at)} onChange={event=>change(event.target.checked?usual:'')}/>{label}</label>{at&&<input type="time" required aria-label={'Time for: '+label} value={at} onChange={event=>event.target.value&&change(event.target.value)}/>}</div>;})}<p className="muted">Single habits and your own trackers can have a time too. Set it where you edit them.</p></fieldset></Fold>
      <label>Suggest a break while I’m focusing<select value={draft.breakAfter} onChange={event=>set({breakAfter:Number(event.target.value)})}>{[[0,'Never'],[25,'Every 25 minutes'],[50,'Every 50 minutes'],[90,'Every 90 minutes']].map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
    </>}
    {tab==='data'&&<DataSettings {...{emailStatus,onRestore,onLogout,onDelete}}/>}
    <Failure text={error}/>
    {tab!=='data'&&<div className="form-actions sticky-actions">{onboarding&&step>0&&<button type="button" className="button" onClick={()=>setTab(steps[step-1])}><ArrowLeft size={14}/>Back</button>}<button className="primary" disabled={busy||uploading}>{onboarding?step<steps.length-1?<>Next<ArrowRight size={15}/></>:'Open my desktop':busy?'Saving…':'Save settings'}</button>{onboarding&&<button type="button" className="button plain" onClick={onSkip}>Skip for now</button>}</div>}
  </form>;
}
