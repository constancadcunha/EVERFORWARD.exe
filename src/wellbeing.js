// The sums and rules behind the wellness pages. Nothing here draws anything, so each one can be tested on its own.
import { addDays,addMonths,daysBetween,daysIn,minutesOf,monthEnd,weekday,weekStart } from './dates.js';
import { habitMet,habitPlanned } from './engine.js';

const of=(records,kind)=>records.filter(entry=>entry.kind===kind),tidy=(value,places=1)=>Math.round(value*10**places)/10**places;
const mean=values=>values.length?values.reduce((sum,value)=>sum+value,0)/values.length:null;

/* ---------- What may be shown and added up ---------- */
// The parts of wellness someone can let into the summaries. Periods and the health notebook aren't among them, and never can be.
export const parts={water:['Water',['water']],sleep:['Sleep',['sleep']],mood:['Mood',['checkin']],habits:['Habits',['habit','habitLog']],movement:['Movement',['workout']],meals:['Meals',['meal']],calm:['Calm',['calm']],screens:['Screen time',['screenTime']]};
export const guarded=['cycleLog','healthNote'];
export const spansOf=(today,span)=>span==='day'?[today,today]:span==='week'?[weekStart(today),today]:span==='year'?[today.slice(0,4)+'-01-01',today]:[today.slice(0,7)+'-01',today];

/* ---------- Water. Everything is added up in millilitres, whatever unit it is shown in. ---------- */
export const ounce=29.5735,waterUnits=['glasses','ml','L','fl oz'];
export const servingOf=profile=>profile?.waterServing||250;
export const mlOf=(entry,profile)=>entry.data?.ml??entry.amount*servingOf(profile);
// No target is a choice of its own, and is different from having reached one.
export const targetMl=profile=>profile&&profile.waterTarget===0?0:Math.round((profile?.waterTarget||8)*servingOf(profile));
export const fromMl=(ml,profile)=>({ml,L:ml/1000,'fl oz':ml/ounce})[profile?.waterUnit]??ml/servingOf(profile);
export const toMl=(value,profile)=>Math.round(({ml:1,L:1000,'fl oz':ounce})[profile?.waterUnit]?value*({ml:1,L:1000,'fl oz':ounce})[profile.waterUnit]:value*servingOf(profile));
export function mlText(ml,profile) {
  const unit=profile?.waterUnit||'glasses',value=fromMl(ml,profile);
  if(unit==='ml')return Math.round(ml)+' ml';
  if(unit==='L')return tidy(value,2)+' L';
  if(unit==='fl oz')return tidy(value)+' fl oz';
  return tidy(value)+(tidy(value)===1?' glass':' glasses');
}
export function servingsOf(profile) {
  const one=servingOf(profile);
  return profile?.waterServings?.length?profile.waterServings:[{name:'Half a glass',ml:Math.round(one/2)},{name:'A glass',ml:one},{name:'Two glasses',ml:one*2}];
}
// The count in glasses is kept beside the millilitres, because older parts of the app and challenges read it.
export const waterEntry=(ml,day,profile,at='')=>({kind:'water',title:'Water log',date:day,amount:Math.max(.01,Math.min(40,Math.round(ml/servingOf(profile)*1000)/1000)),data:{ml:Math.round(ml),...(at?{at}:{})}});
export function waterOn(records,day,profile) {
  const list=of(records,'water').filter(entry=>entry.date===day).sort((a,b)=>(b.data?.at||b.created||'').localeCompare(a.data?.at||a.created||'')),drunk=list.reduce((sum,entry)=>sum+mlOf(entry,profile),0),goal=targetMl(profile);
  return {list,drunk,goal,share:goal?drunk/goal:Math.min(1,drunk/Math.max(2000,drunk)),text:mlText(drunk,profile),goalText:goal?mlText(goal,profile):''};
}

/* ---------- Sleep ---------- */
// The moment a clock on the wall showed this time in this place.
export function momentOf(day,time,zone) {
  const wall=Date.parse(day+'T'+time+':00Z');
  if(!zone)return wall;
  const shown=new Intl.DateTimeFormat('en-US',{timeZone:zone,year:'numeric',month:'numeric',day:'numeric',hour:'numeric',minute:'numeric',second:'numeric',hourCycle:'h23'}),offset=at=>{const part=Object.fromEntries(shown.formatToParts(new Date(at)).map(({type,value})=>[type,Number(value)]));return Date.UTC(part.year,part.month-1,part.day,part.hour,part.minute,part.second)-at;};
  const first=wall-offset(wall);
  return wall-offset(first);
}
// A night belongs to the day it ended on. Going to bed later in the day than waking up means the evening before.
// With a place, the night the clocks change is an hour shorter or longer, as it really was.
export function sleepHours(day,bedtime,wake,zone) {
  if(!bedtime||!wake)return 0;
  const before=minutesOf(bedtime)>=minutesOf(wake);
  return tidy((momentOf(day,wake,zone)-momentOf(before?addDays(day,-1):day,bedtime,zone))/3600000,2);
}
export const hoursText=hours=>{const minutes=Math.round(hours*60),whole=Math.floor(minutes/60),rest=minutes%60;return [whole&&whole+' h',rest&&rest+' min'].filter(Boolean).join(' ')||'0 min';};
export const nightOn=(records,day)=>of(records,'sleep').find(entry=>entry.date===day&&!entry.data?.nap);
export const restWords=['Restless','Light','Fair','Good','Deep'],wakeWords=['Drained','Slow','Fine','Fresh','Wide awake'];
export const napLabel=entry=>entry.data?.nap;
export function sleepFacts(nights) {
  const timed=nights.filter(entry=>entry.data?.bedtime&&entry.data?.wake),spread=(key,from)=>timed.length>=3?timed.map(entry=>(minutesOf(entry.data[key])-from+1440)%1440).sort((a,b)=>a-b)[timed.length>>1]+from:null;
  const clock=value=>value===null?'':String(Math.floor(value%1440/60)).padStart(2,'0')+':'+String(value%60).padStart(2,'0');
  return {nights:nights.length,hours:mean(nights.map(entry=>entry.amount).filter(Boolean)),quality:mean(nights.map(entry=>entry.data?.quality).filter(Boolean)),energy:mean(nights.map(entry=>entry.data?.morningEnergy).filter(Boolean)),bed:clock(spread('bedtime',18*60)),wake:clock(spread('wake',0))};
}

/* ---------- Habits ---------- */
export const often={'Every day':'Every day',Weekdays:'Weekdays','Chosen days':'Chosen days','Times per week':'Times a week','Every few days':'Every few days'};
export function oftenText(habit,names) {
  const {frequency='Every day',days=[],times,every}=habit.data||{};
  if(frequency==='Times per week')return (times||1)+(times>1?' times a week':' time a week');
  if(frequency==='Every few days')return 'Every '+(every||2)+' days';
  if(frequency==='Chosen days'&&days.length){const list=[...days].sort();return list.join()==='0,1,2,3,4'?'Weekdays':list.join()==='5,6'?'Weekends':list.map(day=>names[day].slice(0,3)).join(', ');}
  return 'Every day';
}
export const isPaused=(habit,day)=>habit.state==='paused'&&!(habit.data?.pausedUntil&&day>=habit.data.pausedUntil);
// Five answers about one day. A day nobody wrote about is "open", and is never counted as a miss.
export function habitDay(habit,log,day) {
  const status=log?.data?.status;
  if(status==='Skipped')return 'skipped';
  if(status==='Rest day')return 'rest';
  if(log)return habitMet(habit,log)?'done':'part';
  if(isPaused(habit,day))return 'paused';
  return habitPlanned(habit,day)?'open':'free';
}
export const logsOf=(records,habit)=>new Map(of(records,'habitLog').filter(entry=>entry.parent===habit.id).map(entry=>[entry.date,entry]));
// A plant grows a leaf for each time something was done. It only ever grows.
export const growthOf=total=>[0,1,4,10,20,40].filter(at=>total>=at).length-1;
export const habitIdeas=[['A glass of water when I wake up','Morning','can'],['Ten minutes outside','','leaf'],['Read a few pages','Evening','books'],['Stretch','Morning','sun'],['Write three lines','Evening','envelope'],['Tidy one surface','','lamp']];
export const routineIdeas={'Slow morning':['Morning',[['Open the window','sun'],['A glass of water','can'],['Make the bed','bed'],['Look at today','stamp']]],'Evening wind-down':['Evening',[['Clear one surface','lamp'],['Set out tomorrow’s clothes','bow'],['Phone away','moon'],['Read a few pages','books']]],'A kinder low day':['Low day',[['Drink something','mug'],['Wash my face','cloud'],['Eat something easy','mushroom'],['Step outside for a minute','leaf']]]};

/* ---------- Mood ---------- */
export const feelings=['Calm','Hopeful','Content','Grateful','Excited','Loved','Tired','Anxious','Sad','Lonely','Angry','Overwhelmed','Restless','Numb'];
export const influences=['Sleep','Work','Study','Family','Friends','Partner','Outside','Movement','Food','Health','Weather','Money','Rest','News'];
// Words someone has used before come first, so their own become part of the list.
export function wordsFrom(checks,key,usual,most=18) {
  const used=new Map();
  for(const entry of checks)for(const word of entry.data?.[key]||[]){const name=word.trim();if(name){const id=name.toLowerCase();used.set(id,{name:used.get(id)?.name||name,count:(used.get(id)?.count||0)+1});}}
  const mine=[...used.values()].sort((a,b)=>b.count-a.count).map(item=>item.name),known=new Set(mine.map(name=>name.toLowerCase()));
  return [...mine.slice(0,most),...usual.filter(name=>!known.has(name.toLowerCase()))].slice(0,Math.max(most,usual.length));
}
export const moodQuestions={week:['What helped me feel better this week?','What has been taking up my energy lately?','What would make tomorrow easier?'],month:['What am I glad happened this month?','What did I carry that I can put down?','What would I like more of next month?']};

/* ---------- Movement ---------- */
export const planDays=plan=>{const days=new Map();for(const row of plan?.data?.days||[]){if(!row.day)continue;const list=days.get(row.day)||[];list.push(row);days.set(row.day,list);}return days;};
export const rowText=row=>[row.exercise,row.sets?`${row.sets}×${row.reps||'?'}`:row.reps?row.reps+' reps':'',row.weight?row.weight+' kg':'',row.minutes?row.minutes+' min':'',row.distance?row.distance+' km':''].filter(Boolean).join(' ');
// What a plan would put in a week, without what is already there, so putting it in twice changes nothing.
export function planIntoWeek(plan,monday,records,names,today) {
  return [...planDays(plan)].map(([day,rows])=>({day,date:addDays(monday,names.indexOf(day)),rows,title:rows[0].focus||plan.title})).filter(item=>item.date>=monday).sort((a,b)=>a.date.localeCompare(b.date)).map(item=>({...item,why:item.date<today?'Already past':of(records,'workout').some(entry=>entry.date===item.date&&entry.data?.plan===plan.id)?'Already there':''}));
}

/* ---------- Challenges ---------- */
// Taking part has no wrong days: what counts is how often, and a pause or a later ending changes nothing that was done.
export function challengeDays(challenge,today) {
  const checks=[...challenge.data?.checkins||[]].filter(item=>item.when).sort((a,b)=>b.when.localeCompare(a.when)),start=challenge.date||challenge.created?.slice(0,10)||today,end=challenge.data?.until||'',length=end?daysBetween(start,end)+1:0;
  return {checks,start,end,length,day:Math.max(1,Math.min(length||1e6,daysBetween(start,today)+1)),week:checks.filter(item=>item.when>=weekStart(today)&&item.when<=today).length,today:checks.some(item=>item.when===today),left:end?Math.max(0,daysBetween(today,end)):null};
}
export const challengeIdeas=[['Ten walks','Go when it suits you','workout',10,30],['A week of enough water','Glasses, counted for you','water',56,7],['Three books by spring','Any length','book',3,90],['A page a day, most days','Journal entries','journal',20,30],['Draw something small','Check in when you did','checkins',12,28]];
export const milestonesOf=(challenge,value)=>{const own=(challenge.data?.milestones||[]).filter(item=>item.at),target=challenge.data?.target||0,list=own.length?own:target>=4?[{at:Math.ceil(target/2),name:'Halfway'},{at:target,name:'All of it'}]:target?[{at:target,name:'All of it'}]:[];return list.sort((a,b)=>a.at-b.at).map(item=>({...item,reached:value>=item.at}));};

/* ---------- Trackers of one's own ---------- */
export const trackerKinds={checkbox:['Checkbox','Yes or no'],counter:['Counter','One more each time'],measurement:['Measurement','A number with a unit'],duration:['Duration','Minutes'],scale:['Scale','A number between two ends'],rating:['Rating','One to five'],choice:['Your own choices','Pick from a list you write'],text:['A few words','Text']};
export const numeric=['number','counter','measurement','duration','scale','rating','progress'];
export const sums=field=>['counter','duration'].includes(field.type);
export function trackerText(field,value) {
  if(value===undefined||value===null||value==='')return '';
  if(field.type==='checkbox')return value?'Yes':'No';
  if(field.type==='duration')return value>=60?hoursText(value/60):value+' min';
  if(field.type==='scale')return value+' of '+(field.max??10);
  if(field.type==='rating')return value+' of 5';
  if(field.type==='progress')return value+'%';
  return String(value)+(field.unit?' '+field.unit:'');
}
export function trackerDay(tracker,entries,day) {
  const field=tracker.fields[0],list=entries.filter(entry=>entry.parent===tracker.id&&entry.date===day),values=list.map(entry=>entry.values?.[field.id]).filter(value=>value!==undefined&&value!=='');
  const value=!values.length?undefined:sums(field)?values.reduce((sum,item)=>sum+item,0):field.type==='checkbox'?values.some(Boolean):values[0];
  return {field,list,value,met:field.target?value>=field.target:value!==undefined&&value!==false,text:trackerText(field,value)};
}
export function trackerPlanned(tracker,day) {return habitPlanned({...tracker,data:{...tracker.data,frequency:tracker.data?.frequency}},day);}

/* ---------- Screen time ---------- */
export const screenKinds=['Social','Entertainment','Productive','Everything else'];
export function screenSum(entries) {
  const sums=new Map();
  for(const entry of entries){const name=entry.category||'Everything else';sums.set(name,(sums.get(name)||0)+(entry.data?.minutes||0));}
  return [...sums].map(([name,value])=>({name,value})).sort((a,b)=>b.value-a.value);
}

/* ---------- One next step ---------- */
// Written in advance, and chosen from what is still open. It asks nothing of a day that is full or low, and reads no private page.
export function nextSteps(records,day,profile,{low=false}={}) {
  const habits=of(records,'habit').filter(entry=>entry.state!=='archived'&&!isPaused(entry,day)&&habitPlanned(entry,day)),logged=new Set(of(records,'habitLog').filter(entry=>entry.date===day).map(entry=>entry.parent)),open=habits.filter(entry=>!logged.has(entry.id)),water=waterOn(records,day,profile),steps=[];
  if(!water.drunk)steps.push({id:'water',text:'A glass of water is an easy beginning.',action:'Drink a glass'});
  if(!of(records,'checkin').some(entry=>entry.date===day))steps.push({id:'mood',text:'You could note how you are. One press is enough.',action:'Check in',go:'wellness/mood'});
  if(open.length)steps.push({id:'habit',text:(low?'If one thing feels possible: ':'Still open, if you’d like to: ')+open[0].title+'.',action:'Open habits',go:'wellness/habits'});
  if(!of(records,'meal').some(entry=>entry.date===day))steps.push({id:'meal',text:'Something simple to eat counts as a plan.',action:'Plan a meal',go:'wellness/meals'});
  if(low||!steps.length)steps.push({id:'calm',text:low?'Two minutes of breathing, or nothing at all.':'There’s nothing waiting for you here. You could sit by the window for a minute.',action:'Open the Calm Corner',go:'wellness/calm'});
  return low?steps.slice(0,2).concat(steps.filter(step=>step.id==='calm')).filter((step,at,all)=>all.indexOf(step)===at):steps;
}

/* ---------- Summaries ---------- */
// Counts from the records themselves. Each line carries what it was counted from, and a part that wasn't let in isn't looked at.
export function wellnessSummary(records,allowed,from,to,profile) {
  const inside=kind=>of(records,kind).filter(entry=>entry.date>=from&&entry.date<=to&&!entry.data?.private),lines=[],add=(part,title,detail,evidence)=>evidence.length&&lines.push({part,title,detail,evidence}),days=list=>new Set(list.map(entry=>entry.date)).size,say=(count,one,many=one+'s')=>count+' '+(count===1?one:many);
  for(const part of allowed.filter(part=>parts[part])){
    if(part==='water'){const list=inside('water'),count=days(list);if(count)add(part,mlText(list.reduce((sum,entry)=>sum+mlOf(entry,profile),0)/count,profile)+' on a day you logged water','Counted from '+say(count,'day')+'. Days without a log are left out.',list);}
    if(part==='sleep'){const list=inside('sleep').filter(entry=>!entry.data?.nap),facts=sleepFacts(list);if(list.length)add(part,hoursText(facts.hours)+' a night','The average of '+say(list.length,'night')+' you wrote down.'+(facts.bed?' You usually went to bed around '+facts.bed+'.':''),list);}
    if(part==='mood'){const list=inside('checkin').filter(entry=>entry.rating),top=wordsFrom(list,'emotions',[],3);if(list.length)add(part,say(list.length,'check-in')+' on '+say(days(list),'day'),'On average '+tidy(mean(list.map(entry=>entry.rating)))+' of 5.'+(top.length?' The words you used most: '+top.join(', ').toLowerCase()+'.':''),list);}
    if(part==='habits'){const habits=new Map(of(records,'habit').map(entry=>[entry.id,entry])),list=inside('habitLog').filter(entry=>habits.has(entry.parent)&&habitMet(habits.get(entry.parent),entry)),count=new Map();for(const entry of list)count.set(entry.parent,(count.get(entry.parent)||0)+1);const top=[...count].sort((a,b)=>b[1]-a[1])[0];if(list.length)add(part,say(list.length,'habit')+' done','On '+say(days(list),'day')+'. Most often: '+habits.get(top[0]).title+', '+say(top[1],'time')+'.',list);}
    if(part==='movement'){const list=inside('workout').filter(entry=>entry.done&&!entry.data?.restDay),rest=inside('workout').filter(entry=>entry.done&&entry.data?.restDay),minutes=list.reduce((sum,entry)=>sum+(entry.amount||0),0);if(list.length||rest.length)add(part,list.length?say(list.length,'time')+' you moved':say(rest.length,'recovery day'),[minutes&&hoursText(minutes/60)+' in all',list.length&&rest.length&&say(rest.length,'recovery day')].filter(Boolean).join(', ')+(minutes||rest.length&&list.length?'.':''),[...list,...rest]);}
    if(part==='meals'){const list=inside('meal').filter(entry=>entry.done),count=new Map();for(const entry of list)count.set(entry.title,(count.get(entry.title)||0)+1);const top=[...count].sort((a,b)=>b[1]-a[1])[0];if(list.length)add(part,say(list.length,'meal')+' written down',top[1]>1?'Most often: '+top[0]+', '+say(top[1],'time')+'.':'All different ones.',list);}
    if(part==='calm'){const list=inside('calm'),minutes=list.reduce((sum,entry)=>sum+(entry.data?.minutes||0),0);if(list.length)add(part,say(list.length,'calm moment'),minutes?hoursText(minutes/60)+' in all.':'',list);}
    if(part==='screens'){const list=inside('screenTime'),count=days(list);if(count){const all=screenSum(list);add(part,hoursText(all.reduce((sum,item)=>sum+item.value,0)/count/60)+' on a day you logged','From '+say(count,'day')+' you entered. Most of it: '+all[0].name.toLowerCase()+'.',list);}}
  }
  return lines;
}
export const monthOf=day=>[...daysIn(day.slice(0,7)+'-01',monthEnd(day))];
export const monthBy=(day,by)=>addMonths(day.slice(0,7)+'-01',by);
export const sinceWeeks=(today,weeks)=>addDays(today,1-weeks*7);
export const dayName=(day,names)=>names[weekday(day)];

/* ---------- Choices that belong to a profile ---------- */
export const vessels={glass:'Glass',bottle:'Bottle',jug:'Jug',mug:'Mug'};
export const todayParts={mood:'How I feel',water:'Water',sleep:'Last night',habits:'Habits',movement:'Movement',meals:'Meals',routines:'Morning and evening',trackers:'My trackers'};
export const usualToday=['mood','water','sleep','habits','movement','meals'];
export const choicesOf=profile=>({today:usualToday,low:'',parts:[],hidePeriod:false,periodLock:false,keepCalm:true,next:false,screenLimit:0,screenWish:'',...profile?.wellness});
