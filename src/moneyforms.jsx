import React,{ useEffect,useState } from 'react';
import { ArrowRight,Plus,Trash2 } from './glyphs.js';
import { fileUrl,plural,shortDate } from './model';
import { Drop,Fold,FormEnd } from './components';
import { Segments } from './page';
import { useDesk } from './desk';
import { Attachments,FilePicker,TagInput } from './fields';
import { Failure } from './forms';
import { HoldButton } from './motion';
import { accountTypes,assetIds } from './catalogue';
import { accountBalance,cents,jarTotal } from './engine';
import { keep as remember,kept } from './worlds';
import { SavingsVessel } from './vessels';
import { Amount,amountFrom,CategoryPick,isMonth,moneyUnits,of,typeOf,useAmounts } from './moneykit';

/* Every form about money. They all open in the same window in the middle, ask for the few things that matter first,
   and keep the rest folded until it is wanted. What was being written is kept in this tab until it is saved. */
function useSheet({kind,entry,defaults,draftScope},first) {
  const key=draftScope?'everforward-draft:'+draftScope+':'+(entry?.id||kind):null;
  const [draft,setDraft]=useState(()=>{
    const start={title:'',date:'',amount:'',category:'',notes:'',url:'',tags:[],assets:[],links:[],project:'',trip:'',recurrence:'',recurrenceEnd:'',done:false,target:'',...defaults,...entry,data:{...defaults?.data,...entry?.data}},whole={...start,...first?.(start)};
    try{const kept=key&&JSON.parse(sessionStorage.getItem(key));if(kept&&kept.version===entry?.version)return {...whole,...kept.draft};}catch{/* Storage may be turned off. */}
    return whole;
  });
  const [touched,setTouched]=useState(false),[error,setError]=useState(''),[busy,setBusy]=useState(false);
  useEffect(()=>{if(key&&touched)try{sessionStorage.setItem(key,JSON.stringify({version:entry?.version,draft}));}catch{/* Storage may be turned off. */}},[key,draft,touched]);
  const set=values=>{setTouched(true);setError('');setDraft(now=>({...now,...(typeof values==='function'?values(now):values)}));},setData=values=>set(now=>({data:{...now.data,...values}}));
  const forget=()=>{try{if(key)sessionStorage.removeItem(key);}catch{/* Storage may be turned off. */}};
  const run=async action=>{setError('');setBusy(true);try{await action();forget();}catch(failure){setError(failure.message);}finally{setBusy(false);}};
  return {draft,set,setData,error,setError,busy,run};
}
const clean=data=>Object.fromEntries(Object.entries(data).filter(([,value])=>value!==undefined&&value!==''&&value!==false&&!(Array.isArray(value)&&!value.length)));
// The part of every form that is the same: its heading, what went wrong, and its last line.
function Sheet({sheet,title,save,entry,onDelete,also,children,name}) {
  const {error,busy,run}=sheet,[confirm,setConfirm]=useState(false);
  return <form className="form money-form" noValidate onSubmit={event=>{event.preventDefault();const bad=[...event.currentTarget.elements].find(field=>field.willValidate&&!field.validity.valid);if(bad){bad.reportValidity?.();return;}save();}}><h2>{title}</h2>{children}<Failure text={error}/>
    {confirm?<div className="form-actions"><span>{also||(assetIds(entry).length?'Delete this and its files? Files kept only here can’t be brought back.':'Delete this?')}</span><button type="button" className="button" disabled={busy} onClick={()=>setConfirm(false)}>Keep it</button><HoldButton onConfirm={()=>run(()=>onDelete(entry))} disabled={busy}>Hold to delete</HoldButton></div>:
    <FormEnd kept><button className="primary" disabled={busy} data-busy={busy||undefined}>{busy?'Saving…':'Save '+name}</button>{entry&&<button type="button" className="button plain danger-text" onClick={()=>setConfirm(true)}><Trash2 size={15}/>Delete</button>}</FormEnd>}</form>;
}
export function AccountSelect({label='Account',value,onChange,required,none='No account',not}) {
  const {records}=useDesk(),{cash}=useAmounts(),list=of(records,'account').filter(entry=>(!entry.done||entry.id===value)&&entry.id!==not);
  return <label>{label}<select aria-label={label} value={value||''} required={required} onChange={event=>onChange(event.target.value||undefined)}><option value="">{list.length?none:'No account yet'}</option>{list.map(entry=><option key={entry.id} value={entry.id}>{entry.title+' · '+cash(accountBalance(entry,records),entry.currency)}</option>)}</select></label>;
}
const Pick=({label,kind,value,onChange,none='None',required})=>{const list=of(useDesk().records,kind);return !list.length&&!value?null:<label>{label}<select aria-label={label} value={value||''} required={required} onChange={event=>onChange(event.target.value||undefined)}><option value="">{none}</option>{list.map(entry=><option key={entry.id} value={entry.id}>{entry.title}</option>)}</select></label>;};
const UnitSelect=({value,onChange,label='Currency'})=><label>{label}<select aria-label={label} value={value} onChange={event=>onChange(event.target.value)}>{moneyUnits.map(code=><option key={code}>{code}</option>)}</select></label>;
const Notes=({draft,set,label='Notes'})=><label>{label}<textarea rows={2} maxLength={30000} value={draft.notes} onChange={event=>set({notes:event.target.value})}/></label>;
const Files=({draft,set,label,photosOnly})=><div className="form-files"><Attachments ids={draft.assets} onRemove={id=>set(now=>({assets:now.assets.filter(item=>item!==id)}))}/><FilePicker label={label} photosOnly={photosOnly} accept="image/*,application/pdf" onAdd={id=>set(now=>({assets:[...now.assets,id]}))}/></div>;
const number=(text,name='The amount')=>{const value=amountFrom(text);if(value===null||value===0)throw new Error(name+' needs a number, like 12.50.');return value;};
export const shown=value=>{const size=Math.abs(Number(value));return size?Number.isInteger(size)?String(size):size.toFixed(2):'';};

/* ---------- Money that moved ---------- */
const plain=['Expense','Income','Refund','Paid back'],others=['Refund','Paid back','Into savings','Debt payment'];
const about={Refund:'Money a shop gave back. It lowers what you spent in that category.','Paid back':'Someone returned money you had paid for them. It lowers your spending instead of counting as income.','Into savings':'Money set aside for a goal.','Debt payment':'It lowers what you owe. It isn’t counted as everyday spending.'};
export function MoveForm(props) {
  const {kind,entry,defaults,onSave,onDelete}=props,{records,profile,today,save,remove,edit}=useDesk(),{cash}=useAmounts(),main=profile?.currency||'EUR';
  const sheet=useSheet(props,start=>({type:start.out?'Out of savings':entry||kind!=='transaction'||Number(start.amount)>0||start.data?.refund||start.data?.repaid?typeOf({...start,kind,amount:Number(start.amount)||(kind==='transaction'?-1:0)}):'Expense',amount:shown(start.amount),date:start.date||today,fresh:!entry,
    way:start.data?.transfer?'move':'aside',moveFrom:start.data?.transfer?records.find(item=>item.id===start.data.transfer)?.data?.from:undefined,moveTo:start.data?.transfer?records.find(item=>item.id===start.data.transfer)?.data?.to:undefined,
    data:{...(!entry&&kind==='transaction'&&!start.data?.account?{account:usual()}:{}),...start.data}}));
  function usual(){const last=kept('everforward-account');return of(records,'account').some(item=>item.id===last&&!item.done)?last:undefined;}
  const {draft,set,setData,setError,run}=sheet,{data,type}=draft,accounts=of(records,'account'),account=accounts.find(item=>item.id===data.account),code=type==='Transfer'?accounts.find(item=>item.id===data.from)?.currency||main:['Into savings','Out of savings'].includes(type)?records.find(item=>item.id===data.jar)?.currency||main:type==='Debt payment'?records.find(item=>item.id===data.debt)?.currency||main:account?.currency||draft.currency||main;
  const income=type==='Income',ordinary=plain.includes(type),linked=entry?.data?.transfer&&records.find(item=>item.id===entry.data.transfer),to=accounts.find(item=>item.id===data.to),two=type==='Transfer'&&to&&to.currency!==code,jars=of(records,'saving').filter(item=>!item.done||item.id===data.jar);
  const total=amountFrom(draft.amount)||0,split=(data.splits||[]).reduce((sum,row)=>sum+Math.abs(amountFrom(row.amount)||0),0),rest=Math.round((total-split)*100)/100;
  const pickType=next=>set({type:next,...(income!==(next==='Income')?{category:''}:{})});
  const base=()=>({...(entry||{}),title:draft.title.trim(),date:draft.date,notes:draft.notes,tags:draft.tags,assets:draft.assets,links:draft.links,project:draft.project,trip:draft.trip});
  const send=()=>run(async()=>{
    const amount=Math.abs(number(draft.amount));if(!draft.date)throw new Error('Choose the day.');
    if(ordinary){
      const splits=(data.splits||[]).filter(row=>row.category&&amountFrom(row.amount)).map(row=>({category:row.category,amount:Math.abs(amountFrom(row.amount))}));
      if(!income&&splits.reduce((sum,row)=>sum+cents(row.amount),0)>cents(amount))throw new Error('The parts add up to more than the whole amount.');
      if(data.account)remember('everforward-account',data.account);
      const {refund,repaid,...kept}=data;
      await onSave({...base(),kind:'transaction',title:draft.title.trim()||data.merchant?.trim()||draft.category||type,category:draft.category,currency:code,amount:type==='Expense'?-amount:amount,data:clean({...kept,splits:income?[]:splits,refund:type==='Refund',repaid:type==='Paid back'})});return;
    }
    if(type==='Transfer'){
      if(!data.from||!data.to)throw new Error('Choose both accounts.');if(data.from===data.to)throw new Error('Choose two different accounts.');
      await onSave({...base(),kind:'transfer',title:draft.title.trim()||'Transfer',amount,currency:code,data:clean({from:data.from,to:data.to,received:two?Math.abs(number(data.received,'What arrived')):undefined})});return;
    }
    if(type==='Debt payment'){
      const debt=records.find(item=>item.id===data.debt);if(!debt)throw new Error('Choose the debt.');const interest=data.interest?Math.abs(number(data.interest,'The interest')):undefined;if(interest>amount)throw new Error('The interest can’t be more than the payment.');
      if(account&&(account.currency||main)!==code)throw new Error('That account is in another currency. Record the payment without it, or move the money first.');
      await onSave({...base(),kind:'debtPayment',title:draft.title.trim()||debt.title,amount,data:clean({debt:data.debt,interest,account:data.account})});return;
    }
    const jar=records.find(item=>item.id===data.jar);if(!jar)throw new Error('Choose what it is for.');
    const signed=type==='Out of savings'?-amount:amount,line={...base(),kind:'contribution',title:draft.title.trim()||jar.title,amount:signed};
    if(signed<0&&jarTotal(jar,records)+cents(signed)-(entry?cents(entry.amount):0)<0)throw new Error('There isn’t that much in it.');
    if(draft.way!=='move'){if(linked)await remove(linked,true,true);await onSave({...line,data:clean({jar:jar.id})});return;}
    if(!draft.moveFrom||!draft.moveTo)throw new Error('Choose both accounts.');if(draft.moveFrom===draft.moveTo)throw new Error('Choose two different accounts.');
    const source=accounts.find(item=>item.id===draft.moveFrom),target=accounts.find(item=>item.id===draft.moveTo);if(source.currency!==target.currency||source.currency!==(jar.currency||main))throw new Error('Both accounts need the currency of the goal.');
    // The transfer changes the two balances. The line in the jar only says what the money is for, so nothing is counted twice.
    const moved=await save({...(linked||{}),kind:'transfer',title:linked?.title||jar.title,date:draft.date,amount,currency:source.currency,data:{from:draft.moveFrom,to:draft.moveTo}},'stay',true);
    try{await onSave({...line,data:clean({jar:jar.id,transfer:moved.id})});}catch(failure){if(!linked)await remove(moved,true,true);throw failure;}
  });
  const choices={Expense:'Expense',Income:'Income',Transfer:'Transfer'},heading={Expense:'expense',Income:'income',Refund:'refund','Paid back':'money paid back',Transfer:'transfer','Into savings':'savings','Out of savings':'withdrawal','Debt payment':'debt payment'}[type];
  const both={label:['Into savings','Out of savings'].includes(type)};
  return <Sheet sheet={sheet} entry={entry} onDelete={async gone=>{if(linked)await remove(linked,true,true);await onDelete(gone);}} also={linked&&'Delete this, and the transfer that went with it?'} title={entry?'Edit '+heading:type==='Transfer'?'Move money between accounts':type==='Into savings'?'Put money aside':type==='Out of savings'?'Take money out':type==='Debt payment'?'A payment on a debt':'Write it down'} name={{Transfer:'transfer','Into savings':'to the goal','Out of savings':'withdrawal','Debt payment':'payment'}[type]||'transaction'} save={send}>
    {!entry&&kind==='transaction'&&<div className="type-row"><Segments label="What kind" items={{...choices,...(others.includes(type)?{[type]:type}:{})}} value={type} onChange={pickType}/><Drop name="Another kind" label="Other">{others.map(name=><button type="button" key={name} onClick={()=>pickType(name)}>{name}</button>)}</Drop></div>}
    {entry&&kind==='transaction'&&<Segments label="What kind" items={Object.fromEntries(plain.map(name=>[name,name]))} value={type} onChange={pickType}/>}
    {both.label&&(entry||kind==='contribution')&&<Segments label="Which way" items={{'Into savings':'Put in','Out of savings':'Take out'}} value={type} onChange={pickType}/>}
    {about[type]&&<p className="muted">{about[type]}</p>}
    <div className="money-first"><Amount big autoFocus required aria-label={type==='Transfer'?'Amount sent':'Amount'} label={type==='Transfer'?'Amount sent':'Amount'} code={code} value={draft.amount} onChange={amount=>set({amount})}/><label>Day<input type="date" required value={draft.date} onChange={event=>set({date:event.target.value})}/></label></div>
    {ordinary&&<label>{income?'Where from':'What for'}<input aria-label={income?'Where from':'What for'} maxLength={500} value={draft.title} placeholder={income?'July salary, a design job':type==='Expense'?'Coffee, train, rent':'A returned jacket'} onChange={event=>set({title:event.target.value})}/></label>}
    {ordinary&&<CategoryPick income={income} value={draft.category} onChange={category=>set({category})}/>}
    {type==='Transfer'&&<><div className="from-to"><AccountSelect label="From" required none="Choose" value={data.from} onChange={from=>setData({from})}/><ArrowRight size={16} aria-hidden="true"/><AccountSelect label="To" required none="Choose" not={data.from} value={data.to} onChange={to=>setData({to})}/></div>{two&&<Amount required label={'What arrived, in '+to.currency} code={to.currency} value={data.received} onChange={received=>setData({received})}/>}{accounts.length<2&&<p className="muted">A transfer needs two accounts. Add the other one under Accounts first.</p>}</>}
    {both.label&&<><label>For<select aria-label="Savings goal" required value={data.jar||''} onChange={event=>setData({jar:event.target.value||undefined})}><option value="">{jars.length?'Choose a goal':'No savings goal yet'}</option>{jars.map(jar=><option key={jar.id} value={jar.id}>{jar.title+' · '+cash(jarTotal(jar,records),jar.currency)}</option>)}</select></label>
      <fieldset className="two-ways"><legend>What happens to the money</legend><label className="inline"><input type="radio" name="way" checked={draft.way!=='move'} onChange={()=>set({way:'aside'})}/><span>It stays where it is<small>You only decide what it is for. No account changes.</small></span></label><label className="inline"><input type="radio" name="way" checked={draft.way==='move'} disabled={accounts.length<2} onChange={()=>set({way:'move'})}/><span>It moves to another account<small>{accounts.length<2?'This needs two accounts.':'A transfer is written down with it.'}</small></span></label></fieldset>
      {draft.way==='move'&&<div className="from-to"><AccountSelect label="From" required none="Choose" value={draft.moveFrom} onChange={moveFrom=>set({moveFrom})}/><ArrowRight size={16} aria-hidden="true"/><AccountSelect label="To" required none="Choose" not={draft.moveFrom} value={draft.moveTo} onChange={moveTo=>set({moveTo})}/></div>}</>}
    {type==='Debt payment'&&<><label>Debt<select aria-label="Debt" required value={data.debt||''} onChange={event=>setData({debt:event.target.value||undefined})}><option value="">{of(records,'debt').length?'Choose':'No debt written down'}</option>{of(records,'debt').map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select></label><div className="form-grid"><Amount label="Of which interest" code={code} value={data.interest} onChange={interest=>setData({interest})}/><AccountSelect label="Paid from" value={data.account} onChange={account=>setData({account})}/></div></>}
    {ordinary&&accounts.length>0&&<AccountSelect value={data.account} onChange={account=>setData({account})}/>}
    <Fold label="More details" note={ordinary?'Receipt, shop, split, tags':'Notes and files'} open={Boolean(entry&&(data.splits?.length||draft.notes||draft.assets.length||draft.trip||draft.project||draft.tags.length))}><div className="form">
      {ordinary&&<div className="form-grid"><label>{income?'Who paid you':'Shop or person'}<input maxLength={200} value={data.merchant||''} onChange={event=>setData({merchant:event.target.value})}/></label>{!account&&<UnitSelect value={draft.currency||main} onChange={currency=>set({currency})}/>}{!income&&<label>This cost is<select aria-label="Cost type" value={data.cost||''} onChange={event=>setData({cost:event.target.value||undefined})}><option value="">Not said</option><option value="Variable">Flexible</option><option value="Fixed">Fixed</option></select></label>}</div>}
      {ordinary&&!income&&<fieldset className="split-rows"><legend>Split between categories</legend>{(data.splits||[]).map((row,index)=>{const put=values=>setData({splits:data.splits.map((item,at)=>at===index?{...item,...values}:item)});return <div key={index}><label><span className="visually-hidden">Part {index+1} category</span><input list="split-names" maxLength={80} placeholder="Category" value={row.category||''} onChange={event=>put({category:event.target.value})}/></label><Amount label={'Part '+(index+1)+' amount'} code={code} value={row.amount} onChange={amount=>put({amount})}/><button type="button" className="square plain" aria-label={'Remove part '+(index+1)} onClick={()=>setData({splits:data.splits.filter((_,at)=>at!==index)})}><Trash2 size={14}/></button></div>;})}<SplitNames/>{data.splits?.length>0&&<small className={rest<0?'failure':'muted'}>{rest<0?'The parts are '+cash(cents(-rest),code)+' over the whole amount.':cash(cents(rest),code)+' stays in '+(draft.category||'Uncategorized')+'.'}</small>}<button type="button" className="text-button" onClick={()=>setData({splits:[...data.splits||[],{category:'',amount:''}]})}>Add a part<Plus size={14}/></button></fieldset>}
      <Files draft={draft} set={set} label={ordinary?'Add a receipt or a photo':'Add a file'}/>
      <Notes draft={draft} set={set}/>{ordinary&&<><TagInput label="Tags" value={draft.tags} onChange={tags=>set({tags})}/><div className="form-grid"><Pick label="Trip" kind="trip" value={draft.trip} onChange={trip=>set({trip:trip||''})}/><Pick label="Project" kind="project" value={draft.project} onChange={project=>set({project:project||''})}/><Pick label="Regular payment" kind="recurring" value={data.bill} onChange={bill=>setData({bill})}/>{!income&&<Pick label="Paid for a savings goal" kind="saving" value={data.jar} onChange={jar=>setData({jar})}/>}</div>{data.meal&&<p className="muted">This also belongs to a meal you logged.</p>}</>}
      {ordinary&&!data.bill&&!entry?.id&&<p className="muted">If this comes back every month, add it under Bills, and each payment can be matched to it. <button type="button" className="inline-link" onClick={()=>edit('recurring',null,{title:draft.title,date:draft.date,amount:total,category:draft.category,currency:code,recurrence:'monthly',data:{type:income?'Income':'Bill',account:data.account}})}>Make it regular</button></p>}</div></Fold>
  </Sheet>;
}
const SplitNames=()=>{const {records,profile}=useDesk();return <datalist id="split-names">{[...new Set([...(profile?.money?.categories||[]).map(item=>item.name),...of(records,'transaction','budgetLimit').map(entry=>entry.category).filter(Boolean)])].map(name=><option key={name} value={name}/>)}</datalist>;};

/* ---------- Something that comes back ---------- */
const rhythms={weekly1:['Every week','weekly',1],weekly2:['Every two weeks','weekly',2],monthly1:['Every month','monthly',1],monthly3:['Every three months','monthly',3],monthly6:['Twice a year','monthly',6],yearly1:['Every year','yearly',1]};
export const rhythmOf=entry=>{const every=entry.data?.every||1,known=rhythms[entry.recurrence+every];return known?known[0]:entry.recurrence?'Every '+(every>1?every+' ':'')+{daily:'day',weekly:'week',monthly:'month',yearly:'year'}[entry.recurrence]+(every>1?'s':''):'Once';};
export function BillForm(props) {
  const {entry,onSave,onDelete}=props,{profile,today,records}=useDesk(),main=profile?.currency||'EUR',sheet=useSheet(props,start=>({amount:shown(start.amount),date:start.date||today,recurrence:start.recurrence||'monthly',data:{type:'Bill',...start.data}})),{draft,set,setData,run}=sheet,{data}=draft,every=data.every||1,known=rhythms[draft.recurrence+every],[own,setOwn]=useState(!known);
  const account=of(records,'account').find(item=>item.id===data.account),state=draft.done?data.standing||'Paused':'Running';
  const send=()=>run(async()=>{if(!draft.title.trim())throw new Error('Give it a name.');if(!draft.date)throw new Error('Choose the next date.');await onSave({...(entry||{}),kind:'recurring',title:draft.title.trim(),date:draft.date,amount:Math.abs(number(draft.amount)),category:draft.category,currency:account?.currency||draft.currency||main,recurrence:draft.recurrence,recurrenceEnd:draft.recurrenceEnd,notes:draft.notes,assets:draft.assets,done:draft.done,data:clean({...data,every:every>1?every:undefined,standing:draft.done?state:undefined})});});
  return <Sheet sheet={sheet} entry={entry} onDelete={onDelete} title={entry?'Edit '+(data.type==='Subscription'?'subscription':data.type==='Income'?'regular income':'bill'):'Something regular'} name={data.type==='Subscription'?'subscription':data.type==='Income'?'income':'bill'} save={send}>
    <Segments label="What kind" items={{Bill:'Bill',Subscription:'Subscription',Income:'Income'}} value={data.type} onChange={type=>{setData({type});if((type==='Income')!==(data.type==='Income'))set({category:''});}}/>
    <label>Name<input autoFocus required maxLength={500} value={draft.title} placeholder={{Bill:'Rent, electricity, phone',Subscription:'Music, cloud storage',Income:'Salary, an allowance'}[data.type]} onChange={event=>set({title:event.target.value})}/></label>
    <div className="form-grid"><Amount required label="Usual amount" code={account?.currency||draft.currency||main} value={draft.amount} onChange={amount=>set({amount})}/><label>Next or first date<input type="date" required value={draft.date} onChange={event=>set({date:event.target.value})}/></label>
      <label>How often<select aria-label="How often" value={own?'own':draft.recurrence+every} onChange={event=>{const to=rhythms[event.target.value];setOwn(!to);if(to){set({recurrence:to[1]});setData({every:to[2]});}}}>{Object.entries(rhythms).map(([id,[name]])=><option key={id} value={id}>{name}</option>)}<option value="own">Something else</option></select></label>
      {own&&<span className="own-rhythm"><label>Every<input type="number" min="1" max="60" required value={data.every||1} onChange={event=>setData({every:Number(event.target.value)||1})}/></label><label><span>Unit</span><select aria-label="Unit" value={draft.recurrence} onChange={event=>set({recurrence:event.target.value})}><option value="daily">days</option><option value="weekly">weeks</option><option value="monthly">months</option><option value="yearly">years</option></select></label></span>}
      <AccountSelect label={data.type==='Income'?'Arrives in':'Paid from'} value={data.account} onChange={account=>setData({account})}/></div>
    <CategoryPick income={data.type==='Income'} value={draft.category} onChange={category=>set({category})} first={5}/>
    {data.type!=='Income'&&<label>Remind me<select aria-label="Remind me" value={data.silent?'no':String(data.remindDays??3)} onChange={event=>{const value=event.target.value;setData(value==='no'?{silent:true}:{silent:undefined,remindDays:Number(value)});}}><option value="0">On the day</option>{[1,2,3,5,7,14,30,...[1,2,3,5,7,14,30,0].includes(data.remindDays??3)?[]:[data.remindDays]].map(days=><option key={days} value={days}>{plural(days,'day')} before</option>)}<option value="no">Don’t remind me</option></select></label>}
    {entry&&<label>It is<select aria-label="It is" value={state} onChange={event=>{const next=event.target.value;set({done:next!=='Running'});setData({standing:next==='Running'?undefined:next});}}><option>Running</option><option>Paused</option><option>Canceled</option></select></label>}
    <Fold label="More details" note="Currency, last payment, where to manage it" open={Boolean(entry&&(draft.notes||data.cancelUrl||draft.recurrenceEnd))}><div className="form"><div className="form-grid">{!account&&<UnitSelect value={draft.currency||main} onChange={currency=>set({currency})}/>}<label>Last payment, if it ends<input type="date" min={draft.date} value={draft.recurrenceEnd} onChange={event=>set({recurrenceEnd:event.target.value})}/></label>{data.type!=='Income'&&<label>This cost is<select aria-label="Cost type" value={data.cost||'Fixed'} onChange={event=>setData({cost:event.target.value})}><option value="Fixed">Fixed</option><option value="Variable">Flexible</option></select></label>}</div><label>Where to manage or cancel it<input type="url" placeholder="https://" value={data.cancelUrl||''} onChange={event=>setData({cancelUrl:event.target.value})}/></label><Files draft={draft} set={set} label="Add a contract or a file"/><Notes draft={draft} set={set}/></div></Fold>
  </Sheet>;
}

/* ---------- Accounts and debts ---------- */
export const leathers=['#4f6f52','#4d6c86','#8a4b45','#a07a3a','#6d5b7c','#5a5148','#3f6a6a','#9a6a4b'];
const leatherNames=['Forest','Blue','Burgundy','Brass','Plum','Walnut','Sea','Saddle'];
export const Leathers=({value,onChange,label='Color of the cover'})=><div className="tint-row" role="group" aria-label={label}>{leathers.map((tint,index)=><button type="button" key={tint} aria-label={leatherNames[index]} aria-pressed={value===tint} style={{'--tint':tint}} onClick={()=>onChange(tint)}/>)}</div>;
export function AccountForm(props) {
  const {entry,onSave,onDelete}=props,{profile,today,records}=useDesk(),main=profile?.currency||'EUR',owes=type=>['Credit card','Other debt'].includes(type),sheet=useSheet(props,start=>({amount:start.amount===''||start.amount===undefined?'':String(owes(start.data?.type)?-start.amount||0:start.amount),currency:start.currency||main,data:{type:'Current account',opened:today,color:leathers[of(records,'account').length%leathers.length],...start.data}})),{draft,set,setData,run}=sheet,{data}=draft,card=owes(data.type);
  const used=entry?records.filter(item=>[item.data?.account,item.data?.from,item.data?.to].includes(entry.id)).length:0;
  const send=()=>run(async()=>{if(!draft.title.trim())throw new Error('Give the account a name.');const value=draft.amount===''?0:amountFrom(draft.amount);if(value===null)throw new Error('The balance needs a number, like 250 or 250.40.');await onSave({...(entry||{}),kind:'account',title:draft.title.trim(),amount:card?-value||0:value,currency:draft.currency,notes:draft.notes,done:draft.done,data:clean(data)});});
  return <Sheet sheet={sheet} entry={entry} onDelete={onDelete} also={used?'Delete this account? The '+plural(used,'line')+' written in it stay, without an account.':undefined} title={entry?'Edit account':'A new account'} name="account" save={send}>
    <label>Name<input autoFocus required maxLength={500} value={draft.title} placeholder="Everyday account, wallet, savings" onChange={event=>set({title:event.target.value})}/></label>
    <div className="form-grid"><label>Type<select aria-label="Type" value={data.type} onChange={event=>setData({type:event.target.value})}>{accountTypes.map(name=><option key={name}>{name}</option>)}</select></label><UnitSelect value={draft.currency} onChange={currency=>set({currency})}/><Amount signed label={card?'Owed on that day':'Balance on that day'} aria-label="Starting balance" code={draft.currency} value={draft.amount} onChange={amount=>set({amount})}/><label>Balance as of<input type="date" value={data.opened||''} onChange={event=>setData({opened:event.target.value||undefined})}/></label></div>
    <p className="muted">You keep this balance up to date by writing down what goes in and out. Nothing here is connected to a bank, and no password is ever asked for.</p>
    <Leathers value={data.color} onChange={color=>setData({color})}/>
    <Fold label="More details" note="Bank, notes, closing it" open={Boolean(entry&&(data.place||draft.notes||draft.done))}><div className="form"><label>Bank or place<input maxLength={200} value={data.place||''} onChange={event=>setData({place:event.target.value})}/></label><Notes draft={draft} set={set}/><label className="inline"><input type="checkbox" checked={draft.done} onChange={event=>set({done:event.target.checked})}/>This account is closed</label></div></Fold>
  </Sheet>;
}
export function DebtForm(props) {
  const {entry,onSave,onDelete}=props,{profile,today}=useDesk(),main=profile?.currency||'EUR',sheet=useSheet(props,start=>({amount:shown(start.amount),date:start.date||today,currency:start.currency||main})),{draft,set,setData,run}=sheet,{data}=draft;
  const send=()=>run(async()=>{if(!draft.title.trim())throw new Error('Give it a name.');const rate=data.rate===undefined||data.rate===''?undefined:amountFrom(data.rate),minimum=data.minimum===undefined||data.minimum===''?undefined:Math.abs(number(data.minimum,'The usual payment'));if(rate===null||rate<0)throw new Error('The rate needs a number, like 4.5.');await onSave({...(entry||{}),kind:'debt',title:draft.title.trim(),date:draft.date,amount:Math.abs(number(draft.amount)),currency:draft.currency,notes:draft.notes,assets:draft.assets,done:draft.done,data:clean({...data,rate:rate||undefined,minimum})});});
  return <Sheet sheet={sheet} entry={entry} onDelete={onDelete} title={entry?'Edit debt':'Something you’re paying off'} name="debt" save={send}>
    <label>Name<input autoFocus required maxLength={500} value={draft.title} placeholder="Student loan, a loan from a friend" onChange={event=>set({title:event.target.value})}/></label>
    <div className="form-grid"><Amount required label="Owed at the start" code={draft.currency} value={draft.amount} onChange={amount=>set({amount})}/><label>On this day<input type="date" value={draft.date} onChange={event=>set({date:event.target.value})}/></label><Amount label="Usual payment" code={draft.currency} value={data.minimum} onChange={minimum=>setData({minimum})}/><label>Usually paid on day<input type="number" min="1" max="31" value={data.dueDay||''} placeholder="1 to 31" onChange={event=>setData({dueDay:Number(event.target.value)||undefined})}/></label></div>
    <Fold label="More details" note="Who, interest, notes" open={Boolean(entry&&(data.lender||data.rate||draft.notes))}><div className="form"><div className="form-grid"><label>Owed to<input maxLength={200} value={data.lender||''} onChange={event=>setData({lender:event.target.value})}/></label><label>Yearly interest, in %<input inputMode="decimal" value={data.rate??''} onChange={event=>setData({rate:event.target.value})}/></label><UnitSelect value={draft.currency} onChange={currency=>set({currency})}/></div><Files draft={draft} set={set} label="Add a contract or a file"/><Notes draft={draft} set={set}/></div></Fold>
    {entry&&<label className="inline"><input type="checkbox" checked={draft.done} onChange={event=>set({done:event.target.checked})}/>Paid off</label>}
  </Sheet>;
}

/* ---------- A jar and a wish ---------- */
const vessels=['Jam jar','Piggy bank','Suitcase','Little house'];
export function JarForm(props) {
  const {entry,onSave,onDelete}=props,{profile}=useDesk(),main=profile?.currency||'EUR',sheet=useSheet(props,start=>({amount:shown(start.amount),target:shown(start.target),currency:start.currency||main,data:{style:'Jam jar',...start.data}})),{draft,set,setData,run}=sheet,{data}=draft;
  const send=()=>run(async()=>{if(!draft.title.trim())throw new Error('Give it a name.');const first=draft.amount===''?0:amountFrom(draft.amount);if(first===null)throw new Error('What is saved already needs a number.');await onSave({...(entry||{}),kind:'saving',title:draft.title.trim(),amount:first,target:Math.abs(number(draft.target,'The target')),currency:draft.currency,trip:draft.trip,project:draft.project,notes:draft.notes,assets:draft.assets,done:draft.done,data:clean(data)});});
  return <Sheet sheet={sheet} entry={entry} onDelete={onDelete} title={entry?'Edit savings goal':'Something to save for'} name="savings goal" save={send}>
    <label>What for<input autoFocus required maxLength={500} value={draft.title} placeholder="A week in Lisbon, a camera, a safety net" onChange={event=>set({title:event.target.value})}/></label>
    <div className="form-grid"><Amount required label="Target" code={draft.currency} value={draft.target} onChange={target=>set({target})}/><Amount label="Saved already" code={draft.currency} value={draft.amount} onChange={amount=>set({amount})}/><label>By when, if it has a date<input type="date" value={data.until||''} onChange={event=>setData({until:event.target.value||undefined})}/></label><UnitSelect value={draft.currency} onChange={currency=>set({currency})}/></div>
    <fieldset className="vessel-pick"><legend>Keep it in</legend>{vessels.map(name=><label key={name}><input type="radio" name="vessel" checked={(data.style||'Jam jar')===name} onChange={()=>setData({style:name})}/><span><SavingsVessel style={name} filled={.45} unit={.5}/>{name}</span></label>)}</fieldset>
    <Fold label="More details" note="A photo, and what it belongs to" open={Boolean(entry&&(draft.assets.length||data.goal||draft.trip||draft.project||draft.notes))}><div className="form"><label>Words on the label<input maxLength={60} value={data.label||''} onChange={event=>setData({label:event.target.value})}/></label><Files draft={draft} set={set} label="Add a photo" photosOnly/><div className="form-grid"><Pick label="A goal it pays for" kind="goal" value={data.goal} onChange={goal=>setData({goal})}/><Pick label="A trip it pays for" kind="trip" value={draft.trip} onChange={trip=>set({trip:trip||''})}/><Pick label="A project it pays for" kind="project" value={draft.project} onChange={project=>set({project:project||''})}/></div><Notes draft={draft} set={set}/></div></Fold>
    {entry&&<label className="inline"><input type="checkbox" checked={draft.done} onChange={event=>set({done:event.target.checked})}/>Finished, put it on the shelf above</label>}
  </Sheet>;
}
const plus=(day,count)=>new Date(Date.parse(day+'T12:00:00Z')+count*864e5).toISOString().slice(0,10);
export function WishForm(props) {
  const {entry,onSave,onDelete}=props,{profile,today}=useDesk(),main=profile?.currency||'EUR',sheet=useSheet(props,start=>({amount:shown(start.amount),currency:start.currency||main})),{draft,set,setData,run}=sheet,{data}=draft;
  const send=()=>run(async()=>{if(!draft.title.trim())throw new Error('Give it a name.');const price=draft.amount===''?0:Math.abs(number(draft.amount,'The price'));await onSave({...(entry||{}),kind:'wish',title:draft.title.trim(),amount:price,category:draft.category,url:draft.url,currency:draft.currency,notes:draft.notes,assets:draft.assets,data:clean(data)});});
  const waits={'':'No waiting',[plus(today,7)]:'A week',[plus(today,30)]:'Thirty days',...(data.waitUntil&&![plus(today,7),plus(today,30)].includes(data.waitUntil)?{[data.waitUntil]:'Until '+shortDate(data.waitUntil)}:{})};
  return <Sheet sheet={sheet} entry={entry} onDelete={onDelete} title={entry?'Edit wish':'Something you’d like'} name="wish" save={send}>
    <label>What<input autoFocus required maxLength={500} value={draft.title} onChange={event=>set({title:event.target.value})}/></label>
    <div className="form-grid"><Amount label="Price, more or less" code={draft.currency} value={draft.amount} onChange={amount=>set({amount})}/><label>Link<input type="url" placeholder="https://" value={draft.url} onChange={event=>set({url:event.target.value})}/></label><label>How much you want it<select aria-label="How much you want it" value={data.priority||''} onChange={event=>setData({priority:event.target.value||undefined})}><option value="">Not said</option><option>Someday</option><option>Soon</option><option>Next</option></select></label><label>Time to think about it<select aria-label="Time to think about it" value={data.waitUntil||''} onChange={event=>setData({waitUntil:event.target.value||undefined})}>{Object.entries(waits).map(([day,name])=><option key={day} value={day}>{name}</option>)}</select></label></div>
    <label>Why you’d like it<textarea rows={2} maxLength={20000} value={data.why||''} onChange={event=>setData({why:event.target.value})}/></label>
    <Files draft={draft} set={set} label="Add a picture" photosOnly/>
    <Fold label="More details" note="Category, currency, notes" open={Boolean(entry&&(draft.category||draft.notes))}><div className="form"><CategoryPick value={draft.category} onChange={category=>set({category})}/><UnitSelect value={draft.currency} onChange={currency=>set({currency})}/><Notes draft={draft} set={set}/></div></Fold>
  </Sheet>;
}
export const Picture=({entry,className=''})=>entry.assets?.[0]?<img className={className} src={fileUrl(entry.assets[0])} alt="" loading="lazy" onError={event=>{event.currentTarget.hidden=true;}}/>:null;

/* ---------- One line of a plan ---------- */
export function LimitForm(props) {
  const {entry,onSave,onDelete}=props,{profile,today}=useDesk(),main=profile?.currency||'EUR',sheet=useSheet(props,start=>({amount:shown(start.amount),date:(start.date||today).slice(0,7),currency:start.currency||main,data:{plan:'Spending',...start.data}})),{draft,set,setData,run}=sheet,{data}=draft;
  const send=()=>run(async()=>{if(!draft.category.trim())throw new Error('Choose a category.');await onSave({...(entry||{}),kind:'budgetLimit',title:!entry||entry.title===entry.category?draft.category.trim():entry.title,category:draft.category.trim(),date:draft.date+'-01',amount:Math.abs(number(draft.amount)),currency:draft.currency,notes:draft.notes,data:clean({...data,plan:data.plan==='Spending'?undefined:data.plan})});});
  return <Sheet sheet={sheet} entry={entry} onDelete={onDelete} title={entry?'Edit this line of the plan':'A line for the plan'} name="budget" save={send}>
    <Segments label="What this line is" items={{Spending:'Spending',Income:'Expected income',Savings:'To put aside'}} value={data.plan||'Spending'} onChange={plan=>{setData({plan});set({category:''});}}/>
    <CategoryPick income={data.plan==='Income'} value={draft.category} onChange={category=>set({category})}/>
    <div className="form-grid"><Amount required label={data.plan==='Income'?'Expected':data.plan==='Savings'?'To put aside':'Monthly limit'} code={draft.currency} value={draft.amount} onChange={amount=>set({amount})}/><label>Month<input type="month" required value={draft.date} onChange={event=>isMonth(event.target.value)&&set({date:event.target.value})}/></label><UnitSelect value={draft.currency} onChange={currency=>set({currency})}/>{(data.plan||'Spending')==='Spending'&&<label>This cost is<select aria-label="Cost type" value={data.cost||'Variable'} onChange={event=>setData({cost:event.target.value})}><option value="Variable">Flexible</option><option value="Fixed">Fixed</option></select></label>}</div>
    {(data.plan||'Spending')==='Spending'&&<label className="inline"><input type="checkbox" checked={Boolean(data.rollover)} onChange={event=>setData({rollover:event.target.checked||undefined})}/>Use it like an envelope: what is left goes into next month</label>}
  </Sheet>;
}
const forms={transaction:MoveForm,transfer:MoveForm,contribution:MoveForm,debtPayment:MoveForm,recurring:BillForm,account:AccountForm,saving:JarForm,wish:WishForm,debt:DebtForm,budgetLimit:LimitForm};
export const moneyForms=Object.keys(forms);
export function MoneyForm(props) {const Form=forms[props.kind];return <Form {...props}/>;}
