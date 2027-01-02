// Calculations over saved records. Everything here is a pure function of the records it receives,
// so the same rules run in the browser, on the server, and in tests. Nothing invents or estimates missing data.
import { addDays,addMonths,currentRegion,daysBetween,daysIn,eventOnDate,localDate,minutesOf,monthsBetween,nextRepeat,repeatsOn,shortDate,timeOf,weekday,weekStart } from './dates.js';

const byId=(records)=>new Map(records.map(entry=>[entry.id,entry]));
const of=(records,...kinds)=>records.filter(entry=>kinds.includes(entry.kind));
const sum=(items,pick)=>items.reduce((total,item)=>total+(pick(item)||0),0);
const mean=(values)=>values.length?sum(values,value=>value)/values.length:null;
const data=(entry)=>entry.data||{};
export const dayOf=(entry)=>entry.date||entry.created?.slice(0,10)||'';
export const isOpen=(entry)=>!entry.done&&entry.state!=='archived'&&!data(entry).outcome;

/* ---------- Permissions ---------- */
export const topics={
  goals:['Goals, career and skills',['goal','milestone','skill','careerRole','careerItem','affirmation','evidence','challenge']],
  tasks:['Tasks and projects',['task','taskLog','project','focus','planNote','idea']],
  schedule:['Calendar and reminders',['event','reminder','idealBlock','importantDate']],
  routines:['Habits and routines',['habit','habitLog']],
  learning:['Study space',['subject','course','assignment','exam','studyNote','flashcard']],
  library:['Library, hobbies and favorites',['book','readingSession','passage','movie','series','album','song','artist','concert','culture','favorite','hobby','hobbyEntry','media','mediaGoal','article']],
  memories:['Memories and trips',['memory','trip','tripItem']],
  journal:['Journal and self-knowledge',['journal','reflection','intention','identity','lifeArea','decision'],true],
  wellness:['Mood, sleep, meals and movement',['checkin','water','sleep','workout','meal','calm','screenTime'],true],
  money:['Money',['transaction','budgetLimit','saving','contribution','recurring'],true],
};
export const topicOf=(kind)=>Object.keys(topics).find(topic=>topics[topic][1].includes(kind));
// `closed` are the notebooks someone keeps to themselves, whatever else the companion may read.
export function permitted(records,allowed,closed=[]) {
  const kinds=new Set(allowed.flatMap(topic=>topics[topic]?.[1]||[]));
  return records.filter(entry=>kinds.has(entry.kind)&&!data(entry).private&&!closed.includes(data(entry).notebook));
}

/* ---------- Letters ---------- */
// A letter with a date still ahead is closed everywhere: on its envelope, in search, in notices and for the companion.
export function letterState(entry,today) {
  const details=data(entry);
  return details.draft?'draft':details.opened?'opened':details.opens>today?'sealed':details.opens?'ready':'kept';
}
export const isSealed=(entry,today)=>entry?.kind==='letter'&&letterState(entry,today)==='sealed';
// What may be said about a letter before it is open: what stands on its envelope, and nothing that was written in it.
export const veiled=(entry,today)=>isSealed(entry,today)?{...entry,title:'Sealed letter',notes:'',tags:[],assets:[],links:[],veil:true,data:{opens:entry.data.opens,type:entry.data.type,to:entry.data.to,sealed:entry.data.sealed,stamp:entry.data.stamp,color:entry.data.color}}:entry;

/* ---------- Notices ---------- */
export const noticeTopics={reminders:'Reminders',events:'Calendar events',deadlines:'Deadlines',money:'Bills and subscriptions',dates:'Birthdays and important dates',letters:'Letters to open',trips:'Upcoming trips',home:'Home and staying in touch',reviews:'Decisions and reviews'};
export const digests={'':'No summary',daily:'Every morning',weekly:'Monday mornings'};
// Optional nudges. Each one has a suggested time, speaks only while the thing is still open, and stays quiet on rest days.
export const nudgeTypes={
  priorities:['Choose today’s priorities','09:00'],meals:['Plan or log a meal','11:30'],water:['Drink some water','15:00'],workout:['Planned movement','17:00'],companion:['A check-in from my companion','18:00'],
  habits:['Habits still open today','19:30'],challenges:['Challenges you’re taking part in','19:00'],sleep:['Wind down for bed','22:30'],week:['Weekly review, on Sundays','17:00'],month:['Monthly reset, on the 1st','10:00'],savings:['Savings goals, on the 1st','10:00'],
};
function nudgesFor(records,today,clock,profile) {
  const times=profile?.notices?.nudges||{};
  const resting=profile?.dayMode?.date===today&&profile.dayMode.mode==='rest';
  const due=id=>times[id]&&clock>=times[id];
  const on=kind=>of(records,kind).filter(entry=>entry.date===today);
  const found=[];
  const add=(id,title,detail,action,period=today)=>found.push({key:'nudge:'+id+':'+period,title,detail,action});
  const logged=new Set(on('habitLog').map(entry=>entry.parent));
  const reached=habit=>data(habit).frequency==='Times per week'&&of(records,'habitLog').filter(entry=>entry.parent===habit.id&&entry.date>=weekStart(today)&&entry.date<=today&&habitMet(habit,entry)).length>=(data(habit).times||1);
  const open=of(records,'habit').filter(habit=>habit.state!=='archived'&&!logged.has(habit.id)&&habitPlanned(habit,today)&&!reached(habit));
  if(!resting){
    if(due('priorities')&&!on('task').some(entry=>entry.priority))add('priorities','What matters today?','Choose up to three priorities',{open:'planDay'});
    const moves=on('workout').filter(entry=>!entry.done&&!data(entry).restDay);
    if(due('workout')&&moves.length)add('workout',moves[0].title,'Planned for today. A shorter version counts.',{record:moves[0].id});
    // Habits with a time of their own speak for themselves.
    const rest=open.filter(habit=>!data(habit).remindAt);
    if(due('habits')&&rest.length)add('habits',rest.length===1?rest[0].title:rest.length+' habits are still open',rest.length===1?'Still open today, if you’d like to':rest.slice(0,3).map(habit=>habit.title).join(', '),{go:'wellness/habits'});
    for(const habit of open)if(data(habit).remindAt&&clock>=habit.data.remindAt)found.push({key:habit.id+':habit'+today,title:habit.title,detail:'You asked for this at '+habit.data.remindAt,action:{go:'wellness/habits'}});
  }
  for(const tracker of of(records,'collection'))if(tracker.state!=='archived'&&habitPlanned(tracker,today)&&data(tracker).remindAt&&clock>=tracker.data.remindAt&&!of(records,'collectionEntry').some(entry=>entry.parent===tracker.id&&entry.date===today))found.push({key:tracker.id+':tracker'+today,title:data(tracker).private?'A reminder you asked for':tracker.title,detail:data(tracker).private?'Open your trackers':'Nothing logged today yet',action:{go:'wellness/trackers'}});
  const glasses=sum(on('water'),entry=>entry.amount),target=profile?.waterTarget??8;
  if(due('water')&&(!target||glasses<target))add('water','Time for some water',target?(Math.round(glasses*10)/10)+' of '+Math.round(target*10)/10+' glasses so far':'A few sips are enough',{go:'wellness/water'});
  if(due('meals')&&!on('meal').length)add('meals','Something to eat?','No meal is planned or logged for today',{go:'wellness/meals'});
  // Bedtime only makes sense near the time itself, including just after midnight.
  if(times.sleep&&(minutesOf(clock)-minutesOf(times.sleep)+1440)%1440<120)add('sleep','Time to wind down','Tomorrow can wait until tomorrow',{go:'wellness/sleep'},clock<times.sleep?addDays(today,-1):today);
  // Something to take part in, and never a word about days without it.
  const joined=of(records,'challenge').filter(entry=>isOpen(entry)&&entry.state!=='Paused'&&data(entry).measure==='checkins'&&!data(entry).checkins?.some(item=>item.when===today));
  if(due('challenges')&&joined.length&&!resting)add('challenges',joined[0].title,'A check-in is one press, if today had some of it',{go:'wellness/challenges'});
  if(due('companion')&&!on('checkin').length)add('companion',(profile?.mascot||'Mochi')+' is wondering how you are','A few words are enough',{edit:'checkin'});
  const reviewed=(type,from)=>of(records,'reflection').some(entry=>data(entry).type===type&&entry.date>=from&&entry.date<=today);
  if(due('week')&&weekday(today)===6&&!reviewed('Weekly review',weekStart(today)))add('week','Look back on your week','Ten minutes is plenty',{edit:'reflection',defaults:{title:'Weekly review',date:today,data:{type:'Weekly review'}}});
  if(today.endsWith('-01')){
    const month=today.slice(0,7);
    if(due('month')&&!of(records,'reset').some(entry=>entry.date===today))add('month','A new month','Review what’s open and choose what comes with you',{open:'reset'},month);
    if(due('savings')&&of(records,'saving').some(isOpen)&&!of(records,'contribution').some(entry=>entry.date?.startsWith(month)))add('savings','Your savings goals','Add something this month, if there’s room',{go:'budget/savings'},month);
  }
  return found.map(item=>({...item,topic:'nudge',entry:{id:item.key,kind:'nudge'}}));
}
export function quietNow(profile,today,clock) {
  const rules=profile?.notices||{};
  if(rules.pausedUntil&&today<=rules.pausedUntil)return true;
  const {quietStart:start,quietEnd:end}=rules;
  if(!start||!end||start===end)return false;
  return start<end?clock>=start&&clock<end:clock>=start||clock<end;
}
export function yearlyDate(date,today) {
  const make=year=>{const day=year+date.slice(4);return date.slice(5)==='02-29'&&addDays(year+'-02-28',1).slice(5)!=='02-29'?year+'-02-28':day;};
  const year=Number(today.slice(0,4));
  return make(year)>=today?make(year):make(year+1);
}
export function occasions(records,today,within=30) {
  const until=addDays(today,within);
  const found=[];
  for(const contact of of(records,'contact'))if(data(contact).birthday)found.push({entry:contact,title:contact.title+'’s birthday',date:yearlyDate(contact.data.birthday,today)});
  for(const item of of(records,'importantDate')){
    const yearly=data(item).yearly??['Birthday','Anniversary'].includes(data(item).type);
    found.push({entry:item,title:item.title,date:yearly?yearlyDate(item.date,today):item.date});
  }
  for(const event of of(records,'event'))if(['Birthday','Anniversary'].includes(data(event).type)&&!event.recurrence)found.push({entry:event,title:event.title,date:event.date});
  return found.filter(item=>item.date>=today&&item.date<=until).sort((a,b)=>a.date.localeCompare(b.date));
}
export function dueNotices(records,today,clock,profile) {
  const off=new Set(profile?.notices?.off||[]);
  const morning=clock>=(profile?.notices?.morning||'09:00');
  const notices=[];
  const add=(topic,key,entry,title,detail)=>{if(!off.has(topic))notices.push({topic,key:entry.id+':'+key,entry,title,detail});};
  for(const entry of of(records,'reminder'))if(!entry.done&&entry.date+entry.time<=today+clock)add('reminders',entry.date+entry.time,entry,entry.title,entry.date===today?entry.time:entry.date+' · '+entry.time);
  // A task speaks up only when asked to, and waits for the morning when it has no time of its own.
  const ticked=new Set(of(records,'taskLog').filter(entry=>entry.date===today).map(entry=>entry.parent));
  for(const entry of of(records,'task'))if(data(entry).remind&&isOpen(entry)&&!ticked.has(entry.id)&&eventOnDate(entry,today)){
    const ahead={'10 minutes before':10,'30 minutes before':30,'1 hour before':60}[data(entry).remind]||0;
    if(entry.time?minutesOf(clock)>=minutesOf(entry.time)-ahead:morning)add('reminders','task'+today+entry.time,entry,entry.title,entry.time?'Planned for '+entry.time:'On today’s page');
  }
  for(const entry of of(records,'event'))if(entry.time&&eventOnDate(entry,today)){
    const wait=minutesOf(entry.time)-minutesOf(clock);
    if(wait>0&&wait<=30)add('events',today,entry,entry.title,'Starts at '+entry.time);
  }
  notices.push(...nudgesFor(records,today,clock,profile));
  if(!morning)return notices;
  const rhythm=profile?.notices?.digest;
  if(rhythm==='daily'||rhythm==='weekly'&&weekday(today)===0){
    const days=rhythm==='daily'?[today]:Array.from({length:7},(_,index)=>addDays(today,index));
    const logged=new Set(of(records,'taskLog').map(entry=>entry.parent+entry.date));
    const on=kind=>days.reduce((total,day)=>total+of(records,kind).filter(entry=>eventOnDate(entry,day)&&(kind==='event'||isOpen(entry)&&!logged.has(entry.id+day))).length,0);
    const due=records.filter(entry=>isOpen(entry)&&days.includes(['assignment','exam'].includes(entry.kind)?entry.date:['task','project','careerItem'].includes(entry.kind)?data(entry).due:'')).length;
    const parts=[[on('event'),'event'],[on('task'),'task'],[due,'deadline']].filter(([count])=>count).map(([count,name])=>count+' '+name+(count===1?'':'s'));
    if(parts.length)add('digest',today,{id:'digest',kind:'digest'},rhythm==='daily'?'Your day':'Your week',parts.join(' · '));
  }
  const tomorrow=addDays(today,1);
  for(const entry of records){
    const details=data(entry);
    if(['task','careerItem','project'].includes(entry.kind)&&isOpen(entry)&&[today,tomorrow].includes(details.due))add('deadlines',details.due,entry,entry.title,details.due===today?'Deadline today':'Deadline tomorrow');
    if(['assignment','exam'].includes(entry.kind)&&isOpen(entry)&&[today,tomorrow].includes(entry.date))add('deadlines',entry.date,entry,entry.title,entry.date===today?'Today':'Tomorrow');
    if(entry.kind==='careerItem'&&isOpen(entry)&&details.followUp&&details.followUp<=today)add('deadlines','follow'+details.followUp,entry,'Follow up: '+entry.title,'Planned for '+details.followUp);
    if(entry.kind==='letter'&&letterState(entry,today)==='ready')add('letters',details.opens,entry,'A letter is ready to open',entry.date?'Written '+shortDate(entry.date):'');
    if(entry.kind==='trip'&&!entry.done&&entry.date&&entry.date>=today&&daysBetween(today,entry.date)<=3)add('trips',entry.date,entry,entry.title,entry.date===today?'Leaving today':'Leaving '+shortDate(entry.date));
    if(entry.kind==='chore'&&details.every&&choreDue(entry,today)<=today)add('home',choreDue(entry,today),entry,entry.title,details.last?'Last done '+shortDate(details.last):'Ready when you are');
    if(entry.kind==='contact'&&details.keepInTouch&&details.lastContact&&addDays(details.lastContact,details.keepInTouch)<=today)add('home',details.lastContact,entry,'Say hello to '+entry.title,'Last in touch '+shortDate(details.lastContact));
    if(entry.kind==='decision'&&details.reviewOn&&details.reviewOn<=today&&!details.result)add('reviews',details.reviewOn,entry,'Look back on: '+entry.title,'You asked to revisit this');
    if(entry.kind==='document'&&details.expires&&details.expires>=today&&daysBetween(today,details.expires)<=30)add('dates',details.expires,entry,entry.title+' expires','On '+shortDate(details.expires));
  }
  for(const item of upcomingBills(records,today,60))if(!item.recorded&&item.entry.data?.type!=='Income'&&!item.entry.data?.silent&&daysBetween(today,item.date)<=(item.entry.data?.remindDays??3))add('money',item.date,item.entry,item.entry.title,'Due '+shortDate(item.date));
  for(const item of occasions(records,today,7))if([0,1,7].includes(daysBetween(today,item.date)))add('dates',item.date+daysBetween(today,item.date),item.entry,item.title,item.date===today?'Today':'On '+shortDate(item.date));
  return notices;
}
export const choreDue=(chore,today)=>data(chore).last?addDays(chore.data.last,chore.data.every||0):today;

/* ---------- Habits ---------- */
export function habitPlanned(habit,day) {
  const {frequency,days,every,pausedUntil}=data(habit);
  // A paused habit asks for nothing until the day it was set to come back.
  if(habit.state==='paused'&&!(pausedUntil&&day>=pausedUntil))return false;
  if(frequency==='Every few days')return Math.max(0,daysBetween(habit.date||habit.created?.slice(0,10)||day,day))%(every||2)===0;
  return frequency!=='Chosen days'||!days?.length||days.includes(weekday(day));
}
export function habitMet(habit,log) {
  if(!log||['Rest day','Skipped'].includes(data(log).status))return false;
  const target=data(habit).target;
  return !target||!['Quantity','Minutes'].includes(data(habit).measure)||log.amount>=target;
}
// Consistency counts only planned days since the habit began. Rest and skip days leave the calculation entirely.
export function habitSummary(habit,records,today,span=28) {
  const logs=of(records,'habitLog').filter(entry=>entry.parent===habit.id);
  const logged=new Map(logs.map(entry=>[entry.date,entry]));
  const began=[habit.created?.slice(0,10)||today,...logs.map(entry=>entry.date)].sort()[0];
  const start=[addDays(today,1-span),began].sort()[1];
  let done=0,planned=0,rest=0;
  for(const day of daysIn(start,today)){
    const log=logged.get(day);
    if(['Rest day','Skipped'].includes(data(log||{}).status)){rest++;continue;}
    const met=habitMet(habit,log);
    if(met)done++;
    if((habitPlanned(habit,day)||met)&&(day!==today||met))planned++;
  }
  const monday=weekStart(today);
  const week=logs.filter(entry=>entry.date>=monday&&entry.date<=today&&habitMet(habit,entry)).length;
  const perWeek=data(habit).frequency==='Times per week'?data(habit).times||1:data(habit).frequency==='Chosen days'&&data(habit).days?.length?data(habit).days.length:data(habit).frequency==='Every few days'?Math.max(1,Math.round(7/(data(habit).every||2))):7;
  if(data(habit).frequency==='Times per week')planned=Math.max(done,Math.round(Math.max(1,daysBetween(start,today)+1-rest)*perWeek/7));
  return {done,planned,rest,rate:planned?Math.min(1,done/planned):null,week,perWeek,total:logs.filter(entry=>habitMet(habit,entry)).length,logged};
}

/* ---------- Money. Amounts are added as whole cents. ---------- */
export const cents=(value)=>Math.round((value||0)*100);
const inCurrency=(currency,fallback)=>entry=>(entry.currency||fallback)===currency;
// Money that comes back for something already paid, from a shop or from a friend. It lowers spending and is never income.
export const comesBack=entry=>entry.amount>0&&Boolean(data(entry).refund||data(entry).repaid);
export const isSpending=entry=>entry.amount<0||comesBack(entry);
/* What one line is made of. Most have one category. A split one names amounts for a few, and whatever they leave stays with its own.
   Amounts are cents spent, so money that came back is below zero. */
export function spendingParts(entry) {
  if(!isSpending(entry))return [];
  const whole=-cents(entry.amount),own=entry.category||'Uncategorized',parts=[];
  let left=Math.abs(whole);
  for(const part of data(entry).splits||[]){const value=Math.min(left,Math.abs(cents(part.amount)));if(value&&part.category){parts.push({name:part.category,cents:Math.sign(whole)*value});left-=value;}}
  if(left||!parts.length)parts.push({name:own,cents:Math.sign(whole)*left});
  return parts;
}
export function monthSummary(records,month,currency,fallback=currency) {
  const rows=of(records,'transaction').filter(entry=>entry.date.startsWith(month)).filter(inCurrency(currency,fallback));
  const categories=new Map(),sources=new Map();
  const put=(map,name,value)=>{const key=name.toLowerCase();map.set(key,{name:map.get(key)?.name||name,cents:(map.get(key)?.cents||0)+value});};
  let income=0,expenses=0,refunds=0,fixed=0;
  for(const row of rows){
    const value=cents(row.amount);
    if(!isSpending(row)){income+=value;put(sources,row.category||'Uncategorized',value);continue;}
    if(value>0)refunds+=value;
    expenses-=value;
    if(data(row).cost==='Fixed')fixed-=value;
    for(const part of spendingParts(row))put(categories,part.name,part.cents);
  }
  const during=kind=>of(records,kind).filter(entry=>entry.date.startsWith(month));
  const moved=sum(during('transfer').filter(inCurrency(currency,fallback)),entry=>cents(entry.amount));
  const byLink=(field)=>{const owners=new Map(records.map(entry=>[entry.id,entry]));return entry=>{const owner=owners.get(data(entry)[field]);return owner&&(owner.currency||fallback)===currency;};};
  const saved=sum(during('contribution').filter(byLink('jar')),entry=>cents(entry.amount)),repaid=sum(during('debtPayment').filter(byLink('debt')),entry=>cents(entry.amount));
  const sorted=map=>[...map.values()].sort((a,b)=>b.cents-a.cents);
  return {rows,income,expenses,refunds,fixed,variable:expenses-fixed,net:income-expenses,moved,saved,repaid,categories:sorted(categories),sources:sorted(sources)};
}
// A budget line is a limit for spending, unless it says it is money expected in or money to put aside.
export const planOf=entry=>data(entry).plan||'Spending';
export const limitsFor=(records,month,currency,fallback=currency,plan='Spending')=>of(records,'budgetLimit').filter(entry=>entry.date.startsWith(month)&&(entry.currency||fallback)===currency&&planOf(entry)===plan);
export function limitState(limit,records,fallback,depth=0) {
  const currency=limit.currency||fallback;
  const month=limit.date.slice(0,7),name=limit.category.toLowerCase();
  const spent=sum(of(records,'transaction').filter(entry=>entry.date.startsWith(month)&&isSpending(entry)&&(entry.currency||fallback)===currency).flatMap(spendingParts).filter(part=>part.name.toLowerCase()===name),part=>part.cents);
  const previous=depth<24&&limitsFor(records,addMonths(month+'-01',-1).slice(0,7),currency,fallback).find(entry=>entry.category.toLowerCase()===name&&data(entry).rollover);
  const carried=previous?Math.max(0,limitState(previous,records,fallback,depth+1).remaining):0;
  const available=cents(limit.amount)+carried;
  return {spent,carried,available,remaining:available-spent};
}
/* A month as it was meant to go, beside how it went. `free` is what the expected income leaves after the limits and the savings, and is null
   when no income is expected, because then there is nothing to take it from. */
export function monthPlan(records,month,currency,fallback=currency) {
  const went=monthSummary(records,month,currency,fallback),expected=limitsFor(records,month,currency,fallback,'Income'),aside=limitsFor(records,month,currency,fallback,'Savings');
  const lines=limitsFor(records,month,currency,fallback).map(limit=>({limit,...limitState(limit,records,fallback)})),named=new Set(lines.map(line=>line.limit.category.toLowerCase()));
  const planned=sum(lines,line=>cents(line.limit.amount)),available=sum(lines,line=>line.available),spent=sum(lines,line=>line.spent),income=sum(expected,entry=>cents(entry.amount)),savings=sum(aside,entry=>cents(entry.amount));
  const fixed=sum(lines.filter(line=>data(line.limit).cost==='Fixed'),line=>cents(line.limit.amount));
  return {went,lines,expected,aside,planned,available,spent,remaining:available-spent,fixed,flexible:planned-fixed,income,savings,outside:went.categories.filter(item=>!named.has(item.name.toLowerCase())&&item.cents!==0),free:expected.length?income-planned-savings:null};
}
export function accountBalance(account,records,until='9999-12-31') {
  let balance=cents(account.amount);
  for(const move of accountMoves(account,records,until))balance+=move.cents;
  return balance;
}
// Every line that changed an account since its starting balance, newest first. A transfer is one line in each of the two.
export function accountMoves(account,records,until='9999-12-31') {
  const from=data(account).opened||'',found=[];
  const within=entry=>entry.date>=from&&entry.date<=until;
  for(const entry of records){
    if(!['transaction','transfer','debtPayment'].includes(entry.kind)||!within(entry))continue;
    if(entry.kind==='transaction'&&data(entry).account===account.id&&(!entry.currency||entry.currency===account.currency))found.push({entry,cents:cents(entry.amount)});
    if(entry.kind==='transfer'){
      if(data(entry).from===account.id)found.push({entry,cents:-cents(entry.amount)});
      if(data(entry).to===account.id)found.push({entry,cents:cents(data(entry).received??entry.amount)});
    }
    if(entry.kind==='debtPayment'&&data(entry).account===account.id)found.push({entry,cents:-cents(entry.amount)});
  }
  return found.sort((a,b)=>b.entry.date.localeCompare(a.entry.date)||(b.entry.created||'').localeCompare(a.entry.created||''));
}
export function debtRemaining(debt,records) {
  return Math.max(0,cents(debt.amount)-sum(of(records,'debtPayment').filter(entry=>data(entry).debt===debt.id),entry=>cents(entry.amount)-cents(data(entry).interest)));
}
/* How long a debt would take at one payment a month and one yearly rate. It is arithmetic on the numbers someone gave, and nothing more.
   It answers null when the payment never gets ahead of the interest. */
export function payoff(left,monthly,rate=0) {
  if(left<=0)return {months:0,interest:0};
  if(!(monthly>0))return null;
  let rest=left,interest=0,months=0;
  while(rest>0){const added=Math.round(rest*rate/1200);if(monthly<=added||months>=1200)return null;interest+=added;rest+=added-monthly;months++;}
  return {months,interest};
}
export function netWorth(records,currency,fallback=currency) {
  const accounts=of(records,'account').filter(entry=>!entry.done).filter(inCurrency(currency,fallback));
  const debts=of(records,'debt').filter(entry=>!entry.done).filter(inCurrency(currency,fallback));
  const held=sum(accounts,entry=>accountBalance(entry,records));
  const owed=sum(debts,entry=>debtRemaining(entry,records));
  return accounts.length||debts.length?{held,owed,total:held-owed}:null;
}
export const jarTotal=(jar,records)=>cents(jar.amount)+sum(of(records,'contribution').filter(entry=>data(entry).jar===jar.id),entry=>cents(entry.amount));
// What is left for a jar, and what a week or a month would have to add to fill it by the date someone chose.
export function jarPace(jar,records,today) {
  const saved=jarTotal(jar,records),left=Math.max(0,cents(jar.target)-saved),until=data(jar).until,days=until&&until>today?daysBetween(today,until):0;
  return {saved,left,share:jar.target?saved/cents(jar.target):0,weekly:left&&days?Math.ceil(left/Math.max(1,days/7)):null,monthly:left&&days?Math.ceil(left/Math.max(1,days/30.44)):null};
}
export const wishState=entry=>entry.done?'bought':data(entry).letGo?'changed':data(entry).jar?'saving':'considering';
const cycleDays={daily:1,weekly:7,monthly:30,yearly:365};
// How far from its due date a payment may be and still belong to it: about half way to the next one.
const reach=entry=>Math.max(0,Math.floor(((cycleDays[entry.recurrence]||60)*(data(entry).every||1)-1)/2));
/* The payments that are due, a little before today and some time ahead. One is settled when a transaction belongs to it, or when
   someone said it was paid. A date on its own never counts as money spent. */
export function upcomingBills(records,today,within=30,back=7) {
  const payments=of(records,'transaction').filter(entry=>data(entry).bill);
  const found=[];
  for(const entry of of(records,'recurring')){
    if(entry.done)continue;
    const start=[entry.date,addDays(today,-back)].sort()[1],paid=payments.filter(payment=>payment.data.bill===entry.id),settled=new Set(data(entry).settled?.map(item=>item.when));
    let day=repeatsOn(entry,start)?start:nextRepeat(entry,start);
    for(let i=0;day&&day<=addDays(today,within)&&i<120;i++,day=nextRepeat(entry,day)){
      const due=day,payment=paid.find(item=>Math.abs(daysBetween(due,item.date))<=Math.min(60,reach(entry)));
      found.push({entry,date:due,payment,recorded:Boolean(payment)||settled.has(due),overdue:due<today&&!payment&&!settled.has(due)});
    }
  }
  return found.sort((a,b)=>a.date.localeCompare(b.date));
}
// Transactions that could be this payment already: near the date, the same direction, about the same amount, and not taken by another.
export function billMatches(item,records) {
  const due=Math.abs(cents(item.entry.amount)),income=data(item.entry).type==='Income';
  return of(records,'transaction').filter(entry=>!data(entry).bill&&(entry.currency||'')===(item.entry.currency||'')&&(entry.amount>0)===income&&Math.abs(daysBetween(item.date,entry.date))<=12&&Math.abs(Math.abs(cents(entry.amount))-due)<=Math.max(100,due*.15))
    .sort((a,b)=>Math.abs(Math.abs(cents(a.amount))-due)-Math.abs(Math.abs(cents(b.amount))-due)).slice(0,4);
}
export const monthlyCost=(entry)=>Math.round(cents(entry.amount)*({daily:365/12,weekly:52/12,monthly:1,yearly:1/12}[entry.recurrence]||0)/(data(entry).every||1));
export const yearlyCost=(entry)=>Math.round(cents(entry.amount)*({daily:365,weekly:52,monthly:12,yearly:1}[entry.recurrence]||0)/(data(entry).every||1));

/* ---------- Goals, tasks and planning ---------- */
/* Periods, counted only from the days someone wrote down. A period begins at its first marked day after ten days without one.
   Gaps too long or short to be one cycle are shown but never used for the estimate, because a month may simply not have been noted. */
export function cycleFacts(records,today) {
  const logs=of(records,'cycleLog').filter(entry=>entry.state!=='archived'&&entry.date&&entry.date<=today).sort((a,b)=>a.date.localeCompare(b.date));
  const periods=[];
  for(const {date,data:{phase}={}} of logs){
    if(!['Period started','Period','Period ended'].includes(phase))continue;
    const now=periods.at(-1);
    if(now&&daysBetween(now.last,date)<10&&!(now.ended&&phase==='Period started'&&daysBetween(now.start,date)>=15)){now.last=date;now.ended=phase==='Period ended';}
    else periods.push({start:date,last:date,ended:phase==='Period ended'});
  }
  const lengths=periods.slice(1).map((period,index)=>daysBetween(periods[index].start,period.start)),usable=lengths.slice(-6).filter(days=>days>=15&&days<=60);
  const middle=list=>{const sorted=[...list].sort((a,b)=>a-b),half=sorted.length>>1;return sorted.length%2?sorted[half]:Math.round((sorted[half-1]+sorted[half])/2);};
  const latest=periods.at(-1),usual=usable.length?middle(usable):0,spread=usable.length?Math.max(usable.length<3?3:2,...usable.map(days=>Math.abs(days-usual))):0;
  const days=periods.filter(period=>period.ended).slice(-6).map(period=>daysBetween(period.start,period.last)+1);
  return {periods,lengths,usable,usual,bleeding:days.length?middle(days):0,latest,
    day:latest?daysBetween(latest.start,today)+1:0,inPeriod:Boolean(latest&&!latest.ended&&daysBetween(latest.last,today)<=2),
    next:usual?{on:addDays(latest.start,usual),from:addDays(latest.start,usual-spread),to:addDays(latest.start,usual+spread)}:null};
}
// Still to be sorted: written down, without a day, a project or a decision about what it is.
export const unsorted=entry=>entry.kind==='task'&&isOpen(entry)&&!entry.date&&(entry.state==='inbox'||!entry.state&&!entry.project&&!entry.parent);
export function goalProgress(goal,records) {
  const {metricNow,metricTarget,metric}=data(goal);
  if(metricTarget)return {done:Math.max(0,metricNow||0),total:metricTarget,unit:metric||'measured'};
  const steps=records.filter(entry=>entry.parent===goal.id&&entry.kind==='milestone');
  const linked=records.filter(entry=>entry.parent===goal.id&&['task','goal','project','book','course','careerItem'].includes(entry.kind)&&entry.state!=='archived');
  // A project counts by its tasks, so finishing one moves the goal too. An empty project counts as one step.
  const inside=project=>{const tasks=records.filter(entry=>entry.kind==='task'&&entry.project===project.id&&entry.state!=='archived');return tasks.length?tasks.map(task=>project.done?{...task,done:true}:task):[project];};
  const items=steps.length?steps:[...new Map(linked.flatMap(entry=>entry.kind==='project'?inside(entry):[entry]).map(entry=>[entry.id,entry])).values()];
  return {done:items.filter(entry=>entry.done).length,total:items.length,unit:steps.length?'milestones':'linked steps'};
}
export function goalPath(entry,index) {
  const path=[];const seen=new Set();
  let current=index.get(entry.parent)||index.get(index.get(entry.project)?.parent);
  while(current&&!seen.has(current.id)){seen.add(current.id);if(current.kind==='goal')path.push(current);current=index.get(current.parent);}
  return path;
}
export function taskMinutes(task,records) {
  return Math.round((task.actual||0)+sum(of(records,'focus').filter(entry=>data(entry).task===task.id),entry=>entry.amount));
}
const strength={low:1,medium:2,high:3};
export function rankTasks(records,today,{energy='',minutes=0}={}) {
  const index=byId(records);
  const parents=new Set(records.filter(entry=>entry.kind==='task'&&isOpen(entry)&&entry.parent).map(entry=>entry.parent));
  return of(records,'task').filter(entry=>isOpen(entry)&&!entry.recurrence&&entry.state!=='waiting').flatMap(task=>{
    if((task.dependencies||[]).some(id=>index.get(id)&&!index.get(id).done))return [];
    if(parents.has(task.id))return []; // Its open subtasks are the real next steps.
    const reasons=[];let score=0;
    const due=data(task).due;
    if(due&&due<today){score+=60;reasons.push('Its deadline has passed, so decide whether it still matters');}
    else if(due&&daysBetween(today,due)<=3){score+=50;reasons.push(due===today?'Deadline today':'Deadline '+shortDate(due));}
    if(task.date===today){score+=30;reasons.push('You planned it for today');}
    else if(task.date&&task.date<today){score+=18;reasons.push('Carried over from '+shortDate(task.date));}
    else if(task.date){score-=20;}
    if(task.priority||task.importance==='urgent'){score+=22;reasons.push('You marked it as a priority');}
    else if(task.importance==='high'||task.important){score+=14;reasons.push('You marked it as important');}
    const path=goalPath(task,index);
    if(path.length){score+=16;reasons.push('Moves “'+path[path.length-1].title+'” forward');}
    if(energy&&task.intensity){
      const gap=strength[task.intensity]-strength[energy];
      if(gap>0)score-=gap*18;else{score+=8;reasons.push('Fits '+energy+' energy');}
    }
    if(task.estimate&&task.estimate<=15){score+=5;reasons.push('Takes about '+task.estimate+' minutes');}
    if(minutes&&task.estimate>minutes)score-=15;
    if(task.nextAction)score+=4;
    return [{task,score,reasons:reasons.length?reasons:['Open and unblocked'],path}];
  }).sort((a,b)=>b.score-a.score||a.task.title.localeCompare(b.task.title));
}
// The shortest honest route from a long-term goal to something you can do now.
export function stepsTowardGoals(records,today) {
  const index=byId(records);
  const goals=of(records,'goal').filter(entry=>!entry.done);
  const ranked=rankTasks(records,today);
  return goals.filter(goal=>!goals.some(other=>other.id===goal.parent)).map(root=>{
    const family=goals.filter(goal=>goal.id===root.id||goalPath(goal,index).some(item=>item.id===root.id));
    const task=ranked.find(item=>item.path.some(goal=>goal.id===root.id));
    if(task)return {goal:root,task:task.task,title:task.task.title,reason:task.reasons[0]};
    const deepest=[...family].reverse().find(goal=>goal.nextAction&&!(goal.dependencies||[]).some(id=>index.get(id)&&!index.get(id).done));
    if(deepest)return {goal:root,under:deepest,title:deepest.nextAction,reason:'The next action you wrote for “'+deepest.title+'”'};
    const milestone=records.find(entry=>entry.kind==='milestone'&&!entry.done&&family.some(goal=>goal.id===entry.parent));
    if(milestone)return {goal:root,under:index.get(milestone.parent),title:milestone.title,reason:'The next open milestone'};
    return {goal:root,title:'',reason:'This goal has no next step yet. Write one small action.'};
  });
}
export const dayModes={standard:['Standard day',.65],deep:['Deep work day',.75],busy:['Busy day',.4],low:['Low-energy day',.3],rest:['Rest day',0],reset:['Reset day',.25]};
export function dayEvents(records,day) {
  return records.filter(entry=>entry.kind==='event'&&eventOnDate(entry,day)).sort((a,b)=>a.time.localeCompare(b.time));
}
export function dayBlocks(records,day) {
  const checked=new Set(of(records,'taskLog').filter(entry=>entry.date===day).map(entry=>entry.parent));
  return [
    ...dayEvents(records,day).filter(entry=>entry.time).map(entry=>({entry,start:minutesOf(entry.time),minutes:entry.duration||30,fixed:!data(entry).flexible})),
    ...of(records,'task').filter(entry=>entry.time&&entry.state!=='archived'&&!data(entry).outcome&&(entry.recurrence?eventOnDate(entry,day):entry.date===day)).map(entry=>({entry,start:minutesOf(entry.time),minutes:entry.estimate||30,fixed:false,done:entry.done||checked.has(entry.id)})),
  ].sort((a,b)=>a.start-b.start);
}
export function overlaps(blocks) {
  const pairs=[];
  blocks.forEach((a,i)=>blocks.slice(i+1).forEach(b=>{if(a.start<b.start+b.minutes&&b.start<a.start+a.minutes)pairs.push([a,b]);}));
  return pairs;
}
export function freeSlots(blocks,from,to) {
  const slots=[];let cursor=from;
  for(const block of [...blocks].sort((a,b)=>a.start-b.start)){
    if(block.start>cursor)slots.push([cursor,Math.min(block.start,to)]);
    cursor=Math.max(cursor,block.start+block.minutes);
  }
  if(cursor<to)slots.push([cursor,to]);
  return slots.filter(([start,end])=>end-start>=10);
}
// Proposes times for flexible tasks around what is already on the calendar. It never moves an existing commitment.
export function planDay(records,day,{today=day,clock='00:00',from='09:00',to='18:00',mode='standard',energy='',chosen=null,first=[]}={}) {
  if(chosen)return planChosen(records,day,{today,clock,from,to,mode,energy,chosen,first});
  const existing=dayBlocks(records,day);
  const start=Math.max(minutesOf(from),day===today?Math.ceil(minutesOf(clock)/15)*15:0);
  const end=minutesOf(to);
  const slots=freeSlots(existing,start,end);
  const free=sum(slots,([a,b])=>b-a);
  let room=Math.round(free*(dayModes[mode]?.[1]??.65));
  const ranked=rankTasks(records,day,{energy:energy||(['low','reset'].includes(mode)?'low':'')}).filter(({task})=>!task.time&&(!task.date||task.date<=day));
  const proposals=[],later=[];
  for(const item of ranked){
    const minutes=item.task.estimate||30;
    const slot=proposals.length<8&&minutes<=room&&slots.find(([a,b])=>b-a>=minutes);
    if(!slot){later.push(item);continue;}
    proposals.push({...item,start:timeOf(slot[0]),minutes,assumed:!item.task.estimate});
    slot[0]+=minutes+10;
    room-=minutes;
  }
  return {proposals:proposals.sort((a,b)=>a.start.localeCompare(b.start)),later,free,existing,conflicts:overlaps(existing)};
}
/* The same for a day someone has chosen the tasks of. The priorities get their time first, then the rest as far as the
   kind of day leaves room, with a pause after each and a longer one after an hour and a half. What isn't placed says why. */
function planChosen(records,day,{today,clock,from,to,mode,energy,chosen,first}) {
  const existing=dayBlocks(records,day),start=Math.max(minutesOf(from),day===today?Math.ceil(minutesOf(clock)/15)*15:0),end=minutesOf(to);
  const slots=freeSlots(existing,start,end).map(slot=>[...slot,0]),free=sum(slots,([a,b])=>b-a),low=energy==='low'||['low','reset'].includes(mode);
  let room=Math.round(free*(dayModes[mode]?.[1]??.65)*(energy==='low'&&mode!=='low'?.7:1));
  const ranks=rankTasks(records,day,{energy:low?'low':''}),place=new Map(ranks.map((item,index)=>[item.task.id,index])),wanted=[...new Set([...first,...chosen])];
  const ranked=wanted.flatMap(id=>{const task=records.find(entry=>entry.id===id&&entry.kind==='task'&&isOpen(entry));return task&&!(task.time&&task.date===day)?[ranks[place.get(id)]||{task,reasons:['You chose it'],score:0}]:[];}).sort((a,b)=>Number(first.includes(b.task.id))-Number(first.includes(a.task.id))||(place.get(a.task.id)??999)-(place.get(b.task.id)??999));
  const proposals=[],later=[],breaks=[];
  for(const item of ranked){
    const minutes=item.task.estimate||30,matters=first.includes(item.task.id),fits=slots.find(([a,b])=>b-a>=minutes);
    if(mode==='rest'||!fits||!matters&&minutes>room){later.push({...item,why:mode==='rest'?'Today is for resting.':end<=start?'The hours you set are over for today.':!fits?'It needs '+minutes+' minutes in one piece, and there isn’t a gap that long.':'Left without a time, so the day keeps some room.'});continue;}
    proposals.push({...item,start:timeOf(fits[0]),minutes,assumed:!item.task.estimate});
    fits[2]+=minutes;const pause=fits[2]>=90?20:10;if(fits[2]>=90)fits[2]=0;
    fits[0]+=minutes;if(fits[1]-fits[0]>=pause)breaks.push({start:timeOf(fits[0]),minutes:pause});fits[0]+=pause;room-=minutes+pause;
  }
  return {proposals:proposals.sort((a,b)=>a.start.localeCompare(b.start)),later,free,existing,breaks,conflicts:overlaps(existing)};
}
export function weekReview(records,start,end) {
  const within=records.filter(entry=>dayOf(entry)>=start&&dayOf(entry)<=end);
  const finished=within.filter(entry=>entry.kind==='task'&&entry.done&&!entry.recurrence);
  const checks=of(within,'checkin');
  return {
    start,end,finished,repeated:of(within,'taskLog').length,
    open:within.filter(entry=>entry.kind==='task'&&isOpen(entry)&&!entry.recurrence),
    focus:Math.round(sum(of(within,'focus'),entry=>entry.amount)),
    milestones:within.filter(entry=>entry.kind==='milestone'&&entry.done),
    habits:of(within,'habitLog').filter(entry=>!['Rest day','Skipped'].includes(data(entry).status)).length,
    mood:mean(checks.map(entry=>entry.rating)),energy:mean(checks.map(entry=>entry.energy)),checks:checks.length,
    enjoyed:within.filter(entry=>['hobbyEntry','memory','concert'].includes(entry.kind)||['book','movie','series'].includes(entry.kind)&&entry.done),
    spent:of(within,'transaction'),
  };
}
// The same measures for two stretches of time. A measure with no records is null, never zero.
export function reviewFacts(records,now,before,currency) {
  const inside=([start,end])=>records.filter(entry=>dayOf(entry)>=start&&dayOf(entry)<=end);
  const measures=entries=>{
    const total=(items,pick)=>items.length?sum(items,pick):null,number=items=>items.length||null;
    const tasks=entries.filter(entry=>entry.kind==='task'&&entry.done&&!entry.recurrence).length+of(entries,'taskLog').length;
    const spending=of(entries,'transaction').filter(entry=>(entry.currency||currency)===currency&&isSpending(entry));
    const nights=new Map();for(const entry of of(entries,'sleep').filter(entry=>!data(entry).nap))nights.set(entry.date,(nights.get(entry.date)||0)+entry.amount);
    const pages=of(entries,'readingSession').filter(entry=>data(entry).toPage);
    return [tasks||null,total(of(entries,'focus'),entry=>entry.amount),number(of(entries,'habitLog').filter(entry=>!['Rest day','Skipped'].includes(data(entry).status))),number(of(entries,'workout').filter(entry=>entry.done)),
      mean([...nights.values()]),mean(of(entries,'checkin').map(entry=>entry.rating).filter(Boolean)),total(pages,entry=>Math.max(0,data(entry).toPage-(data(entry).fromPage||0))),number(of(entries,'journal','reflection')),total(spending,entry=>-entry.amount),total(of(entries,'contribution'),entry=>entry.amount)];
  };
  const [a,b]=[measures(inside(now)),measures(inside(before))];
  return [['Tasks finished'],['Focus','hours'],['Habit check-ins'],['Workouts'],['Sleep, average hours','mean'],['Mood, average of 5','mean'],['Pages read'],['Journal pages'],['Spent','money'],['Put into savings','money']].map(([label,kind],index)=>[label,a[index],b[index],kind]);
}
export function challengeProgress(challenge,records,today) {
  const {measure='manual',target=0,current=0,until,habit}=data(challenge);
  const start=challenge.date||challenge.created?.slice(0,10)||'';
  const end=until||today;
  const inside=entry=>dayOf(entry)>=start&&dayOf(entry)<=end;
  if(measure==='checkins'){const kept=(data(challenge).checkins||[]).filter(item=>item.when>=start&&item.when<=end);return {value:kept.length,target,complete:target>0&&kept.length>=target,evidence:[]};}
  const items=measure==='habitLog'?records.filter(entry=>entry.kind==='habitLog'&&entry.parent===habit&&!['Rest day','Skipped'].includes(data(entry).status)):
    measure==='saving'?of(records,'contribution'):of(records,measure);
  const chosen=items.filter(inside).filter(entry=>!['book','movie','workout','task'].includes(measure)||entry.done);
  const value=measure==='manual'?current:['focus','saving','water'].includes(measure)?Math.round(sum(chosen,entry=>entry.amount)*100)/100:chosen.length;
  return {value,target,complete:target>0&&value>=target,evidence:chosen};
}
export function mediaGoalProgress(goal,records) {
  const year=String(data(goal).year||'');
  const inYear=date=>date?.startsWith(year);
  const value={
    Books:()=>of(records,'book').filter(entry=>entry.done&&inYear(entry.date)).length,
    Movies:()=>of(records,'movie').filter(entry=>entry.done&&inYear(entry.date)).length+sum(of(records,'movie'),entry=>(data(entry).rewatches||[]).filter(item=>inYear(item.when)).length),
    Pages:()=>sum(of(records,'readingSession').filter(entry=>inYear(entry.date)),entry=>Math.max(0,(data(entry).toPage||0)-(data(entry).fromPage||0))),
    Episodes:()=>sum(of(records,'series'),entry=>(data(entry).watched||[]).filter(item=>inYear(item.when)).length),
  }[data(goal).measure||'Books']();
  return {value,target:goal.target||0};
}
export function groceryNeeds(records,start,end) {
  const index=byId(records);
  const key=(item,unit)=>item.trim().toLowerCase()+'|'+(unit||'').trim().toLowerCase();
  const need=new Map();
  for(const meal of of(records,'meal').filter(entry=>entry.date>=start&&entry.date<=end&&!entry.done)){
    const recipe=index.get(data(meal).recipe);
    if(!recipe)continue;
    const scale=data(recipe).servings&&data(meal).servings?meal.data.servings/recipe.data.servings:1;
    for(const part of data(recipe).ingredients||[]){
      if(!part.item)continue;
      const id=key(part.item,part.unit);
      const row=need.get(id)||{title:part.item.trim(),unit:part.unit||'',quantity:0,meals:[]};
      row.quantity=part.quantity===undefined?row.quantity:row.quantity+part.quantity*scale;
      if(!row.meals.includes(meal.title))row.meals.push(meal.title);
      need.set(id,row);
    }
  }
  return [...need.values()].map(row=>({...row,quantity:row.quantity?Math.round(row.quantity*100)/100:undefined}));
}
export function personalRecords(records) {
  const best=new Map();
  for(const workout of of(records,'workout').filter(entry=>entry.done))for(const set of data(workout).exercises||[]){
    if(!set.exercise)continue;
    const key=set.exercise.trim().toLowerCase();
    const row=best.get(key)||{name:set.exercise.trim(),history:[]};
    row.history.push({date:workout.date,workout,...set});
    for(const field of ['weight','reps','minutes','distance'])if(set[field]&&set[field]>(row[field]?.value||0))row[field]={value:set[field],date:workout.date};
    best.set(key,row);
  }
  for(const row of best.values())row.history.sort((a,b)=>a.date.localeCompare(b.date));
  return [...best.values()].sort((a,b)=>b.history.length-a.history.length);
}

/* ---------- Flashcards ---------- */
// A simple spaced repetition schedule: grade 0 forgot, 1 hard, 2 good, 3 easy.
export function reviewCard(card,grade,today) {
  const {interval=0,ease=2.5,reviews=0,lapses=0}=data(card);
  const nextEase=Math.max(1.3,Math.round((ease+[-.2,-.15,0,.15][grade])*100)/100);
  const next=grade===0?0:interval===0?[0,1,1,3][grade]:Math.max(interval+1,Math.round(interval*[0,1.2,ease,ease*1.3][grade]));
  return {...data(card),ease:nextEase,interval:Math.min(3650,next),reviews:reviews+1,lapses:lapses+(grade===0?1:0),due:addDays(today,Math.min(3650,next))};
}

/* ---------- Insights ---------- */
export const insightTopics={productivity:['Tasks and focus',['task','focus','taskLog']],mood:['Mood and energy',['checkin']],sleep:['Sleep',['sleep','checkin']],habits:['Habits',['habit','habitLog']],hobbies:['Hobbies and rest',['hobbyEntry','calm','checkin','focus']],goals:['Goals and skills',['skill','careerItem','course','focus','milestone','goal']]};
const round=value=>Math.round(value*10)/10;
// Each insight carries the records behind it. Comparisons need at least four days on each side before they appear.
export function findInsights(records,today,allowed,{smallest=4}={}) {
  const on=topic=>allowed.includes(topic);
  const found=[];
  const add=(id,topic,type,title,detail,evidence,caution)=>found.push({id,topic,type,title,detail,evidence:evidence.map(entry=>entry.id),caution});
  const since=addDays(today,-120);
  const recent=records.filter(entry=>dayOf(entry)>=since&&dayOf(entry)<=today);
  const checks=new Map(of(recent,'checkin').map(entry=>[entry.date,entry]));
  const compare=(field,test)=>{
    const yes=[],no=[];
    for(const [day,entry] of checks)if(entry[field]){const side=test(day,entry);if(side===true)yes.push(entry);if(side===false)no.push(entry);}
    return yes.length>=smallest&&no.length>=smallest?{yes,no,a:mean(yes.map(entry=>entry[field])),b:mean(no.map(entry=>entry[field]))}:null;
  };
  if(on('productivity')){
    const delayed=of(records,'task').filter(entry=>(data(entry).postponed||0)>=2&&isOpen(entry));
    const vague=delayed.filter(entry=>!entry.nextAction);
    if(delayed.length>=3)add('postponed','productivity','fact',vague.length>delayed.length/2?'Tasks without a clear next step are postponed most often':'Some tasks keep moving to another day',`${delayed.length} open tasks have moved at least twice. ${vague.length} of them have no next action written down.`,delayed,'Writing one small next action may help. It may also be a sign that a task no longer matters.');
    const timed=recent.filter(entry=>entry.kind==='task'&&entry.done&&entry.estimate&&taskMinutes(entry,records));
    if(timed.length>=5){
      const ratio=sum(timed,entry=>taskMinutes(entry,records))/sum(timed,entry=>entry.estimate);
      if(Math.abs(ratio-1)>=.2)add('estimates','productivity','fact',ratio>1?'Tasks take longer than you plan':'Tasks take less time than you plan',`Across ${timed.length} finished tasks with both times, the actual time was ${Math.round(ratio*100)}% of the estimate.`,timed);
    }
    const sessions=of(recent,'focus').filter(entry=>data(entry).startedAt);
    if(sessions.length>=6){
      const parts={morning:[],afternoon:[],evening:[]};
      for(const entry of sessions)parts[entry.data.startedAt<'12:00'?'morning':entry.data.startedAt<'18:00'?'afternoon':'evening'].push(entry);
      const [part,items]=Object.entries(parts).sort((a,b)=>sum(b[1],entry=>entry.amount)-sum(a[1],entry=>entry.amount))[0];
      add('focus-time','productivity','fact','Most of your focus time happens in the '+part,`${Math.round(sum(items,entry=>entry.amount))} of ${Math.round(sum(sessions,entry=>entry.amount))} recorded minutes began in the ${part}.`,items,'This shows when you logged sessions, which may not be when you work best.');
    }
  }
  if(on('mood')){
    const tags=new Set([...checks.values()].flatMap(entry=>data(entry).activities||[]).map(tag=>tag.toLowerCase()));
    for(const tag of tags){
      const has=entry=>(data(entry).activities||[]).some(item=>item.toLowerCase()===tag);
      const result=compare('energy',(_day,entry)=>data(entry).activities?.length?has(entry):null);
      if(result&&Math.abs(result.a-result.b)>=.6)add('activity-'+tag,'mood','pattern',`You report ${result.a>result.b?'higher':'lower'} energy on days that include “${tag}”`,`Average energy was ${round(result.a)} of 5 on ${result.yes.length} days with it and ${round(result.b)} on ${result.no.length} days without it.`,[...result.yes,...result.no],'These happened together. One may not cause the other.');
    }
  }
  if(on('sleep')){
    const hours=new Map();
    for(const entry of of(recent,'sleep').filter(entry=>!data(entry).nap))hours.set(entry.date,Math.max(hours.get(entry.date)||0,entry.amount));
    const result=compare('energy',day=>hours.has(day)?hours.get(day)>=7:null);
    if(result&&Math.abs(result.a-result.b)>=.5)add('sleep-energy','sleep','pattern',result.a>result.b?'Longer nights go with higher energy for you':'Longer nights go with lower energy for you',`Average energy was ${round(result.a)} of 5 after 7 or more hours (${result.yes.length} days) and ${round(result.b)} after less (${result.no.length} days).`,[...result.yes,...result.no],'A pattern in your own check-ins. This isn’t medical advice.');
  }
  if(on('habits'))for(const habit of of(records,'habit')){
    const summary=habitSummary(habit,records,today,28);
    if(summary.planned>=8&&summary.rate>=.75)add('habit-'+habit.id,'habits','fact','“'+habit.title+'” has become a steady part of your weeks',`You did it on ${summary.done} of ${summary.planned} planned days in the last four weeks. Rest days aren’t counted.`,[habit]);
  }
  if(on('hobbies')){
    const hobbyDays=new Set(of(recent,'hobbyEntry').map(entry=>entry.date));
    const result=compare('rating',day=>weekday(day)>=5?hobbyDays.has(day):null);
    if(result&&result.a-result.b>=.5)add('weekend-hobby','hobbies','pattern','Your weekends seem more enjoyable when you make time for hobbies',`Average mood was ${round(result.a)} of 5 on ${result.yes.length} weekend days with a hobby and ${round(result.b)} on ${result.no.length} without.`,[...result.yes,...result.no],'These happened together. One may not cause the other.');
    const month=addDays(today,-29);
    const focus=of(recent,'focus').filter(entry=>entry.date>=month);
    const rest=recent.filter(entry=>['hobbyEntry','calm'].includes(entry.kind)&&entry.date>=month&&data(entry).minutes);
    if(focus.length>=4&&rest.length>=2)add('balance','hobbies','fact','Your recorded balance of focus and enjoyment',`In the last 30 days you logged ${Math.round(sum(focus,entry=>entry.amount)/60*10)/10} hours of focus and ${Math.round(sum(rest,entry=>data(entry).minutes)/60*10)/10} hours of hobbies and calm. Time you didn’t log isn’t included.`,[...focus,...rest]);
  }
  if(on('goals'))for(const skill of of(records,'skill')){
    const evidence=recent.filter(entry=>dayOf(entry)>=addDays(today,-60)&&(entry.kind==='focus'&&data(entry).skill===skill.id||entry.kind==='careerItem'&&entry.skill===skill.id&&entry.done||entry.kind==='course'&&data(entry).skill===skill.id&&entry.done));
    const weeks=new Set(evidence.map(entry=>weekStart(dayOf(entry)))).size;
    if(evidence.length>=3&&weeks>=3)add('skill-'+skill.id,'goals','fact','You’re making consistent progress on “'+skill.title+'”',`${evidence.length} records in ${weeks} different weeks over the last two months.`,evidence);
  }
  return found;
}

/* ---------- Memories and the year ---------- */
export function onThisDay(records,today) {
  return records.filter(entry=>['memory','journal','photostrip','trip','concert'].includes(entry.kind)&&entry.date&&entry.date.slice(5)===today.slice(5)&&entry.date<today&&!data(entry).private).sort((a,b)=>b.date.localeCompare(a.date));
}
// Meals marked as favorites, then recipes that were cooked at least three times or starred, newest cooking first.
export function favoriteMeals(records,year) {
  const meals=of(records,'meal').filter(entry=>entry.date?.startsWith(String(year))&&!data(entry).private);
  const cooked=new Map();
  for(const meal of meals)if(data(meal).recipe)cooked.set(meal.data.recipe,(cooked.get(meal.data.recipe)||0)+1);
  const recipes=of(records,'recipe').filter(recipe=>cooked.has(recipe.id)&&(recipe.favorite||cooked.get(recipe.id)>=3)).sort((a,b)=>cooked.get(b.id)-cooked.get(a.id));
  return [...recipes,...meals.filter(entry=>entry.favorite&&!recipes.some(recipe=>recipe.id===data(entry).recipe))];
}
// Two years side by side, up to the same day, so a year in progress is compared fairly.
export function yearsCompared(records,today) {
  const year=Number(today.slice(0,4)),end=today.slice(5);
  const upTo=(kinds,test,amount=()=>1)=>[year-1,year].map(value=>sum(records.filter(entry=>kinds.includes(entry.kind)&&entry.date?.startsWith(String(value))&&entry.date.slice(5)<=end&&test(entry)),amount));
  const any=()=>true,finished=entry=>entry.done;
  return [['Tasks finished',upTo(['task','taskLog'],finished)],['Focus hours',upTo(['focus'],any,entry=>entry.amount/60).map(value=>Math.round(value*10)/10)],['Goals and milestones',upTo(['goal','milestone'],finished)],['Courses finished',upTo(['course'],finished)],['Workouts',upTo(['workout'],finished)],['Habit check-ins',upTo(['habitLog'],entry=>!['Rest day','Skipped'].includes(data(entry).status))],['Books finished',upTo(['book'],finished)],['Journal entries',upTo(['journal','reflection'],any)],['Hobby sessions',upTo(['hobbyEntry'],any)],['Trips',upTo(['trip'],any)],['Memories kept',upTo(['memory','photostrip'],any)]].filter(([,pair])=>pair.some(Boolean));
}
// What the memory jar holds. A trip or concert still ahead isn’t a memory yet.
const jarKinds=['memory','photostrip','passage','concert','trip','hobbyEntry'];
export const keptInJar=(records,today)=>records.filter(entry=>(jarKinds.includes(entry.kind)||entry.kind==='journal'&&entry.data?.jar&&!entry.data.archived)&&!entry.data?.private&&!(entry.date>today)&&(entry.kind!=='trip'||entry.date));
export function yearRecords(records,year) {
  const inside=entry=>entry.date?.startsWith(String(year));
  const pick=(kinds,test=()=>true)=>records.filter(entry=>kinds.includes(entry.kind)&&inside(entry)&&test(entry)&&!data(entry).private).sort((a,b)=>a.date.localeCompare(b.date));
  const finished=entry=>entry.done;
  return [
    ['memories','Best memories',pick(['memory'],entry=>!['Achievement','Discovery','Meaningful change'].includes(data(entry).type))],
    ['photos','The year in photographs',records.filter(entry=>inside(entry)&&!data(entry).private&&(entry.kind==='photostrip'||['memory','journal','hobbyEntry','meal','concert'].includes(entry.kind)&&entry.assets?.length)).sort((a,b)=>a.date.localeCompare(b.date))],
    ['achievements','Achievements',[...pick(['memory'],entry=>data(entry).type==='Achievement'),...pick(['careerItem'],entry=>entry.done&&entry.category==='Accomplishment'),...pick(['evidence'])]],
    ['goals','Goals and projects',pick(['goal','milestone','project','challenge'],finished)],
    ['trips','Trips',pick(['trip'],finished)],
    ['books','Books finished',pick(['book'],finished)],
    ['screen','Films and series',pick(['movie','series'],finished)],
    ['music','Music and concerts',[...pick(['concert','album']),...records.filter(entry=>['song','album'].includes(entry.kind)&&(entry.favorite||data(entry).obsession)&&!inside(entry)&&entry.created?.startsWith(String(year)))]],
    ['hobbies','Hobbies',pick(['hobbyEntry'])],
    ['skills','Courses and new skills',pick(['course'],finished)],
    ['meals','Favorite meals',favoriteMeals(records,year)],
    ['discoveries','Discoveries and changes',[...pick(['memory'],entry=>['Discovery','Meaningful change'].includes(data(entry).type)),...pick(['identity','culture'])]],
  ].filter(([,,items])=>items.length);
}

/* ---------- Series for charts. A period without records is null, which is different from zero. ---------- */
export function bucketsFor(start,end) {
  const days=daysBetween(start,end)+1;
  if(days<=31)return [...daysIn(start,end)].map(day=>({key:day,start:day,end:day,label:label(day,{day:'numeric',month:'short'})}));
  if(days<=190){
    const weeks=[];
    for(let day=weekStart(start);day<=end;day=addDays(day,7))weeks.push({key:day,start:day,end:addDays(day,6),label:label(day,{day:'numeric',month:'short'})});
    return weeks;
  }
  const months=[];
  for(let day=start.slice(0,7)+'-01';day<=end;day=addMonths(day,1))months.push({key:day,start:day,end:addDays(addMonths(day,1),-1),label:label(day,{month:'short',year:monthsBetween(start,end)>=12?'2-digit':undefined})});
  if(months.length<=36)return months;
  const years=[];
  for(let year=Number(start.slice(0,4));year<=Number(end.slice(0,4));year++)years.push({key:String(year),start:year+'-01-01',end:year+'-12-31',label:String(year)});
  return years;
}
const label=(day,options)=>new Intl.DateTimeFormat(currentRegion(),options).format(localDate(day));
export function series(entries,buckets,value=()=>1,combine='sum') {
  return buckets.map(bucket=>{
    const inside=entries.filter(entry=>dayOf(entry)>=bucket.start&&dayOf(entry)<=bucket.end);
    if(!inside.length)return null;
    const total=sum(inside,value);
    return combine==='mean'?total/inside.length:total;
  });
}
