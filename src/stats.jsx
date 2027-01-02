import React,{ useMemo,useRef,useState } from 'react';
import { Observatory } from './rooms';
import { ArrowDownToLine,ChartColumn } from './glyphs.js';
import { calendarEntries,datedTasks,downloadTable,money,shortDate } from './model';
import { Empty,Tabs,TextButton,Window,useLayout,usePhone,useTab } from './components';
import { useDesk } from './desk';
import { addDays,addMonths,daysIn,monthEnd,weekStart } from './dates';
import { bucketsFor,dayOf,goalProgress,habitMet,habitPlanned,isOpen,series,taskMinutes,yearsCompared } from './engine';
import { BarList,Meter,TimeChart } from './charts';
import { mlOf } from './wellness';
import { Review } from './review';

export const periods={day:'Today',week:'This week',month:'This month',quarter:'This quarter',year:'This year',all:'All time'};
export function periodRange(period,today,records) {
  const year=today.slice(0,4);
  const quarter=String(Math.floor((Number(today.slice(5,7))-1)/3)*3+1).padStart(2,'0');
  const earliest=()=>records.map(dayOf).filter(Boolean).sort()[0]||today;
  const start={day:today,week:weekStart(today),month:today.slice(0,7)+'-01',quarter:year+'-'+quarter+'-01',year:year+'-01-01',all:earliest()}[period];
  const end={day:today,week:addDays(weekStart(today),6),month:monthEnd(today),quarter:monthEnd(addMonths(year+'-'+quarter+'-01',2)),year:year+'-12-31',all:today}[period];
  return [start>end?end:start,end];
}
const count=(items,name)=>{const totals=new Map();for(const item of items){const key=name(item);if(key)totals.set(key,(totals.get(key)||0)+1);}return [...totals].map(([label,value])=>({name:label,value})).sort((a,b)=>b.value-a.value);};
// The period in a few sentences. Anything without a record is named as unrecorded, not counted as nothing.
const chapters=[['Things that got done',['Tasks finished','Focus hours','Milestones reached','Goals completed','Deadlines met']],['Looking after yourself',['Habit check-ins','Workouts']],['What you took in',['Books finished','Films and series','Concerts']],['What you kept',['Journal entries','Memories saved','Trips']]];
function Almanac({counts}) {
  const known=new Map(counts),named=new Set(chapters.flatMap(([,names])=>names)),all=[...chapters,['And also',counts.map(([name])=>name).filter(name=>!named.has(name))]];
  const empty=counts.filter(([,value])=>!value).map(([name])=>name.toLowerCase());
  return <div className="almanac">{all.map(([title,names])=>{const found=names.filter(name=>known.get(name));return found.length>0&&<section key={title}><h3>{title}</h3><dl>{found.map(name=><div key={name}><dt>{name}</dt><dd>{known.get(name)}</dd></div>)}</dl></section>;})}{empty.length>0&&<p className="muted">Nothing recorded for {new Intl.ListFormat('en',{type:'conjunction'}).format(empty)}.</p>}</div>;
}
export function Stats() {
  const {records,today,profile,edit,statsPeriod:period,setStatsPeriod}=useDesk();
  const currency=profile?.currency||'EUR';
  const view=useMemo(()=>{
    const [start,end]=periodRange(period,today,records);
    const buckets=bucketsFor(start,end);
    const inside=records.filter(entry=>dayOf(entry)>=start&&dayOf(entry)<=end);
    const of=(...kinds)=>inside.filter(entry=>kinds.includes(entry.kind));
    const finished=(...kinds)=>of(...kinds).filter(entry=>entry.done);
    const over=(entries,value,combine)=>series(entries,buckets,value,combine);
    const tasks=[...finished('task').filter(entry=>!entry.recurrence),...of('taskLog')];
    // Water and sleep are daily habits, so several logs in one day are added together before averaging.
    const perDay=(entries,value)=>{const days=new Map();for(const entry of entries)days.set(entry.date,(days.get(entry.date)||0)+value(entry));return [...days].map(([date,amount])=>({date,amount}));};
    const habits=new Map(records.filter(entry=>entry.kind==='habit').map(entry=>[entry.id,entry]));
    const met=of('habitLog').filter(entry=>habitMet(habits.get(entry.parent),entry));
    const spending=of('transaction').filter(entry=>(entry.currency||currency)===currency);
    const timed=finished('task').filter(entry=>entry.estimate&&taskMinutes(entry,records));
    const minutes=[...of('focus').map(entry=>({name:'Focus',value:entry.amount})),...of('workout').filter(entry=>entry.done).map(entry=>({name:'Movement',value:entry.amount})),...of('hobbyEntry').map(entry=>({name:'Hobbies',value:entry.data?.minutes})),...of('calm').map(entry=>({name:'Calm',value:entry.data?.minutes})),...of('readingSession').map(entry=>({name:'Reading',value:entry.data?.minutes})),...of('screenTime').map(entry=>({name:'Screen time',value:entry.data?.minutes}))].filter(item=>item.value);
    const balance=[...minutes.reduce((map,item)=>map.set(item.name,(map.get(item.name)||0)+item.value),new Map())].map(([name,value])=>({name,value:Math.round(value/6)/10})).sort((a,b)=>b.value-a.value);
    const known=new Map(records.map(entry=>[entry.id,entry]));
    // A session belongs to the life area of its task, or of the goal that task works toward.
    const areaOf=entry=>{for(let item=known.get(entry.data?.task),i=0;item&&i<6;item=known.get(item.parent),i++)if(item.data?.lifeArea)return item.data.lifeArea;return '';};
    const areas=[...of('focus').reduce((map,entry)=>{const area=areaOf(entry);return area?map.set(area,(map.get(area)||0)+entry.amount):map;},new Map())].map(([name,value])=>({name,value:Math.round(value/6)/10})).filter(item=>item.value).sort((a,b)=>b.value-a.value);
    // Workload is what was put on the calendar and what tasks were expected to take, whether or not they happened.
    const planned=datedTasks(records,start,end).filter(entry=>entry.estimate&&entry.state!=='archived').map(entry=>({date:entry.occurrence||entry.date,amount:entry.estimate/60}));
    const booked=calendarEntries(records,start,end).filter(entry=>entry.duration).map(entry=>({date:entry.occurrence,amount:entry.duration/60}));
    const names=new Map(records.filter(entry=>['skill','recipe'].includes(entry.kind)).map(entry=>[entry.id,entry.title]));
    const practice=of('focus').filter(entry=>names.has(entry.data?.skill));
    const trips=records.filter(entry=>entry.kind==='trip'&&entry.date&&entry.date<=today&&entry.state!=='archived');
    const away=trips.flatMap(entry=>[...daysIn([entry.date,start].sort()[1],[entry.data?.ends||entry.date,end,today].sort()[0])].map(date=>({date})));
    const visits=trips.filter(entry=>entry.date<=end&&(entry.data?.ends||entry.date)>=start);
    const tidy=value=>Math.round(value*10)/10;
    const labels=buckets.map(bucket=>bucket.label);
    const rate=met.length?Math.round(met.length/Math.max(met.length,[...habits.values()].filter(habit=>habit.state!=='archived'&&habit.data?.frequency!=='Times per week').reduce((sum,habit)=>{const began=[start,habit.created?.slice(0,10)||start].sort()[1];let planned=0;for(const day of daysIn(began,[end,today].sort()[0]))if(habitPlanned(habit,day))planned++;return sum+planned;},0))*100):null;
    const chart=(title,values,options={})=>({title,labels,series:[{name:options.unit||title,values}],...options});
    const money2=value=>money(value,currency);
    return {start,end,counts:[
      ['Tasks finished',tasks.length],['Focus hours',of('focus').length?Math.round(of('focus').reduce((sum,entry)=>sum+entry.amount,0)/6)/10:null],['Milestones reached',finished('milestone').length||null],['Goals completed',finished('goal').length||null],['Habit check-ins',met.length||null],['Workouts',finished('workout').length||null],['Books finished',finished('book').length||null],['Films and series',finished('movie','series').length||null],['Journal entries',of('journal','reflection','letter').length||null],['Memories saved',of('memory','photostrip').length||null],['Trips',finished('trip').length||null],['Concerts',of('concert').length||null],['Deadlines met',finished('task','project','careerItem').filter(entry=>entry.data?.due&&dayOf(entry)<=entry.data.due).length||null],['New interests',records.filter(entry=>['hobby','favorite'].includes(entry.kind)&&entry.created?.slice(0,10)>=start&&entry.created.slice(0,10)<=end).length||null],
    ],groups:[
      ['Getting things done',[chart('Tasks finished',over(tasks)),chart('Focus minutes',over(of('focus'),entry=>entry.amount)),timed.length?{title:'Planned and actual minutes',note:'Finished tasks that have both times',labels,series:[{name:'Planned',values:over(timed,entry=>entry.estimate)},{name:'Actual',values:over(timed,entry=>taskMinutes(entry,records))}]}:null,planned.length||booked.length?{title:'Workload',note:'Hours of estimated tasks and timed events',labels,series:[{name:'Tasks',values:over(planned,entry=>entry.amount).map(value=>value===null?null:tidy(value))},{name:'Events',values:over(booked,entry=>entry.amount).map(value=>value===null?null:tidy(value))}]}:null]],
      ['Growing',[chart('Skill practice',over(practice,entry=>entry.amount),{note:'Minutes from focus sessions linked to a skill',unit:'Minutes'}),chart('Goals and milestones reached',over(finished('goal','milestone'))),chart('Courses finished',over(finished('course')))]],
      ['How you’ve been',[of('checkin').length?{title:'Mood and energy',note:'Average of your check-ins, from 1 to 5',type:'line',max:5,labels,series:[{name:'Mood',values:over(of('checkin').filter(entry=>entry.rating),entry=>entry.rating,'mean')},{name:'Energy',values:over(of('checkin').filter(entry=>entry.energy),entry=>entry.energy,'mean')}]}:null,chart('Hours slept',over(perDay(of('sleep').filter(entry=>!entry.data?.nap),entry=>entry.amount),entry=>entry.amount,'mean'),{note:'Average per logged night',type:'line',unit:'Hours'}),chart('Water',over(perDay(of('water'),entry=>mlOf(entry,profile)/1000),entry=>entry.amount,'mean'),{note:'Average liters per logged day',unit:'Liters'}),chart('Journal entries',over(of('journal','reflection'))),chart('Workouts',over(finished('workout'))),chart('Meals',over(of('meal')),{note:'Meals you planned or logged'}),chart('Habit check-ins',over(met),{note:rate===null?'':rate+'% of planned days so far. Rest days are never counted against you.'})]],
      ['Money',[spending.length?{title:'Money in and out',note:'In '+currency+'. Transfers between your accounts aren’t included.',labels,format:money2,series:[{name:'In',values:over(spending.filter(entry=>entry.amount>0&&!entry.data?.refund),entry=>entry.amount)},{name:'Out',values:over(spending.filter(entry=>entry.amount<0||entry.data?.refund),entry=>-entry.amount)}]}:null,chart('Savings added',over(of('contribution'),entry=>entry.amount),{format:money2})]],
      ['Culture and rest',[chart('Pages read',over(of('readingSession').filter(entry=>entry.data?.toPage),entry=>Math.max(0,entry.data.toPage-(entry.data.fromPage||0)))),chart('Books finished',over(finished('book'))),chart('Films and series finished',over(finished('movie','series'))),chart('Hobby sessions',over(of('hobbyEntry')))]],
      ['Memories and travel',[chart('Memories saved',over(of('memory','photostrip'))),chart('Days away',over(away),{note:'Days covered by trips that have begun'})]],
    ],lists:[
      {title:'Where your logged time went',note:'Hours, only from what you recorded',items:balance},
      {title:'Focus time by life area',note:'Hours, from tasks and goals that have a life area',items:areas},
      {title:'Spending by category',items:[...spending.filter(entry=>entry.amount<0||entry.data?.refund).reduce((map,entry)=>map.set(entry.category||'Uncategorized',(map.get(entry.category||'Uncategorized')||0)-entry.amount),new Map())].map(([name,value])=>({name,value})).filter(item=>item.value>0).sort((a,b)=>b.value-a.value),format:money2},
      {title:'Practice by skill',note:'Minutes in linked focus sessions',items:[...practice.reduce((map,entry)=>map.set(names.get(entry.data.skill),(map.get(names.get(entry.data.skill))||0)+Math.round(entry.amount)),new Map())].map(([name,value])=>({name,value})).sort((a,b)=>b.value-a.value)},
      {title:'Meals you came back to',items:count(of('meal'),entry=>names.get(entry.data?.recipe)||entry.title).filter(item=>item.value>1)},
      {title:'Where you went',note:'Trips',items:count(visits,entry=>entry.data?.country||entry.data?.city||entry.title)},
      {title:'Kinds of movement',items:count(finished('workout'),entry=>entry.data?.activity)},
      {title:'Genres you finished',items:count(finished('book','movie','series'),entry=>entry.category)},
      {title:'Emotions you named',items:count(of('checkin','journal').flatMap(entry=>entry.data?.emotions||[]),item=>item.toLowerCase())},
    ],goals:records.filter(entry=>entry.kind==='goal'&&isOpen(entry)).map(goal=>({goal,...goalProgress(goal,records)})).filter(item=>item.total).sort((a,b)=>b.done/b.total-a.done/a.total).slice(0,12),
    skills:records.filter(entry=>entry.kind==='skill'&&entry.target).sort((a,b)=>b.level/b.target-a.level/a.target).slice(0,12),years:yearsCompared(records,today)};
  },[records,today,period,currency]);
  const shown=view.groups.map(([name,charts])=>[name,charts.filter(chart=>chart&&chart.series.some(item=>item.values.some(value=>value!==null)))]).filter(([,charts])=>charts.length);
  const lists=view.lists.filter(list=>list.items.length);
  const exportAll=()=>downloadTable(shown.flatMap(([area,charts])=>charts.flatMap(chart=>chart.series.flatMap(item=>chart.labels.map((label,index)=>({area,measure:chart.title,series:item.name,period:label,value:item.values[index]??''}))))),'everforward-statistics.csv');
  const days=useMemo(()=>[...new Set(records.map(dayOf).filter(day=>day&&day>=view.start&&day<=view.end&&day<=today))].sort(),[records,view]);
  const page=useRef(),phone=usePhone(),{panels}=useLayout(),whole=panels==='open';
  const [tab,setTab]=useTab('stats'),[area,setArea]=useState(''),chosen=shown.find(([name])=>name===area)||shown[0];
  // One part of the report at a time. Someone who likes everything in view gets the whole report under the room.
  const all=whole&&tab==='room',on=id=>all||tab===id;
  const show=part=>{const target=all&&page.current.querySelector('[data-part='+part+']');if(target)target.scrollIntoView({block:'start',behavior:'smooth'});else setTab(part);};
  const periodPicker=<label>Period<select aria-label="Statistics period" value={period} onChange={event=>setStatsPeriod(event.target.value)}>{Object.entries(periods).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>;
  return <div className="workbench" ref={page}>{on('room')&&<Observatory days={days} period={periods[period]} show={show}/>}
    {on('numbers')&&<Window title="life_in_numbers.dat" icon={ChartColumn} collapsible={false}><div className="window-body">
      <div className="toolbar-fields">{periodPicker}{!!shown.length&&<TextButton icon={ArrowDownToLine} onClick={exportAll}>Download as CSV</TextButton>}</div>
      <p className="muted">{view.start===view.end?shortDate(view.start):shortDate(view.start)+' to '+shortDate(view.end)}. A dash or a gap means nothing was recorded, which isn’t the same as zero.</p>
      <Almanac counts={view.counts}/>
      {!shown.length&&<Empty>Nothing recorded in this period yet. Your charts will grow from what you log.</Empty>}
    </div></Window>}
    {all&&<span data-part="review"/>}{on('review')&&<Review/>}
    {all&&<span data-part="charts"/>}{on('charts')&&!all&&shown.length>1&&<Tabs className="module-tabs" most={phone?3:6} items={shown.map(([name])=>[name,name])} value={chosen[0]} onChange={setArea} label="Part of life"/>}{on('charts')&&!shown.length&&<Empty>Nothing recorded in this period yet. Your charts will grow from what you log.</Empty>}{(all?shown:on('charts')&&chosen?[chosen]:[]).map(([name,charts])=><Window key={name} title={name.toLowerCase().replaceAll(/[^a-z]+/g,'_')+'.chart'} icon={ChartColumn}><div className="window-body">{all?<h3>{name}</h3>:<div className="toolbar-fields">{periodPicker}</div>}<div className="chart-grid">{charts.map(chart=><TimeChart key={chart.title} {...chart}/>)}</div></div></Window>)}
    {all&&<span data-part="goals"/>}{on('goals')&&(!!view.goals.length||!!view.skills.length)&&<Window title="where_things_stand.dat" icon={ChartColumn}><div className="window-body"><p className="muted">How your open goals and skills look today, whichever period you chose.</p><div className="chart-grid">{!!view.goals.length&&<section><h3>Goal progress</h3>{view.goals.map(({goal,done,total,unit})=><button className="meter-button" key={goal.id} onClick={()=>edit('goal',goal)}><Meter label={goal.title} value={done} max={total} text={done+' of '+total+' '+unit}/></button>)}</section>}{!!view.skills.length&&<section><h3>Skills</h3>{view.skills.map(skill=><button className="meter-button" key={skill.id} onClick={()=>edit('skill',skill)}><Meter label={skill.title} value={skill.level} max={skill.target} text={'Level '+skill.level+' of '+skill.target}/></button>)}</section>}</div></div></Window>}
    {all&&<span data-part="years"/>}{on('years')&&!!view.years.length&&<Window title="year_beside_year.xls" icon={ChartColumn}><div className="window-body"><h3>This year beside last year</h3><p className="muted">Both years are counted up to {shortDate(today)}, so they’re fair to compare. A year with less in it isn’t a worse one.</p><div className="tracker-table"><table className="simple-table"><thead><tr><th scope="col">From your records</th><th scope="col">{Number(today.slice(0,4))-1}</th><th scope="col">{today.slice(0,4)}</th></tr></thead><tbody>{view.years.map(([label,[before,now]])=><tr key={label}><th scope="row">{label}</th><td>{before||'No data'}</td><td>{now||'No data'}</td></tr>)}</tbody></table></div></div></Window>}
    {all&&<span data-part="lists"/>}{on('lists')&&!!lists.length&&<Window title="breakdowns.chart" icon={ChartColumn}><div className="window-body">{!all&&<div className="toolbar-fields">{periodPicker}</div>}<div className="chart-grid">{lists.map(list=><BarList key={list.title} {...list}/>)}</div></div></Window>}
    {!all&&(tab==='goals'&&!view.goals.length&&!view.skills.length||tab==='years'&&!view.years.length||tab==='lists'&&!lists.length)&&<Empty>There isn’t enough recorded for this page yet.</Empty>}
  </div>;
}
