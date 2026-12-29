import { Archive, Bell, BookOpen, Camera, Dumbbell, Film, Image, MapPin, CalendarDays, CloudSun, Folder, Heart, House, Newspaper, NotebookPen, Paperclip, Sparkles, Wallet } from 'lucide-react';

export const spaces = [
  ['home','Home',House,'My personal desktop.'],
  ['planner','Planner',CalendarDays,'Make room for what matters.',['task','event','project','reminder','planNote','focus']],
  ['future','Future',Sparkles,'Give the future somewhere to begin.',['goal','milestone','vision']],
  ['journal','Journal',NotebookPen,'A place to put the things on your mind.',['journal','reflection','intention']],
  ['wellness','Wellness',Heart,'Notice how you feel and what helps.',['habit','water','sleep','workout','meal','challenge','checkin','collection']],
  ['budget','Budget',Wallet,'Keep a record of what comes in and what goes out.',['transaction','budgetLimit','saving']],
  ['library','Library',BookOpen,'Keep the books, films and interests you want to come back to.',['book','movie','favorite','hobby','media']],
  ['archive','Archive',Archive,'Save the little things you want to remember.',['memory','trip','photostrip','attachment']],
  ['gazette','Gazette',Newspaper,'Set aside articles worth coming back to.',['article']],
  ['identity','Who I Am',Heart,'Keep track of what matters to you and how it changes.',['identity','lifeArea']],
  ['stats','Stats',Folder,'See what you’ve recorded over time.'],
];

export const kinds = {
  task:['Task','planner',CalendarDays],event:['Event','planner',CalendarDays],
  goal:['Goal','future',Sparkles],milestone:['Milestone','future',Folder],
  journal:['Journal entry','journal',NotebookPen],habit:['Habit','wellness',Heart],
  habitLog:['Habit check-in','wellness',Heart],water:['Water log','wellness',CloudSun],
  sleep:['Sleep log','wellness',CloudSun],transaction:['Transaction','budget',Wallet],
  media:['Library item','library',BookOpen],memory:['Memory','archive',Archive],
  collection:['Custom tracker','wellness',Folder],collectionEntry:['Tracker entry','wellness',Folder],
  taskLog:['Task completion','planner',CalendarDays],
  focus:['Focus session','planner',CalendarDays],planNote:['Planning note','planner',NotebookPen],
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
  article:['Saved article','gazette',Newspaper],attachment:['Attachment','archive',Paperclip],
};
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
  new Intl.DateTimeFormat('en-GB',{...options,timeZone}).format(date);
export function dateKey(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en',{year:'numeric',month:'2-digit',day:'2-digit',timeZone}).formatToParts(date);
  const fields = Object.fromEntries(parts.map(({type,value}) => [type,value]));
  return [fields.year,fields.month,fields.day].join('-');
}
export const localDate = (key) => new Date(key+'T12:00:00');
export const monthKey = (date) => [date.getFullYear(),String(date.getMonth()+1).padStart(2,'0')].join('-');
export const money = (value,currency='EUR') => new Intl.NumberFormat('en',{style:'currency',currency}).format(value);
export const route = () => {
  const key = location.hash.slice(1).split('/')[0];
  return spaces.some(([id]) => id === key) ? key : 'home';
};
export async function api(path,method='GET',body) {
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
  if (!response.ok) throw Object.assign(new Error(result.error || 'The request could not be completed.'),{status:response.status});
  return result;
}

export function eventOnDate(entry,day) {
  if(!['event','task'].includes(entry.kind)||!entry.date||day<entry.date||entry.recurrenceEnd&&day>entry.recurrenceEnd)return false;
  if(day===entry.date||entry.recurrence==='daily')return true;
  if(entry.recurrence==='weekly'){
    const elapsed=Date.parse(day+'T00:00:00Z')-Date.parse(entry.date+'T00:00:00Z');
    return elapsed%604800000===0;
  }
  if(entry.recurrence==='monthly')return day.slice(8)===entry.date.slice(8);
  if(entry.recurrence==='yearly')return day.slice(5)===entry.date.slice(5);
  return false;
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

export function downloadCalendar(records) {
  const clean=text=>String(text||'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/[,;]/g,'\\$&');
  const stamp=new Date().toISOString().replace(/[-:]|\.\d{3}/g,'');
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Constanca Cunha//EVERFORWARD.exe//EN','CALSCALE:GREGORIAN'];
  for(const entry of records.filter(record=>record.kind==='event'&&record.date)){
    const day=entry.date.replaceAll('-','');
    lines.push('BEGIN:VEVENT','UID:'+entry.id+'@everforward','DTSTAMP:'+stamp,'SUMMARY:'+clean(entry.title));
    if(entry.notes)lines.push('DESCRIPTION:'+clean(entry.notes));
    if(entry.time){
      lines.push('DTSTART:'+day+'T'+entry.time.replace(':','')+'00');
      if(entry.duration)lines.push('DURATION:PT'+entry.duration+'M');
    }else lines.push('DTSTART;VALUE=DATE:'+day);
    if(entry.recurrence){
      let rule='RRULE:FREQ='+entry.recurrence.toUpperCase();
      if(entry.recurrenceEnd)rule+=';UNTIL='+entry.recurrenceEnd.replaceAll('-','')+(entry.time?'T235959':'');
      lines.push(rule);
    }
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR','');
  const url=URL.createObjectURL(new Blob([lines.join('\r\n')],{type:'text/calendar'}));
  const link=document.createElement('a');
  link.href=url;link.download='everforward-calendar.ics';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}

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
