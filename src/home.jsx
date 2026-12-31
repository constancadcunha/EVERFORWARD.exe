import React,{ useEffect,useMemo,useState } from 'react';
import { ArrowDown,ArrowUp,CalendarDays,Check,ClipboardList,Clock3,Droplets,EyeOff,FileText,FolderClosed,Heart,Inbox,LayoutDashboard,Moon,Music,Newspaper,Pin,Plus,Quote,Sparkles,Star,Wallet,Archive,BookOpen,ShoppingBasket } from './glyphs.js';
import { api,calendarEntries,datedTasks,fullDate,isSide,isWide,kinds,localDate,money,plural,shortDate } from './model';
import { Calendar,Drop,Empty,Fold,Photo,TaskRow,TextButton,Window,useLayout,usePhone } from './components';
import { useDesk } from './desk';
import { isRunning } from './focus';
import { daysBetween } from './dates';
import { dayModes,habitPlanned,monthSummary,occasions,onThisDay,planDay,stepsTowardGoals } from './engine';
import { Room,moods } from './pixels';
import { calmDesktop,quickChoices,quickDefaults,starterLayouts,views,widgets as widgetNames } from './settings';
import { Scribble,usePlanNote } from './agenda';
import { MoodFace } from './nightstand';
import { Pixel,PixelIcon } from './pixels';
import { HabitRow,waterText } from './wellness';
import { MemoryJar } from './archive';

const go=space=>{location.hash=space;};
export function roomMood(profile,clock,focus) {
  if(focus&&isRunning(focus))return focus.rest?'tea':focus.subject?'studying':'typing';
  if(clock>='23:00'||clock<'06:30')return 'sleeping';
  return ['watering','tea','reading','window','idle','reading','thinking','tea'][Math.floor(Number(clock.slice(0,2))/2)%8];
}
function QuickInbox() {
  const {save,records}=useDesk();
  const [text,setText]=useState('');
  const waiting=records.filter(entry=>entry.kind==='task'&&!entry.done&&(entry.state==='inbox'||!entry.state&&!entry.date));
  return <><form className="form-inline" onSubmit={async event=>{event.preventDefault();if(await save({kind:'task',title:text.trim(),state:'inbox'},true))setText('');}}><input aria-label="Quick capture" placeholder="Set something down" maxLength={500} value={text} onChange={event=>setText(event.target.value)}/><button className="primary" disabled={!text.trim()}>Keep</button></form><TextButton onClick={()=>go('planner/inbox')}>{waiting.length?plural(waiting.length,'thing')+' to sort':'Inbox is clear'}</TextButton></>;
}
// One press for the things people note down most. A glass of water is saved straight away, and the rest open a short form.
export function QuickAdd() {
  const {profile,edit,open,quickWater}=useDesk();
  return <section className="window quick-add" aria-label="Quick add">{(profile?.quickActions||quickDefaults).filter(action=>quickChoices[action]).map(action=>{const Icon=kinds[action]?.[2]||Clock3;return <button type="button" key={action} onClick={()=>action==='water'?quickWater():['focus','photobooth'].includes(action)?open(action):edit(action)}><Icon size={18}/><span>{quickChoices[action]}</span></button>;})}<button type="button" className="quick-more" aria-label="More to add" title="More to add" onClick={()=>open('new')}><Plus size={18}/></button></section>;
}
function MoodWidget() {
  const {save,today,records,edit}=useDesk();
  const [mood,setMood]=useState(0);
  const latest=records.find(entry=>entry.kind==='checkin'&&entry.date===today);
  if(latest)return <><p>Mood {latest.rating} of 5 · Energy {latest.energy} of 5</p><TextButton onClick={()=>edit('checkin',latest)}>Add to it</TextButton></>;
  const faces=['Heavy','Low','Okay','Good','Bright'];
  return <><p className="muted">{mood?'And your energy?':'How is today feeling?'}</p><div className="mood-row">{(mood?['Empty','Low','Some','Good','Full']:faces).map((label,index)=><button key={label} className="button" onClick={async()=>{if(!mood){setMood(index+1);return;}await save({kind:'checkin',title:'Mood check-in',date:today,rating:mood,energy:index+1},true);}}>{!mood&&<MoodFace value={index+1} size={34} quiet/>}{label}</button>)}</div></>;
}
// One line for the day. It is the same line that waits in the evening corner of the agenda.
function ReflectionWidget() {
  const {today,clock}=useDesk(),[note,keep]=usePlanNote('Daily',today,day=>day===today),late=clock>='16:00',id=late?'evening':'intention';
  return <><Scribble key={today+id} label={late?'How it went':'Today is for'} rows={2} placeholder={late?'One line is plenty':'One line, if you like'} value={note?.data?.[id]||''} keep={text=>keep({[id]:text})}/><TextButton onClick={()=>go('planner/day')}>Open today’s page</TextButton></>;
}
function RandomMemory() {
  const {records,profile,edit}=useDesk(),kept=records.filter(entry=>['memory','photostrip'].includes(entry.kind)&&!entry.data?.private),[pick,setPick]=useState(()=>Math.random());
  if(profile?.resurfacing===false)return <Empty>Old memories stay in the Archive until you turn them back on in Settings.</Empty>;
  const entry=kept[Math.floor(pick*kept.length)];
  return entry?<><button className="polaroid home-polaroid" onClick={()=>edit(entry.kind,entry)}><Photo entry={entry}/><span>{entry.title}</span><small>{shortDate(entry.date)}</small></button>{kept.length>1&&<TextButton onClick={()=>setPick(Math.random())}>Another one</TextButton>}</>:<Empty>Memories you keep will turn up here by surprise.</Empty>;
}
function NewsWidget() {
  const [lines,setLines]=useState(null);
  useEffect(()=>{let active=true;api('gazette').then(edition=>{if(active)setLines(edition.sources.filter(source=>source.articles.length).slice(0,4).map(source=>source.articles[0]));}).catch(()=>{if(active)setLines([]);});return()=>{active=false;};},[]);
  if(!lines)return <p className="muted">Unfolding the paper…</p>;
  return <>{lines.map(article=><a className="headline" key={article.url} href={article.url} target="_blank" rel="noreferrer">{article.title}<small>{article.source}</small></a>)}{!lines.length&&<Empty>The headlines are unavailable right now.</Empty>}<TextButton onClick={()=>go('gazette')}>Open the Gazette</TextButton></>;
}
function PlanWidget() {
  const {records,today,clock,profile,open,saveSettings}=useDesk();
  const mode=profile?.dayMode?.date===today?profile.dayMode.mode:'standard';
  const plan=useMemo(()=>planDay(records,today,{today,clock,from:profile?.workHours?.from,to:profile?.workHours?.to,mode}),[records,today,clock.slice(0,4),mode]);
  return <><div className="widget-heading"><h3>{dayModes[mode][0]}</h3>{profile&&<select aria-label="Kind of day" value={mode} onChange={event=>saveSettings({dayMode:{date:today,mode:event.target.value}})}>{Object.entries(dayModes).map(([id,[label]])=><option key={id} value={id}>{label}</option>)}</select>}</div>
    {plan.existing.filter(block=>block.start+block.minutes>=0).slice(0,4).map(block=><p className="plan-line" key={block.entry.id}><small>{block.entry.time}</small>{block.entry.title}</p>)}
    {!!plan.proposals.length&&<p className="muted">There’s room for {plural(Math.min(3,plan.proposals.length),'more thing')}: {plan.proposals.slice(0,3).map(item=>item.task.title).join(', ')}.</p>}
    {!plan.existing.length&&!plan.proposals.length&&<Empty>The day is open.</Empty>}
    <TextButton onClick={()=>open('planDay')}>Plan my day</TextButton></>;
}

function Widget({id}) {
  const desk=useDesk();
  const {records,profile,progress,today,selected,setPicked,upcoming,edit,toggle,open,save,clock,focus,quickWater}=desk;
  const icon={today:ClipboardList,wellness:Droplets,future:FolderClosed,journal:FileText,calendar:CalendarDays,companion:Heart,habits:Check,inbox:Inbox,plan:Clock3,mood:Heart,reading:BookOpen,memory:Archive,jar:Archive,news:Newspaper,countdown:CalendarDays,quick:Plus,money:Wallet,goalsteps:Sparkles,quote:Quote,favorites:Star,grocery:ShoppingBasket,pinned:Pin,projects:FolderClosed,listening:Music,reflection:FileText,random:Archive}[id];
  const title={today:'today.txt',wellness:'wellness.log',future:'future.folder',journal:'journal.txt',calendar:'calendar.exe',companion:'companion.room',habits:'little_habits.txt',inbox:'inbox.tmp',plan:'plan_my_day.exe',mood:'mood.log',reading:'on_the_nightstand.txt',memory:'on_this_day.jpg',jar:'memory_jar.exe',news:'morning_edition.press',countdown:'looking_forward.dat',quick:'shortcuts.lnk',money:'this_month.xls',goalsteps:'next_steps.txt',quote:'kept_words.txt',favorites:'right_now.html',grocery:'groceries.txt',pinned:'pinboard.lnk',projects:'projects.folder',listening:'turntable.exe',reflection:'dear_today.txt',random:'found_in_a_drawer.jpg'}[id];
  const body=content=><Window title={title} icon={icon}><div className="window-body">{content}</div></Window>;
  if(id==='today'){
    const tasks=[...datedTasks(records,today,today),...records.filter(entry=>entry.kind==='task'&&!entry.date)].filter(entry=>entry.state!=='archived'&&entry.state!=='inbox'&&!entry.data?.outcome);
    const priorities=tasks.filter(entry=>entry.priority).slice(0,3);
    return <Window title={title} icon={icon}><div className="window-body today-panel"><div className="widget-heading"><h3>Today’s priorities</h3><button className="square" title="Add priority" aria-label="Add priority" onClick={()=>edit('task',null,{date:today,priority:true})}><Plus size={16}/></button></div>
      <div className="priority-list">{Array.from({length:3},(_,index)=>priorities[index]?<TaskRow key={priorities[index].id} entry={priorities[index]} edit={edit} toggle={toggle}/>:<button className="priority-placeholder" key={index} onClick={()=>edit('task',null,{date:today,priority:true})}><span className="checkbox" aria-hidden="true"/>{['Choose your first priority','Add a second priority','Add a third priority'][index]}</button>)}</div>
      {tasks.length>priorities.length&&<Fold label="To-do list" note={tasks.filter(entry=>entry.done).length+'/'+tasks.length+' done'}>{tasks.filter(entry=>!priorities.includes(entry)).slice(0,5).map(entry=><TaskRow key={entry.id} entry={entry} edit={edit} toggle={toggle}/>)}{tasks.length>priorities.length+5&&<TextButton onClick={()=>go('planner/tasks')}>View all</TextButton>}</Fold>}
      <div className="action-list"><TextButton icon={Plus} onClick={()=>edit('task',null,{date:today})}>Add a task</TextButton>{tasks.length>0&&<TextButton onClick={()=>open('getStarted')}>Help me get started</TextButton>}</div></div></Window>;
  }
  if(id==='wellness'){
    const glasses=records.filter(entry=>entry.kind==='water'&&entry.date===today).reduce((sum,entry)=>sum+entry.amount,0);
    const target=profile?.waterTarget||8;
    const sleep=records.find(entry=>entry.kind==='sleep'&&entry.date===today&&!entry.data?.nap);
    return body(<><div className="widget-heading"><h3>Water</h3><span className="stat-label">{waterText(glasses,profile)} / {waterText(target,profile)}</span></div><div className="water-drops" aria-hidden="true">{Array.from({length:Math.min(target,10)},(_,index)=><Droplets key={index} size={19} className={index<Math.ceil(glasses*Math.min(target,10)/target)?'filled':''}/>)}</div><TextButton icon={Plus} onClick={quickWater}>Log a glass</TextButton><div className="sleep-row"><Moon size={16}/><span>{sleep?`${sleep.amount} h sleep`:'Sleep'}</span><TextButton onClick={()=>edit('sleep',sleep)}> {sleep?'Edit':'Log sleep'}</TextButton></div></>);
  }
  if(id==='future'){
    const goal=records.find(entry=>entry.kind==='goal'&&entry.goalPeriod==='five-year'&&!entry.done)||records.find(entry=>entry.kind==='goal'&&!entry.done);
    return body(<div className="future-widget"><span className="future-emblem"><Star size={20}/></span><h3>{goal?.title||'My five-year plan'}</h3>{goal&&progress(goal.id).total?<progress aria-label={'Completed '+progress(goal.id).unit} value={progress(goal.id).done} max={progress(goal.id).total}/>:<p>{profile?.ambition||'What would you love to be working toward?'}</p>}<TextButton onClick={()=>go('future')}>Open Future</TextButton></div>);
  }
  if(id==='journal'){
    const journal=records.find(entry=>entry.kind==='journal'&&entry.data?.format!=='Private letter');
    return body(<><div className="widget-heading"><h3>{journal?.title||'A moment to reflect'}</h3><TextButton icon={Plus} onClick={()=>edit('journal')}>New entry</TextButton></div>{journal?<p className="journal-preview">{journal.notes}</p>:<p className="muted">What do you want to remember about today?</p>}</>);
  }
  if(id==='calendar'){
    const onDay=calendarEntries(records,selected,selected);
    const showsUpcoming=selected===today&&!onDay.length;
    const list=showsUpcoming?upcoming:onDay;
    return <Window title={title} icon={icon}><Calendar {...{today,selected,records}} onSelect={setPicked}/><div className="agenda"><div className="widget-heading"><h3>{showsUpcoming?'Coming up':fullDate(localDate(selected),undefined,{day:'numeric',month:'long'})}</h3><button className="square" aria-label="Add event" onClick={()=>edit('event',null,{date:selected})}><Plus size={15}/></button></div>{list.slice(0,3).map(entry=><button className="agenda-event" key={entry.id+entry.occurrence} onClick={()=>edit('event',entry)}><span>{entry.title}</span><small>{entry.occurrence===today?(entry.time||'All day'):entry.occurrence+(entry.time?' · '+entry.time:'')}</small></button>)}{!list.length&&<Empty>No events scheduled.</Empty>}</div></Window>;
  }
  if(id==='companion'){
    const mood=roomMood(profile,clock,focus);
    return <Window title={title} icon={icon}><button className="room-button" onClick={()=>open('companion')} aria-label="Open companion room"><Room profile={profile} mood={mood}/></button><div className="room-caption"><strong>{profile?.mascot||'Mochi'}</strong><span>{moods[mood]}.</span></div></Window>;
  }
  if(id==='habits'){
    const all=records.filter(entry=>entry.kind==='habit'&&entry.state!=='archived');
    const habits=all.filter(entry=>habitPlanned(entry,today)).slice(0,6);
    return body(<>{habits.map(entry=><HabitRow key={entry.id} entry={entry} day={today}/>)}{!habits.length&&<Empty>{all.length?'Nothing planned today. Enjoy the space.':'Pick one habit to make time for.'}</Empty>}<TextButton icon={Plus} onClick={()=>edit('habit')}>Add a habit</TextButton></>);
  }
  if(id==='inbox')return body(<QuickInbox/>);
  if(id==='plan')return body(<PlanWidget/>);
  if(id==='mood')return body(<MoodWidget/>);
  if(id==='news')return body(<NewsWidget/>);
  if(id==='reflection')return body(<ReflectionWidget/>);
  if(id==='random')return body(<RandomMemory/>);
  if(id==='projects'){
    const list=records.filter(entry=>entry.kind==='project'&&!entry.done&&entry.state!=='archived').slice(0,4);
    return body(<><div className="little-folders">{list.map(project=>{const tasks=records.filter(entry=>entry.kind==='task'&&entry.project===project.id&&entry.state!=='archived'),next=tasks.find(entry=>!entry.done);return <button key={project.id} onClick={()=>go('planner/projects')}><strong>{project.title}</strong><small>{next?'Next: '+next.title:tasks.length?'Every task is done':'No tasks yet'}</small>{!!tasks.length&&<progress aria-label={project.title+' progress'} value={tasks.filter(entry=>entry.done).length} max={tasks.length}/>}</button>;})}</div>{!list.length&&<Empty>A project gets its own folder here.</Empty>}</>);
  }
  if(id==='listening'){
    const albums=records.filter(entry=>entry.kind==='album'),heard=entry=>entry.data?.listens?.at(-1)?.when||'',last=[...albums].sort((a,b)=>heard(b).localeCompare(heard(a))||(b.updated||'').localeCompare(a.updated||''))[0];
    return body(last?<div className="turntable-line"><Photo entry={last}/>{!last.assets?.length&&<Pixel name="cassette" size={62}/>}<span><strong>{last.title}</strong><small>{[last.creator,heard(last)&&'last played '+shortDate(heard(last))].filter(Boolean).join(' · ')}</small><TextButton onClick={()=>go('library/music')}>Put it on</TextButton></span></div>:<><Empty>No records on the shelf yet.</Empty><TextButton onClick={()=>go('library/music')}>Open the record room</TextButton></>);
  }
  if(id==='jar')return body(<MemoryJar small/>);
  if(id==='reading'){
    const books=records.filter(entry=>entry.kind==='book'&&entry.state==='Reading').slice(0,3);
    return body(<>{books.map(book=><button className="reading-line" key={book.id} onClick={()=>edit('book',book)}><Photo entry={book}/><span><strong>{book.title}</strong><small>{book.creator}</small>{!!book.data?.pages&&<progress aria-label={'Progress in '+book.title} value={book.data.page||0} max={book.data.pages}/>}</span></button>)}{!books.length&&<Empty>No book on the go.</Empty>}<TextButton onClick={()=>go('library/books')}>Open the bookshelf</TextButton></>);
  }
  if(id==='memory'){
    const found=profile?.resurfacing===false?[]:onThisDay(records,today);
    return body(found.length?found.slice(0,2).map(entry=><button className="reading-line" key={entry.id} onClick={()=>edit(entry.kind,entry)}><Photo entry={entry}/><span><strong>{entry.title}</strong><small>{plural(Number(today.slice(0,4))-Number(entry.date.slice(0,4)),'year')} ago</small></span></button>):<><Empty>Nothing saved from this day in other years yet.</Empty><TextButton icon={Plus} onClick={()=>edit('memory')}>Save something from today</TextButton></>);
  }
  if(id==='countdown'){
    const dates=[...occasions(records,today,120).map(item=>({...item})),...records.filter(entry=>entry.kind==='event'&&entry.data?.countdown&&entry.date>=today||entry.kind==='trip'&&!entry.done&&entry.date>=today).map(entry=>({entry,title:entry.title,date:entry.date}))].sort((a,b)=>a.date.localeCompare(b.date)).slice(0,4);
    return body(<>{dates.map(item=><button className="agenda-event" key={item.entry.id+item.date} onClick={()=>edit(item.entry.kind,item.entry)}><span>{item.title}</span><small>{item.date===today?'Today':plural(daysBetween(today,item.date),'day')}</small></button>)}{!dates.length&&<Empty>Add a trip, a birthday or an event to look forward to.</Empty>}</>);
  }
  if(id==='quick')return <QuickAdd/>;
  if(id==='money'){
    const currency=profile?.currency||'EUR';
    const month=monthSummary(records,today.slice(0,7),currency);
    return body(<>{month.rows.length?<dl className="mini-ledger"><dt>In</dt><dd>{money(month.income/100,currency)}</dd><dt>Out</dt><dd>{money(month.expenses/100,currency)}</dd></dl>:<Empty>No transactions this month.</Empty>}<TextButton onClick={()=>go('budget')}>Open Budget</TextButton></>);
  }
  if(id==='goalsteps'){
    const steps=stepsTowardGoals(records,today).slice(0,4);
    return body(<>{steps.map(step=><div className="step-line" key={step.goal.id}><small>{step.goal.title}</small><button className="card-title" onClick={()=>step.task?edit('task',step.task):step.title?edit('task',null,{title:step.title,parent:(step.under||step.goal).id,date:today}):edit('goal',step.goal)}>{step.title||step.reason}</button></div>)}{!steps.length&&<><Empty>Goals you add will show their next small step here.</Empty><TextButton icon={Plus} onClick={()=>edit('goal')}>Add a goal</TextButton></>}</>);
  }
  if(id==='quote'){
    const kept=records.filter(entry=>['passage','affirmation'].includes(entry.kind));
    const chosen=kept[Number(today.replaceAll('-',''))%Math.max(1,kept.length)];
    return body(chosen?<button className="quote-button" onClick={()=>edit(chosen.kind,chosen)}><blockquote>{(chosen.kind==='passage'&&chosen.notes||chosen.title).slice(0,280)}</blockquote></button>:<><Empty>Passages and intentions you keep will take turns here.</Empty><TextButton icon={Plus} onClick={()=>edit('passage')}>Keep a passage</TextButton></>);
  }
  if(id==='pinned'){
    const pinned=records.filter(entry=>entry.pinned&&!entry.done&&entry.state!=='archived').slice(0,8);
    return body(<>{pinned.map(entry=>{const Icon=kinds[entry.kind][2];return <button className="agenda-event" key={entry.id} onClick={()=>edit(entry.kind,entry)}><span><Icon size={14}/> {entry.title}</span><small>{kinds[entry.kind][0]}</small></button>;})}{!pinned.length&&<Empty>Pin any record from its “Files, tags and connections” section to keep it here.</Empty>}</>);
  }
  if(id==='favorites'){
    const current=records.filter(entry=>entry.kind==='favorite'&&!entry.data?.until).slice(0,8);
    return body(<><div className="favorite-strip">{current.map(entry=><button key={entry.id} onClick={()=>edit('favorite',entry)}><Photo entry={entry}/><small>{entry.data?.topic||'Favorite'}</small><strong>{entry.title}</strong></button>)}</div>{!current.length&&<Empty>What are you loving lately?</Empty>}<TextButton onClick={()=>go('library/favorites')}>My favorites right now</TextButton></>);
  }
  const items=records.filter(entry=>entry.kind==='grocery'&&!entry.done);
  return body(<>{items.slice(0,8).map(entry=><TaskRow key={entry.id} entry={entry} edit={edit} toggle={next=>save(next,true)}/>)}{!items.length&&<Empty>The list is empty.</Empty>}<TextButton onClick={()=>go('wellness/meals')}>Open meals and groceries</TextButton></>);
}

const flat={envelope:'journal',lamp:'clock',camera:'camera',cassette:'cassette',ticket:'ticket',jar:'jar',star:'star',house:'heart'};
const shortcuts=[['envelope','Journal','journal/entries'],['lamp','Focus room','planner/focus'],['camera','Photobooth','!photobooth'],['cassette','Records','library/music'],['ticket','Cinema','library/screen'],['jar','Memory jar','archive/jar'],['star','Vision board','future/board'],['house','My page','library/favorites']];
export function Dashboard() {
  const {profile,saveSettings,open}=useDesk(),{mode,look}=useLayout(),phone=usePhone();
  const [arranging,setArranging]=useState(false);
  const [dragged,setDragged]=useState('');
  const [view,setView]=useState(()=>{try{return localStorage.getItem('everforward-home')||'';}catch{return '';}});
  const show=id=>{setView(id);setArranging(false);try{localStorage.setItem('everforward-home',id);}catch{/* Storage may be turned off. */}};
  const lens=mode==='focus'?['Focus',['today'],{}]:views[view];
  const ids=lens?.[1]||profile?.desktopWidgets||calmDesktop;
  const sizes=lens?lens[2]:profile?.widgetSizes||{};
  const main=ids.filter(id=>!isSide(id,sizes)),side=ids.filter(id=>isSide(id,sizes));
  const reorder=(id,before)=>{if(id===before)return;const next=ids.filter(item=>item!==id);next.splice(next.indexOf(before),0,id);saveSettings({desktopWidgets:next});};
  const shift=(id,step)=>{const column=main.includes(id)?main:side,other=column[column.indexOf(id)+step];if(!other)return;const next=[...ids],a=next.indexOf(id),b=next.indexOf(other);[next[a],next[b]]=[next[b],next[a]];saveSettings({desktopWidgets:next});};
  const place=id=><div key={id} data-widget={id} className={'widget'+(isWide(id,sizes)?' wide':'')+(arranging?' arranging':'')} draggable={arranging||undefined} onDragStart={event=>{setDragged(id);event.dataTransfer.effectAllowed='move';event.dataTransfer.setData('text/plain',id);}} onDragOver={arranging?event=>event.preventDefault():undefined} onDrop={arranging?event=>{event.preventDefault();if(dragged)reorder(dragged,id);setDragged('');}:undefined}>
    {arranging&&<div className="arrange-bar"><strong>{widgetNames[id]}</strong><button className="square" aria-label={'Move '+widgetNames[id]+' earlier'} onClick={()=>shift(id,-1)}><ArrowUp size={13}/></button><button className="square" aria-label={'Move '+widgetNames[id]+' later'} onClick={()=>shift(id,1)}><ArrowDown size={13}/></button><button className="button" onClick={()=>saveSettings({widgetSizes:{...sizes,[id]:isWide(id,sizes)?'small':'wide'}})}>{isWide(id,sizes)?'Make small':'Make wide'}</button><button className="square" aria-label={'Hide '+widgetNames[id]} onClick={()=>saveSettings({desktopWidgets:ids.filter(item=>item!==id)})}><EyeOff size={13}/></button></div>}
    <Widget id={id}/></div>;
  const layouts=[...profile?.layouts||[],...starterLayouts.filter(item=>!profile?.layouts?.some(saved=>saved.name===item.name))];
  // On a wide screen the icons stand in the meadow, under the windows on the left.
  const lawn=look!=='os'&&!phone&&Boolean(side.length);
  const icons=<nav className="desktop-icons" aria-label="Desktop shortcuts">{shortcuts.map(([name,label,path])=><button type="button" key={name} onClick={()=>path[0]==='!'?open(path.slice(1)):go(path)}>{look==='os'?<PixelIcon name={flat[name]} size={48}/>:<Pixel name={name} size={34}/>}<span>{label}</span></button>)}</nav>;
  if(mode==='focus')return <div className="desktop-grid single">{place('today')}</div>;
  return <>
    <div className="desktop-tools"><Drop className="desktop-menu" name="Choose a desktop" icon={LayoutDashboard} label={lens?.[0]||'My desktop'}><span className="sheet-title">Desktops</span><span className="view-keys" role="group" aria-label="View of the desktop">{[['','My desktop'],...Object.entries(views).map(([id,[label]])=>[id,label])].map(([id,label])=><button type="button" key={id} aria-pressed={view===id} onClick={()=>show(id)}>{label}</button>)}</span>
      {profile&&!lens&&<><label className="inline">Desktop<select aria-label="Switch desktop" value="" onChange={event=>{const next=layouts.find(item=>item.name===event.target.value);if(next)saveSettings({desktopWidgets:next.widgets,widgetSizes:next.sizes||{}});}}><option value="">Switch to…</option>{layouts.map(layout=><option key={layout.name}>{layout.name}</option>)}</select></label>
      <button type="button" onClick={()=>setArranging(true)}>Arrange or add widgets</button></>}</Drop>
      {arranging&&<><label className="compact">Add<select value="" onChange={event=>event.target.value&&saveSettings({desktopWidgets:[...ids,event.target.value]})}><option value="">Choose a widget</option>{Object.entries(widgetNames).filter(([id])=>!ids.includes(id)).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><button className="button" onClick={()=>open('settings',{start:'desktop'})}>More options</button><button className="primary" onClick={()=>setArranging(false)}>Done</button></>}</div>
    <div className={'desktop-grid'+(side.length?'':' single')}><div className="desktop-work">{main.map(place)}{lawn&&icons}</div>{!!side.length&&<div className="desktop-side">{side.map(place)}</div>}</div>
    {!lawn&&icons}
  </>;
}
