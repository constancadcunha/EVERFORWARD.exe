import ICAL from 'ical.js';
import { dateKey } from './model.js';

const supported=new Set(['daily','weekly','monthly','yearly']);

export function parseCalendar(source, timeZone=Intl.DateTimeFormat().resolvedOptions().timeZone){
  const calendar=new ICAL.Component(ICAL.parse(source));
  const events=calendar.getAllSubcomponents('vevent');
  const records=[];
  const omitted=[];
  for(const component of events){
    const event=new ICAL.Event(component);
    const title=event.summary||'Calendar event';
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
