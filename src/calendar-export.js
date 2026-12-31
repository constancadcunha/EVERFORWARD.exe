// Builds iCalendar text. With a time zone, times are labeled for calendars that subscribe from elsewhere.
export function calendarText(records,{timeZone='',notes=true}={}) {
  const clean=text=>String(text||'').replace(/\\/g,'\\\\').replace(/\r?\n/g,'\\n').replace(/[,;]/g,'\\$&');
  const stamp=new Date().toISOString().replace(/[-:]|\.\d{3}/g,'');
  const zone=timeZone?';TZID='+timeZone:'';
  const lines=['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//EVERFORWARD.exe//EN','CALSCALE:GREGORIAN'];
  if(timeZone)lines.push('X-WR-CALNAME:EVERFORWARD.exe','X-WR-TIMEZONE:'+timeZone);
  for(const entry of records.filter(record=>record.kind==='event'&&record.date)){
    const day=entry.date.replaceAll('-','');
    lines.push('BEGIN:VEVENT','UID:'+entry.id+'@everforward','DTSTAMP:'+stamp,'SUMMARY:'+clean(entry.title));
    if(notes&&entry.notes)lines.push('DESCRIPTION:'+clean(entry.notes));
    if(entry.data?.place)lines.push('LOCATION:'+clean(entry.data.place));
    if(entry.time){
      lines.push('DTSTART'+zone+':'+day+'T'+entry.time.replace(':','')+'00');
      if(entry.duration)lines.push('DURATION:PT'+entry.duration+'M');
    }else lines.push('DTSTART;VALUE=DATE:'+day);
    if(entry.recurrence){
      let rule='RRULE:FREQ='+entry.recurrence.toUpperCase();
      if(entry.recurrenceEnd)rule+=';UNTIL='+entry.recurrenceEnd.replaceAll('-','')+(entry.time?'T235959'+(timeZone?'Z':''):'');
      lines.push(rule);
    }
    lines.push('END:VEVENT');
  }
  lines.push('END:VCALENDAR','');
  // RFC 5545 folds lines longer than 75 octets.
  return lines.map(line=>{
    if(octets(line)<=75)return line;
    let folded='',size=0;
    for(const letter of line){const width=octets(letter);if(size+width>74){folded+='\r\n ';size=1;}folded+=letter;size+=width;}
    return folded;
  }).join('\r\n');
}
const encoder=new TextEncoder();
const octets=text=>encoder.encode(text).length;
