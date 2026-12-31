import ICAL from 'ical.js';
import { addDays,clockKey,dateKey } from './dates.js';

// Turns one event of an outside calendar into the fields kept here, and writes changes back into the original event,
// so alarms, colors and anything else this app doesn't know about stay as they were.
export const syncFields=['title','date','time','duration','recurrence','recurrenceEnd','place','notes'];
export const timing=['date','time','duration','recurrence','recurrenceEnd'];
export const eventFields=(record,notes)=>({title:record.title,date:record.date,time:record.time||'',duration:record.time?record.duration||0:0,recurrence:record.recurrence||'',recurrenceEnd:record.recurrenceEnd||'',place:record.data?.place||'',...(notes?{notes:record.notes||''}:{})});
const weekdays=['SU','MO','TU','WE','TH','FR','SA'];
const pad=value=>String(value).padStart(2,'0');
const compact=(day,time)=>day.replaceAll('-','')+(time?'T'+time.replace(':','')+'00':'');

const knownZone=zone=>{try{new Intl.DateTimeFormat('en',{timeZone:zone});return Boolean(zone);}catch{return false;}};
// Minutes a zone is ahead of UTC at one moment.
function offsetAt(instant,zone) {
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-GB',{timeZone:zone,year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(instant).map(({type,value})=>[type,value]));
  return Math.round((Date.UTC(parts.year,parts.month-1,parts.day,parts.hour,parts.minute)-Math.floor(instant/60000)*60000)/60000);
}
export function instantOf(day,time,zone) {
  const wall=Date.parse(day+'T'+time+':00Z');
  let instant=wall-offsetAt(wall,zone)*60000;
  instant=wall-offsetAt(instant,zone)*60000;
  return instant;
}
const utcStamp=instant=>new Date(instant).toISOString().replace(/[-:]|\.\d{3}/g,'');

export class Unsupported extends Error {}
function simpleRule(rule,start) {
  const frequency=rule.freq.toLowerCase();
  if(!['daily','weekly','monthly','yearly'].includes(frequency)||rule.count||(rule.interval||1)!==1)return '';
  // Many calendars repeat the obvious, such as “weekly, on Monday” for an event that starts on a Monday.
  const obvious={BYDAY:weekdays[new Date(start.toString().slice(0,10)+'T00:00:00Z').getUTCDay()],BYMONTHDAY:String(start.day),BYMONTH:String(start.month)};
  for(const [part,values] of Object.entries(rule.parts||{})){
    if(part==='WKST')continue;
    if(part==='BYDAY'&&frequency!=='weekly')return '';
    if([values].flat().length!==1||String([values].flat()[0])!==obvious[part])return '';
  }
  return frequency;
}
export function readEvent(text,zone,notes) {
  const calendar=new ICAL.Component(ICAL.parse(text));
  const events=calendar.getAllSubcomponents('vevent');
  if(events.length!==1)throw new Unsupported('changed repeats');
  const event=events[0],start=event.getFirstPropertyValue('dtstart');
  if(!start||event.hasProperty('recurrence-id')||event.hasProperty('exdate')||event.hasProperty('rdate')||event.getAllProperties('rrule').length>1)throw new Unsupported('changed repeats');
  // Changing an event with guests can send them messages, so those are never taken in.
  if(event.hasProperty('attendee'))throw new Unsupported('guests');
  if(event.getFirstPropertyValue('status')==='CANCELLED')throw new Unsupported('cancelled');
  const rule=event.getFirstPropertyValue('rrule'),recurrence=rule?simpleRule(rule,start):'';
  if(rule&&!recurrence)throw new Unsupported('repeats');
  const named=event.getFirstProperty('dtstart').getParameter('tzid')||'';
  const inUtc=start.zone?.tzid==='UTC';
  const foreign=!start.isDate&&(inUtc?!['UTC','Etc/UTC'].includes(zone):named&&named!==zone);
  if(foreign&&rule)throw new Unsupported('another time zone');
  let date=start.toString().slice(0,10),time=start.isDate?'':start.toString().slice(11,16);
  if(foreign){
    const instant=!inUtc&&knownZone(named)?instantOf(date,time,named):start.toJSDate().getTime();
    date=dateKey(instant,zone);time=clockKey(instant,zone);
  }
  let duration=0;
  if(!start.isDate){
    const end=event.getFirstPropertyValue('dtend'),length=event.getFirstPropertyValue('duration');
    duration=Math.round((length?length.toSeconds():end?end.subtractDateTz(start).toSeconds():0)/60);
    if(duration<0||duration>1440)throw new Unsupported('length');
  }
  const until=rule?.until;
  const recurrenceEnd=!until?'':until.isDate||until.zone?.tzid!=='UTC'?until.toString().slice(0,10):dateKey(until.toJSDate(),zone);
  const words=(name,limit)=>String(event.getFirstPropertyValue(name)||'').trim().slice(0,limit);
  return {title:words('summary',500)||'Calendar event',date,time,duration,recurrence,recurrenceEnd:recurrenceEnd&&recurrenceEnd<date?date:recurrenceEnd,place:words('location',2000),...(notes?{notes:words('description',30000)}:{})};
}
// Summer time rules for the year an event starts in. Calendars need them beside every repeating event with a named zone.
export function zoneText(zone,year) {
  const changes=[];
  let before=offsetAt(Date.UTC(year,0,1),zone);
  for(let hour=1;hour<=366*24;hour++){
    const instant=Date.UTC(year,0,1,hour),now=offsetAt(instant,zone);
    if(now!==before){changes.push({instant,from:before,to:now});before=now;}
  }
  const written=minutes=>(minutes<0?'-':'+')+pad(Math.floor(Math.abs(minutes)/60))+pad(Math.abs(minutes)%60);
  const low=Math.min(before,...changes.map(change=>change.to));
  const parts=changes.length===2?changes.map(change=>{
    const wall=new Date(change.instant+change.from*60000),day=wall.getUTCDate();
    const last=new Date(Date.UTC(year,wall.getUTCMonth()+1,0)).getUTCDate();
    const kind=change.to===low?'STANDARD':'DAYLIGHT';
    return ['BEGIN:'+kind,'DTSTART:'+utcStamp(wall).slice(0,-1),'TZOFFSETFROM:'+written(change.from),'TZOFFSETTO:'+written(change.to),
      'RRULE:FREQ=YEARLY;BYMONTH='+(wall.getUTCMonth()+1)+';BYDAY='+(day+7>last?-1:Math.ceil(day/7))+weekdays[wall.getUTCDay()],'END:'+kind];
  }).flat():['BEGIN:STANDARD','DTSTART:19700101T000000','TZOFFSETFROM:'+written(before),'TZOFFSETTO:'+written(before),'END:STANDARD'];
  return ['BEGIN:VTIMEZONE','TZID:'+zone,...parts,'END:VTIMEZONE'].join('\r\n');
}
// Writes only the named fields. Without an original it starts a new event.
export function writeEvent(original,fields,changed,zone,uid) {
  const calendar=new ICAL.Component(ICAL.parse(original||['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//EVERFORWARD.exe//EN','BEGIN:VEVENT','UID:'+uid,'END:VEVENT','END:VCALENDAR'].join('\r\n')));
  const event=calendar.getFirstSubcomponent('vevent');
  const line=(name,text)=>{event.removeAllProperties(name);if(text)event.addProperty(ICAL.Property.fromString(text));};
  for(const [field,name] of [['title','summary'],['place','location'],['notes','description']])if(changed.includes(field)){
    if(fields[field])event.updatePropertyWithValue(name,fields[field]);else event.removeAllProperties(name);
  }
  if(changed.some(field=>timing.includes(field))){
    const start=event.getFirstPropertyValue('dtstart'),end=event.getFirstPropertyValue('dtend');
    // An event over several whole days keeps its length when it moves.
    const days=start?.isDate&&end?.isDate?Math.max(1,Math.round(end.subtractDate(start).toSeconds()/86400)):1;
    event.removeAllProperties('duration');
    if(!fields.time){
      line('dtstart','DTSTART;VALUE=DATE:'+compact(fields.date));
      line('dtend','DTEND;VALUE=DATE:'+compact(addDays(fields.date,days)));
    }else{
      const begins=instantOf(fields.date,fields.time,zone),ends=begins+fields.duration*60000;
      // Repeats follow the clock on the wall, so they name the zone. One-time events are exact moments.
      const write=(name,instant)=>fields.recurrence?`${name};TZID=${zone}:${compact(dateKey(instant,zone),clockKey(instant,zone))}`:`${name}:${utcStamp(instant)}`;
      line('dtstart',write('DTSTART',begins));line('dtend',fields.duration?write('DTEND',ends):'');
      if(fields.recurrence&&!calendar.getAllSubcomponents('vtimezone').some(item=>item.getFirstPropertyValue('tzid')===zone))calendar.addSubcomponent(new ICAL.Component(ICAL.parse(zoneText(zone,Number(fields.date.slice(0,4))-1))));
    }
    line('rrule',fields.recurrence?'RRULE:FREQ='+fields.recurrence.toUpperCase()+(fields.recurrenceEnd?';UNTIL='+(fields.time?utcStamp(instantOf(fields.recurrenceEnd,'23:59',zone)):compact(fields.recurrenceEnd)):''):'');
  }
  const now=utcStamp(Date.now());
  line('dtstamp','DTSTAMP:'+now);line('last-modified','LAST-MODIFIED:'+now);
  if(original)event.updatePropertyWithValue('sequence',(Number(event.getFirstPropertyValue('sequence'))||0)+1);
  return calendar.toString()+'\r\n';
}
