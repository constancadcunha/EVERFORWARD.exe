import React,{ useRef,useState } from 'react';
import { Paperclip } from 'lucide-react';
import { fileUrl,money,shortDate } from './model';
import { Empty,Tabs } from './components';
import { useDesk } from './desk';
import { cents } from './engine';

// Everything written in the month, as a paper ledger or as a sheet of cells. Both show the same records.
function Paper({rows,unit}) {
  const {edit}=useDesk(),[limit,setLimit]=useState(40);
  let running=0;const balance=new Map([...rows].reverse().map(entry=>{running+=cents(entry.amount);return [entry.id,running];})),show=value=>money(value,unit);
  return <><table className="paper-ledger"><thead><tr><th scope="col">Date</th><th scope="col">What for</th><th scope="col">Out</th><th scope="col">In</th><th scope="col">Month so far</th></tr></thead><tbody>{rows.slice(0,limit).map(entry=><tr key={entry.id} data-record={entry.id}><td>{shortDate(entry.date)}</td><td><button type="button" className="card-title" onClick={()=>edit('transaction',entry)}>{entry.title}</button><small>{[entry.category||'Uncategorized',entry.data?.merchant,entry.data?.refund&&'refund'].filter(Boolean).join(' · ')}</small>{!!entry.assets?.length&&<a className="receipt-clip" href={fileUrl(entry.assets[0])} target="_blank" rel="noreferrer"><Paperclip size={12}/>Receipt</a>}</td><td>{entry.amount<0?show(-entry.amount):''}</td><td className="in">{entry.amount>0?show(entry.amount):''}</td><td>{show(balance.get(entry.id)/100)}</td></tr>)}</tbody></table>{rows.length>limit&&<button className="text-button" onClick={()=>setLimit(limit+60)}>Turn the page</button>}</>;
}
const columns=[['date','Date'],['title','What for'],['category','Category'],['merchant','Merchant'],['amount','Amount']];
const cellOf=(entry,key)=>key==='merchant'?entry.data?.merchant||'':String(entry[key]??'');
function Cell({entry,column,at,keep}) {
  const [text,setText]=useState(null),given=cellOf(entry,column),leave=useRef(false);
  return <input aria-label={columns.find(([id])=>id===column)[1]+', row '+(at+1)} data-cell={at+':'+column} type={column==='date'?'date':'text'} inputMode={column==='amount'?'decimal':undefined} maxLength={column==='title'?500:80} value={text??given} onChange={event=>setText(event.target.value)}
    onBlur={async()=>{if(text!==null&&text!==given&&!leave.current)await keep(entry,column,text);leave.current=false;setText(null);}}
    onKeyDown={event=>{const row={Enter:1,ArrowDown:1,ArrowUp:-1}[event.key];if(event.key==='Escape'){leave.current=true;event.currentTarget.blur();}else if(row&&!(column==='date'&&event.key!=='Enter')){event.preventDefault();const next=document.querySelector(`[data-cell="${at+row}:${column}"]`);if(next)next.focus();else event.currentTarget.blur();}}}/>;
}
function Sheet({rows,unit,main,stamp}) {
  const {save,say,edit,profile}=useDesk(),[limit,setLimit]=useState(60),[fresh,setFresh]=useState({date:stamp,title:'',category:'',merchant:'',amount:''});
  const numberOf=text=>{const plain=text.trim().replace(/\s/g,'');const value=Number(/^-?\d+,\d{1,2}$/.test(plain)?plain.replace(',','.'):plain.replace(/,(?=\d{3}\b)/g,''));return plain&&Number.isFinite(value)&&value!==0?Math.round(value*100)/100:null;};
  async function keep(entry,column,text){
    if(column==='amount'&&numberOf(text)===null){say('An amount is a number, with a minus for money out.');return;}
    if(['date','title'].includes(column)&&!text.trim()){say('That cell can’t be empty.');return;}
    await save(column==='merchant'?{...entry,data:{...entry.data,merchant:text.trim()||undefined}}:{...entry,[column]:column==='amount'?numberOf(text):text.trim()},true,true);
  }
  async function add(event){event.preventDefault();if(!profile){edit('transaction');return;}const amount=numberOf(fresh.amount);if(!fresh.title.trim()||amount===null){say('A row needs what it was for and an amount.');return;}
    if(await save({kind:'transaction',title:fresh.title.trim(),date:fresh.date||stamp,category:fresh.category.trim(),amount,currency:unit||main,data:{merchant:fresh.merchant.trim()||undefined}},true,true)){setFresh({date:fresh.date,title:'',category:'',merchant:'',amount:''});event.target.querySelector('[data-first]')?.focus();}}
  const shown=rows.slice(0,limit);
  return <form className="sheet-view" onSubmit={add}><div className="sheet-scroll"><table><thead><tr><td/>{columns.map((_,index)=><th scope="col" key={index}>{'ABCDE'[index]}</th>)}</tr><tr><th scope="row">0</th>{columns.map(([id,label])=><th scope="col" key={id}>{label}</th>)}</tr></thead><tbody>{shown.map((entry,index)=><tr key={entry.id} data-record={entry.id}><th scope="row">{index+1}</th>{columns.map(([id,label])=><td key={id} className={id} data-label={label}><Cell entry={entry} column={id} at={index} keep={keep}/></td>)}</tr>)}
    <tr className="fresh-row"><th scope="row">+</th>{columns.map(([id,label])=><td key={id} className={id} data-label={label}><input data-first={id==='title'?true:undefined} aria-label={'New row: '+label.toLowerCase()} type={id==='date'?'date':'text'} inputMode={id==='amount'?'decimal':undefined} placeholder={{title:'Write a new row',amount:'-0.00'}[id]} maxLength={id==='title'?500:80} value={fresh[id]} onChange={event=>setFresh({...fresh,[id]:event.target.value})}/></td>)}</tr></tbody><tfoot><tr><th scope="row">=</th><td colSpan={4}>Sum of these rows</td><td className="amount">{(rows.reduce((sum,entry)=>sum+cents(entry.amount),0)/100).toFixed(2)}</td></tr></tfoot></table></div><div className="action-list"><button className="button">Add the row</button>{rows.length>limit&&<button type="button" className="text-button" onClick={()=>setLimit(limit+100)}>More rows</button>}<small className="muted">Enter and the arrows move between rows. Escape leaves a cell as it was. Every change can be undone from the record’s history.</small></div></form>;
}
export function Ledger({rows,unit,main,stamp}) {
  const [view,setView]=useState(()=>{try{return localStorage.getItem('everforward-ledger')||'paper';}catch{return 'paper';}});
  const pick=id=>{setView(id);try{localStorage.setItem('everforward-ledger',id);}catch{/* Storage may be turned off. */}};
  return <><Tabs className="ledger-tabs" items={{paper:'Paper',sheet:'Spreadsheet'}} value={view} onChange={pick} label="Ledger view"/>{view==='sheet'?<Sheet {...{rows,unit,main,stamp}}/>:rows.length?<Paper rows={rows} unit={unit}/>:<Empty>No transactions recorded for this month and currency.</Empty>}</>;
}
