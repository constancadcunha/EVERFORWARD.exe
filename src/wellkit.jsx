import React,{ useState } from 'react';
import { ChevronLeft,ChevronRight,Pencil,Plus,Trash2 } from './glyphs.js';
import { fullDate,localDate } from './model';
import { useDesk } from './desk';
import { addDays } from './dates';
import { Pixel } from './pixels';

/* The small parts the wellness pages share, so a day, a word and a scale look and work the same on each of them. */
export const of=(records,kind)=>records.filter(entry=>entry.kind===kind);
export const tidy=value=>Math.round(value*10)/10;
export const open=path=>{location.hash='wellness/'+path;};
export const dayTitle=(day,today)=>day===today?'Today':day===addDays(today,-1)?'Yesterday':fullDate(localDate(day),undefined,{weekday:'short',day:'numeric',month:'short',...(day.slice(0,4)===today.slice(0,4)?{}:{year:'numeric'})});
// The day a page is about. The arrows go one day at a time, and its name opens a calendar for a day far away.
export function DayBar({day,setDay,ahead=false}) {
  const {today}=useDesk();
  return <div className="bar-group day-bar"><button type="button" className="square" aria-label="Earlier day" onClick={()=>setDay(addDays(day,-1))}><ChevronLeft size={14}/></button><span className="day-name"><strong aria-live="polite">{dayTitle(day,today)}</strong><input type="date" aria-label="Choose a day" value={day} max={ahead?undefined:today} onChange={event=>{if(event.target.value&&(ahead||event.target.value<=today))setDay(event.target.value);}}/></span><button type="button" className="square" aria-label="Later day" disabled={!ahead&&day>=today} onClick={()=>setDay(addDays(day,1))}><ChevronRight size={14}/></button>{day!==today&&<button type="button" className="button to-now" onClick={()=>setDay(today)}>Today</button>}</div>;
}
// Five answers in words. Pressing the chosen one again takes the answer back, because none of them has to be given.
export const WordScale=({label,words,value,onPick,className=''})=><div className={'word-scale '+className} role="group" aria-label={label}><span>{label}</span><div>{words.map((word,index)=><button type="button" key={word} aria-pressed={value===index+1} onClick={()=>onPick(value===index+1?0:index+1)}><i aria-hidden="true">{Array.from({length:5},(_,step)=><b key={step} data-on={step<=index||undefined}/>)}</i>{word}</button>)}</div></div>;
// Words to choose, and a place for one of your own. A word that was added stays in the list because it was used.
export function Words({label,words,chosen,onChange,placeholder='Another word',first=12}) {
  const [text,setText]=useState(''),[all,setAll]=useState(false),list=[...new Set([...chosen.filter(word=>!words.some(item=>item.toLowerCase()===word.toLowerCase())),...words])],has=word=>chosen.some(item=>item.toLowerCase()===word.toLowerCase());
  const shown=all?list:list.filter((word,index)=>index<first||has(word)),flip=word=>onChange(has(word)?chosen.filter(item=>item.toLowerCase()!==word.toLowerCase()):[...chosen,word]);
  const add=event=>{event.preventDefault();event.stopPropagation();const word=text.trim();if(word&&!has(word))onChange([...chosen,word]);setText('');};
  return <div className="words" role="group" aria-label={label}><span>{label}</span><div className="word-list">{shown.map(word=><button type="button" className="word" key={word} aria-pressed={has(word)} onClick={()=>flip(word)}>{word}</button>)}{list.length>shown.length&&<button type="button" className="word more" onClick={()=>setAll(true)}>{list.length-shown.length} more</button>}<span className="word-own"><input aria-label={placeholder+' for '+label.toLowerCase()} placeholder={placeholder} maxLength={40} value={text} onChange={event=>setText(event.target.value)} onKeyDown={event=>event.key==='Enter'&&add(event)}/><button type="button" className="square plain" aria-label={'Add to '+label.toLowerCase()} disabled={!text.trim()} onClick={add}><Plus size={14}/></button></span></div></div>;
}
// One thing that was written down, with its two tools always in the same place.
export const Line=({title,note,onEdit,onRemove,name,children,id,className=''})=><div className={'log-line '+className} data-record={id}>{children}<span className="log-words"><strong>{title}</strong>{note&&<small>{note}</small>}</span>{onEdit&&<button type="button" className="square plain" aria-label={'Edit '+(name||title)} title="Edit" onClick={onEdit}><Pencil size={14}/></button>}{onRemove&&<button type="button" className="square plain" aria-label={'Delete '+(name||title)} title="Delete" onClick={onRemove}><Trash2 size={14}/></button>}</div>;
export const tints=['#a9bf95','#a9c6dd','#e3b5a4','#e9cf94','#c6b7d8','#d9a3ad','#9cbcb4','#cdbfa6'];
export const pictures=['heart','star','flower','leaf','sun','moon','mug','butterfly','tulip','daisy','mushroom','cloud','can','books','lamp','bed','envelope','camera','teapot','cassette','fern','cactus','clock','jar','bow','house','piggy','ticket'];
export const drawn=(entry,usual='star')=>pictures.includes(entry.data?.icon)?entry.data.icon:usual;
// A picture and a color, for a habit, a challenge or a tracker.
export function PicturePick({icon,color,onChange,plain}) {
  return <div className="picture-pick"><div role="group" aria-label="Picture">{pictures.map(name=><button type="button" key={name} aria-label={name.replace(/([A-Z])/g,' $1').toLowerCase()} aria-pressed={icon===name} onClick={()=>onChange({icon:name})}><Pixel name={name} size={24}/></button>)}</div>{!plain&&<div className="tint-row" role="group" aria-label="Color">{tints.map((tint,index)=><button type="button" key={tint} aria-label={['Sage','Powder blue','Clay','Butter','Lilac','Rose','Sea','Sand'][index]} aria-pressed={color===tint} style={{'--tint':tint}} onClick={()=>onChange({color:tint})}/>)}<label className="tint-own">Your own<input type="color" value={color||tints[0]} onChange={event=>onChange({color:event.target.value})}/></label></div>}</div>;
}
