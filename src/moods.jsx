import React,{ useMemo,useRef,useState } from 'react';
import { Pencil,Plus } from './glyphs.js';
import { Drop,TextButton } from './components';
import { useDesk } from './desk';
import { MoodFace,moodName } from './nightstand';
import { meanMood,moodsByDay } from './pages';

const energies=['Empty','Low','Some','Good','Full'];
export const useMoods=()=>{const {records}=useDesk();return useMemo(()=>moodsByDay(records),[records]);};
export const clockOf=(entry,zone)=>entry.created?new Intl.DateTimeFormat('en-GB',{timeZone:zone,hour:'2-digit',minute:'2-digit'}).format(new Date(entry.created)):'';
const Faces=({value,pick,label='How it felt'})=><div className="face-pick" role="group" aria-label={label}>{[1,2,3,4,5].map(mood=><button type="button" className="square" key={mood} aria-pressed={value===mood} aria-label={moodName(mood)} title={moodName(mood)} onClick={()=>pick(mood)}><MoodFace value={mood} size={26} quiet/><span aria-hidden="true">{moodName(mood)}</span></button>)}</div>;
/* The check-ins of one day. They are the same ones as in the wellness folder: a day can have several, and each one stays. */
export function DayMoods({day,link,ready}) {
  const {save,edit,profile,zone,today}=useDesk(),checks=useMoods().get(day)||[];
  const [asked,setAsked]=useState(0),[more,setMore]=useState(false),[busy,setBusy]=useState(false),line=useRef(Promise.resolve());
  const fresh=!checks.length||more;
  async function add(energy){
    if(!profile){edit('checkin');return;}
    setBusy(true);
    const page=link||await ready?.();
    await save({kind:'checkin',title:'Mood check-in',date:day,rating:asked,energy,links:page?[page]:[]},true,true);
    setBusy(false);setAsked(0);setMore(false);
  }
  const change=(entry,rating)=>{line.current=line.current.then(()=>save({...entry,rating},true,true));};
  return <div className="day-moods">{checks.map(entry=><div className="day-mood" key={entry.id}><span className="day-mood-said"><strong>{moodName(entry.rating)}</strong><small>{[clockOf(entry,zone),entry.energy&&'energy '+energies[entry.energy-1].toLowerCase(),...(entry.data?.emotions||[])].filter(Boolean).join(' · ')}</small></span><button type="button" className="square plain" aria-label={'Open the check-in from '+clockOf(entry,zone)} title="Open this check-in" onClick={()=>edit('checkin',entry)}><Pencil size={13}/></button><Faces value={entry.rating} label={'Mood at '+clockOf(entry,zone)} pick={rating=>rating!==entry.rating&&change(entry,rating)}/></div>)}
    {checks.length>1&&<p className="muted">Together they make this day {moodName(meanMood(checks)).toLowerCase()}, the average of {checks.length}.</p>}
    {fresh?<div className="day-mood"><Faces value={asked} label="How are you?" pick={setAsked}/>{!!asked&&<div className="energy-pick" role="group" aria-label="Your energy"><small>And your energy?</small><span>{energies.map((name,index)=><button type="button" className="button" disabled={busy} key={name} onClick={()=>add(index+1)}>{name}</button>)}</span></div>}</div>:day<=today&&<TextButton icon={Plus} onClick={()=>setMore(true)}>Another check-in</TextButton>}</div>;
}
/* The same thing behind one small button. */
export function MoodButton({day,link,ready}) {
  const {today}=useDesk(),checks=useMoods().get(day)||[],mine=link&&checks.filter(entry=>entry.links?.includes(link)).at(-1),value=mine?mine.rating:meanMood(checks);
  if(day>today)return null;
  return <Drop stay bare arrow={false} className="mood-button" name={value?'Mood: '+moodName(value):'Add a mood'} label={<>{value?<MoodFace value={value} size={20} quiet/>:<i className="no-mood" aria-hidden="true"/>}<span className="foot-word">{value>0&&<span className="visually-hidden">Mood: </span>}{value?moodName(value):'Mood'}</span></>}><span className="sheet-title">{checks.length?'How this day felt':'How are you? Only if you want to say.'}</span><DayMoods {...{day,link,ready}}/></Drop>;
}
