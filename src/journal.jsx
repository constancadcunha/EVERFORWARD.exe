import React,{ useEffect,useMemo,useRef,useState } from 'react';
import { CalendarDays,ChevronLeft,ChevronRight,Plus } from './glyphs.js';
import { fullDate,kinds,localDate,plural } from './model';
import { usePhone,useTab } from './components';
import { JournalRoom } from './rooms';
import { useDesk } from './desk';
import { addDays,addMonths,daysIn,monthEnd,weekday } from './dates';
import { Page,Segments,useKept,useSub } from './page';
import { Pieces } from './pieces';
import { InkView } from './ink';
import { hasInk } from './strokes.js';
import { MoodFace,moodName } from './nightstand';
import { DayMoods,clockOf,useMoods } from './moods';
import { Notebook } from './notebook';
import { Letters } from './letters';
import { Reflections } from './reflections';
import { Intentions } from './intentions';
import { dayOf,meanMood,ownTitle } from './pages';

// The hour only says something when a page was written on its own day.
const wroteThen=(entry,day,zone)=>entry.created&&dayOf({...entry,date:''},zone)===day;
const shownKinds=['journal','reflection','intention','affirmation','evidence','letter','memory','photostrip'];
const longDay=day=>fullDate(localDate(day),undefined,{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const monthNames=Array.from({length:12},(_,index)=>fullDate(new Date(2024,index,15),undefined,{month:'short'}));
/* One day, chosen on either view: the moods, and everything that was written. */
function DayPanel({day}) {
  const {today,edit,zone}=useDesk(),{byDay}=useDays(),list=byDay.get(day)||[],pages=list.filter(entry=>entry.kind==='journal'),others=list.filter(entry=>entry.kind!=='journal'),later=day>today;
  return <section className="day-panel" aria-label={'What is kept on '+longDay(day)} data-day={day}><header><h3>{longDay(day)}</h3></header>
    {later?<><p className="muted">This day hasn’t come yet.</p><button type="button" className="button" onClick={()=>edit('letter',null,{date:today,data:{type:'Letter to future me',opens:day}})}>Write a letter to open then</button></>:<>
      <button type="button" className={pages.length?'button':'primary'} onClick={()=>edit('journal',null,{date:day})}><Plus size={14}/>{pages.length?'Write another page':'Write for this day'}</button>
      {pages.map(entry=><article className="day-page" key={entry.id} data-record={entry.id}><h4><button type="button" className="card-title" onClick={()=>edit('journal',entry)}>{ownTitle(entry)||'A page with no title'}</button></h4><small>{[wroteThen(entry,day,zone)&&clockOf(entry,zone),entry.data?.notebook].filter(Boolean).join(' · ')}</small>{entry.notes&&<p>{entry.notes.slice(0,420)}{entry.notes.length>420?'…':''}</p>}{hasInk(entry.data?.ink)&&<InkView ink={entry.data.ink} className="ink-scrap"/>}<Pieces page={entry}/></article>)}
      {others.length>0&&<ul className="day-others">{others.map(entry=><li key={entry.id}><button type="button" onClick={()=>edit(entry.kind,entry)}><small>{kinds[entry.kind][0]}</small><span>{entry.title}</span></button></li>)}</ul>}
      {!list.length&&<p className="muted">Nothing written on this day.</p>}
      <div className="day-feel"><h4>How it felt</h4><DayMoods key={day} day={day}/></div></>}</section>;
}
function useDays() {
  const {records,zone}=useDesk();
  return useMemo(()=>{const byDay=new Map();for(const entry of records)if(shownKinds.includes(entry.kind)&&!entry.data?.archived){const day=dayOf(entry,zone);if(day)byDay.set(day,[...byDay.get(day)||[],entry]);}return {byDay};},[records,zone]);
}
// The same keys on both views: arrows move through days, Page Up and Page Down through months or years.
const moveBy=(event,day,steps)=>{const to={...steps,Home:()=>day.slice(0,7)+'-01',End:()=>monthEnd(day)}[event.key];if(!to)return '';event.preventDefault();return to();};
function MonthGrid({day,setDay,grid}) {
  const {today}=useDesk(),{byDay}=useDays(),moods=useMoods(),first=day.slice(0,7)+'-01',days=[...daysIn(first,monthEnd(first))],blank=weekday(first),rows=Math.ceil((blank+days.length)/7);
  const describe=key=>{const list=byDay.get(key)||[],mood=meanMood(moods.get(key)),pages=list.filter(entry=>entry.kind==='journal').length,photos=list.some(entry=>entry.assets?.length||entry.asset);return [longDay(key),key===today&&'today',pages&&plural(pages,'page'),list.length-pages&&plural(list.length-pages,'other thing'),mood&&'mood '+moodName(mood).toLowerCase(),photos&&'with pictures',!list.length&&!mood&&(key>today?'not yet':'nothing kept')].filter(Boolean).join(', ');};
  const press=event=>{const to=moveBy(event,day,{ArrowLeft:()=>addDays(day,-1),ArrowRight:()=>addDays(day,1),ArrowUp:()=>addDays(day,-7),ArrowDown:()=>addDays(day,7),PageUp:()=>addMonths(day,-1),PageDown:()=>addMonths(day,1)});if(to)setDay(to,true);};
  return <div className="journal-month" role="group" aria-label={fullDate(localDate(first),undefined,{month:'long',year:'numeric'})} ref={grid} onKeyDown={press} style={{'--rows':rows}}>{['Mon','Tue','Wed','Thu','Fri','Sat','Sun'].map(name=><span className="weekday" key={name} aria-hidden="true">{name}</span>)}{Array.from({length:blank},(_,index)=><span key={'b'+index} className="no-day"/>)}
    {days.map(key=>{const list=byDay.get(key)||[],mood=meanMood(moods.get(key)),pages=list.filter(entry=>entry.kind==='journal').length,others=list.length-pages,photos=list.some(entry=>entry.assets?.length||entry.asset);return <button type="button" key={key} data-key={key} tabIndex={key===day?0:-1} aria-pressed={key===day} aria-current={key===today?'date':undefined} className={key>today?'later':undefined} aria-label={describe(key)} title={describe(key)} onClick={()=>setDay(key)}><b>{Number(key.slice(8))}</b>{mood>0&&<MoodFace value={mood} size={18} quiet/>}<span className="day-signs" aria-hidden="true">{pages>0&&<i className="wrote"/>}{others>0&&<i className="other"/>}{photos&&<i className="photo"/>}</span></button>;})}</div>;
}
/* A whole year, a row for each month and a square for each day. A phone turns it on its side. */
function YearPixels({day,setDay,grid,numbers}) {
  const {today}=useDesk(),moods=useMoods(),phone=usePhone(),{byDay}=useDays(),year=day.slice(0,4),two=number=>String(number).padStart(2,'0');
  const pixel=(month,date)=>{
    const key=year+'-'+two(month)+'-'+two(date);
    if(key>monthEnd(year+'-'+two(month)+'-01'))return <td key={key} className="no-day" aria-hidden="true"/>;
    const checks=moods.get(key),mood=meanMood(checks),wrote=(byDay.get(key)||[]).some(entry=>entry.kind==='journal'),label=[longDay(key),mood?moodName(mood)+(checks.length>1?', the average of '+checks.length+' check-ins':''):key>today?'not yet':'no check-in',wrote&&'a page was written'].filter(Boolean).join(', ');
    return <td key={key}><button type="button" data-key={key} data-mood={mood||undefined} data-later={key>today||undefined} tabIndex={key===day?0:-1} aria-pressed={key===day} aria-current={key===today?'date':undefined} aria-label={label} title={label} onClick={()=>setDay(key)}>{numbers&&mood?mood:''}</button></td>;
  };
  const press=event=>{const byDayStep=step=>{const next=addDays(day,step);return next.slice(0,4)===year?next:day;},byMonth=step=>{const next=addMonths(day,step);return next.slice(0,4)===year?next:day;};const across=phone?byMonth:byDayStep,down=phone?byDayStep:byMonth;const to=moveBy(event,day,{ArrowLeft:()=>across(-1),ArrowRight:()=>across(1),ArrowUp:()=>down(-1),ArrowDown:()=>down(1),PageUp:()=>addMonths(day,-12),PageDown:()=>addMonths(day,12)});if(to)setDay(to,true);};
  const months=Array.from({length:12},(_,index)=>index+1),dates=Array.from({length:31},(_,index)=>index+1);
  return <div className="year-pixels" ref={grid} onKeyDown={press}><table aria-label={'Moods in '+year}>{phone?<><thead><tr><td/>{months.map(item=><th scope="col" key={item}><span aria-hidden="true">{monthNames[item-1][0]}</span><span className="visually-hidden">{monthNames[item-1]}</span></th>)}</tr></thead><tbody>{dates.map(date=><tr key={date}><th scope="row">{date}</th>{months.map(item=>pixel(item,date))}</tr>)}</tbody></>:<><thead><tr><td/>{dates.map(date=><th scope="col" key={date}>{date}</th>)}</tr></thead><tbody>{months.map(item=><tr key={item}><th scope="row">{monthNames[item-1]}</th>{dates.map(date=>pixel(item,date))}</tr>)}</tbody></>}</table></div>;
}
const MoodKey=({numbers,setNumbers})=><div className="mood-key"><ul aria-label="What the colors mean">{[1,2,3,4,5].map(value=><li key={value}><i data-mood={value}/>{moodName(value)}</li>)}<li><i/>No check-in</li><li><i data-later/>Not yet</li></ul><label className="inline"><input type="checkbox" checked={numbers} onChange={event=>setNumbers(event.target.checked)}/>Show numbers, 1 to 5</label></div>;
/* One chosen day is behind everything on this page. The month, the year and the panel all follow from it, so they always agree. */
function CalendarView() {
  const {today}=useDesk(),[sub,go]=useSub('calendar'),pixels=sub==='pixels',[day,put]=useState(today),[kept,keep]=useKept('pixel-numbers','off'),grid=useRef(),follow=useRef(false),step=pixels?12:1,word=pixels?'year':'month';
  const setDay=(next,byKey)=>{follow.current=Boolean(byKey);put(next);};
  useEffect(()=>{if(!follow.current)return;follow.current=false;grid.current?.querySelector(`[data-key="${day}"]`)?.focus();},[day]);
  const title=pixels?day.slice(0,4):fullDate(localDate(day),undefined,{month:'long',year:'numeric'}),here=pixels?day.slice(0,4)===today.slice(0,4):day.slice(0,7)===today.slice(0,7);
  return <Page fill file="calendar.exe" icon={CalendarDays} className="days-page" bar={<><Segments label="View" items={{'':'Calendar',pixels:'Year in Pixels'}} value={pixels?'pixels':''} onChange={go}/><span className="bar-group month-turn"><button type="button" className="square" aria-label={'Previous '+word} onClick={()=>setDay(addMonths(day,-step))}><ChevronLeft size={14}/></button><h3 aria-live="polite">{title}</h3><button type="button" className="square" aria-label={'Next '+word} onClick={()=>setDay(addMonths(day,step))}><ChevronRight size={14}/></button></span><span className="bar-group bar-end"><button type="button" className="button" disabled={here&&day===today} onClick={()=>setDay(today)}>Today</button></span></>}>
    <div className="days-spread" data-view={pixels?'pixels':'month'}><div className="days-main">{pixels?<><YearPixels {...{day,setDay,grid}} numbers={kept==='on'}/><MoodKey numbers={kept==='on'} setNumbers={on=>keep(on?'on':'off')}/><p className="muted pixel-words">An empty square is only a day without a check-in, and a heavy one isn’t a failure. Moods come from your check-ins, the same ones as in Wellness. Several in one day show as their average.</p></>:<><MonthGrid {...{day,setDay,grid}}/><ul className="day-key" aria-hidden="true"><li><i className="wrote"/>A page</li><li><i className="other"/>Something else</li><li><i className="photo"/>Pictures</li></ul></>}</div><DayPanel day={day}/></div></Page>;
}
export function Journal() {
  const [tab,setTab]=useTab('journal');
  const Room={room:JournalRoom,entries:Notebook,calendar:CalendarView,letters:Letters,reflections:Reflections,intentions:Intentions}[tab];
  return <div className="workbench"><Room go={setTab}/></div>;
}
