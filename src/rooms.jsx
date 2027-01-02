import React,{ useEffect,useState } from 'react';
import { DeskFirst } from './today';
import { datedTasks,fileUrl,fullDate,localDate,plural,shortDate } from './model';
import { useDesk } from './desk';
import { addDays,daysBetween,daysIn,monthEnd,weekday } from './dates';
import { cents,keptInJar,letterState,choreDue,habitMet,isOpen,jarTotal,monthSummary,occasions,unsorted,upcomingBills } from './engine';
import { NoteJar,SavingsVessel,WaterGlass } from './vessels';
import { Scene,Stage,WallClock,at,pause,placeOf,useArt } from './scene';
import { choicesOf,hoursText,waterOn } from './wellbeing';
import { land } from './world';
import { useAmounts } from './moneykit';

const of=(records,...kinds)=>records.filter(entry=>kinds.includes(entry.kind));
const photosOf=entries=>entries.flatMap(entry=>entry.assets?.length?[entry.assets[0]]:entry.asset&&['vision','photostrip'].includes(entry.kind)?[entry.asset]:[]);
const newest=entries=>[...entries].sort((a,b)=>(b.date||b.created||'').localeCompare(a.date||a.created||''));
function WallCalendar({room='planner',place='calendar',top=.24,marks,today}) {
  const [x,y,w,h]=placeOf(room,place),first=today.slice(0,7)+'-01',days=[...daysIn(first,monthEnd(first))],offset=weekday(first);
  return <span className="wall-calendar" style={{...at(x,y,w,h),gridTemplateRows:top*100+'% 1fr'}} aria-hidden="true"><b>{fullDate(localDate(today),undefined,{month:'long'})}</b><span>{Array.from({length:offset},(_,index)=><i key={index}/>)}{days.map(day=><i key={day} className={(day===today?'today ':'')+(marks?.(day)||'')}>{Number(day.slice(8))}</i>)}</span></span>;
}
const colors=['#f2dfb2','#cfe0ea','#eccfcb','#d5dcc6'];
export function PinnedNotes({area,items,columns,tall=30}) {
  const [x,y,w,h]=area,wide=w/columns;
  return items.map((item,index)=>{const left=x+4+(index%columns)*wide,top=y+5+Math.floor(index/columns)*(tall+4);return top+tall>y+h+2?null:<span className={'pinned-note'+(item.photo?' photo':'')} aria-hidden="true" key={item.id} style={{...at(left,top,wide-7,tall),background:item.photo?undefined:colors[index%4],transform:`rotate(${[-2,1.4,-1,2.2][index%4]}deg)`}}>{item.photo?<img src={fileUrl(item.photo)} alt="" loading="lazy"/>:item.text}</span>;});
}
const go=hash=>{location.hash=hash;};

export function PlannerRoom({go:tab}) {
  const art=useArt('planner');
  const {records,today,clock,upcoming,open}=useDesk();
  const tasks=datedTasks(records,addDays(today,-60),today).filter(entry=>!entry.done&&entry.state!=='archived'&&(entry.occurrence||entry.date)<=today&&(!entry.recurrence||(entry.occurrence||entry.date)===today));
  const events=upcoming.filter(entry=>entry.occurrence===today),inbox=records.filter(unsorted),projects=of(records,'project').filter(entry=>!entry.done);
  const busy=new Set(upcoming.map(entry=>entry.occurrence));
  return <Scene room="planner" label="Planner room" below={<DeskFirst/>} spots={[
    {place:'planner',name:'Today',detail:events.length||tasks.length?'The notebook: '+plural(events.length,'appointment')+', '+plural(tasks.length,'task'):'The notebook. The day is open',act:()=>tab('today')},{place:'calendar',name:'Calendar',detail:'The whole month',act:()=>tab('month')},
    {place:'board',name:'Tasks',detail:tasks.length?plural(tasks.length,'note')+' pinned for today':'Nothing pinned for today',act:()=>tab('tasks')},{place:'clock',name:'Focus',detail:'It’s '+clock,act:()=>tab('focus')},{place:'folders',name:'Projects',detail:plural(projects.length,'open folder'),act:()=>tab('projects')},
    {place:'notebooks',name:'Review',detail:'The diaries: looking back and routines',act:()=>tab('reviews')},{place:'inbox',name:'Inbox',detail:plural(inbox.length,'loose thought'),act:()=>tab('inbox')},{place:'computer',name:'Help me plan my day',tag:'Plan my day',detail:'One step at a time',act:()=>open('planDay')}]}>
    <PinnedNotes area={placeOf(art,'board')} columns={art==='planner'?3:2} tall={art==='planner'?34:28} items={tasks.slice(0,6).map(entry=>({id:entry.id,text:entry.title}))}/><WallCalendar room={art} today={today} marks={day=>busy.has(day)?'busy':''}/><WallClock room={art} place="clock" clock={clock}/></Scene>;
}
export function FutureRoom({go:tab}) {
  const {records,today,edit}=useDesk();
  const year=Number(today.slice(0,4)),goals=of(records,'goal'),yearOf=entry=>entry.year||Number(entry.date?.slice(0,4))||0;
  const visions=newest(of(records,'vision')),words=of(records,'affirmation'),letters=of(records,'letter');
  const pinned=[...visions.map(entry=>({id:entry.id,photo:photosOf([entry])[0],text:entry.title})),...words.map(entry=>({id:entry.id,text:entry.title}))].slice(0,10);
  return <Scene room="future" label="Future room" spots={[
    {place:'board',name:'Vision board',detail:pinned.length?plural(visions.length,'picture')+', '+plural(words.length,'note'):'Pin the first picture',act:()=>tab('board')},...[0,1,2,3,4].map(step=>{const mine=goals.filter(entry=>yearOf(entry)===year+step);return {id:'y'+step,place:'folder'+(step+1),name:String(year+step),detail:plural(mine.length,'goal')+(mine.some(entry=>entry.done)?', '+mine.filter(entry=>entry.done).length+' reached':''),act:()=>go('future/roadmap')};}),
    {place:'desk',name:'Goal tree',detail:plural(goals.filter(isOpen).length,'open goal'),act:()=>tab('hierarchy')},{place:'career',name:'Career desk',detail:plural(of(records,'careerRole','careerItem','skill').length,'entry','entries'),act:()=>tab('career')},{place:'letters',name:'Letters to the future',detail:plural(letters.length,'letter'),act:()=>go('journal/letters')},{place:'drawers',name:'Intentions and evidence',detail:plural(of(records,'intention','evidence').length,'entry','entries'),act:()=>tab('intentions')},{place:'picture',name:'Collages',detail:plural(of(records,'collage').filter(entry=>entry.data?.surface==='vision').length,'page'),act:()=>tab('collages')},{place:'window',name:'A new goal',detail:'What would you like to grow?',act:()=>edit('goal',null,{year})}]}>
    <PinnedNotes area={placeOf('future','board')} columns={5} tall={38} items={pinned}/>{[0,1,2,3,4].map(step=>{const [x,y,w]=placeOf('future','folder'+(step+1));return <span className="folder-tag" key={step} aria-hidden="true" style={at(x+12,y+17,w-24,11)}>{year+step}</span>;})}</Scene>;
}
// Every setting of the lamp on the desk, in the order it turns through them.
const lamp=['','morning','golden','evening','night','painted'],lampNames={'':'follows the day',morning:'morning light',golden:'golden hour',evening:'evening light',night:'night light',painted:'as painted'};
/* The cover opens first, and then the real journal is there. */
function Diary({done}) {
  const {profile}=useDesk(),[step,setStep]=useState('shut');
  useEffect(()=>{let live=true;(async()=>{await pause(260,profile);if(!live)return;setStep('open');await pause(620,profile);if(live)done();})();return()=>{live=false;};},[]);
  return <div className="stage book-stage opening-diary" role="status"><div className="open-book diary" data-step={step}><img className="open-book-art" src="/rooms/book.png" alt=""/><div className="book-front" aria-hidden="true"><img src="/rooms/diary.png" alt=""/></div></div><span className="visually-hidden">Opening your journal</span></div>;
}
export function JournalRoom({go:tab}) {
  const art=useArt('journal'),[px,py]=placeOf(art,'photos');
  const {records,today,profile,saveSettings,say,edit}=useDesk(),[opening,setOpening]=useState(false);
  const pages=newest(of(records,'journal').filter(entry=>!entry.data?.archived)),letters=of(records,'letter'),ready=letters.filter(entry=>letterState(entry,today)==='ready'),drafts=letters.filter(entry=>letterState(entry,today)==='draft'),photos=photosOf(pages).slice(0,3);
  const light=profile?.rooms?.journal?.light||'',next=lamp[(lamp.indexOf(light)+1)%lamp.length],turn=()=>{if(!profile){edit('journal');return;}saveSettings({rooms:{...profile.rooms,journal:{items:[],...profile.rooms?.journal,light:next}}});say('The lamp: '+lampNames[next]+'.');};
  return <Scene room="journal" label="Journal room" stage={opening&&<Diary done={()=>tab('entries')}/>} spots={[
    {place:'diary',name:'Open my journal',tag:'My journal',detail:pages[0]?.date===today?'You’ve written today':pages.length?'Last page from '+shortDate(pages[0].date||pages[0].created.slice(0,10)):'The first page is yours',act:()=>setOpening(true)},{place:'pen',name:'Start writing',tag:'Write',detail:'A fresh page for today',act:()=>{location.hash='journal/entries/new';}},{place:'shelf',name:'Earlier pages',detail:plural(pages.length,'entry','entries'),act:()=>{location.hash='journal/entries'+(pages[0]?'/'+pages[0].id:'');}},{place:'photos',name:'Memories',detail:'Photographs and the days they belong to',act:()=>{location.hash='archive/memories';}},{place:'letters',name:'Letters',detail:ready.length?plural(ready.length,'letter')+' ready to open':drafts.length?plural(drafts.length,'letter')+' still being written':plural(letters.length,'letter'),act:()=>tab('letters')},{place:'chair',name:'Sit and reflect',tag:'Reflect',detail:'One question, or none',act:()=>tab('reflections')},{place:'drawers',name:'Earlier reflections',tag:'Reflections',detail:plural(of(records,'reflection').length,'reflection')+' kept',act:()=>tab('reflections')},{place:'boxes',name:'Time capsules',tag:'Capsules',detail:plural(letters.filter(entry=>entry.data.type==='Annual time capsule').length,'capsule'),act:()=>tab('letters')},{place:'window',name:'Calendar & Pixels',tag:'Calendar',detail:'Your days and your moods',act:()=>tab('calendar')},{place:'candle',name:'Intentions',detail:plural(of(records,'intention','affirmation').length,'note'),act:()=>tab('intentions')},{place:'lamp',name:'Turn the lamp',tag:'Lamp',detail:'Now: '+lampNames[light]+'. Next: '+lampNames[next],act:turn}]}>
    {photos.map((id,index)=><img key={id} className="hung-photo" src={fileUrl(id)} alt="" loading="lazy" style={at(px+6+index*24,py+(art==='journal'?[13,17,12]:[8,16,6])[index],12,12)}/>)}</Scene>;
}
export function WellnessRoom({go:tab}) {
  const art=useArt('wellness'),[gx,gy]=placeOf(art,'glass');
  const {records,today,clock,profile}=useDesk();
  const water=waterOn(records,today,profile),habits=of(records,'habit').filter(entry=>entry.state!=='archived'),logs=of(records,'habitLog');
  const names=new Map(habits.map(entry=>[entry.id,entry])),met=day=>logs.filter(entry=>entry.date===day&&names.has(entry.parent)&&habitMet(names.get(entry.parent),entry)).length;
  const month=today.slice(0,7),kept=new Map([...daysIn(month+'-01',today)].map(day=>[day,met(day)]));
  const sleep=newest(of(records,'sleep').filter(entry=>!entry.data?.nap))[0],check=of(records,'checkin').find(entry=>entry.date===today),moves=of(records,'workout').filter(entry=>entry.date===today),meals=of(records,'meal').filter(entry=>entry.date===today),playing=of(records,'challenge').filter(entry=>!entry.done&&entry.state!=='Archived').length;
  // Everything in the picture opens the page it stands for. A page that was hidden has nothing in the room either.
  return <Scene room="wellness" label="Wellness room" spots={[
    {place:'glass',name:'Water',detail:water.text+(water.goal?' of '+water.goalText:'')+' today',act:()=>tab('water')},{place:'habits',name:'Habits',detail:habits.length?met(today)+' of '+habits.length+' today':'Choose a first habit',act:()=>tab('habits')},{place:'bed',name:'Sleep diary',tag:'Sleep',detail:sleep?hoursText(sleep.amount)+' on '+shortDate(sleep.date):'No nights logged',act:()=>tab('sleep')},{place:'notebook',name:'Mood notebook',tag:'Mood',detail:check?'Mood '+check.rating+' of 5 today':'No check-in today',act:()=>tab('mood')},
    {place:'mat',name:'Movement',detail:moves.length?moves.map(entry=>entry.title).slice(0,2).join(', '):'Nothing planned today',act:()=>tab('movement')},{place:'meals',name:'Meals and recipes',tag:'Meals',detail:meals.length?plural(meals.length,'meal')+' today':plural(of(records,'recipe').length,'recipe'),act:()=>tab('meals')},{place:'lamp',name:'Calm Corner',tag:'Calm',detail:'A seat by the window',act:()=>tab('calm')},{place:'plant',name:'Challenges',detail:playing?playing+' in play':'Grow at your own pace',act:()=>tab('challenges')},{place:'cabinet',name:'All trackers',tag:'Trackers',detail:plural(of(records,'collection').filter(entry=>entry.state!=='archived').length,'tracker')+' of your own',act:()=>tab('all')},
    ...(choicesOf(profile).hidePeriod?[]:[{place:'window',name:'Period',detail:'A calendar only you see',act:()=>tab('cycle')}]),{place:'basket',name:'Health notebook',tag:'Health',detail:'Private notes',act:()=>tab('body')},{place:'mirror',name:'Insights',detail:'What your own records show',act:()=>tab('insights')}]}>
    <WaterGlass filled={water.share} unit="calc(var(--u)*.44)" at={{position:'absolute',left:`calc(var(--u)*${gx})`,top:`calc(var(--u)*${gy+1})`}}/><WallClock room={art} place="clock" clock={clock||'12:00'}/><WallCalendar room={art} place="habits" top={.2} today={today} marks={day=>{const count=kept.get(day);return count?count>=habits.length?'full':'some':'';}}/></Scene>;
}
// Everything in the counting house opens the page it stands for. The jars hold what has really been put in them.
export function BudgetRoom() {
  const {records,today,profile,edit}=useDesk(),{cash,veiled}=useAmounts();
  const main=profile?.currency||'EUR',month=monthSummary(records,today.slice(0,7),main),bills=upcomingBills(records,today,14).filter(item=>!item.recorded),jars=of(records,'saving').filter(entry=>!entry.done).slice(0,4),go=path=>{location.hash='budget/'+path;},full=jar=>jar.target?jarTotal(jar,records)/cents(jar.target):0;
  return <Scene room="budget" label="Budget room" spots={[
    !jars.length&&{place:'jars',name:'Savings shelf',tag:'Savings',detail:'Start a jar for something you want',act:()=>edit('saving',null,{currency:main})},
    {place:'ledger',name:'Ledger',tag:'Transactions',detail:month.rows.length?plural(month.rows.length,'line')+' this month':'No transactions this month',act:()=>go('transactions')},{place:'receipts',name:'Add a transaction',tag:'Add',detail:'Something in or out',act:()=>edit('transaction',null,{date:today,currency:main})},{place:'envelopes',name:'Bills and subscriptions',tag:'Bills',detail:bills.length?plural(bills.length,'payment')+' in two weeks':'Nothing due in two weeks',act:()=>go('bills')},{place:'calculator',name:'Budget calculator',tag:'Calculator',detail:'Try a month before you plan it',act:()=>go('month/calculator')},{place:'coins',name:'Savings',detail:plural(of(records,'saving').length,'jar')+', '+plural(of(records,'wish').length,'wish','wishes'),act:()=>go('savings')},{place:'chart',name:'Reports',detail:'Months and years, added up',act:()=>go('year')},{place:'safe',name:'Accounts',detail:plural(of(records,'account').length,'account'),act:()=>go('accounts')},{place:'drawers',name:'Financial records',tag:'Records',detail:'Receipts, statements and files',act:()=>go('transactions/records')},{place:'books',name:'Financial notebook',tag:'Notebook',detail:'Thoughts about money, for you only',act:()=>go('year/reflections')},
    ...jars.map((jar,index)=>({id:jar.id,place:[128+index*59,26,54,59],name:jar.title,detail:[jar.target?Math.min(100,Math.floor(full(jar)*100))+'% full':'',veiled?'':cash(jarTotal(jar,records),jar.currency||main)+(jar.target?' of '+cash(cents(jar.target),jar.currency||main):'')].filter(Boolean).join(', '),act:()=>go('savings/main/'+jar.id)}))]}>
    {jars.map((jar,index)=>{const style=jar.data?.style,high=style==='Piggy bank'||style==='Suitcase'?100:style==='Little house'?110:120,wide=style&&style!=='Jam jar'?120:90,scale=wide===90?.48:.45;return <SavingsVessel key={jar.id} style={style} filled={full(jar)} unit={`calc(var(--u)*${scale})`} at={{position:'absolute',left:`calc(var(--u)*${128+index*59+(54-wide*scale)/2})`,top:`calc(var(--u)*${87-high*scale*.955})`}}/>;})}</Scene>;
}
export function ArchiveHall({go:tab}) {
  const {records,today,open}=useDesk();
  const kept=keptInJar(records,today),photos=photosOf(newest(of(records,'memory','photostrip'))).slice(0,5),strips=of(records,'photostrip'),trips=of(records,'trip');
  return <Scene room="archive" label="Archive room" spots={[
    {place:'jar',name:'Memory jar',detail:plural(kept.length,'memory','memories')+' inside',act:()=>tab('jar')},{place:'albums',name:'Photo albums',detail:plural(of(records,'memory').length,'memory','memories'),act:()=>tab('memories')},{place:'booth',name:'Photobooth',detail:strips.length?plural(strips.length,'strip')+' so far':'Four photos and a strip',act:()=>open('photobooth')},{place:'suitcase',name:'Travel room',detail:plural(trips.length,'trip'),act:()=>tab('trips')},{place:'boxes',name:'Scrapbook',detail:plural(of(records,'collage').filter(entry=>entry.data?.surface==='scrapbook').length,'page'),act:()=>tab('scrapbook')},{place:'trunk',name:'Yearbook',detail:today.slice(0,4)+' and earlier',act:()=>tab('yearbook')},{place:'drawers',name:'Files',detail:plural(of(records,'attachment').length,'file'),act:()=>tab('files')},{place:'polaroids',name:'Photo strips',detail:plural(strips.length,'strip'),act:()=>tab('photobooth')}]}>
    <NoteJar count={kept.length} unit="calc(var(--u)*.42)" at={{position:'absolute',left:'calc(var(--u)*181)',top:'calc(var(--u)*102)'}}/>{photos.map((id,index)=><img key={id} className="hung-photo" src={fileUrl(id)} alt="" loading="lazy" style={at([97,117,137.5,158,178][index],[36,38.5,40,38,35][index],10.5,10)}/>)}</Scene>;
}
export function TravelRoom({onPick,back}) {
  const {records,today,edit}=useDesk();
  const trips=of(records,'trip'),been=entry=>entry.done||entry.date&&(entry.data?.ends||entry.date)<today,next=trips.filter(entry=>!been(entry)&&entry.date).sort((a,b)=>a.date.localeCompare(b.date))[0],items=of(records,'tripItem'),photos=photosOf(trips).slice(0,3),visited=trips.filter(been);
  const type=name=>items.filter(entry=>entry.data?.type===name).length,placed=trips.filter(entry=>Number.isFinite(entry.data?.lat)&&Number.isFinite(entry.data?.lon));
  const open=()=>next?onPick(next.id):edit('trip',null,{state:'Planning'});
  return <Scene room="travel" label="Travel room" below={back} spots={[
    {place:'map',name:'World map',detail:placed.length?plural(placed.length,'place')+' pinned':'Trips you place appear here',act:()=>onPick('')},{place:'itinerary',name:'Next trip',detail:next?next.title+(next.date>today?' in '+plural(daysBetween(today,next.date),'day'):', happening now'):'Nothing planned yet',act:open},{place:'suitcase',name:'Packing and plans',detail:plural(type('Packing'),'thing')+' to pack',act:open},{place:'postcards',name:'Been there',detail:plural(visited.length,'trip'),act:()=>visited[0]?onPick(visited[0].id):edit('trip',null,{done:true})},{place:'passport',name:'Passport',detail:plural(new Set(visited.map(entry=>entry.data?.country?.trim().toLocaleLowerCase()).filter(Boolean)).size,'stamp'),act:()=>onPick('')},{place:'ticket',name:'Add a trip',detail:'With or without a date',act:()=>edit('trip',null,{date:'',state:'Planning'})},{place:'souvenirs',name:'Souvenirs',detail:plural(type('Souvenir'),'souvenir'),act:()=>edit('tripItem',null,{trip:next?.id||visited[0]?.id,data:{type:'Souvenir'}})}]}>
    <svg className="wall-map" aria-hidden="true" style={at(...placeOf('travel','map'))} viewBox="0 0 360 142" preserveAspectRatio="xMidYMid meet"><path d={land}/>{placed.map(entry=><circle key={entry.id} className={been(entry)?'visited':''} cx={entry.data.lon+180} cy={84-entry.data.lat} r="4"/>)}</svg>{photos.map((id,index)=><img key={id} className="hung-photo" src={fileUrl(id)} alt="" loading="lazy" style={at(...[[366,24,29,22],[406,23,23,30],[440,32,26,19]][index])}/>)}</Scene>;
}
export function StudyRoom({go:tab}) {
  const {records,today,clock,open,edit}=useDesk();
  const due=of(records,'assignment','exam').filter(entry=>!entry.done&&entry.date>=today).sort((a,b)=>a.date.localeCompare(b.date)),cards=of(records,'flashcard'),ready=cards.filter(entry=>(entry.data?.due||'')<=today),courses=of(records,'course'),done=courses.filter(entry=>entry.done);
  return <Scene room="study" label="Study room" spots={[
    {place:'board',name:'Chalkboard',detail:due.length?plural(due.length,'deadline')+' ahead':'No deadlines ahead',act:()=>tab('desk')},{place:'cards',name:'Flashcards',detail:cards.length?ready.length+' of '+cards.length+' ready to review':'Make a first card',act:()=>tab('cards')},{place:'subjects',name:'Subjects and skills',detail:plural(of(records,'subject').length,'subject'),act:()=>tab('subjects')},{place:'computer',name:'Courses',detail:plural(courses.filter(entry=>!entry.done).length,'course')+' in progress',act:()=>tab('desk')},{place:'folders',name:'Research and notes',detail:plural(of(records,'studyNote').length,'note'),act:()=>tab('notes')},{place:'clock',name:'Study session',detail:'Start a timer',act:()=>open('focus',{seed:{choice:'Study',minutes:25}})},{place:'certificate',name:'Finished courses',detail:plural(done.length,'course'),act:()=>tab('subjects')},{place:'notes',name:'New note',detail:'Lecture, reading or question',act:()=>edit('studyNote',null,{date:today})}]}>
    <span className="chalk" style={at(140,30,150,64)} aria-hidden="true"><b>{due.length?'Coming up':'Nothing due'}</b>{due.slice(0,4).map(entry=><span key={entry.id}>{entry.title}<i>{daysBetween(today,entry.date)===0?'today':plural(daysBetween(today,entry.date),'day')}</i></span>)}</span><WallClock room="study" place="clock" clock={clock}/></Scene>;
}
export function AdminRoom({go:tab}) {
  const {records,today}=useDesk();
  const soon=occasions(records,today,30),chores=of(records,'chore').filter(entry=>choreDue(entry,today)<=today),buying=of(records,'shopping').filter(entry=>!entry.done),papers=of(records,'document');
  return <Scene room="admin" label="Life admin room" spots={[
    {place:'calendar',name:'Important dates',detail:soon.length?soon[0].title+(soon.length>1?' and '+(soon.length-1)+' more':''):'Nothing in the next month',act:()=>tab('people')},{place:'phone',name:'People',detail:plural(of(records,'contact').length,'person','people'),act:()=>tab('people')},{place:'gifts',name:'Gift ideas',detail:plural(of(records,'gift').length,'idea'),act:()=>tab('people')},{place:'drawers',name:'Documents',detail:plural(papers.length,'document'),act:()=>tab('papers')},{place:'boxes',name:'Things I own',detail:plural(of(records,'belonging').length,'thing'),act:()=>tab('papers')},{place:'cleaning',name:'Home tasks',detail:chores.length?plural(chores.length,'task')+' due':'The house is content',act:()=>tab('home')},{place:'shopping',name:'Shopping basket',detail:plural(buying.length,'item'),act:()=>tab('home')},{place:'keys',name:'Decisions and ideas',detail:plural(of(records,'decision','idea').length,'note'),act:()=>tab('decisions')},{place:'shelf',name:'Bucket list',detail:plural(of(records,'bucket').length,'wish','wishes'),act:()=>tab('bucket')},{place:'books',name:'Bookmarks',detail:plural(of(records,'bookmark','resource').length,'link'),act:()=>tab('links')}]}><WallCalendar room="admin" place="calendar" today={today} top={.22} marks={day=>soon.some(item=>item.date===day)?'busy':''}/></Scene>;
}
export function IdentityRoom({go:tab}) {
  const {records,profile,open,edit}=useDesk();
  const notes=of(records,'identity'),quote=of(records,'passage','affirmation')[0],wheel=of(records,'lifeArea');
  return <Scene room="identity" label="My room" spots={[
    {place:'computer',name:'My private homepage',detail:'Favorites and obsessions, only for me',act:()=>go('library/favorites')},{place:'mirror',name:'Who am I lately?',detail:notes.length?plural(notes.length,'page')+' so far':'Write the first page',act:()=>tab('topics')},{place:'portrait',name:'About me',detail:profile?.name||'Your name and photo',act:()=>open('settings')},{place:'gallery',name:'How I’ve changed',detail:'A timeline of your own words',act:()=>tab('timeline')},{place:'chair',name:'Life Wheel',detail:wheel.length?plural(new Set(wheel.map(entry=>entry.category)).size,'area')+' rated':'Rate the parts of your life',act:()=>tab('wheel')},{place:'books',name:'Patterns',detail:'What your records suggest',act:()=>tab('insights')},{place:'box',name:'Add a page',detail:'Values, tastes, boundaries',act:()=>edit('identity')}]}>
    {profile?.avatar&&<img className="hung-photo" src={fileUrl(profile.avatar)} alt="" style={at(28,26,34,43)}/>}{quote&&<span className="framed-words" aria-hidden="true" style={at(110,37,37,25)}>{(quote.kind==='passage'&&quote.notes||quote.title).slice(0,60)}</span>}</Scene>;
}
export function GazetteRoom({go:tab,headline,edition,read}) {
  const {records}=useDesk();
  const saved=of(records,'article').filter(entry=>!entry.data?.readOn);
  return <Scene room="gazette" label="Breakfast table" spots={[
    {place:'paper',name:edition==='evening'?'Evening Edition':'Morning Edition',detail:headline||'Unfold today’s paper',act:()=>tab(edition)},{place:'radio',name:'Sources and topics',detail:'Choose who you hear from',act:()=>tab('sources')},{place:'basket',name:'Clippings',detail:plural(saved.length,'article')+' to read',act:()=>tab('saved')},{place:'stack',name:'Reading history',detail:plural(read,'story','stories')+' opened here',act:()=>tab('history')},{place:'breakfast',name:'All stories',detail:'Every headline, by topic',act:()=>tab('news')}]}>
    {headline&&<span className="front-page" style={at(186,163,118,8)} aria-hidden="true">{headline}</span>}</Scene>;
}
const jitter=(index,salt)=>((index*7919+salt*104729)%997)/997;
export function Observatory({days,period,show}) {
  // One star for each day with a record in it, so the sky shows presence and never a score.
  const stars=days.slice(-160).map((day,index)=>{const angle=jitter(index,3)*Math.PI*2,far=Math.sqrt(jitter(index,7))*.92;return {day,x:240+Math.cos(angle)*far*122,y:74+Math.sin(angle)*far*62};});
  return <Scene room="stats" label="Observatory" spots={[{place:'globe',name:'Looking back',detail:'A week, a month or a year, in your own words',act:()=>show('review')},{place:[112,8,256,120],name:plural(days.length,'star')+' in the sky',detail:'One for each day with something recorded, '+period.toLowerCase(),act:()=>show('numbers')},{place:'charts',name:'Charts',detail:'How things moved over time',act:()=>show('charts')},{place:'records',name:'Year beside year',detail:'The same dates, compared fairly',act:()=>show('years')},{place:'scrolls',name:'Breakdowns',detail:'Where time and money went',act:()=>show('lists')},{place:'telescope',name:'Where things stand',detail:'Open goals and skills',act:()=>show('goals')}]}>{stars.map(star=><i className="day-star" key={star.day} aria-hidden="true" style={at(star.x,star.y,2.4,2.4)}/>)}</Scene>;
}
