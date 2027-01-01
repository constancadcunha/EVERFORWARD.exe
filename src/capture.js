import { dateKey,localDate } from './model.js';

const number={one:1,two:2,three:3,four:4,five:5,six:6,seven:7,eight:8,nine:9,ten:10};
const days=['sunday','monday','tuesday','wednesday','thursday','friday','saturday'];

function namedDate(text,today) {
  const match=String(text||'').trim().toLowerCase();
  if(!match||match==='today')return today;
  if(/^\d{4}-\d{2}-\d{2}$/.test(match))return match;
  const day=localDate(today);
  if(match==='yesterday')day.setDate(day.getDate()-1);
  else if(match==='tomorrow')day.setDate(day.getDate()+1);
  else{
    const index=days.indexOf(match);
    if(index<0)return today;
    day.setDate(day.getDate()+(index-day.getDay()+7)%7);
  }
  return dateKey(day);
}

// Both 18:00 and 6pm. Anything else is left for the person to fill in.
const clockWords='(\\d{1,2}(?::\\d{2})?\\s*[ap]m|\\d{1,2}:\\d{2})';
function clockTime(text) {
  const [,hour,minute='00',half]=String(text||'').match(/^(\d{1,2})(?::(\d{2}))?\s*([ap]m)?$/i)||[];
  if(!hour||Number(minute)>59||Number(hour)>(half?12:23)||half&&!Number(hour))return '';
  return String(half?Number(hour)%12+(/p/i.test(half)?12:0):Number(hour)).padStart(2,'0')+':'+minute;
}

export function proposeCapture(text,today,records=[]){
  const input=text.trim().replace(/[.!?]+$/,'');
  const dateSuffix='(?:\\s+(today|tomorrow|yesterday|monday|tuesday|wednesday|thursday|friday|saturday|sunday|\\d{4}-\\d{2}-\\d{2}))?';
  let match=input.match(new RegExp('^(?:i\\s+)?(?:drank|log)\\s+(\\d+|one|two|three|four|five|six|seven|eight|nine|ten)\\s+glass(?:es)?(?: of water)?'+dateSuffix+'$','i'));
  if(match){
    const amount=number[match[1].toLowerCase()]||Number(match[1]);
    return {kind:'water',title:amount+' glasses of water',amount,date:namedDate(match[2],today)};
  }
  match=input.match(new RegExp('^(?:i\\s+)?spent\\s+([€£$])?\\s*(\\d+(?:[.,]\\d{1,2})?)\\s*(EUR|USD|GBP)?\\s+on\\s+(.+?)'+dateSuffix+'$','i'));
  if(match)return {kind:'transaction',title:match[4],amount:-Number(match[2].replace(',','.')),currency:match[3]?.toUpperCase()||{'€':'EUR','£':'GBP','$':'USD'}[match[1]],date:namedDate(match[5],today)};
  match=input.match(new RegExp('^(?:i\\s+)?(finished reading|watched)\\s+(.+?)'+dateSuffix+'$','i'));
  if(match){
    const book=match[1].toLowerCase()==='finished reading';
    return {kind:book?'book':'movie',title:match[2],state:book?'Read':'Watched',done:true,date:namedDate(match[3],today)};
  }
  match=input.match(new RegExp('^(?:i\\s+)?(?:finished|read)\\s+(chapters?\\s+.+?)\\s+(?:of|in|from)\\s+(.+?)'+dateSuffix+'$','i'));
  if(match){
    const books=records.filter(entry=>entry.kind==='book'),reading=books.filter(entry=>entry.state==='Reading'),named=match[2].toLowerCase();
    const book=/^(?:my|the|this) book$/.test(named)?reading.length===1&&reading[0]:books.find(entry=>entry.title.toLowerCase()===named);
    if(book)return {kind:'readingSession',title:book.title,notes:'Finished '+match[1].toLowerCase()+'.',date:namedDate(match[3],today),data:{book:book.id}};
  }
  match=input.match(/^schedule\s+(\d+|one|two|three|four|five|six|seven|eight)\s+(hours?|minutes?)\s+for\s+(.+?)\s+on\s+([a-z]+|\d{4}-\d{2}-\d{2})(?:\s+at\s+(.+))?$/i);
  if(match&&(!match[5]||clockTime(match[5]))){
    const count=number[match[1].toLowerCase()]||Number(match[1]);
    return {kind:'event',title:match[3],date:namedDate(match[4],today),duration:/hour/i.test(match[2])?count*60:count,time:clockTime(match[5])};
  }
  match=input.match(new RegExp('^schedule\\s+(?:an?\\s+|my\\s+)?(.+?)\\s+(?:on\\s+|for\\s+)?(today|tomorrow|'+days.join('|')+'|\\d{4}-\\d{2}-\\d{2})(?:\\s+at\\s+'+clockWords+')?$','i'));
  if(match)return {kind:'event',title:match[1][0].toUpperCase()+match[1].slice(1),date:namedDate(match[2],today),duration:60,time:clockTime(match[3])};
  const day='(today|tomorrow|'+days.join('|')+'|\\d{4}-\\d{2}-\\d{2})';
  match=input.match(new RegExp('^remind me (?:to|about)\\s+(.+?)(?:\\s+(?:on\\s+)?'+day+')?(?:\\s+at\\s+'+clockWords+')?(?:\\s+(?:on\\s+)?'+day+')?$','i'));
  if(match)return {kind:'reminder',title:(match[1][0].toUpperCase()+match[1].slice(1)).slice(0,500),date:namedDate(match[2]||match[4],today),time:clockTime(match[3])};
  match=input.match(new RegExp('^i\\s+slept\\s+(?:for\\s+)?(\\d{1,2}(?:[.,]\\d{1,2})?|'+Object.keys(number).join('|')+')\\s*(?:hours?|h)(?:\\s+(?:last night|today))?$','i'));
  if(match){
    const amount=number[match[1].toLowerCase()]||Number(match[1].replace(',','.'));
    if(amount>0&&amount<=24)return {kind:'sleep',title:'Sleep',amount,date:today};
  }
  return null;
}

/* A page of loose thoughts, one to a line, without its bullets and numbers. Only a line that plainly says when is
   offered as a reminder or an appointment. Everything else stays undecided. */
export function thoughtsIn(text,today,records=[]) {
  const seen=new Set();
  return String(text||'').split(/\r?\n/).flatMap(line=>{
    const title=line.replace(/^\s*(?:(?:[-*•–—]|\d{1,3}[.)]|\[[ xX]?\]|[☐☑✓✔])\s*)+(?=\S)/,'').trim().slice(0,500);
    if(!title||!/[\p{L}\p{N}]/u.test(title)||seen.has(title.toLowerCase()))return [];
    seen.add(title.toLowerCase());
    // “Call Ana tomorrow at 10:00” says when as plainly as “remind me to”. Without an hour it is left alone.
    const timed=/\b(?:[01]?\d|2[0-3]):[0-5]\d\b|\bat \d{1,2} ?(?:am|pm)\b/i.test(title);
    const found=[proposeCapture(title,today,records),timed&&proposeCapture('remind me to '+title,today,records)].find(item=>item&&['reminder','event'].includes(item.kind)),when=found&&found.date&&found.time;
    return [when?{keep:true,kind:found.kind,title:found.title,date:found.date,time:found.time}:{keep:true,kind:'inbox',title,date:'',time:''}];
  }).slice(0,200);
}
