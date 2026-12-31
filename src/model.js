import { Archive, Bell, BookOpen, Brain, Camera, Coins, Dumbbell, Film, Gift, GraduationCap, Image, ListChecks, MapPin, CalendarDays, CloudSun, Folder, Heart, House, Lightbulb, Mail, Music, Newspaper, NotebookPen, Paperclip, Quote, Rss, Shirt, ShoppingBasket, Sparkles, Trophy, Tv, UserRound, Utensils, Wallet,SquareCheck,Timer,GlassWater } from 'lucide-react';
import { currentRegion,dateKey,eventOnDate,localDate } from './dates.js';
import { calendarText } from './calendar-export.js';
export { dateKey,eventOnDate,localDate };

export const spaces = [
  ['home','Home',House,'My personal desktop.'],
  ['planner','Planner',CalendarDays,'Make room for what matters.',['task','event','project','reminder','planNote','focus']],
  ['future','Future',Sparkles,'Give the future somewhere to begin.',['goal','milestone','vision']],
  ['journal','Journal',NotebookPen,'A place to put the things on your mind.',['journal','reflection','intention']],
  ['wellness','Wellness',Heart,'Notice how you feel and what helps.',['habit','water','sleep','workout','meal','challenge','checkin','collection']],
  ['budget','Budget',Wallet,'Keep a record of what comes in and what goes out.',['transaction','budgetLimit','saving']],
  ['library','Library',BookOpen,'Keep the books, films and interests you want to come back to.',['book','movie','favorite','hobby','media']],
  ['archive','Archive',Archive,'Save the little things you want to remember.',['memory','trip','photostrip','attachment']],
  ['study','Study',GraduationCap,'Learn at your own pace, one card or chapter at a time.',['subject','course','assignment','exam','studyNote','flashcard']],
  ['admin','Life admin',ListChecks,'The practical things, kept somewhere you can find them.',['contact','importantDate','gift','chore','shopping','garment','outfit','belonging','document','bookmark','decision','bucket','idea','resource']],
  ['gazette','Gazette',Newspaper,'Set aside articles worth coming back to.',['article']],
  ['identity','Who I Am',Heart,'Keep track of what matters to you and how it changes.',['identity','lifeArea']],
  ['stats','Stats',Folder,'See what you’ve recorded over time.'],
];

// What the Add button offers in each part of a section.
const additions={planner:{day:'event',week:'event',month:'event',year:'event',agenda:'event',tasks:'task',inbox:'task',projects:'project',ideal:'idealBlock',notes:'planNote',reminders:'reminder',calendars:'calendarFeed',focus:'',resets:''},future:{hierarchy:'goal',career:'careerItem',board:'vision',collages:'',intentions:'intention'},journal:{letters:'letter',reflections:'reflection',intentions:'intention'},wellness:{water:'water',sleep:'sleep',mood:'checkin',movement:'workout',meals:'meal',calm:'calm',challenges:'challenge',body:'healthNote',trackers:'collection'},budget:{accounts:'account',bills:'recurring',savings:'saving'},library:{screen:'movie',music:'album',ideas:'culture',hobbies:'hobby',favorites:'favorite'},archive:{scrapbook:'',photobooth:'',trips:'trip',yearbook:'',files:'attachment'},study:{desk:'assignment',cards:'flashcard',notes:'studyNote',subjects:'subject'},admin:{people:'contact',home:'chore',wardrobe:'garment',papers:'document',decisions:'decision',bucket:'bucket',links:'bookmark'},gazette:{sources:'feedSource'},identity:{wheel:'lifeArea',insights:''}};
export const additionFor=(space,tab)=>additions[space]?.[tab]??spaces.find(([id])=>id===space)?.[4]?.[0]??'';
// Which painted room belongs to each part of a section.
const pictures={'planner/focus':'focus','library/books':'library','library/screen':'cinema','library/music':'music','library/hobbies':'hobbies','library/ideas':'library','library/favorites':'identity','archive/trips':'travel'};
export const pictureFor=(space,tab)=>pictures[space+'/'+tab]||space;

export const kinds = {
  task:['Task','planner',SquareCheck],event:['Event','planner',CalendarDays],
  goal:['Goal','future',Sparkles],milestone:['Milestone','future',Folder],
  journal:['Journal entry','journal',NotebookPen],habit:['Habit','wellness',Heart],
  habitLog:['Habit check-in','wellness',Heart],water:['Water log','wellness',GlassWater],
  sleep:['Sleep log','wellness',CloudSun],transaction:['Transaction','budget',Wallet],
  media:['Library item','library',BookOpen],memory:['Memory','archive',Archive],
  collection:['Custom tracker','wellness',Folder],collectionEntry:['Tracker entry','wellness',Folder],
  taskLog:['Task completion','planner',CalendarDays],
  focus:['Focus session','planner',Timer],planNote:['Planning note','planner',NotebookPen],
  project:['Project','planner',Folder],reminder:['Reminder','planner',Bell],
  vision:['Vision card','future',Image],reflection:['Reflection','journal',NotebookPen],intention:['Intention','journal',Sparkles],
  workout:['Workout','wellness',Dumbbell],meal:['Meal','wellness',Heart],challenge:['Challenge','wellness',Sparkles],checkin:['Mood check-in','wellness',Heart],
  budgetLimit:['Category budget','budget',Wallet],saving:['Savings goal','budget',Wallet],
  book:['Book','library',BookOpen],movie:['Movie','library',Film],favorite:['Favorite','library',Sparkles],hobby:['Hobby','library',Heart],
  trip:['Trip','archive',MapPin],photostrip:['Photo strip','archive',Camera],
  companionMemory:['Companion memory','identity',Heart],companionChat:['Conversation turn','identity',Heart],
  identity:['Personal entry','identity',NotebookPen],lifeArea:['Life area','identity',Heart],
  careerRole:['Target role','future',Folder],careerItem:['Career record','future',Folder],skill:['Skill','future',Sparkles],
  reset:['Reset','planner',Sparkles],
  idealBlock:['Ideal week block','planner',CalendarDays],calendarFeed:['Subscribed calendar','planner',Rss],
  affirmation:['Intention note','future',Sparkles],evidence:['Evidence of progress','future',Trophy],collage:['Collage page','archive',Image],yearbook:['Yearbook','archive',BookOpen],
  subject:['Subject','study',GraduationCap],course:['Course','study',GraduationCap],assignment:['Assignment','study',NotebookPen],exam:['Exam','study',CalendarDays],studyNote:['Study note','study',NotebookPen],flashcard:['Flashcard','study',Brain],
  letter:['Letter to the future','journal',Mail],
  workoutPlan:['Workout plan','wellness',Dumbbell],exercise:['Exercise','wellness',Dumbbell],recipe:['Recipe','wellness',Utensils],pantry:['Pantry item','wellness',ShoppingBasket],grocery:['Grocery item','wellness',ShoppingBasket],cycleLog:['Cycle note','wellness',Heart],healthNote:['Health note','wellness',NotebookPen],screenTime:['Screen-time log','wellness',CloudSun],calm:['Calm session','wellness',CloudSun],
  account:['Account','budget',Wallet],transfer:['Transfer','budget',Coins],recurring:['Recurring payment','budget',CalendarDays],contribution:['Savings contribution','budget',Coins],wish:['Wishlist item','budget',Gift],debt:['Debt','budget',Wallet],debtPayment:['Debt payment','budget',Coins],
  readingSession:['Reading session','library',BookOpen],passage:['Favorite passage','library',Quote],mediaGoal:['Reading or film goal','library',Trophy],series:['TV series','library',Tv],album:['Album','library',Music],song:['Song','library',Music],artist:['Artist','library',Music],playlist:['Playlist link','library',Music],concert:['Concert','library',Music],culture:['Culture and ideas entry','library',Lightbulb],hobbyEntry:['Hobby entry','library',Heart],
  tripItem:['Trip item','archive',MapPin],feedSource:['News feed','gazette',Rss],
  contact:['Contact','admin',UserRound],importantDate:['Important date','admin',CalendarDays],gift:['Gift idea','admin',Gift],chore:['Home task','admin',House],shopping:['Shopping item','admin',ShoppingBasket],garment:['Garment','admin',Shirt],outfit:['Outfit','admin',Shirt],belonging:['Belonging','admin',Archive],document:['Document','admin',Paperclip],bookmark:['Bookmark','admin',Folder],decision:['Decision','admin',Lightbulb],bucket:['Bucket list item','admin',Sparkles],idea:['Idea','admin',Lightbulb],resource:['Resource','admin',Folder],
  insightNote:['Insight response','identity',Brain],
  article:['Saved article','gazette',Newspaper],attachment:['Attachment','archive',Paperclip],
};
export const hiddenFromSearch=['companionChat','insightNote','taskLog','habitLog'];
// Home widgets that fill the main column, and those that sit beside it, until someone chooses otherwise.
const wideWidgets=['quick','today','plan','journal','favorites','goalsteps'];
const sideWidgets=['calendar','companion','habits','countdown','jar','quote'];
export const isWide=(id,sizes={})=>sizes[id]?sizes[id]==='wide':wideWidgets.includes(id);
export const isSide=(id,sizes={})=>sideWidgets.includes(id)&&!isWide(id,sizes);
export const planningPeriods={'five-year':'Five-year',annual:'Annual',quarterly:'Quarterly',monthly:'Monthly',weekly:'Weekly',daily:'Daily'};
export const taskStates={inbox:'Inbox',planned:'Planned','in progress':'In progress',waiting:'Waiting',done:'Done',archived:'Archived'};
export const careerCategories=['Research','Course','Certification','Portfolio','Accomplishment','CV','Internship','Job application','Networking','Mentor','Interview','Learning resource'];
export const identityTopics=['Personal values','Personality','Preferences','Strengths','Challenges','Ambitions','Beliefs','Boundaries','Passions','Current life chapter','Ideal lifestyle','Personal philosophy','Things that energize me','Things that drain me','Things that make me happy','Things I am learning','Things I changed my mind about','Lessons from previous experiences','Things I want to remember about myself'];
export const lifeAreas=['Career','Education','Finances','Relationships','Creativity','Wellness','Personal growth','Rest','Home','Adventure'];
export const themes = {
  dear:'Dear Internet',greenhouse:'The Greenhouse',library:'Midnight Library',terminal:'Terminal 2000',
  archive:'The Archive',dream:'Dream Desktop',observatory:'The Observatory',
};
export const fullDate = (date, timeZone, options = {weekday:'long',month:'long',day:'numeric',year:'numeric'}) =>
  new Intl.DateTimeFormat(currentRegion(),{...options,timeZone}).format(date);
export const monthKey = (date) => [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0')].join('-');
export const money = (value,currency='EUR') => new Intl.NumberFormat(currentRegion(),{style:'currency',currency}).format(value);
export const route = () => {
  const key = location.hash.slice(1).split('/')[0];
  return spaces.some(([id]) => id === key) ? key : 'home';
};
// While someone looks around the fictional example, nothing may be written to the server.
export const example={on:false};
const outsideExample='That needs a workspace of your own. This one is a fictional example, and nothing in it is saved.';
// Lets the status bar say truthfully whether the last change has reached the server.
let writing=null;const listeners=new Set();
const tell=next=>{writing=next;listeners.forEach(listener=>listener());};
export const saving={read:()=>writing,subscribe:listener=>{listeners.add(listener);return()=>listeners.delete(listener);}};
const writes=/^(records|profile|files|assets|restore|import)/;
export async function api(path,method='GET',body) {
  if(method==='GET'||example.on||!writes.test(path))return request(path,method,body);
  tell({busy:(writing?.busy||0)+1});
  try{const result=await request(path,method,body);tell({busy:(writing?.busy||1)-1,at:Date.now()});return result;}
  catch(error){tell({busy:(writing?.busy||1)-1,failed:true,at:Date.now()});throw error;}
}
async function request(path,method,body) {
  if(example.on&&method!=='GET'&&!['register','login'].includes(path))throw new Error(outsideExample);
  let response;
  try {
    response = await fetch('/api/'+path,{
      method,cache:'no-store',
      headers:body === undefined ? undefined : {'Content-Type':body instanceof Blob ? 'application/octet-stream' : 'application/json'},
      body:body === undefined || body instanceof Blob ? body : JSON.stringify(body),
    });
  } catch {
    throw new Error('Can’t reach your workspace. Check your connection and try again.');
  }
  const result = await response.json();
  if (!response.ok) throw Object.assign(new Error(example.on&&response.status===401&&path!=='login'?outsideExample:result.error || 'The request could not be completed.'),{status:response.status});
  return result;
}

export function calendarEntries(records,start,end) {
  const events=records.filter(entry=>entry.kind==='event');
  const output=[];
  for(const cursor=localDate(start);dateKey(cursor)<=end;cursor.setDate(cursor.getDate()+1)){
    const day=dateKey(cursor);
    for(const entry of events)if(eventOnDate(entry,day))output.push({...entry,occurrence:day});
  }
  return output.sort((a,b)=>(a.occurrence+a.time).localeCompare(b.occurrence+b.time));
}

export function download(content,name,type='application/octet-stream') {
  const url=URL.createObjectURL(content instanceof Blob?content:new Blob([content],{type}));
  const link=document.createElement('a');
  link.href=url;link.download=name;link.click();
  setTimeout(()=>URL.revokeObjectURL(url),4000);
}
export const downloadCalendar=(records)=>download(calendarText(records),'everforward-calendar.ics','text/calendar');
export function downloadTable(rows,name) {
  const columns=[...new Set(rows.flatMap(Object.keys))];
  // A leading apostrophe keeps spreadsheet apps from running text that looks like a formula.
  const cell=value=>{const text=Array.isArray(value)?value.join('; '):String(value??'');const safe=typeof value==='string'&&/^[=+\-@\t]/.test(text)?"'"+text:text;return /[",\n]/.test(safe)?'"'+safe.replaceAll('"','""')+'"':safe;};
  download('\ufeff'+[columns,...rows.map(row=>columns.map(column=>row[column]))].map(row=>row.map(cell).join(',')).join('\r\n'),name,'text/csv');
}
export const fileUrl=(id)=>'/api/assets/'+id+'?preview=1';
export async function uploadFile(file,photo=false) {
  return api('files?'+new URLSearchParams({name:(file.name||'recording').slice(0,200),photo:photo?'1':'0'}),'POST',file);
}
// Safari reads HEIC by itself. Other browsers load a decoder the first time an iPhone photo needs one.
async function readPhoto(file) {
  try{return await createImageBitmap(file,{imageOrientation:'from-image'});}
  catch(error){
    if(!/\.hei[cf]$/i.test(file.name)&&!/^image\/hei[cf]/i.test(file.type))throw error;
    const {isHeic,heicTo}=await import('heic-to/csp');
    if(!await isHeic(file))throw error;
    return createImageBitmap(await heicTo({blob:file,type:'image/jpeg',quality:.95}));
  }
}
// Shrinks large photos before upload.
export async function preparePhoto(file,longest=2400) {
  let image;
  try{image=await readPhoto(file);}
  catch{throw new Error(/\.hei[cf]$/i.test(file.name)?'This HEIC photo could not be read. Export it as JPEG and try again.':'This image could not be opened. Try a JPG, PNG or WebP.');}
  try{
    const scale=Math.min(1,longest/Math.max(image.width,image.height));
    if(scale===1&&['image/jpeg','image/png','image/webp'].includes(file.type)&&file.size<4*1024*1024)return file;
    const canvas=document.createElement('canvas');
    canvas.width=Math.round(image.width*scale);canvas.height=Math.round(image.height*scale);
    canvas.getContext('2d').drawImage(image,0,0,canvas.width,canvas.height);
    const blob=await new Promise(resolve=>canvas.toBlob(resolve,file.type==='image/png'?'image/png':'image/jpeg',.9));
    return new File([blob],file.name.replace(/\.[^.]+$/,'')+(blob.type==='image/png'?'.png':'.jpg'),{type:blob.type});
  }finally{image.close();}
}
export const plural=(count,one,many=one+'s')=>count+' '+(count===1?one:many);
export { shortDate } from './dates.js';

export function datedTasks(records,start,end){
  const checks=new Map(records.filter(entry=>entry.kind==='taskLog').map(entry=>[entry.parent+entry.date,entry]));
  const tasks=records.filter(entry=>entry.kind==='task');
  const chosen=tasks.filter(entry=>!entry.recurrence&&entry.date>=start&&entry.date<=end);
  for(const entry of tasks.filter(entry=>entry.recurrence)){
    for(const cursor=localDate(start);dateKey(cursor)<=end;cursor.setDate(cursor.getDate()+1)){
      const day=dateKey(cursor);
      if(!eventOnDate(entry,day))continue;
      const check=checks.get(entry.id+day);
      chosen.push({...entry,occurrence:day,done:Boolean(check),check});
    }
  }
  return chosen;
}
