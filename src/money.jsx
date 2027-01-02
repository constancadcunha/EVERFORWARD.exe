import React,{ useState } from 'react';
import { ArrowDownToLine,CalendarDays,Coins,Gift,Import,Plus,Wallet,Lightbulb } from './glyphs.js';
import { downloadTable,money,plural,shortDate } from './model';
import { Empty,Fold,RecordList,Tabs,TextButton,Waiting,Window,useTab } from './components';
import { BudgetRoom } from './rooms';
import { SavingsVessel } from './vessels';
import { Ledger } from './ledger';
import { Extras,Name,Pile,Slip } from './slips';
import { useDesk } from './desk';
import { addMonths,currentRegion,daysBetween,monthEnd } from './dates';
import { accountBalance,cents,debtRemaining,jarTotal,limitState,monthSummary,monthlyCost,netWorth,upcomingBills } from './engine';
import { BarList,Meter,TimeChart } from './charts';

const of=(records,...kinds)=>records.filter(entry=>kinds.includes(entry.kind));
function Month({unit,main,show}) {
  const {records,today,edit}=useDesk();
  const [month,setMonth]=useState(today.slice(0,7));
  const state=monthSummary(records,month,unit,main);
  const limits=of(records,'budgetLimit').filter(entry=>entry.date.startsWith(month)&&(entry.currency||main)===unit);
  const last=addMonths(month+'-01',-1).slice(0,7);
  const earlier=of(records,'budgetLimit').filter(entry=>entry.date.startsWith(last)&&(entry.currency||main)===unit&&!limits.some(item=>item.category.toLowerCase()===entry.category.toLowerCase()));
  const {save}=useDesk();
  const stamp=month===today.slice(0,7)?today:month+'-01';
  const months=Array.from({length:12},(_,index)=>addMonths(month+'-01',index-11).slice(0,7));
  const history=months.map(key=>monthSummary(records,key,unit,main));
  return <><Window title="monthly_budget.xls" icon={Wallet} collapsible={false}><div className="window-body">
    <div className="toolbar-fields"><label>Month<input type="month" value={month} onChange={event=>{if(event.target.value)setMonth(event.target.value);}}/></label></div>
    {!state.rows.length?<p className="muted">Nothing written down for this month yet.</p>:<div className="number-strip">{[['Income',state.income],['Expenses',state.expenses],['Net',state.net]].map(([label,value])=><div key={label}><span>{label}</span><strong>{show(value)}</strong></div>)}</div>}
    <QuickExpense {...{unit,stamp}} known={[...new Set([...limits.map(entry=>entry.category),...state.categories.map(item=>item.name)])]}/>
    {state.expenses>0&&<p className="muted">{show(state.fixed)} fixed and {show(state.variable)} variable{state.refunds?', after '+show(state.refunds)+' in refunds':''}{state.moved?'. '+show(state.moved)+' moved between your accounts isn’t counted as spending':''}.</p>}
    <div className="widget-heading"><h3>Budgets</h3><div className="button-group">{!!earlier.length&&<TextButton onClick={async()=>{for(const entry of earlier)await save({kind:'budgetLimit',title:entry.title,date:month+'-01',amount:entry.amount,category:entry.category,currency:entry.currency,data:entry.data},true,true);}}>Copy {earlier.length} from last month</TextButton>}<TextButton icon={Plus} onClick={()=>edit('budgetLimit',null,{date:stamp,currency:unit})}>Budget</TextButton></div></div>
    {limits.map(limit=>{const result=limitState(limit,records,main);return <button className="meter-button" key={limit.id} onClick={()=>edit('budgetLimit',limit)}><Meter label={limit.category+(result.carried?' · '+show(result.carried)+' carried over':'')} value={result.spent} max={result.available} text={result.remaining>=0?show(result.remaining)+' left of '+show(result.available):show(-result.remaining)+' over '+show(result.available)}/></button>;})}{!limits.length&&<p className="muted">Choose a monthly limit for a category you want to keep an eye on.</p>}
    {!!state.rows.length&&<Fold label="Latest transactions" note={plural(state.rows.length,'line')}>{[...state.rows].sort((a,b)=>b.date.localeCompare(a.date)).slice(0,5).map(entry=><button className="agenda-event" key={entry.id} data-record={entry.id} onClick={()=>edit('transaction',entry)}><span>{entry.title}</span><small>{shortDate(entry.date)} · {money(entry.amount,entry.currency||main)}</small></button>)}<TextButton onClick={()=>{location.hash='budget/transactions';}}>View all</TextButton></Fold>}
  </div></Window>
  <Window title="spending.chart" icon={Coins} fold="Where it went, and the last twelve months"><div className="window-body"><BarList title="Where it went" items={state.categories.filter(item=>item.cents>0).map(item=>({name:item.name,value:item.cents}))} format={show}/>{!state.categories.length&&<Empty>No spending recorded this month.</Empty>}<TimeChart title="Income and expenses" note="Last twelve months" format={value=>new Intl.NumberFormat(currentRegion(),{notation:'compact'}).format(value)} labels={months.map(key=>new Intl.DateTimeFormat(currentRegion(),{month:'short'}).format(new Date(key+'-15')))} series={[{name:'Income',values:history.map(item=>item.rows.length?item.income/100:null)},{name:'Expenses',values:history.map(item=>item.rows.length?item.expenses/100:null)}]}/></div></Window></>;
}
// What was bought and what it cost is enough. Everything else about it can be added later, or never.
function QuickExpense({unit,stamp,known}) {
  const {save,profile,edit}=useDesk(),[amount,setAmount]=useState(''),[title,setTitle]=useState(''),[category,setCategory]=useState('');
  return <form className="quick-expense" aria-label="Write down an expense" onSubmit={async event=>{event.preventDefault();if(!profile){edit('transaction');return;}if(await save({kind:'transaction',title:title.trim(),amount:-Math.abs(Number(amount)),date:stamp,currency:unit,category:category.trim()},true)){setAmount('');setTitle('');}}}><label>Spent<input type="number" inputMode="decimal" step="0.01" min="0.01" required value={amount} placeholder="0.00" onChange={event=>setAmount(event.target.value)}/></label><label>On<input required maxLength={500} value={title} placeholder="Coffee, train, rent" onChange={event=>setTitle(event.target.value)}/></label><label>Category<input list="known-categories" maxLength={80} value={category} placeholder="Optional" onChange={event=>setCategory(event.target.value)}/></label><datalist id="known-categories">{known.map(name=><option key={name} value={name}/>)}</datalist><button className="primary">Write it down</button></form>;
}
function Transactions({unit,main}) {
  const {records,today,open}=useDesk();
  const [month,setMonth]=useState(today.slice(0,7)),[category,setCategory]=useState('');
  const state=monthSummary(records,month,unit,main),stamp=month===today.slice(0,7)?today:month+'-01';
  return <Window title="transactions.txt" icon={Wallet} collapsible={false}><div className="window-body"><div className="toolbar-fields"><label>Month<input type="month" value={month} onChange={event=>{if(event.target.value)setMonth(event.target.value);}}/></label>{state.categories.length>1&&<label>Category<select aria-label="Category filter" value={category} onChange={event=>setCategory(event.target.value)}><option value="">All categories</option>{state.categories.map(item=><option key={item.name}>{item.name}</option>)}</select></label>}<MoneyFiles {...{state,month,main,open}}/></div><Ledger rows={state.rows.filter(entry=>!category||(entry.category||'Uncategorized').toLowerCase()===category.toLowerCase()).sort((a,b)=>b.date.localeCompare(a.date)||(b.created||'').localeCompare(a.created||''))} {...{unit,main,stamp}}/></div></Window>;
}
const MoneyFiles=({state,month,main,open})=><><button className="button" onClick={()=>open('import')}><Import size={14}/>Import a statement</button><button className="button" disabled={!state.rows.length} onClick={()=>downloadTable(state.rows.map(({title,date,amount,currency,category,data={},notes})=>({title,date,amount,currency:currency||main,category,merchant:data.merchant||'',notes})),'transactions-'+month+'.csv')}><ArrowDownToLine size={14}/>CSV</button></>;
function Accounts({unit,main,show}) {
  const {records,today,edit}=useDesk();
  const accounts=of(records,'account'),worth=netWorth(records,unit,main),debts=of(records,'debt');
  return <><Window title="accounts.dat" icon={Wallet} collapsible={false}><div className="window-body"><div className="widget-heading"><h3>Accounts</h3><div className="button-group"><button className="button" disabled={accounts.length<2} onClick={()=>edit('transfer',null,{title:'Transfer',date:today})}>Transfer</button></div></div>
    <p className="muted">Balances come from what you enter. The app never asks for a bank password.</p>
    <Pile entries={accounts} as="passbooks">{entry=>{const last=of(records,'transaction').filter(item=>item.data?.account===entry.id).sort((a,b)=>b.date.localeCompare(a.date)).slice(0,3);return <Slip key={entry.id} entry={entry} as="passbook"><header><Name entry={entry}/><small>{entry.data?.type}</small></header><strong>{money(accountBalance(entry,records)/100,entry.currency||main)}</strong>{last.map(item=><small className="passbook-line" key={item.id}><span>{item.title}</span><span>{money(item.amount,item.currency||main)}</span></small>)}<Extras entry={entry}/></Slip>;}}</Pile>{!accounts.length&&<Waiting as="books">Add a current account, some cash or a savings account.</Waiting>}
    {worth&&<div className="number-strip">{[['What you have',worth.held],['What you owe',worth.owed],['Net worth in '+unit,worth.total]].map(([label,value])=><div key={label}><span>{label}</span><strong>{show(value)}</strong></div>)}</div>}</div></Window>
  <Window title="debts.txt" icon={Coins} fold="Debts"><div className="window-body"><div className="widget-heading"><h3>Debts</h3><TextButton icon={Plus} onClick={()=>edit('debt',null,{currency:unit,date:today})}>Debt</TextButton></div>{debts.map(entry=>{const left=debtRemaining(entry,records),total=cents(entry.amount),code=entry.currency||main;return <div className="tracker-card" key={entry.id}><button className="card-title" onClick={()=>edit('debt',entry)}>{entry.title}</button><Meter label={money((total-left)/100,code)+' repaid'} value={total-left} max={total} text={money(left/100,code)+' left'}/><TextButton icon={Plus} onClick={()=>edit('debtPayment',null,{title:entry.title,date:today,amount:entry.data?.minimum||'',data:{debt:entry.id}})}>Log a payment</TextButton></div>;})}{!debts.length&&<Waiting as="lines">Nothing owed, or nothing written down. Both are fine.</Waiting>}</div></Window></>;
}
function Bills({unit,main,show}) {
  const {records,today,edit}=useDesk();
  const bills=upcomingBills(records,today,45),recurring=of(records,'recurring');
  const pay=item=>edit('transaction',null,{title:item.entry.title,date:item.date<today?today:item.date,amount:(item.entry.data?.type==='Income'?1:-1)*Math.abs(item.entry.amount),category:item.entry.category,currency:item.entry.currency,data:{bill:item.entry.id,account:item.entry.data?.account,cost:item.entry.data?.type==='Income'?undefined:item.entry.data?.cost||'Fixed'}});
  const groups=[['Subscription','Subscriptions'],['Bill','Bills'],['Income','Regular income']];
  const active=recurring.filter(entry=>!entry.done&&(entry.currency||main)===unit);
  return <><Window title="upcoming_payments.cal" icon={CalendarDays} collapsible={false}><div className="window-body"><div className="widget-heading"><h3>Next 45 days</h3></div><div className="pile pile-envelopes">{bills.slice(0,30).map(item=><Slip key={item.entry.id+item.date} entry={item.entry} as="envelope"><span className="postmark">{shortDate(item.date)}</span><Name entry={item.entry}/><b>{money(Math.abs(item.entry.amount),item.entry.currency||main)}</b><small>{[item.entry.data?.type||'Bill',item.entry.category].filter(Boolean).join(' · ')}</small>{item.recorded?<span className="ink-stamp">Recorded ✓</span>:<button className="button" onClick={()=>pay(item)}>Record</button>}</Slip>)}</div>{!bills.length&&<Waiting as="letters">No payments coming up.</Waiting>}</div></Window>
    <Window title="subscriptions.list" icon={Coins} fold="Subscriptions and regular payments"><div className="window-body">{groups.map(([type,label])=>{const list=active.filter(entry=>(entry.data?.type||'Bill')===type);return !!list.length&&<section key={type}><h3 className="shelf-name">{label} · about {show(list.reduce((sum,entry)=>sum+Math.abs(monthlyCost(entry)),0))} a month</h3>{list.map(entry=><button className="agenda-event" key={entry.id} onClick={()=>edit('recurring',entry)}><span>{entry.title}</span><small>{money(Math.abs(entry.amount),entry.currency||main)} {entry.recurrence}</small></button>)}</section>;})}{!recurring.length&&<Waiting as="lines">Rent, a phone plan, a streaming service, a salary.</Waiting>}{recurring.some(entry=>entry.done)&&<details><summary>Paused or canceled</summary><RecordList entries={recurring.filter(entry=>entry.done)}/></details>}</div></Window></>;
}
function Jar({style,filled}) {
  const level=Math.round(Math.min(1,Math.max(0,filled))*100);
  return <SavingsVessel style={style} filled={filled} label={level+'% full'}/>;
}
function Savings({unit,main}) {
  const {records,today,edit}=useDesk();
  const jars=of(records,'saving'),wishes=of(records,'wish');
  return <><Window title="savings.jar" icon={Coins} collapsible={false}><div className="window-body"><div className="jar-shelf">{jars.map(entry=>{const saved=jarTotal(entry,records)/100,code=entry.currency||main,left=entry.target-saved,weeks=entry.data?.until&&entry.data.until>today?Math.max(1,daysBetween(today,entry.data.until)/7):0;return <article key={entry.id}><Jar style={entry.data?.style} filled={saved/entry.target}/><button className="card-title" onClick={()=>edit('saving',entry)}>{entry.title}</button><small>{money(saved,code)} of {money(entry.target,code)}</small>{weeks>0&&left>0&&<small>{money(left/weeks,code)} a week gets there by {shortDate(entry.data.until)}</small>}<button className="button" onClick={()=>edit('contribution',null,{title:entry.title,date:today,data:{jar:entry.id}})}>Add money</button></article>;})}</div>{!jars.length&&<Waiting as="jars">Set a target for something you’re saving toward.</Waiting>}</div></Window>
    <div className="two-windows"><Window title="wishlist.txt" icon={Gift} fold="Wishlist"><div className="window-body"><div className="widget-heading"><h3>Wishlist</h3><TextButton icon={Plus} onClick={()=>edit('wish',null,{currency:unit})}>Wish</TextButton></div><Pile entries={wishes.filter(entry=>!entry.done)} as="tags">{entry=><Slip key={entry.id} entry={entry} as="tag"><Name entry={entry}/>{!!entry.amount&&<b className="tag-price">{money(entry.amount,entry.currency||main)}</b>}<small>{[entry.data?.waitUntil>today&&'thinking until '+shortDate(entry.data.waitUntil),entry.data?.priority].filter(Boolean).join(' · ')}</small><Extras entry={entry}/></Slip>}</Pile>{!wishes.some(entry=>!entry.done)&&<Waiting as="tags">Write it down and see if you still want it next month.</Waiting>}</div></Window>
      <Window title="contributions.log" icon={Coins} fold="What went into the jars"><div className="window-body"><RecordList entries={of(records,'contribution')} limit={12} empty="Money you add to a jar is listed here."/></div></Window></div></>;
}
function Year({unit,main,show}) {
  const {records,today,edit}=useDesk();
  const [year,setYear]=useState(today.slice(0,4));
  const years=[...new Set([today.slice(0,4),...of(records,'transaction').map(entry=>entry.date.slice(0,4))])].sort().reverse();
  const months=Array.from({length:12},(_,index)=>monthSummary(records,year+'-'+String(index+1).padStart(2,'0'),unit,main));
  const total=monthSummary(records,year,unit,main);
  const reflections=of(records,'reflection').filter(entry=>entry.data?.type==='Financial review');
  return <><Window title={year+'_summary.xls'} icon={Wallet} collapsible={false}><div className="window-body"><label className="compact">Year<select value={year} onChange={event=>setYear(event.target.value)}>{years.map(value=><option key={value}>{value}</option>)}</select></label>{total.rows.length?<><div className="number-strip">{[['Income',total.income],['Expenses',total.expenses],['Net',total.net]].map(([label,value])=><div key={label}><span>{label}</span><strong>{show(value)}</strong></div>)}</div><TimeChart title="Month by month" note="Months without transactions are blank" format={value=>new Intl.NumberFormat(currentRegion(),{notation:'compact'}).format(value)} labels={['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']} series={[{name:'Income',values:months.map(item=>item.rows.length?item.income/100:null)},{name:'Expenses',values:months.map(item=>item.rows.length?item.expenses/100:null)}]}/><BarList title="Categories" items={total.categories.filter(item=>item.cents>0).map(item=>({name:item.name,value:item.cents}))} format={show} limit={12}/><p className="muted">From {plural(total.rows.length,'transaction')} you recorded{year===today.slice(0,4)?' up to '+shortDate(today<monthEnd(today)?today:monthEnd(today)):''}.</p></>:<Empty>No transactions recorded in {year}.</Empty>}</div></Window>
    <Window title="money_thoughts.txt" icon={Lightbulb} fold="Financial reflections"><div className="window-body"><div className="widget-heading"><h3>Financial reflections</h3><TextButton icon={Plus} onClick={()=>edit('reflection',null,{title:'Financial review',date:today,data:{type:'Financial review'}})}>Reflect</TextButton></div><RecordList entries={reflections} empty="How does money feel lately? What was worth it?"/></div></Window></>;
}
export function Budget() {
  const {records,profile}=useDesk();
  const main=profile?.currency||'EUR';
  const [unit,setUnit]=useState(main);
  const units=[...new Set([main,...records.map(record=>record.currency).filter(Boolean)])];
  const [tab,setTab]=useTab('budget');
  const show=value=>money(value/100,unit);
  const Room={room:BudgetRoom,month:Month,transactions:Transactions,accounts:Accounts,bills:Bills,savings:Savings,year:Year}[tab];
  return <div className="workbench">{units.length>1&&tab!=='room'&&<Tabs className="module-tabs sub" items={units.map(code=>[code,code])} value={unit} onChange={setUnit} label="Currency"/>}<Room {...{unit,main,show,go:setTab}}/></div>;
}
