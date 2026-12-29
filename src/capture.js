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

export function proposeCapture(text,today){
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
  match=input.match(/^schedule\s+(\d+|one|two|three|four|five|six|seven|eight)\s+(hours?|minutes?)\s+for\s+(.+?)\s+on\s+([a-z]+|\d{4}-\d{2}-\d{2})(?:\s+at\s+(\d{1,2}:\d{2}))?$/i);
  if(match){
    const count=number[match[1].toLowerCase()]||Number(match[1]);
    return {kind:'event',title:match[3],date:namedDate(match[4],today),duration:/hour/i.test(match[2])?count*60:count,time:match[5]?.padStart(5,'0')||''};
  }
  return null;
}
