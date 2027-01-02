import React,{ useMemo,useState } from 'react';
import { money,plural,shortDate } from './model';
import { Segments } from './page';
import { Fold } from './components';
import { useDesk } from './desk';
import { dateOrder,readAmount,readDate } from './documents';
import { alreadyHere,amountFrom,plainName,usualCategories } from './statements';
import { cents } from './engine';
import { Mark,moneyUnits,namesFor } from './moneykit';

/* The part of an import that is about money: which account and currency it belongs to, and a list to check before anything is kept.
   Nothing here saves. What looks like a line someone already has starts unticked, and what couldn't be read for certain says so. */
const pictured=/\.(ofx|qfx|qif)$/i;
export const isBankFile=name=>pictured.test(name);
// Some exports and pasted cells have no line of names on top. Then the first line is already money, and the names come from what is in it.
export function withHeader(rows) {
  const [first=[]]=rows,day=first.findIndex(cell=>readDate(cell)),size=first.findIndex((cell,index)=>index!==day&&/\d/.test(cell)&&!readDate(cell)&&!/[a-z]{3}/i.test(cell)&&readAmount(cell)!==null);
  if(day<0||size<0)return rows;
  let named=false;
  return [first.map((cell,index)=>{if(index===day)return 'Date';if(index===size)return 'Amount';if(!named&&/[a-zà-ÿ]{2}/i.test(cell)){named=true;return 'Description';}return 'Column '+(index+1);}),...rows];
}
// Cells copied out of a spreadsheet arrive with tabs between them.
export const looksPasted=text=>{const lines=text.split(/\r?\n/).filter(line=>line.trim());return lines.length>0&&lines.filter(line=>line.includes('\t')).length>=lines.length*.7;};

export function prepare(found,{account,currency,records,main}) {
  const usual=usualCategories(records),own=records.map(entry=>entry.kind==='transaction'&&!entry.currency?{...entry,currency:main}:entry);
  const rows=found.map(row=>{const known=!row.category&&usual.get(plainName(row.title));return {...row,currency:row.currency||currency||account?.currency||main,...(known?{category:known,usual:true}:{}),data:{...row.data,...(account?{account:account.id}:{})}};});
  const wrong=account&&rows.find(row=>row.currency!==(account.currency||main));
  if(wrong)throw new Error('This file is in '+wrong.currency+' and “'+account.title+'” is in '+(account.currency||main)+'. Choose an account in the same currency, or leave it without one.');
  const here=alreadyHere(rows,own),seen=new Map();
  return rows.map((row,index)=>{
    const match=here.get(index),print=[row.date,cents(row.amount),plainName(row.title)].join('|'),again=seen.get(print);if(again===undefined)seen.set(print,index);
    return {...row,...(match?{twin:{title:match.title,date:match.date},skip:true}:{}),...(!match&&again!==undefined?{doubt:[row.doubt,'The same as another line in this file. Keep both if it happened twice.'].filter(Boolean).join(' ')}:{})};
  });
}
// What is sent to be kept: only ticked lines, without the remarks that were there to help with checking.
export function ready(rows) {
  const alike=new Map();
  return rows.filter(row=>!row.skip).map(({doubt:_doubt,twin:_twin,skip:_skip,usual:_usual,...row})=>{
    const print=[row.title.trim().toLowerCase(),row.date,cents(row.amount),row.category,row.notes].join('|'),count=(alike.get(print)||0)+1;alike.set(print,count);
    return count>1?{...row,notes:[row.notes,'Line '+count+' of the same on this statement'].filter(Boolean).join('\n')}:row;
  });
}
export const unfit=rows=>{const row=rows.find(item=>!item.skip&&(!item.title.trim()||!item.date||!item.amount));return row?(row.title.trim()||'A line')+' needs '+(!row.title.trim()?'a name':!row.date?'a day':'an amount')+'.':'';};
export const daysUnsure=(rows,column)=>!dateOrder(rows.map(row=>row[column])).sure;

export function Belongs({statement,setStatement,currencyFixed}) {
  const {records,profile,edit}=useDesk(),main=profile?.currency||'EUR',accounts=records.filter(entry=>entry.kind==='account'&&!entry.done),chosen=accounts.find(entry=>entry.id===statement.account);
  return <fieldset className="belongs"><legend>Where it belongs</legend><div className="form-grid"><label>Account<select aria-label="Account" value={statement.account} onChange={event=>{const next=accounts.find(entry=>entry.id===event.target.value);setStatement({...statement,account:event.target.value,currency:next?.currency||statement.currency});}}><option value="">Not linked to an account</option>{accounts.map(entry=><option key={entry.id} value={entry.id}>{entry.title+' · '+(entry.currency||main)}</option>)}</select></label>
    <label>Currency<select aria-label="Currency" disabled={Boolean(chosen)||Boolean(currencyFixed)} value={currencyFixed||chosen?.currency||statement.currency||main} onChange={event=>setStatement({...statement,currency:event.target.value})}>{moneyUnits.map(code=><option key={code}>{code}</option>)}</select></label></div>
    {!accounts.length&&<p className="muted">You have no account here yet, and you don’t need one. <button type="button" className="inline-link" onClick={()=>edit('account')}>Open an account book first</button></p>}</fieldset>;
}
const views={all:'All',check:'To check',here:'Already here'};
function Line({row,index,change,known}) {
  const [amount,setAmount]=useState(null),out=row.amount<0||Object.is(row.amount,-0);
  const put=text=>{setAmount(text);const value=amountFrom(text);if(value!==null)change(index,{amount:out?-Math.abs(value):Math.abs(value)});};
  return <li data-off={row.skip||undefined} data-doubt={Boolean(row.doubt)||undefined}><input type="checkbox" aria-label={'Bring in '+(row.title||'this line')} checked={!row.skip} onChange={event=>change(index,{skip:!event.target.checked})}/>
    <input className="in-title" aria-label={'Name of line '+(index+1)} value={row.title} maxLength={500} onChange={event=>change(index,{title:event.target.value})}/>
    <input className="in-date" type="date" aria-label={'Day of '+row.title} value={row.date||''} onChange={event=>change(index,{date:event.target.value})}/>
    <span className="in-sum"><button type="button" className="word" aria-label={row.title+' is money '+(out?'out':'in')+'. Change it.'} title="Change between money out and money in" onClick={()=>change(index,{amount:-row.amount})}>{out?'Out':'In'}</button><input inputMode="decimal" aria-label={'Amount of '+row.title} value={amount??(row.amount?Math.abs(row.amount).toFixed(2):'')} placeholder="0.00" onChange={event=>put(event.target.value)} onBlur={()=>setAmount(null)}/><small>{row.currency}</small></span>
    <span className="in-category">{row.category?<Mark name={row.category} size={20}/>:<i aria-hidden="true"/>}<input list={out?'import-out':'import-in'} aria-label={'Category of '+row.title} placeholder="Category" maxLength={80} value={row.category||''} onChange={event=>change(index,{category:event.target.value,usual:false})}/></span>
    {(row.twin||row.doubt||row.usual&&known)&&<small className="in-note">{[row.twin&&'Looks like “'+row.twin.title+'” from '+shortDate(row.twin.date)+', which you already have.',row.doubt,!row.twin&&!row.doubt&&row.usual&&'Same category as last time.'].filter(Boolean).join(' ')}</small>}</li>;
}
export function MoneyRows({rows,setRows,problems}) {
  const {records,profile}=useDesk(),[view,setView]=useState('all'),[limit,setLimit]=useState(40),[to,setTo]=useState('');
  const change=(index,values)=>setRows(now=>now.map((row,at)=>at===index?{...row,...values}:row)),counts={all:rows.length,check:rows.filter(row=>row.doubt).length,here:rows.filter(row=>row.twin).length};
  const sums=useMemo(()=>{const map=new Map();for(const row of rows)if(!row.skip){const one=map.get(row.currency)||{into:0,out:0};if(row.amount<0)one.out-=cents(row.amount);else one.into+=cents(row.amount);map.set(row.currency,one);}return [...map];},[rows]);
  const shown=rows.map((row,index)=>({row,index})).filter(({row})=>view==='check'?row.doubt:view==='here'?row.twin:true),bare=rows.filter(row=>!row.skip&&!row.category),names=income=>namesFor(records,profile,income).all;
  return <><p className="in-sums" role="status">{plural(rows.filter(row=>!row.skip).length,'line')} to bring in{sums.map(([code,{into,out}])=><span key={code}>{money(into/100,code)} in, {money(out/100,code)} out</span>)}</p>
    {(counts.check>0||counts.here>0)&&<Segments label="Show" items={Object.fromEntries(Object.entries(views).filter(([id])=>id==='all'||counts[id]).map(([id,name])=>[id,name+' '+counts[id]]))} value={counts[view]||view==='all'?view:'all'} onChange={id=>{setView(id);setLimit(40);}}/>}
    {counts.here>0&&<p className="muted">{counts.here===1?'One line is':counts.here+' lines are'} probably in your ledger already, so {counts.here===1?'it stays':'they stay'} out unless you tick {counts.here===1?'it':'them'}.</p>}
    {problems.map(text=><p key={text} role="status" className="muted">{text}</p>)}
    <ul className="import-lines" aria-label="Lines to check">{shown.slice(0,limit).map(({row,index})=><Line key={index} {...{row,index,change}} known/>)}</ul>{shown.length>limit&&<button type="button" className="text-button" onClick={()=>setLimit(limit+60)}>Show {Math.min(60,shown.length-limit)} more of {shown.length}</button>}
    <datalist id="import-out">{names(false).map(name=><option key={name} value={name}/>)}</datalist><datalist id="import-in">{names(true).map(name=><option key={name} value={name}/>)}</datalist>
    {bare.length>1&&<Fold label="Lines without a category" note={bare.length}><div className="form-inline"><input list="import-out" aria-label="Category for all of them" placeholder="One category for all of them" maxLength={80} value={to} onChange={event=>setTo(event.target.value)}/><button type="button" className="button" disabled={!to.trim()} onClick={()=>{setRows(now=>now.map(row=>row.skip||row.category?row:{...row,category:to.trim()}));setTo('');}}>Use it</button></div><p className="muted">You can also leave them open and sort them later in the spreadsheet.</p></Fold>}</>;
}
