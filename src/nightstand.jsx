// The things you can hold in the wellness rooms: the night window, the faces, the stamp card, the collected cards and the recipe book.
import React,{ useRef,useState } from 'react';
import { ChevronLeft,Minus,Pencil,Plus } from 'lucide-react';
import { fullDate,localDate,plural,shortDate } from './model';
import { Photo,TextButton } from './components';
import { useDesk } from './desk';
import { addDays,daysIn,minutesOf } from './dates';
import { Pixel } from './pixels';

const tidy=value=>Math.round(value*10)/10;
/* ---------- Night ---------- */
// The moon as it really is on that date, from the length of a lunar month. 0 is new, .5 is full.
export function moonAt(day) {const age=(Date.parse(day+'T12:00Z')-Date.UTC(2000,0,6,18,14))/86400000/29.530588853;return age-Math.floor(age);}
const moonNames=['New moon','Waxing crescent','First quarter','Waxing gibbous','Full moon','Waning gibbous','Last quarter','Waning crescent'];
export function MoonPhase({day,size=74}) {
  const phase=moonAt(day),name=moonNames[Math.round(phase*8)%8],cells=[];
  // The edge of the light is half an ellipse, drawn one pixel row at a time.
  for(let y=0;y<15;y++){const half=Math.sqrt(56-(y-7)**2);for(let x=0;x<15;x++){const at=x-7;if(Math.abs(at)>half)continue;const edge=Math.cos(phase*2*Math.PI)*half,lit=phase<.5?at>edge:at<-edge;cells.push(<rect key={x+'-'+y} x={x} y={y} width="1.03" height="1.03" fill={lit?((x*7+y*5)%11===0||(x===5&&y===4)||(x===9&&y===9)?'#dccf9f':'#fbf0c9'):'#46527e'}/>);}}
  return <svg className="moon" width={size} height={size} viewBox="0 0 15 15" shapeRendering="crispEdges" role="img" aria-label={name}>{cells}</svg>;
}
// Evening is on the left and noon on the right, so a whole night fits on one line.
const from=18*60,total=18*60,placeOf=time=>Math.max(0,Math.min(100,((minutesOf(time)-from+1440)%1440)/total*100));
export function NightWindow({nights}) {
  const {today,save,edit,profile}=useDesk(),mine=nights.find(entry=>entry.date===today);
  const [draft,setDraft]=useState({bedtime:'23:00',wake:'07:00',quality:0,morningEnergy:0});
  const length=(minutesOf(draft.wake||'0:0')-minutesOf(draft.bedtime||'0:0')+1440)%1440/60,days=[...daysIn(addDays(today,-13),today)].reverse();
  const keep=async event=>{event.preventDefault();if(!profile){edit('sleep');return;}await save({kind:'sleep',title:'Sleep log',date:today,amount:Math.max(.1,tidy(length)),data:{bedtime:draft.bedtime,wake:draft.wake,quality:draft.quality||undefined,morningEnergy:draft.morningEnergy||undefined}},true);};
  const marks=(key,label)=><div className="moon-marks" role="group" aria-label={label}><span>{label}</span>{[1,2,3,4,5].map(value=><button type="button" key={value} aria-label={value+' of 5'} aria-pressed={draft[key]===value} data-on={draft[key]>=value||undefined} onClick={()=>setDraft({...draft,[key]:draft[key]===value?0:value})}/>)}</div>;
  return <section className="night-window"><header><MoonPhase day={today}/><div><small>{moonNames[Math.round(moonAt(today)*8)%8]} tonight</small>{mine?<h3>{tidy(mine.amount)} hours last night</h3>:<h3>How was the night?</h3>}{mine&&<p>{[mine.data?.bedtime&&mine.data?.wake&&mine.data.bedtime+' to '+mine.data.wake,mine.data?.quality&&'quality '+mine.data.quality+' of 5',mine.notes].filter(Boolean).join(' · ')||'Kept.'} <TextButton onClick={()=>edit('sleep',mine)}>Change it</TextButton></p>}</div></header>
    {!mine&&<form className="bedside" onSubmit={keep}><label>Lights out<input type="time" required value={draft.bedtime} onChange={event=>setDraft({...draft,bedtime:event.target.value})}/></label><label>Awake<input type="time" required value={draft.wake} onChange={event=>setDraft({...draft,wake:event.target.value})}/></label><output>{tidy(length)} h</output>{marks('quality','How it was')}{marks('morningEnergy','How you woke')}<button className="primary">Keep last night</button></form>}
    <div className="night-lines" role="table" aria-label="The last fourteen nights"><div className="night-hours" aria-hidden="true">{['18:00','21:00','00:00','03:00','06:00','09:00','12:00'].map(hour=><span key={hour}>{hour}</span>)}</div>{days.map(day=>{const entry=nights.find(item=>item.date===day),{bedtime,wake}=entry?.data||{},timed=bedtime&&wake,left=timed?placeOf(bedtime):0,said=!entry?'not logged':tidy(entry.amount)+' h'+(timed?', '+bedtime+' to '+wake:'')+(entry.data?.quality?', quality '+entry.data.quality+' of 5':'');
      return <div role="row" key={day} className="night-line"><small role="rowheader">{fullDate(localDate(day),undefined,{weekday:'short',day:'numeric'})}</small><span role="cell" className="night-track"><span className="visually-hidden">{said}</span>{entry&&<button type="button" tabIndex={-1} aria-hidden="true" title={said} className={timed?'':'untimed'} style={timed?{left:left+'%',width:Math.max(3,Math.min(100-left,entry.amount*60/total*100))+'%'}:{left:'28%',width:Math.min(72,entry.amount*60/total*100)+'%'}} onClick={()=>edit('sleep',entry)}>{'★'.repeat(entry.data?.quality||0)}</button>}</span><small role="cell">{entry?tidy(entry.amount)+' h':'–'}</small></div>;})}</div>{nights.some(entry=>!entry.data?.bedtime)&&<p className="muted">Dashed lines are nights with a length and no times.</p>}</section>;
}

/* ---------- Faces ---------- */
const faces=[['Heavy','#8c9bb5','..7..7..','.7....7.','........','..7777..','.7....7.'],['Low','#a9b9c6','.77..77.','........','........','..7777..','.7....7.'],['Okay','#e3d3a6','.77..77.','........','........','.777777.','........'],['Good','#f0cf7f','.77..77.','.77..77.','........','.7....7.','..7777..'],['Bright','#eeb56b','.77..77.','7..77..7','........','.777777.','..7777..']];
export const moodName=value=>faces[Math.round(value)-1]?.[0]||'';
export function MoodFace({value,size=64,quiet}) {
  const [name,tone,...rows]=faces[Math.round(value)-1]||faces[2],edge='#4a3c39';
  return <svg className="mood-face" width={size} height={size} viewBox="0 0 14 14" shapeRendering="crispEdges" role={quiet?undefined:'img'} aria-label={quiet?undefined:name} aria-hidden={quiet||undefined}><path fill={edge} d="M4 0h6v1h2v1h1v2h1v6h-1v2h-1v1h-2v1H4v-1H2v-1H1v-2H0V4h1V2h1V1h2z"/><path fill={tone} d="M4 1h6v1h2v2h1v6h-1v2h-2v1H4v-1H2v-2H1V4h1V2h2z"/><path fill="#fff6" d="M4 2h3v1H4zM3 3h1v2H3z"/>{value>=4&&<path fill="#d98a7a99" d="M2 7h2v1H2zM10 7h2v1h-2z"/>}{rows.flatMap((row,y)=>[...row].map((cell,x)=>cell==='7'&&<rect key={x+'-'+y} x={x+3} y={y+4} width="1" height="1" fill={edge}/>))}</svg>;
}
export function MoodMirror({checks}) {
  const {today,save,edit,profile}=useDesk(),[asked,setAsked]=useState(0),[emotion,setEmotion]=useState(''),mine=checks.filter(entry=>entry.date===today).sort((a,b)=>(b.created||'').localeCompare(a.created||''))[0];
  // Answers wait for each other, so changing your mind quickly changes one check-in instead of making two.
  const last=useRef(mine),line=useRef(Promise.resolve());
  if(mine&&(mine.id!==last.current?.id||mine.version>=last.current.version))last.current=mine;
  const feel=(value,energy)=>{if(!profile){edit('checkin');return;}if(!last.current&&!energy){setAsked(value);return;}setAsked(0);line.current=line.current.then(async()=>{const now=last.current?.date===today?last.current:null,saved=await save(now?{...now,rating:value}:{kind:'checkin',title:'Mood check-in',date:today,rating:value,energy},true);if(saved)last.current=saved;});};
  const days=[...daysIn(addDays(today,-27),today)];
  return <section className="mood-mirror"><h3>{mine?'You said '+(moodName(mine.rating)||'hello').toLowerCase()+' today':'How are you, really?'}</h3><div className="face-row" role="group" aria-label="How you are">{[1,2,3,4,5].map(value=><button type="button" key={value} aria-pressed={Math.round(asked||mine?.rating||0)===value} onClick={()=>feel(value)}><MoodFace value={value}/><span>{moodName(value)}</span></button>)}</div>
    {!!asked&&<div className="energy-row" role="group" aria-label="Your energy"><strong>And your energy?</strong>{['Empty','Low','Some','Good','Full'].map((label,index)=><button type="button" key={label} onClick={()=>feel(asked,index+1)}><i aria-hidden="true">{Array.from({length:5},(_,bar)=><b key={bar} data-on={bar<=index||undefined}/>)}</i>{label}</button>)}</div>}
    {mine&&<div className="mood-more"><form className="form-inline" onSubmit={event=>{event.preventDefault();const word=emotion.trim();if(word)save({...mine,data:{...mine.data,emotions:[...new Set([...mine.data?.emotions||[],word])]}},true);setEmotion('');}}><label>A word for it<input maxLength={40} value={emotion} onChange={event=>setEmotion(event.target.value)} placeholder="restless, hopeful…"/></label><button className="button">Add</button></form>{!!mine.data?.emotions?.length&&<p>{mine.data.emotions.join(', ')}</p>}<TextButton icon={Pencil} onClick={()=>edit('checkin',mine)}>Say more</TextButton></div>}
    <div className="face-calendar" role="list" aria-label="The last four weeks">{days.map(day=>{const list=checks.filter(entry=>entry.date===day&&entry.rating),mean=list.length?list.reduce((sum,entry)=>sum+entry.rating,0)/list.length:0;return <span role="listitem" key={day} title={shortDate(day)+' · '+(mean?moodName(mean):'nothing noted')}>{mean?<MoodFace value={mean} size={30}/>:<i/>}<small aria-hidden="true">{Number(day.slice(8))}</small><span className="visually-hidden">{shortDate(day)}: {mean?'':'nothing noted'}</span></span>;})}</div></section>;
}

/* ---------- Stamp card ---------- */
export function StampCard({habit,art,summary,today}) {
  const days=[...daysIn(addDays(today,-27),today)];
  return <div className="stamp-card" aria-hidden="true">{days.map(day=>{const log=summary.logged.get(day),rest=['Rest day','Skipped'].includes(log?.data?.status);return <i key={day} className={day===today?'now':''} title={shortDate(day)} data-state={rest?'rest':log?'on':undefined}>{log&&!rest&&<Pixel name={art} size={17}/>}{rest&&'z'}</i>;})}</div>;
}

/* ---------- Cards to collect ---------- */
const cardArt={manual:'star',book:'books',movie:'ticket',workout:'heart',journal:'envelope',habitLog:'flower',focus:'lamp',saving:'jar',water:'can',hobbyEntry:'camera'};
export const cardPicture=entry=>cardArt[entry.data?.measure]||'star';
export function CardFace({entry,number,complete}) {
  return <div className="card-art" data-foil={entry.done||undefined} style={{'--card':['#afc7d9','#efd0c9','#d1dabd','#d8d0e4','#f2dfb2'][number%5]}}><small aria-hidden="true">No. {String(number+1).padStart(2,'0')}</small><Pixel name={cardPicture(entry)} size={76}/><span aria-hidden="true">{entry.done?'collected':complete?'ready to collect':'in play'}</span></div>;
}

/* ---------- The recipe book ---------- */
const quantity=value=>value?String(Math.round(value*100)/100):'';
export function RecipePages({recipe,close,plan}) {
  const {edit}=useDesk(),data=recipe.data||{},[plates,setPlates]=useState(data.servings||2),[ticked,setTicked]=useState([]),share=data.servings?plates/data.servings:1;
  const tick=id=>setTicked(list=>list.includes(id)?list.filter(item=>item!==id):[...list,id]),steps=(data.steps||'').split('\n').filter(line=>line.trim());
  return <article className="recipe-book" aria-label={recipe.title}><section className="recipe-left"><TextButton icon={ChevronLeft} onClick={close}>Back to the index</TextButton><h3>{recipe.title}</h3><small>{[data.prep&&data.prep+' min to prepare',data.cook&&data.cook+' min to cook',...data.dietary||[]].filter(Boolean).join(' · ')}</small><Photo entry={recipe}/>
      <div className="plates">{data.servings?<><button type="button" className="square" aria-label="Fewer servings" disabled={plates<=1} onClick={()=>setPlates(plates-1)}><Minus size={13}/></button><strong aria-live="polite">For {plates}</strong><button type="button" className="square" aria-label="More servings" onClick={()=>setPlates(plates+1)}><Plus size={13}/></button></>:<small className="muted">Note how many it serves to scale it.</small>}</div>
      <ul>{(data.ingredients||[]).filter(part=>part.item).map((part,index)=><li key={index}><label><input type="checkbox" checked={ticked.includes('i'+index)} onChange={()=>tick('i'+index)}/><span><b>{[quantity((part.quantity||0)*share),part.unit].filter(Boolean).join(' ')}</b> {part.item}</span></label></li>)}</ul></section>
    <section className="recipe-right"><h4>How it goes</h4>{steps.length?<ol>{steps.map((step,index)=><li key={index} className={ticked.includes('s'+index)?'past':''}><button type="button" aria-pressed={ticked.includes('s'+index)} onClick={()=>tick('s'+index)}>{step}</button></li>)}</ol>:<p className="muted">No steps written yet.</p>}{recipe.notes&&<p className="recipe-note">{recipe.notes}</p>}{recipe.url&&<p><a href={recipe.url} target="_blank" rel="noreferrer">Where it came from</a></p>}<div className="action-list"><button className="primary" onClick={()=>plan(plates)}>Plan it</button><TextButton icon={Pencil} onClick={()=>edit('recipe',recipe)}>Edit the page</TextButton></div><small className="muted">{plural(steps.length,'step')}. Ticks are only for while you cook.</small></section></article>;
}
