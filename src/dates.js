// Calendar arithmetic shared by the server and the client. Dates are plain YYYY-MM-DD keys.
export function dateKey(date, timeZone) {
  const parts = new Intl.DateTimeFormat('en',{year:'numeric',month:'2-digit',day:'2-digit',timeZone}).formatToParts(date);
  const fields = Object.fromEntries(parts.map(({type,value}) => [type,value]));
  return [fields.year,fields.month,fields.day].join('-');
}
export const clockKey = (date, timeZone) => new Intl.DateTimeFormat('en-GB',{timeZone,hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(date);
export const localDate = (key) => new Date(key+'T12:00:00');
// How dates and numbers are written. The words of the interface stay in English.
export const regions = {'en-GB':'English (UK)','en-US':'English (US)','pt-PT':'Português (Portugal)','pt-BR':'Português (Brasil)','es-ES':'Español','fr-FR':'Français','de-DE':'Deutsch','it-IT':'Italiano','nl-NL':'Nederlands'};
let region = 'en-GB';
export const setRegion = (value) => { region=regions[value]?value:'en-GB'; };
export const currentRegion = () => region;
export const shortDate = (key) => key?new Intl.DateTimeFormat(region,{day:'numeric',month:'short',year:'numeric'}).format(localDate(key)):'';
const utc = (key) => Date.parse(key+'T00:00:00Z');
export const daysBetween = (from,to) => Math.round((utc(to)-utc(from))/86400000);
export const addDays = (key,count) => new Date(utc(key)+count*86400000).toISOString().slice(0,10);
export const weekday = (key) => (new Date(utc(key)).getUTCDay()+6)%7; // Monday is 0.
export const weekStart = (key) => addDays(key,-weekday(key));
export const monthDays = (month) => new Date(Date.UTC(Number(month.slice(0,4)),Number(month.slice(5,7)),0)).getUTCDate();
export const monthEnd = (month) => month.slice(0,7)+'-'+String(monthDays(month)).padStart(2,'0');
export function addMonths(key,count) {
  const index = Number(key.slice(0,4))*12+Number(key.slice(5,7))-1+count;
  const month = String(Math.floor(index/12)).padStart(4,'0')+'-'+String(index%12+1).padStart(2,'0');
  return month+'-'+String(Math.min(Number(key.slice(8,10)),monthDays(month))).padStart(2,'0');
}
export const minutesOf = (time) => { const [hour,minute]=time.split(':').map(Number); return hour*60+minute; };
export const timeOf = (minutes) => String(Math.floor(minutes/60)).padStart(2,'0')+':'+String(minutes%60).padStart(2,'0');
export function* daysIn(start,end) { for (let day=start; day<=end; day=addDays(day,1)) yield day; }

export function repeatsOn(entry,day) {
  if(!entry.date||day<entry.date||entry.recurrenceEnd&&day>entry.recurrenceEnd)return false;
  if(day===entry.date)return true;
  // A payment can come every two weeks, every three months, every two years. Everything else repeats each time.
  const every=entry.kind==='recurring'&&entry.data?.every>1?entry.data.every:1;
  if(every>1&&['monthly','yearly'].includes(entry.recurrence)&&monthsBetween(entry.date,day)%(entry.recurrence==='yearly'?every*12:every))return false;
  if(entry.recurrence==='daily')return daysBetween(entry.date,day)%every===0;
  if(entry.recurrence==='weekly')return daysBetween(entry.date,day)%(7*every)===0;
  // Months without this date use their last day, so a rent payment on the 31st is never skipped.
  if(entry.recurrence==='monthly')return day===addMonths(entry.date,monthsBetween(entry.date,day));
  if(entry.recurrence==='yearly')return day.slice(5)===entry.date.slice(5);
  return false;
}
export const monthsBetween = (from,to) => (Number(to.slice(0,4))-Number(from.slice(0,4)))*12+Number(to.slice(5,7))-Number(from.slice(5,7));
export function nextRepeat(entry,after) {
  if(!entry.recurrence)return entry.date>after?entry.date:null;
  let day=entry.date>after?entry.date:addDays(after,1);
  for(let i=0;i<370*(entry.kind==='recurring'?Math.max(8,(entry.data?.every||1)+1):8);i++,day=addDays(day,1)){
    if(entry.recurrenceEnd&&day>entry.recurrenceEnd)return null;
    if(repeatsOn(entry,day))return day;
  }
  return null;
}
// Calendar events and tasks follow iCalendar rules: a monthly event on the 31st skips shorter months.
export function eventOnDate(entry,day) {
  if(!['event','task'].includes(entry.kind)||!repeatsOn(entry,day))return false;
  return entry.recurrence!=='monthly'||day.slice(8)===entry.date.slice(8);
}
