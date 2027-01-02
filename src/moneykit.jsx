import React,{ createContext,useContext,useState } from 'react';
import { ChevronLeft,ChevronRight,Coins,EyeOff,Plus } from './glyphs.js';
import { money } from './model';
import { useLayout } from './components';
import { Choose } from './page';
import { PixelIcon } from './pixels';
import { useDesk } from './desk';
import { addMonths,currentRegion } from './dates';
import { moneyCategories,moneyPictures } from './catalogue';
import { arrange } from './worlds';
import { amountFrom } from './statements';
export { amountFrom };

/* What the pages about money share: the month they are about, the currency, and how an amount is written.
   Amounts are whole cents everywhere, and two currencies are never added together. */
export const of=(records,...kinds)=>records.filter(entry=>kinds.includes(entry.kind));
export const moneyUnits=['EUR','USD','GBP','CAD','AUD','JPY','BRL'];
export const Money=createContext(null);
export const useMoney=()=>useContext(Money);
export const go=path=>{location.hash='budget/'+path;};
const dots='•••••';
// An amount as it may be shown. Someone who is not alone can hide all of them at once, on this device.
export function useAmounts() {
  const veiled=useLayout().veil==='on',main=useDesk().profile?.currency||'EUR';
  return {veiled,cash:(cents,code=main)=>veiled?dots:money(cents/100,code),round:(cents,code=main)=>veiled?dots:new Intl.NumberFormat(currentRegion(),{style:'currency',currency:code,maximumFractionDigits:0}).format(cents/100),
    short:value=>veiled?'••':new Intl.NumberFormat(currentRegion(),{notation:Math.abs(value)>=10000?'compact':'standard',maximumFractionDigits:Math.abs(value)>=10000?1:0}).format(value)};
}
export const isMonth=value=>/^\d{4}-(0[1-9]|1[0-2])$/.test(value);
export const monthName=(month,options={month:'long',year:'numeric'})=>new Date(month+'-15T12:00:00').toLocaleDateString(currentRegion(),options);
// The period a page is about. The arrows go one step at a time, and the name opens a list for one far away.
export function MonthBar({month,setMonth}) {
  const {today}=useDesk(),step=by=>setMonth(addMonths(month+'-01',by).slice(0,7));
  return <div className="bar-group day-bar month-bar"><button type="button" className="square" aria-label="Previous month" onClick={()=>step(-1)}><ChevronLeft size={14}/></button><span className="day-name"><strong aria-live="polite">{monthName(month)}</strong><input type="month" required aria-label="Choose a month" value={month} onChange={event=>isMonth(event.target.value)&&setMonth(event.target.value)}/></span><button type="button" className="square" aria-label="Next month" onClick={()=>step(1)}><ChevronRight size={14}/></button>{month!==today.slice(0,7)&&<button type="button" className="button to-now" onClick={()=>setMonth(today.slice(0,7))}>This month</button>}</div>;
}
export function YearBar({year,setYear}) {
  const {today}=useDesk(),now=today.slice(0,4);
  return <div className="bar-group day-bar month-bar"><button type="button" className="square" aria-label="Previous year" onClick={()=>setYear(String(Number(year)-1))}><ChevronLeft size={14}/></button><strong aria-live="polite">{year}</strong><button type="button" className="square" aria-label="Next year" onClick={()=>setYear(String(Number(year)+1))}><ChevronRight size={14}/></button>{year!==now&&<button type="button" className="button to-now" onClick={()=>setYear(now)}>This year</button>}</div>;
}
// The currency the page is in, when there is more than one, and the switch that hides the amounts.
export function MoneyTools({plain}) {
  const {unit,setUnit,units}=useMoney(),{veiled}=useAmounts();
  return <>{!plain&&units.length>1&&<select className="unit-pick" aria-label="Currency shown" title="Currencies are kept apart and never added together" value={unit} onChange={event=>setUnit(event.target.value)}>{units.map(code=><option key={code}>{code}</option>)}</select>}<button type="button" className="square veil-key" aria-label={veiled?'Show amounts':'Hide amounts'} title={veiled?'Show amounts':'Hide amounts'} aria-pressed={veiled} onClick={()=>arrange({veil:veiled?'':'on'})}>{veiled?<Coins size={15}/>:<EyeOff size={15}/>}</button></>;
}
// The parts of one page, side by side.
export const Parts=({page,part,items})=><Choose label={'Parts of '+page.label} items={items} value={part} onChange={id=>go(page.path+(id==='main'?'':'/'+id))}/>;

/* ---------- Categories ---------- */
const art={Housing:'house',Groceries:'groceries','Eating out':'meals',Transport:'bike',Education:'study',Health:'health',Entertainment:'ticket',Shopping:'box',Travel:'trips',Subscriptions:'renewals',Gifts:'gift',Hobbies:'palette','Personal care':'calm',Savings:'coinjar',Miscellaneous:'paper',Salary:'payin',Freelance:'wallet',Scholarship:'study',Allowance:'payin',Interest:'coinjar','Other income':'payin'};
export const incomeNames=['Salary','Freelance','Scholarship','Allowance','Gifts','Interest','Other income'];
const shades=['#8a4b45','#4f6f52','#b08a3c','#4d6c86','#7c6a8c','#a5694b','#5f8580','#8c7a5c'];
const shadeOf=name=>shades[[...name.toLowerCase()].reduce((sum,letter)=>sum*31+letter.charCodeAt(0)>>>0,7)%shades.length];
const same=(one,other)=>one.toLowerCase()===other.toLowerCase();
export const ownCategories=profile=>profile?.money?.categories?.length?profile.money.categories:moneyCategories.map(name=>({name,icon:'',color:'',away:false}));
export const lookOf=(name,profile)=>{const own=ownCategories(profile).find(item=>same(item.name,name)),known=Object.keys(art).find(key=>same(key,name));return {icon:own?.icon||art[known]||'bills',color:own?.color||shadeOf(name)};};
export const categoryPictures=[...new Set([...moneyPictures,...Object.values(art)])];
export function Mark({name,size=24}) {const {profile}=useDesk(),{icon,color}=lookOf(name,profile);return <span className="category-mark" style={{'--tint':color}} aria-hidden="true"><PixelIcon name={icon} size={size}/></span>;}
// The names someone can choose from: their own list, then whatever they have already used.
export function namesFor(records,profile,income) {
  const used=new Map();for(const entry of records)if(entry.category&&(entry.kind==='transaction'&&(income?entry.amount>0&&!entry.data?.refund&&!entry.data?.repaid:entry.amount<0||entry.data?.refund)||entry.kind==='budgetLimit'&&(entry.data?.plan==='Income')===Boolean(income)))used.set(entry.category,(used.get(entry.category)||0)+1);
  const listed=income?incomeNames:ownCategories(profile).filter(item=>!item.away).map(item=>item.name),away=ownCategories(profile).filter(item=>item.away).map(item=>item.name);
  const all=[...listed];for(const name of used.keys())if(!all.some(item=>same(item,name))&&!away.some(item=>same(item,name)))all.push(name);
  const often=name=>[...used].find(([key])=>same(key,name))?.[1]||0;
  return {all,often:[...all].sort((a,b)=>often(b)-often(a))};
}
export function CategoryPick({value,onChange,income,label='Category',first=7}) {
  const {records,profile}=useDesk(),[all,setAll]=useState(false),[text,setText]=useState(''),names=namesFor(records,profile,income),list=(all?names.all:names.often.slice(0,first)).slice();
  if(value&&!list.some(name=>same(name,value)))list.unshift(value);
  const add=()=>{const name=text.trim();if(name){onChange(name);setText('');setAll(false);}};
  return <div className="category-pick" role="group" aria-label={label}><span>{label}</span><div>{list.map(name=><button type="button" className="word" key={name} aria-pressed={Boolean(value)&&same(name,value)} onClick={()=>onChange(value&&same(name,value)?'':name)}><Mark name={name}/>{name}</button>)}{!all&&<button type="button" className="word more" onClick={()=>setAll(true)}>{names.all.length>list.length?'More':'Another'}</button>}{all&&<span className="word-own"><input aria-label="A category of your own" placeholder="One of your own" maxLength={80} value={text} onChange={event=>setText(event.target.value)} onKeyDown={event=>{if(event.key==='Enter'){event.preventDefault();add();}}}/><button type="button" className="square plain" aria-label="Use this category" disabled={!text.trim()} onClick={add}><Plus size={14}/></button></span>}</div></div>;
}
export const Amount=({label,value,onChange,code,big,signed,...rest})=><label className={'amount-field'+(big?' big':'')}><span>{label}</span><span className="amount-box"><i aria-hidden="true">{symbolOf(code)}</i><input type="text" inputMode={signed?'text':'decimal'} autoComplete="off" placeholder="0.00" value={value??''} onChange={event=>onChange(event.target.value.replace(signed?/[^\d.,\s'+-]/g:/[^\d.,\s']/g,''))} {...rest}/></span></label>;
export const symbolOf=(code='EUR')=>new Intl.NumberFormat(currentRegion(),{style:'currency',currency:code,currencyDisplay:'narrowSymbol'}).formatToParts(1).find(part=>part.type==='currency').value;
export const Share=({value,max,over,label})=><span className="share-line" {...(label?{role:'img','aria-label':label}:{'aria-hidden':true})} data-over={over||undefined}><i style={{width:Math.max(0,Math.min(1,max?value/max:0))*100+'%'}}/></span>;

/* ---------- What a line is ---------- */
export const typeOf=entry=>entry.kind==='transfer'?'Transfer':entry.kind==='contribution'?entry.amount<0?'Out of savings':'Into savings':entry.kind==='debtPayment'?'Debt payment':entry.data?.refund?'Refund':entry.data?.repaid?'Paid back':entry.amount>0?'Income':'Expense';
export const typeIcon={Expense:'bills',Income:'payin',Transfer:'transfer',Refund:'bills','Paid back':'payin','Into savings':'coinjar','Out of savings':'coinjar','Debt payment':'debtbook'};
