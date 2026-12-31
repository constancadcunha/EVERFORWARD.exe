import React,{ useState } from 'react';
import { BookOpen,Brain,CalendarDays,GraduationCap,Import,NotebookPen,Plus } from 'lucide-react';
import { plural,shortDate } from './model';
import { Empty,RecordList,Tabs,TextButton,Window,useTab,Waiting } from './components';
import { StudyRoom } from './rooms';
import { Extras,Name,Pile,Slip } from './slips';
import { useDesk } from './desk';
import { addDays,daysBetween } from './dates';
import { bucketsFor,reviewCard,series } from './engine';
import { Meter,TimeChart } from './charts';

const of=(records,kind)=>records.filter(entry=>entry.kind===kind);
function Desk({subject}) {
  const {records,today,edit,save,open,toggle}=useDesk();
  const mine=entry=>!subject||entry.data?.subject===subject;
  const subjects=of(records,'subject');
  const due=[...of(records,'assignment'),...of(records,'exam')].filter(entry=>!entry.done&&mine(entry)).sort((a,b)=>(a.date||'9').localeCompare(b.date||'9'));
  const courses=of(records,'course').filter(mine);
  const sessions=of(records,'focus').filter(entry=>entry.data?.subject&&mine(entry));
  const buckets=bucketsFor(addDays(today,-27),today);
  return <><div className="two-windows"><Window title="due_dates.txt" icon={CalendarDays}><div className="window-body"><div className="widget-heading"><h3>Coming up</h3><div className="button-group"><TextButton icon={Plus} onClick={()=>edit('assignment',null,{data:{subject}})}>Assignment</TextButton><TextButton icon={Plus} onClick={()=>edit('exam',null,{data:{subject}})}>Exam</TextButton></div></div>
    {due.map(entry=><div className="trip-line" key={entry.id}><button className="checkbox" aria-label={'Complete '+entry.title} onClick={()=>toggle({...entry,done:true,state:entry.kind==='exam'?'Taken':'Submitted'})}/><button className="card-title" onClick={()=>edit(entry.kind,entry)}>{entry.title}</button><small>{[entry.kind==='exam'?'Exam':'',subjects.find(item=>item.id===entry.data?.subject)?.title,entry.date&&(entry.date<today?'was due '+shortDate(entry.date):entry.date===today?'today':'in '+plural(daysBetween(today,entry.date),'day'))].filter(Boolean).join(' · ')}</small></div>)}{!due.length&&<Waiting as="lines">No deadlines waiting.</Waiting>}</div></Window>
    <Window title="study_time.chart" icon={GraduationCap}><div className="window-body"><div className="widget-heading"><h3>Study time</h3><button className="primary" onClick={()=>open('focus',{seed:{subject:subject||'',choice:subjects.find(item=>item.id===subject)?.title||'Study'}})}>Study now</button></div><TimeChart title="Minutes studied" note="Focus sessions linked to a subject" labels={buckets.map(item=>item.label)} series={[{name:'Minutes',values:series(sessions,buckets,entry=>entry.amount)}]}/>{!sessions.length&&<Empty>Choose a subject in the focus room to see your study time.</Empty>}</div></Window></div>
    <Window title="courses.folder" icon={BookOpen}><div className="window-body"><div className="widget-heading"><h3>Courses and certificates</h3><div className="button-group"><button className="button" onClick={()=>open('import',{seed:{format:'course'}})}><Import size={14}/>Import an outline</button><TextButton icon={Plus} onClick={()=>edit('course',null,{state:'In progress',data:{subject}})}>Course</TextButton></div></div>
      <div className="workbooks">{courses.map(course=>{const units=course.data?.units||[],done=units.filter(unit=>unit.done).length;const percent=units.length?Math.round(done/units.length*100):course.data?.progress||0;return <details className="workbook" key={course.id} data-record={course.id}><summary><span className="workbook-label"><strong>{course.title}</strong><small>{[subjects.find(item=>item.id===course.data?.subject)?.title||course.data?.provider,course.state||'Planned',course.data?.certificate&&'certificate'].filter(Boolean).join(' · ')}</small></span><span className="workbook-far">{percent}%</span></summary><Meter label={units.length?done+' of '+units.length+' units':'Progress'} value={percent} max={100} text={percent+'%'}/>{units.map((unit,index)=><label className="inline" key={index}><input type="checkbox" checked={Boolean(unit.done)} onChange={event=>save({...course,state:course.state==='Planned'?'In progress':course.state,data:{...course.data,units:units.map((item,i)=>i===index?{...item,done:event.target.checked||undefined}:item)}},true)}/>{unit.title}</label>)}<div className="action-list"><TextButton onClick={()=>edit('course',course)}>Edit</TextButton>{!course.done&&<TextButton onClick={()=>save({...course,done:true,state:'Completed',date:course.date||today},true)}>I finished this course</TextButton>}</div></details>;})}</div>{!courses.length&&<Waiting as="books">Add a course, a certification or a book you’re learning from.</Waiting>}</div></Window></>;
}
function Cards() {
  const {records,today,edit,save,open}=useDesk();
  const [deck,setDeck]=useState('');
  const [shown,setShown]=useState(false);
  const [typed,setTyped]=useState('');
  const [count,setCount]=useState(0);
  const [again,setAgain]=useState([]);
  const cards=of(records,'flashcard'),decks=[...new Set(cards.map(entry=>entry.data?.deck).filter(Boolean))].sort();
  const inDeck=cards.filter(entry=>!deck||entry.data?.deck===deck);
  const due=inDeck.filter(entry=>!entry.data?.due||entry.data.due<=today).sort((a,b)=>again.indexOf(a.id)-again.indexOf(b.id)||(a.data?.due||'').localeCompare(b.data?.due||''));
  const card=due[0];
  const grade=async value=>{if(value===0)setAgain(list=>[...list.filter(id=>id!==card.id),card.id]);else setAgain(list=>list.filter(id=>id!==card.id));await save({...card,data:reviewCard(card,value,today)},true,true);setShown(false);setTyped('');setCount(count+1);};
  return <><Window title="flashcards.deck" icon={Brain} collapsible={false}><div className="window-body"><div className="toolbar-fields"><label>Deck<select value={deck} onChange={event=>{setDeck(event.target.value);setShown(false);}}><option value="">All decks</option>{decks.map(name=><option key={name}>{name}</option>)}</select></label><button className="button" onClick={()=>open('import',{seed:{format:'flashcards'}})}><Import size={14}/>Import a list</button><button className="primary" onClick={()=>edit('flashcard',null,{data:{deck}})}><Plus size={15}/>Card</button></div>
    {card?<div className="flashcard"><small>{card.data.deck} · {plural(due.length,'card')} to review</small><strong>{card.title}</strong>{!shown?<form className="form" onSubmit={event=>{event.preventDefault();setShown(true);}}><label>Try it from memory first<input value={typed} onChange={event=>setTyped(event.target.value)} autoComplete="off"/></label><button className="primary">Show the answer</button></form>:<><p className="card-answer">{card.data.answer}</p>{card.data.example&&<em>{card.data.example}</em>}{typed&&<p className="muted">You wrote: {typed}</p>}<div className="button-group">{['Forgot','Hard','Good','Easy'].map((label,index)=><button className="button" key={label} onClick={()=>grade(index)}>{label}<small>{index?plural(reviewCard(card,index,today).interval,'day'):'again today'}</small></button>)}</div></>}</div>:cards.length?<Empty>{count?plural(count,'review')+' done. That’s all for today.':'Nothing to review today.'}</Empty>:<Waiting as="cards">Make cards for vocabulary, definitions or anything you want to remember.</Waiting>}
  </div></Window><Window title="all_cards.folder" icon={Brain}><div className="window-body">{decks.map(name=>{const list=cards.filter(entry=>entry.data?.deck===name);return <details key={name}><summary>{name} · {plural(list.length,'card')} · {list.filter(entry=>entry.data?.interval>=21).length} well known</summary><RecordList entries={list} limit={40}/></details>;})}{!decks.length&&<Empty>Every deck you name gets its own box here.</Empty>}</div></Window></>;
}
function Notes({subject}) {
  const {records,today,edit}=useDesk();
  const notes=of(records,'studyNote').filter(entry=>!subject||entry.data?.subject===subject);
  const [recall,setRecall]=useState(null);
  return <Window title="study_notes.folder" icon={NotebookPen} collapsible={false}><div className="window-body"><div className="widget-heading"><h3>Notes</h3><div className="button-group"><button className="button" disabled={!notes.length} onClick={()=>setRecall({note:notes[Math.floor(Math.random()*notes.length)],shown:false})}>Test my recall</button><button className="primary" onClick={()=>edit('studyNote',null,{date:today,data:{subject}})}><Plus size={15}/>Note</button></div></div>
    {recall&&<div className="flashcard"><small>Without looking, what do you remember about</small><strong>{recall.note.title}</strong>{recall.shown?<><p className="card-answer">{recall.note.notes||'This note has no text yet.'}</p><TextButton onClick={()=>edit('studyNote',recall.note)}>Write what you missed</TextButton></>:<button className="primary" onClick={()=>setRecall({...recall,shown:true})}>Compare with my note</button>}</div>}<Pile entries={notes} as="pages">{note=><Slip key={note.id} entry={note} as="page"><small className="slip-label">{[note.data?.type,note.date&&shortDate(note.date)].filter(Boolean).join(' · ')||'Note'}</small><Name entry={note}/><Extras entry={note}/>{note.data?.source&&<small>From {note.data.source}</small>}</Slip>}</Pile>{!notes.length&&<Waiting as="cards">Lecture notes, readings and questions.</Waiting>}</div></Window>;
}
function Subjects() {
  const {records,edit}=useDesk();
  const skills=of(records,'skill'),languages=skills.filter(entry=>entry.data?.type==='Language');
  return <div className="two-windows"><Window title="subjects.folder" icon={GraduationCap}><div className="window-body"><div className="widget-heading"><h3>Subjects</h3><TextButton icon={Plus} onClick={()=>edit('subject')}>Subject</TextButton></div><Pile entries={of(records,'subject')} as="folders">{entry=>{const mine=kind=>of(records,kind).filter(item=>item.data?.subject===entry.id),work=[...mine('assignment'),...mine('exam')],kept=[[mine('studyNote').length,'note'],[mine('course').length,'course']].filter(([count])=>count);return <Slip key={entry.id} entry={entry} as="folder"><small className="slip-label">{entry.data?.term||'Subject'}</small><Name entry={entry}/>{entry.data?.teacher&&<small>{entry.data.teacher}</small>}{entry.data?.objective&&<p>{entry.data.objective}</p>}<small>{work.filter(item=>item.done).length} of {plural(work.length,'assignment')} and exams done</small>{!!kept.length&&<small>Inside: {kept.map(([count,name])=>plural(count,name)).join(', ')}</small>}<Extras entry={entry}/></Slip>;}}</Pile>{!of(records,'subject').length&&<Waiting as="folders">School, university, a language, astronomy. Anything you study.</Waiting>}</div></Window>
    <Window title="skills_and_languages.dat" icon={Brain}><div className="window-body"><div className="widget-heading"><h3>Skills and languages</h3><TextButton icon={Plus} onClick={()=>edit('skill',null,{data:{type:'Language'}})}>Language or skill</TextButton></div>{[...languages,...skills.filter(entry=>!languages.includes(entry))].map(entry=><button className="meter-button" key={entry.id} onClick={()=>edit('skill',entry)}><Meter label={entry.title} value={entry.level} max={entry.target||10} text={entry.level+' of '+entry.target}/></button>)}{!skills.length&&<Waiting as="lines">Skills here are shared with your career desk.</Waiting>}</div></Window></div>;
}
export function Study() {
  const {records}=useDesk();
  const [tab,setTab]=useTab('study');
  const [subject,setSubject]=useState('');
  const subjects=of(records,'subject');
  return <div className="workbench">{subjects.length>0&&['desk','notes'].includes(tab)&&<Tabs className="module-tabs sub" items={[['','All subjects'],...subjects.map(entry=>[entry.id,entry.title])]} value={subject} onChange={setSubject} label="Subject"/>}{tab==='room'?<StudyRoom go={setTab}/>:tab==='desk'?<Desk subject={subject||undefined}/>:tab==='cards'?<Cards/>:tab==='notes'?<Notes subject={subject||undefined}/>:<Subjects/>}</div>;
}
