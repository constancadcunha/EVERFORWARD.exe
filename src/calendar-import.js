import ICAL from 'ical.js';
import { clockKey,dateKey } from './dates.js';

const supported=new Set(['daily','weekly','monthly','yearly']);

export function parseCalendar(source, timeZone=Intl.DateTimeFormat().resolvedOptions().timeZone){
  const calendar=new ICAL.Component(ICAL.parse(source));
  const events=calendar.getAllSubcomponents('vevent');
  const records=[];
  const omitted=[];
  for(const component of events){
    const event=new ICAL.Event(component);
    const title=String(event.summary||'Calendar event').trim();
    try{
      const start=event.startDate;
      const rule=component.getFirstPropertyValue('rrule');
      const timezoneId=component.getFirstProperty('dtstart')?.getParameter('tzid');
      const zone=timezoneId||start?.zone?.tzid;
      if(!start||event.isRecurrenceException()||component.hasProperty('exdate')||component.hasProperty('rdate')||component.getAllProperties('rrule').length>1)throw new Error('exception dates or a missing start');
      if(rule&&(!supported.has(rule.freq.toLowerCase())||rule.count||(rule.interval||1)!==1||Object.keys(rule.parts||{}).length))throw new Error('complex recurrence');
      if(zone&&!['floating','UTC','Z'].includes(zone)&&zone!==timeZone&&!start.isDate)throw new Error('event has a different named time zone');
      if(rule&&['UTC','Z'].includes(zone)&&!['UTC','Etc/UTC'].includes(timeZone))throw new Error('recurrence in a different time zone');
      let date=start.toString().slice(0,10);
      let time=start.isDate?'':start.toString().slice(11,16);
      if(!start.isDate&&['UTC','Z'].includes(zone)){
        const instant=start.toJSDate();
        date=dateKey(instant,timeZone);
        time=new Intl.DateTimeFormat('en-GB',{timeZone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(instant);
      }
      const duration=start.isDate?0:Math.round((event.duration?.toSeconds()||0)/60);
      if(duration>1440||duration<0)throw new Error('duration outside supported range');
      records.push({kind:'event',title: String(title),date,time,notes:event.description||'',duration,recurrence:rule?.freq.toLowerCase()||'',recurrenceEnd:rule?.until?.toString().slice(0,10)||''});
    }catch(error){omitted.push(String(title)+' ('+error.message+')');}
  }
  return {records,omitted};
}

// Lists every occurrence of a subscribed calendar in a date range, including complex repeats and exceptions.
export function expandCalendar(source,from,to,timeZone=Intl.DateTimeFormat().resolvedOptions().timeZone){
  const calendar=new ICAL.Component(ICAL.parse(source));
  for(const zone of calendar.getAllSubcomponents('vtimezone')){
    const id=zone.getFirstPropertyValue('tzid');
    if(id&&!ICAL.TimezoneService.has(id))ICAL.TimezoneService.register(id,new ICAL.Timezone(zone));
  }
  const components=calendar.getAllSubcomponents('vevent');
  const changed=new Map();
  for(const component of components){
    const event=new ICAL.Event(component);
    if(event.isRecurrenceException())changed.set(event.uid,[...changed.get(event.uid)||[],component]);
  }
  const found=[];
  const place=(event,start,end)=>{
    const floating=!start.zone||start.zone.tzid==='floating';
    const instant=start.isDate||floating?null:start.toJSDate();
    const date=instant?dateKey(instant,timeZone):start.toString().slice(0,10);
    if(date<from||date>to)return;
    found.push({title:String(event.summary||'Busy').trim(),date,time:start.isDate?'':instant?clockKey(instant,timeZone):start.toString().slice(11,16),duration:start.isDate?0:Math.max(0,Math.min(1440,Math.round(end.subtractDate(start).toSeconds()/60)))});
  };
  for(const component of components){
    const event=new ICAL.Event(component,{exceptions:(changed.get(component.getFirstPropertyValue('uid'))||[]).map(item=>new ICAL.Event(item))});
    if(event.isRecurrenceException()||!event.startDate||component.getFirstPropertyValue('status')==='CANCELLED')continue;
    if(!event.isRecurring()){place(event,event.startDate,event.endDate);continue;}
    const repeat=event.iterator();
    for(let next,count=0;count<6000&&(next=repeat.next());count++){
      if(next.toString().slice(0,10)>to)break;
      if(next.toString().slice(0,7)<from.slice(0,7))continue;
      const detail=event.getOccurrenceDetails(next);
      if(detail.item.component.getFirstPropertyValue('status')!=='CANCELLED')place(detail.item,detail.startDate,detail.endDate);
    }
  }
  return found.sort((a,b)=>(a.date+a.time).localeCompare(b.date+b.time)).slice(0,3000);
}
