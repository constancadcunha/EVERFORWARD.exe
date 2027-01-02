import React,{ useEffect,useId,useRef,useState } from 'react';
import { ChevronLeft,ChevronRight } from './glyphs.js';
import { currentRegion } from './dates';
import { usePhone } from './components';

const compact=(value)=>Math.abs(value)>=10000?new Intl.NumberFormat(currentRegion(),{notation:'compact',maximumFractionDigits:1}).format(value):new Intl.NumberFormat(currentRegion(),{maximumFractionDigits:1}).format(value);
function ticksFor(top,whole) {
  if(whole)top=Math.max(1,top);
  const rough=top/4||1;
  const power=10**Math.floor(Math.log10(rough));
  const found=[1,2,2.5,5,10].map(size=>size*power).find(size=>size>=rough);
  const step=whole?Math.max(1,Math.ceil(found)):found;
  const ticks=[];
  for(let value=0;value<=top+step*.999;value+=step)ticks.push(Math.round(value*1e6)/1e6);
  return ticks;
}
// Columns or lines over time. `series` values are null where nothing was recorded, which is drawn as a gap, never as zero.
export function TimeChart({title,note,labels,series,type='bar',format=compact,target,max,wide,low}) {
  const [active,setActive]=useState(null);
  const area=useRef();
  const id=useId();
  const recorded=series.flatMap(item=>item.values).filter(value=>value!==null);
  if(!recorded.length)return null;
  const width=wide?1040:low?640:560,height=low?126:190,right=10,top=10,bottom=24;
  const ticks=ticksFor(max||Math.max(...recorded,(target?.value||0)*1.05,.0001),recorded.every(Number.isInteger));
  const ceiling=ticks.at(-1);
  const left=Math.max(46,Math.max(...ticks.map(tick=>format(tick).length))*9+8);
  const x=index=>left+(index+.5)*(width-left-right)/labels.length;
  const y=value=>top+(1-value/ceiling)*(height-top-bottom);
  const band=(width-left-right)/labels.length;
  const bar=Math.min(24,Math.max(2,(band-4)/series.length-2));
  const every=Math.ceil(labels.length/(wide?14:low?11:7));
  const pick=event=>{
    const box=area.current.getBoundingClientRect();
    const at=((event.clientX-box.left)*width/box.width-left)/band;
    setActive(Math.max(0,Math.min(labels.length-1,Math.floor(at))));
  };
  const key=event=>{
    const move={ArrowLeft:-1,ArrowRight:1}[event.key];
    if(move){event.preventDefault();setActive(current=>Math.max(0,Math.min(labels.length-1,(current??(move>0?-1:labels.length))+move)));}
    if(event.key==='Escape')setActive(null);
  };
  return <figure className="chart">
    <figcaption id={id}><strong>{title}</strong>{note&&<small>{note}</small>}</figcaption>
    {series.length>1&&<div className="chart-legend">{series.map((item,index)=><span key={item.name}><i className={type} data-series={index+1}/>{item.name}</span>)}</div>}
    <div className="chart-plot">
      <svg ref={area} viewBox={`0 0 ${width} ${height}`} role="img" aria-labelledby={id} tabIndex={0} onPointerMove={pick} onPointerDown={pick} onPointerLeave={()=>setActive(null)} onKeyDown={key} onBlur={()=>setActive(null)}>
        {ticks.map(tick=><g key={tick}><line className="grid-line" x1={left} x2={width-right} y1={y(tick)} y2={y(tick)}/><text x={left-6} y={y(tick)+3} textAnchor="end">{format(tick)}</text></g>)}
        {labels.map((label,index)=>index%every===0&&<text key={index} x={x(index)>width-34?width-2:x(index)} y={height-7} textAnchor={x(index)>width-34?'end':'middle'}>{label}</text>)}
        {type==='bar'?series.map((item,s)=>item.values.map((value,index)=>{
          if(value===null||value<=0)return value===0?<rect key={s+'-'+index} className="zero-mark" x={x(index)-3} y={y(0)-1} width="6" height="2"/>:null;
          const px=x(index)+(s-series.length/2)*(bar+2)+1,py=y(value),h=y(0)-py,r=Math.min(4,h,bar/2);
          return <path key={s+'-'+index} data-series={s+1} className={'mark'+(active===index?' lifted':'')} d={`M${px},${py+h}V${py+r}Q${px},${py} ${px+r},${py}H${px+bar-r}Q${px+bar},${py} ${px+bar},${py+r}V${py+h}Z`}/>;
        })):series.map((item,s)=>{
          let path='',open=false;
          item.values.forEach((value,index)=>{if(value===null){open=false;return;}path+=(open?'L':'M')+x(index)+','+y(value);open=true;});
          return <g key={s}><path className="trend" data-series={s+1} d={path}/>{item.values.map((value,index)=>value!==null&&((item.values[index-1]??null)===null&&(item.values[index+1]??null)===null||index===active||index===item.values.findLastIndex(entry=>entry!==null))&&<circle key={index} data-series={s+1} className="dot" cx={x(index)} cy={y(value)} r="4.5"/>)}</g>;
        })}
        {target&&<g><line className="target-line" x1={left} x2={width-right} y1={y(target.value)} y2={y(target.value)}/><text x={width-right} y={y(target.value)-4} textAnchor="end">{target.name} {format(target.value)}</text></g>}
        {active!==null&&type==='line'&&<line className="crosshair" x1={x(active)} x2={x(active)} y1={top} y2={height-bottom}/>}
      </svg>
      {active!==null&&<div className="chart-tip" role="status" style={{left:Math.min(78,Math.max(4,x(active)/width*100))+'%'}}><small>{labels[active]}</small>{series.map((item,index)=><span key={item.name}><i data-series={index+1}/><strong>{item.values[active]===null?'Not recorded':format(item.values[active])}</strong> {series.length>1?item.name:''}</span>)}</div>}
    </div>
    <details className="chart-table"><summary>View as table</summary><div className="tracker-table"><table><thead><tr><th scope="col">Period</th>{series.map(item=><th scope="col" key={item.name}>{item.name}</th>)}</tr></thead><tbody>{labels.map((label,index)=><tr key={index}><th scope="row">{label}</th>{series.map(item=><td key={item.name}>{item.values[index]===null?'No data':format(item.values[index])}</td>)}</tr>)}</tbody></table></div></details>
  </figure>;
}
// Ranked amounts by name. Values sit beside each bar, so no separate table is needed.
export function BarList({title,note,items,format=compact,limit=10}) {
  if(!items.length)return null;
  const shown=items.length>limit?[...items.slice(0,limit-1),{name:'Other ('+(items.length-limit+1)+')',value:items.slice(limit-1).reduce((sum,item)=>sum+item.value,0)}]:items;
  const top=Math.max(...shown.map(item=>item.value),.0001);
  return <figure className="chart"><figcaption><strong>{title}</strong>{note&&<small>{note}</small>}</figcaption>
    <ul className="bar-list">{shown.map(item=><li key={item.name}><span>{item.name}</span><span className="bar-track"><i style={{width:Math.max(0,item.value)/top*100+'%'}}/></span><strong>{format(item.value)}</strong></li>)}</ul></figure>;
}
// A long run of days is a strip on a wide screen and one month at a time on a phone.
export function DayGrid(props) {
  const phone=usePhone();
  return phone&&!props.month&&props.days.length>31?<MonthByMonth {...props}/>:<DaySquares {...props}/>;
}
function MonthByMonth({title,days,...rest}) {
  const months=[...new Set(days.map(day=>day.slice(0,7)))];
  const [picked,setPicked]=useState(null);
  const at=months.includes(picked)?picked:(days.findLast(day=>rest.levelOf(day)!==null)||days.at(-1)).slice(0,7),place=months.indexOf(at);
  const name=month=>new Date(month+'-15T12:00:00').toLocaleDateString(currentRegion(),{month:'long',year:'numeric'});
  return <><div className="day-pick month-pick"><button type="button" className="icon-button" aria-label="Previous month" disabled={!place} onClick={()=>setPicked(months[place-1])}><ChevronLeft/></button>
    <select aria-label={'Month shown in '+title} value={at} onChange={event=>setPicked(event.target.value)}>{months.map(month=><option key={month} value={month}>{name(month)}</option>)}</select>
    <button type="button" className="icon-button" aria-label="Next month" disabled={place===months.length-1} onClick={()=>setPicked(months[place+1])}><ChevronRight/></button></div>
    <DaySquares {...rest} month key={at} title={title} days={days.filter(day=>day.startsWith(at))}/></>;
}
// One square per day. Blank days have no record.
function DaySquares({title,days,levelOf,describe,onPick,legend,month=false}) {
  const strip=useRef();
  // Long grids open on the most recent day.
  useEffect(()=>{if(!month&&strip.current){const last=[...strip.current.querySelectorAll('button:not([data-level=none])')].at(-1);if(last)strip.current.scrollLeft=last.offsetLeft-strip.current.clientWidth+40;}},[days[0],month]);
  const [active,setActive]=useState(null);
  // One tab stop for the whole grid. Arrow keys move between days, by week sideways and by day up and down.
  const stop=days.includes(active)?active:days.findLast(day=>levelOf(day)!==null)||days[0];
  const walk=(event,day)=>{
    const step={ArrowUp:month?-7:-1,ArrowDown:month?7:1,ArrowLeft:month?-1:-7,ArrowRight:month?1:7,Home:-days.indexOf(day),End:days.length}[event.key];
    if(step===undefined)return;
    event.preventDefault();
    const next=days[Math.max(0,Math.min(days.length-1,days.indexOf(day)+step))];
    strip.current.querySelector(`[data-day="${next}"]`)?.focus();
  };
  const offset=(new Date(days[0]+'T12:00:00').getDay()+6)%7;
  return <figure className={'chart day-grid'+(month?' month-days':'')}><figcaption><strong>{title}</strong></figcaption>
    <div className="day-scroll" ref={strip}><div className="day-cells">{month&&['Mo','Tu','We','Th','Fr','Sa','Su'].map(name=><b key={name} aria-hidden="true">{name}</b>)}{Array.from({length:offset},(_,index)=><span key={index}/>)}{days.map(day=>{
      const level=levelOf(day);
      return <button type="button" key={day} data-day={day} tabIndex={day===stop?0:-1} onKeyDown={event=>walk(event,day)} data-level={level??'none'} aria-label={describe(day)} title={describe(day)} onFocus={()=>setActive(day)} onPointerEnter={()=>setActive(day)} onClick={()=>onPick?.(day)}>{month?Number(day.slice(8)):null}</button>;
    })}</div></div>
    <p className="muted">{active?describe(active):legend}</p></figure>;
}
export function Meter({label,value,max,text}) {
  return <div className="meter-line"><span>{label}</span><progress aria-label={label} value={Math.min(Math.max(0,value),max||1)} max={max||1}/><small>{text}</small></div>;
}
