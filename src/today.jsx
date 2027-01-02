import React,{ useState } from 'react';
import { NotebookPen,Plus,Timer } from './glyphs.js';
import { datedTasks,plural } from './model';
import { Drop,Fold,TaskRow,TextButton,Window,useLayout } from './components';
import { useDesk } from './desk';
import { Mascot } from './pixels';
import { WaterGlass } from './vessels';
import { dayBlocks,isOpen } from './engine';
import { minutesOf,timeOf } from './dates';
import { DatePlate,DayWeight,Priorities,prioritiesOf,Scribble,usePlanNote } from './agenda';
import { Conflicts,DayList,HabitsToday,HoursChoice,TimeGrid,useHours } from './calendar';
import { BrainDump } from './tray';
import { earlierTasks } from './guided';
import { useFocusOn } from './tasklist';
import { waterOn } from './wellbeing';
import { Segments,PopUp,useLeave } from './page';
import { arrange } from './worlds';

function AddTask({day}) {
  const {save,edit,profile,say,today}=useDesk(),[text,setText]=useState('');
  return <form className="form-inline add-line" onSubmit={async event=>{event.preventDefault();if(!text.trim())return;if(!profile){edit('task');return;}if(await save({kind:'task',title:text.trim(),date:day,state:'planned'},true,true)){setText('');say(day===today?'It’s on today’s list.':'In this day.');}}}><input aria-label="Add a task to this day" placeholder="Add a task" maxLength={500} value={text} onChange={event=>setText(event.target.value)}/><button className="button" disabled={!text.trim()}><Plus size={14}/>Add</button></form>;
}
/* The open diary. The left page is what matters, the right page is what happens and what to do next. Everything else
   about the day is one button away, and slides in from the side. */
export function Today({feeds}) {
  const {records,today,clock,profile,edit,toggle,open,demo,showExample,setPicked,quickWater}=useDesk(),layout=useLayout(),focusOn=useFocusOn(),hours=useHours('today','list');
  const [turned,setTurned]=useState(''),day=turned||today,now=day===today,[sheet,setSheet]=useState(''),[note,keep]=usePlanNote('Daily',day,date=>date===day),close=()=>setSheet('');
  const turn=next=>{setTurned(next===today?'':next);setPicked(next);};
  const rows=datedTasks(records,day,day).filter(entry=>entry.state!=='archived'),three=prioritiesOf(records,day),others=rows.filter(entry=>!three.some(item=>item.id===entry.id)).sort((a,b)=>Number(a.done)-Number(b.done)||(a.time||'99').localeCompare(b.time||'99')),left=others.filter(isOpen).length;
  const minute=minutesOf(clock),coming=now&&dayBlocks(records,day).find(block=>block.start>minute&&!block.done),next=three.find(isOpen)||others.find(isOpen),earlier=now?earlierTasks(records,today).length:0,empty=!records.some(entry=>['task','event','project','planNote'].includes(entry.kind)),water=waterOn(records,day,profile);
  const more=[[now?'What today is for':'What this day is for','One line, if you like','intention'],['Clear my head','Write down whatever is on your mind','mind'],['How’s my energy?','A quick check-in','energy',()=>edit('checkin',null,{date:day})],['Habits and water','The small things','habits'],['Look back on the day','A few words for the evening','evening']];
  return <Window title="today.txt" icon="tasks" collapsible={false} leave={useLeave()} className="page diary-page"><div className="spread"><section className="leaf left-leaf" aria-label="What matters"><div className="window-body"><DatePlate day={day} setPicked={turn}/>
      {!now&&<TextButton onClick={()=>turn(today)}>Turn back to today</TextButton>}
      {note?.data?.intention&&<button type="button" className="day-intention handwritten" title="Change this line" onClick={()=>setSheet('intention')}>{note.data.intention}</button>}
      <section><h4>{now?'What matters today':'What matters on this day'}</h4><Priorities key={day} day={day}/></section>
      <section className="day-add"><AddTask day={day}/>{!!others.length&&<button type="button" className="text-button" onClick={()=>setSheet('others')}>{left?plural(left,'other task'):'Everything else is done'}</button>}</section></div></section>
    <section className="leaf right-leaf" aria-label="The hours"><div className="window-body">
      <div className="happening"><h4>{now?'What’s happening today':'What’s happening'}</h4><Segments label="Show the day as" items={{list:'List',time:'Hours'}} value={hours.view} onChange={hours.setView}/>{hours.view==='time'&&<Drop stay arrow={false} label="View" name="Which hours, and how large"><HoursChoice hours={hours}/></Drop>}<button type="button" className="square" aria-label="Add an appointment" title="Add an appointment" onClick={()=>edit('event',null,{date:day})}><Plus size={14}/></button></div>
      <Conflicts day={day}/>{hours.view==='time'?<TimeGrid key={day+hours.range+hours.zoom} days={[day]} feeds={feeds.events} hours={hours}/>:<div className="list-scroll"><DayList day={day} feeds={feeds.events} empty={now?'Nothing is set for today.':'Nothing is set for this day.'}/></div>}
      {now&&<section className="next-up" aria-label="What to do next"><div><h4>What to do next</h4><p>{next?<button type="button" className="card-title" onClick={()=>edit('task',next)}>{next.title}</button>:'Whatever you like. Nothing is waiting for today.'}</p>{coming&&<small>{coming.entry.title} at {timeOf(coming.start)}</small>}</div><button type="button" className="primary" onClick={()=>focusOn(next)}><Timer size={15}/>Start focusing</button></section>}</div></section></div>
    <footer className="day-foot"><button type="button" className="help-plan" onClick={()=>open('planDay',{day})}><Mascot kind={profile?.mascotKind} wears={profile?.mascotWears} size={20}/><span>{now?'Help me plan my day':'Help me plan this day'}</span></button>
      <Drop className="up more-day" icon={NotebookPen} label="More for this day" name="Notes, habits and looking back">{more.map(([name,hint,id,act])=><button type="button" key={id} className="become" onClick={act||(()=>setSheet(id))}><strong>{name}</strong><small>{hint}</small></button>)}
        {earlier>0&&<button type="button" className="become" onClick={()=>open('catchUp')}><strong>{plural(earlier,'task')} from earlier</strong><small>A few at a time, when you’re ready</small></button>}<button type="button" className="become" onClick={()=>open('getStarted')}><strong>I’m overwhelmed</strong><small>A lighter day and one small thing</small></button>
        {!demo&&empty&&<button type="button" className="become" onClick={()=>showExample('planner/today')}><strong>See a filled-in example</strong><small>Fictional, and never mixed with yours</small></button>}
        {layout.mode==='room'&&<DeskFirst/>}</Drop></footer>
    {sheet==='others'&&<PopUp file="also.txt" size="medium" title={now?'Also today':'Also on this day'} close={close}>{others.map(entry=><TaskRow key={entry.id+(entry.occurrence||'')} {...{entry,edit,toggle}}/>)}<TextButton onClick={()=>{location.hash='planner/tasks';}}>All my tasks</TextButton></PopUp>}
    {sheet==='intention'&&<PopUp file="intention.txt" size="medium" title={now?'What today is for':'What this day is for'} close={close}><Scribble key={day} label="Today is for" className="intention" rows={2} placeholder="One line, if you like" value={note?.data?.intention||''} keep={intention=>keep({intention})}/><DayWeight day={day}/></PopUp>}
    {sheet==='mind'&&<PopUp file="inbox.tray" icon="tray" size="medium" title="Clear my head" close={close}><BrainDump/><TextButton onClick={()=>{location.hash='planner/inbox';}}>Open the inbox</TextButton><Fold label="Only a note for this day" note={note?.data?.brainDump?.slice(0,30)} open={Boolean(note?.data?.brainDump)}><Scribble key={day} label="On my mind" rows={4} placeholder="Anything loose. It stays with this day." value={note?.data?.brainDump||''} keep={brainDump=>keep({brainDump})}/></Fold></PopUp>}
    {sheet==='habits'&&<PopUp file="little_habits.txt" icon="habits" size="medium" title="Habits and water" close={close}>{now&&<button type="button" className="glass-button" aria-label={'Drink a glass. '+water.text+(water.goal?' of '+water.goalText:'')+' today'} onClick={quickWater}><WaterGlass filled={water.share} unit={.62}/><small>{water.text}</small></button>}<HabitsToday day={day}/><TextButton onClick={()=>{location.hash='wellness/today';}}>Open Wellness</TextButton></PopUp>}
    {sheet==='evening'&&<PopUp file="evening.txt" icon="evening" size="medium" title="Look back on the day" close={close}><Scribble key={day} label="How it went" rows={5} placeholder="For this evening, or never" value={note?.data?.evening||''} keep={evening=>keep({evening})}/><TextButton onClick={()=>{location.hash='planner/reviews';}}>Open the review</TextButton></PopUp>}
  </Window>;
}
export function DeskFirst() {return <label className="inline opens-on"><input type="checkbox" checked={useLayout().planner==='desk'} onChange={event=>arrange({planner:event.target.checked?'desk':''})}/>Open the planner on the desk</label>;}
