import React,{ useEffect,useRef,useState } from 'react';
import { createPortal } from 'react-dom';
import { ChevronLeft,ChevronRight } from './glyphs.js';
import { focusOn,useFloat } from './float';
import { addDays,addMonths,dateKey,localDate,monthDays,weekStart } from './dates';
import { ColorMaker } from './colors';

/* Every list, calendar, clock and colour box in the app opens here, in the app's own look, instead of the browser's.
   The fields stay ordinary form fields: what is chosen is written into them as if it had been typed, so forms, labels and
   saving don't know the difference. */
const openers='select:not([multiple],[size]),input[type=date],input[type=month],input[type=time],input[type=color]';
const fieldOf=target=>{
  if(!target.closest)return null;
  const field=target.closest(openers)||(!target.closest('button,a,input,textarea,[contenteditable]')&&target.closest('label')?.control?.matches(openers)&&target.closest('label').control);
  return field&&!field.disabled&&!field.readOnly?field:null;
};
const suggests=target=>target.matches?.('input[list],input[data-suggest]')&&!target.disabled;
// Safari on a computer has no month field and calls it text, so the kind is read from the page itself.
const kindOf=field=>field.tagName==='SELECT'?'list':field.dataset.suggest?'words':field.getAttribute('type')||'text';
function write(field,value) {
  const own=field.tagName==='SELECT'?HTMLSelectElement:HTMLInputElement;
  Object.getOwnPropertyDescriptor(own.prototype,'value').set.call(field,value);
  field.dispatchEvent(new Event('input',{bubbles:true}));field.dispatchEvent(new Event('change',{bubbles:true}));
}
const nameOf=field=>field.getAttribute('aria-label')||[...field.labels?.[0]?.childNodes||[]].filter(node=>node.nodeType===3||node.nodeType===1&&!node.matches('select,input,small,datalist')).map(node=>node.textContent).join('').trim()||'Choose';
const centre=item=>{const box=item?.parentElement;if(box)box.scrollTop=item.offsetTop-box.offsetTop-box.clientHeight/2+item.offsetHeight/2;};

function Options({field,choose,panel}) {
  const [find,setFind]=useState(''),list=[...field.options].filter(item=>!item.hidden),long=list.length>14,needle=find.trim().toLowerCase();
  useEffect(()=>{const now=panel.current.querySelector('[aria-selected=true]')||panel.current.querySelector('[role=option]');now?.scrollIntoView({block:'center'});focusOn(now);},[]);
  const typing=useRef({text:'',at:0});
  const jump=event=>{
    if(event.target.matches('input')||event.key.length!==1||event.metaKey||event.ctrlKey||event.altKey||event.key===' ')return;
    const now=Date.now(),text=(now-typing.current.at<700?typing.current.text:'')+event.key.toLowerCase();typing.current={text,at:now};
    const found=[...panel.current.querySelectorAll('[role=option]:not(:disabled)')].find(item=>item.textContent.trim().toLowerCase().startsWith(text));if(found){event.preventDefault();found.focus();}
  };
  let group=null;
  return <div onKeyDown={jump}>{long&&<input className="picker-find" aria-label="Find in this list" placeholder="Find" value={find} onChange={event=>setFind(event.target.value)} onKeyDown={event=>{if(event.key==='ArrowDown'){event.preventDefault();event.stopPropagation();panel.current.querySelector('[role=option]:not(:disabled)')?.focus();}if(event.key==='Enter'){event.preventDefault();if(needle)panel.current.querySelector('[role=option]:not(:disabled)')?.click();}}}/>}
    <div role="listbox" aria-label={nameOf(field)}>{list.filter(item=>!needle||item.text.toLowerCase().includes(needle)).map(item=>{const under=item.parentElement.tagName==='OPTGROUP'?item.parentElement.label:null,head=under&&under!==group;group=under;
      return <React.Fragment key={item.index}>{head&&<span className="picker-group" role="presentation">{under}</span>}<button type="button" role="option" aria-selected={item.index===field.selectedIndex} disabled={item.disabled} onClick={()=>choose(item.value)}>{item.text||'None'}</button></React.Fragment>;})}</div></div>;
}
const weekdays=['Mo','Tu','We','Th','Fr','Sa','Su'],months=Array.from({length:12},(_,index)=>new Date(2024,index,1).toLocaleDateString('en-GB',{month:'long'}));
function YearLine({month,setMonth,step,children}) {
  const year=Number(month.slice(0,4)),[text,setText]=useState(null),to=value=>setMonth(String(value).padStart(4,'0')+month.slice(4));
  return <div className="picker-top"><button type="button" className="square" aria-label={step===12?'Earlier year':'Earlier month'} onClick={()=>setMonth(addMonths(month+'-01',-step).slice(0,7))}><ChevronLeft size={15}/></button>{children}<input aria-label="Year" inputMode="numeric" maxLength={4} value={text??year} onChange={event=>{const next=event.target.value.replace(/\D/g,'');setText(next);if(next.length===4&&Number(next)>0)to(next);}} onBlur={()=>setText(null)} onKeyDown={event=>{if(event.key==='Enter')event.preventDefault();}}/><button type="button" className="square" aria-label={step===12?'Later year':'Later month'} onClick={()=>setMonth(addMonths(month+'-01',step).slice(0,7))}><ChevronRight size={15}/></button></div>;
}
const Ends=({field,choose,now})=><div className="picker-ends">{now}{!field.required&&field.value&&<button type="button" className="button" onClick={()=>choose('')}>Clear</button>}</div>;
function Days({field,choose,panel,keyboard}) {
  const today=dateKey(new Date()),chosen=field.value,[month,setMonth]=useState((chosen||today).slice(0,7)),[near,setNear]=useState(chosen||today),[picking,setPicking]=useState(false),moved=useRef(keyboard);
  const outside=day=>field.min&&day<field.min||field.max&&day>field.max,first=weekStart(month+'-01');
  useEffect(()=>{if(moved.current){moved.current=false;panel.current.querySelector(`[data-day="${near}"]`)?.focus();}},[near,month]);
  const keys=event=>{const step={ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7}[event.key];if(!step||!event.target.dataset.day)return;event.preventDefault();const day=addDays(event.target.dataset.day,step);moved.current=true;setNear(day);setMonth(day.slice(0,7));};
  const word=months[Number(month.slice(5))-1];
  return <div className="picker-days" onKeyDown={keys}><YearLine month={month} setMonth={setMonth} step={1}><button type="button" className="picker-month" aria-expanded={picking} aria-label={word+'. Choose a month'} onClick={()=>setPicking(!picking)}>{word}</button></YearLine>
    {picking?<Months chosen={month} pick={value=>{setMonth(value);setPicking(false);}} year={month.slice(0,4)}/>:<div className="picker-grid" role="group" aria-label={word+' '+month.slice(0,4)}>{weekdays.map(day=><small key={day}>{day}</small>)}{Array.from({length:42},(_,index)=>addDays(first,index)).map(day=><button type="button" key={day} data-day={day} className={day.slice(0,7)===month?undefined:'other'} aria-pressed={day===chosen} aria-current={day===today?'date':undefined} tabIndex={day===near||day.endsWith('-01')&&near.slice(0,7)!==month&&day.slice(0,7)===month?0:-1} aria-label={localDate(day).toLocaleDateString('en-GB',{day:'numeric',month:'long',year:'numeric'})} disabled={Boolean(outside(day))} onClick={()=>choose(day)}>{Number(day.slice(8))}</button>)}</div>}
    <Ends field={field} choose={choose} now={!outside(today)&&<button type="button" className="button" onClick={()=>choose(today)}>Today</button>}/></div>;
}
const Months=({chosen,pick,year})=><div className="picker-months">{months.map((name,index)=>{const value=year+'-'+String(index+1).padStart(2,'0');return <button type="button" key={name} aria-pressed={value===chosen} aria-label={name} onClick={()=>pick(value)}>{name.slice(0,3)}</button>;})}</div>;
function MonthOnly({field,choose}) {
  const now=dateKey(new Date()).slice(0,7),[month,setMonth]=useState(field.value||now);
  return <div className="picker-days"><YearLine month={month} setMonth={setMonth} step={12}/><Months chosen={field.value} year={month.slice(0,4)} pick={choose}/><Ends field={field} choose={choose} now={<button type="button" className="button" onClick={()=>choose(now)}>This month</button>}/></div>;
}
const two=value=>String(value).padStart(2,'0');
function Clock({field,put,choose,panel}) {
  const [value,setValue]=useState(field.value),[hour,minute]=value?value.split(':'):['',''],set=(h,m)=>{const next=h+':'+m;setValue(next);put(next);};
  useEffect(()=>{for(const column of panel.current.querySelectorAll('.picker-clock > div'))centre(column.querySelector('[aria-pressed=true]')||column.querySelector('[data-first]'));},[]);
  const column=(name,count,now,act)=><div role="group" aria-label={name}>{Array.from({length:count},(_,index)=>two(index)).map(part=><button type="button" key={part} data-first={name==='Hour'&&part==='09'||undefined} aria-pressed={part===now} onClick={()=>act(part)}>{part}</button>)}</div>;
  return <div className="picker-time"><div className="picker-heads" aria-hidden="true"><small>Hour</small><small>Minutes</small></div><div className="picker-clock">{column('Hour',24,hour,part=>set(part,minute||'00'))}{column('Minutes',60,minute,part=>set(hour||'09',part))}</div><div className="picker-ends"><button type="button" className="button" onClick={()=>choose(null)}>Done</button>{!field.required&&value&&<button type="button" className="button" onClick={()=>choose('')}>Clear</button>}</div></div>;
}
function Words({field,choose}) {
  const needle=field.value.trim().toLowerCase(),all=[...new Set([...document.getElementById(field.dataset.suggest)?.options||[]].map(item=>item.value))],list=all.filter(word=>word.toLowerCase().includes(needle)&&word.toLowerCase()!==needle).slice(0,40);
  return list.length?<div role="listbox" aria-label={'Suggestions for '+nameOf(field)}>{list.map(word=><button type="button" role="option" aria-selected={false} key={word} onMouseDown={event=>event.preventDefault()} onClick={()=>choose(word)}>{word}</button>)}</div>:null;
}
// Safari doesn't focus a button that is pressed, but whatever can be focused around it. So the panel can be, or the press would count as leaving it.
function Panel({at,close}) {
  const {field,keyboard,touch}=at,kind=kindOf(field),panel=useRef(null),anchor=useRef(field),words=kind==='words',[,again]=useState(0);anchor.current=field;
  useFloat({open:true,close,anchor,panel,sheet:!words,match:words||kind==='list',arrows:kind==='list'||words});
  const back=()=>{if(!touch)field.focus({preventScroll:true});};
  const choose=value=>{close();back();if(value!==null&&value!==field.value)write(field,value);};
  useEffect(()=>{if(kind==='date'||kind==='month'||kind==='time'||words)return;if(kind==='color')focusOn(panel.current);},[]);
  useEffect(()=>{const redraw=()=>again(count=>count+1);field.addEventListener('input',redraw);return()=>field.removeEventListener('input',redraw);},[field]);
  const shared={field,choose,panel,keyboard};
  return <span className={(words?'floating':'drop-panel')+' picker picker-'+kind} popover="manual" tabIndex={-1} ref={panel} role={kind==='list'||words?undefined:'group'} aria-label={kind==='list'||words?undefined:nameOf(field)}>{!words&&<span className="sheet-title picker-name">{nameOf(field)}</span>}
    {kind==='list'?<Options {...shared}/>:kind==='date'?<Days {...shared}/>:kind==='month'?<MonthOnly {...shared}/>:kind==='time'?<Clock {...shared} put={value=>write(field,value)}/>:words?<Words {...shared}/>:<ColorMaker value={field.value} onChange={value=>write(field,value)}><button type="button" className="button" onClick={()=>choose(null)}>Done</button></ColorMaker>}</span>;
}
export function Pickers() {
  const [at,setAt]=useState(null),now=useRef(null);now.current=at;
  useEffect(()=>{
    let count=0,touched=null,touchedAt=-1e4;
    const close=()=>setAt(null),shut=field=>now.current?.field===field&&field.isConnected;
    const open=(field,how={})=>setAt({field,id:++count,...how});
    const press=field=>{if(shut(field)&&kindOf(field)!=='words')close();else open(field);};
    // The press is taken before the browser can answer it with a list of its own.
    const down=event=>{const field=fieldOf(event.target);if(!field||event.button||!field.contains(event.target))return;event.preventDefault();if(event.timeStamp-touchedAt<700)return;field.focus({preventScroll:true});press(field);};
    const click=event=>{const field=fieldOf(event.target);if(field&&field.contains(event.target)&&field.tagName!=='SELECT')event.preventDefault();};
    const start=event=>{const one=event.touches.length===1&&event.touches[0];touched=one&&fieldOf(event.target)?{x:one.clientX,y:one.clientY,target:event.target}:null;};
    const end=event=>{
      const from=touched,last=event.changedTouches[0];touched=null;if(!from||Math.hypot(last.clientX-from.x,last.clientY-from.y)>10)return;
      const field=fieldOf(from.target);if(!field)return;if(event.cancelable)event.preventDefault();touchedAt=event.timeStamp;
      if(document.activeElement?.matches?.('input,textarea,[contenteditable]'))document.activeElement.blur();
      if(shut(field))close();else open(field,{touch:true});
    };
    const key=event=>{
      const field=event.target;if(!field.matches||event.metaKey||event.ctrlKey)return;
      if(suggests(field)&&event.key==='ArrowDown'&&now.current?.field===field){const first=document.querySelector('.picker-words button');if(first){event.preventDefault();first.focus();}return;}
      if(!field.matches(openers)||field.disabled||field.readOnly)return;
      const list=field.tagName==='SELECT'&&['ArrowDown','ArrowUp',' ','F4'].includes(event.key),box=field.tagName==='INPUT'&&(event.key===' '||event.key==='F4'||event.altKey&&event.key==='ArrowDown'||field.type==='color'&&event.key==='Enter');
      if(list||box){event.preventDefault();event.stopPropagation();open(field,{keyboard:true});}
    };
    // A box with suggestions keeps its list in the page, and the app shows it.
    const enter=event=>{const field=event.target;if(suggests(field)&&field.hasAttribute('list')){field.dataset.suggest=field.getAttribute('list');field.removeAttribute('list');field.autocomplete='off';}if(now.current&&field!==now.current.field&&!field.closest?.('.picker'))close();};
    const type=event=>{const field=event.target;if(field.dataset?.suggest&&document.activeElement===field&&!shut(field))open(field);};
    const tap=event=>{const field=event.target;if(suggests(field)&&!shut(field))open(field);};
    const listen=[['mousedown',down],['click',click],['touchstart',start,{capture:true,passive:true}],['touchend',end,{capture:true,passive:false}],['keydown',key],['focusin',enter],['input',type]];
    for(const [name,act,how] of listen)document.addEventListener(name,act,how||true);document.addEventListener('click',tap);addEventListener('hashchange',close);
    return()=>{for(const [name,act,how] of listen)document.removeEventListener(name,act,how||true);document.removeEventListener('click',tap);removeEventListener('hashchange',close);};
  },[]);
  if(!at||!at.field.isConnected)return null;
  // It stands inside whatever is on top, so a dialog or a menu it was opened from doesn't block it.
  const host=at.field.closest('[popover]')||at.field.closest('dialog')||at.field.closest('.shell')||document.body;
  return createPortal(<Panel key={at.id} at={at} close={()=>setAt(null)}/>,host);
}
