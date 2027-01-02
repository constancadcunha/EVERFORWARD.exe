import React from 'react';
import { usePhone } from './components';
import { daysIn,monthEnd,addDays,weekStart } from './dates';
import { fullDate,localDate } from './model';
import { PixelIcon } from './pixels';
import { SavingsVessel } from './vessels';
import { useDesk } from './desk';
import { Mark,monthName } from './moneykit';

/* What a page about money looks like before anything is written down: a corner of the counting house with the things that page is about.
   Nothing here is a record. There are no amounts, and what can be pressed opens the form for that very thing. */
export const Start=({title,still,children})=><div className="money-start"><div className="start-words">{title&&<h3>{title}</h3>}{children}</div>{still}</div>;
const Corner=({kind,label,children})=><div className={'still is-'+kind} {...(label?{role:'group','aria-label':label}:{'aria-hidden':true})}>{children}</div>;
const Coins=({piles=[3,5,2]})=><span className="coin-piles" aria-hidden="true">{piles.map((many,index)=><i key={index}>{Array.from({length:many},(_,at)=><img key={at} src="/rooms/coin.png" alt="" draggable="false"/>)}</i>)}</span>;
const Line=({name,onClick})=><li><button type="button" onClick={onClick}><Mark name={name}/><span>{name}</span><i aria-hidden="true"/></button></li>;

// The month sheet on the wall, with a jar and a passbook under it.
export const MonthStill=({month,pick})=><Corner kind="month" label="Start with a category"><div className="wall-sheet"><strong aria-hidden="true">{monthName(month)}</strong><ul>{['Groceries','Housing','Transport','Eating out'].map(name=><Line key={name} name={name} onClick={()=>pick(name)}/>)}</ul></div><div className="on-ledge" aria-hidden="true"><SavingsVessel style="Jam jar" filled={0} unit={1}/><Coins piles={[4,2]}/></div></Corner>;

const paper=['#f2d5cf','#d3e2ea','#f4e3b4','#d9e4cd'];
const Flap=()=><svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 0 50 34 100 0" fill="#fff5" stroke="#0003" strokeWidth="1.5" vectorEffect="non-scaling-stroke"/></svg>;
// Envelopes, each for one thing. The Plan puts money in them and the Bills arrive in them.
export const Envelopes=({items,pick,label})=><Corner kind="envelopes" label={label}><ul className="still-shelf">{items.map(([name,icon],index)=><li key={name}><button type="button" className="still-envelope" style={{'--paper-tint':paper[index%4]}} onClick={()=>pick(name)}><Flap/><PixelIcon name={icon} size={24}/><span>{name}</span></button></li>)}</ul></Corner>;
// Membership cards, for what renews by itself.
export const Cards=({items,pick,label})=><Corner kind="cards" label={label}><ul className="still-shelf">{items.map(([name,icon],index)=><li key={name}><button type="button" className="still-card" style={{'--tint':['#4d6c86','#8a4b45','#4f6f52','#a07a3a'][index%4]}} onClick={()=>pick(name)}><PixelIcon name={icon} size={24}/><span>{name}</span></button></li>)}</ul></Corner>;

// The ledger, open at a page nobody has written on.
export function LedgerStill({pick}) {
  const phone=usePhone(),pages=[['Groceries','Eating out','Transport','Housing'],['Health','Gifts','Entertainment','Travel']];
  return <Corner kind="ledger" label="Start a line with its category"><div className="blank-book">{pages.slice(0,phone?1:2).map((names,index)=><div key={index}><header aria-hidden="true"><span>What</span><span>Amount</span></header><ul>{names.map(name=><Line key={name} name={name} onClick={()=>pick(name)}/>)}</ul></div>)}</div></Corner>;
}

const Cover=({name,icon,color})=><><i className="cover-plate" aria-hidden="true"><PixelIcon name={icon} size={24}/></i><span>{name}</span><i className="cover-pages" style={{'--cover':color}} aria-hidden="true"/></>;
const books=[['Current account','passbook','#4d6c86'],['Savings account','coinjar','#4f6f52'],['Cash','wallet','#8a4b45'],['Credit card','renewals','#6d5b7c']];
export const Passbooks=({pick})=><Corner kind="books" label="Start with a kind of account"><ul className="still-shelf">{books.map(([name,icon,color])=><li key={name}><button type="button" className="still-book" style={{'--cover':color}} onClick={()=>pick(name,color)}><Cover {...{name,icon,color}}/></button></li>)}</ul></Corner>;
export const TransferStill=()=><Corner kind="transfer"><div className="on-ledge"><span className="still-book" style={{'--cover':'#4d6c86'}}><Cover name="From" icon="passbook"/></span><span className="coin-way"><span className="way-disc"><PixelIcon name="transfer" size={48}/></span><Coins piles={[1,2,3]}/></span><span className="still-book" style={{'--cover':'#4f6f52'}}><Cover name="To" icon="coinjar"/></span></div></Corner>;
// A payment book: one box to tick for every payment.
export const DebtStill=()=><Corner kind="debt"><div className="on-ledge"><div className="pay-book"><strong>Payments</strong><span>{Array.from({length:12},(_,index)=><i key={index}>{index+1}</i>)}</span></div><Coins piles={[2,4,6]}/></div></Corner>;

// This month on the wall. Pressing a day starts a payment on that day.
export function CalendarStill({today,pick}) {
  const first=today.slice(0,7)+'-01',last=monthEnd(today.slice(0,7)),days=daysIn(weekStart(first),addDays(weekStart(last),6));
  return <Corner kind="calendar" label="Start with the day it is due"><div className="wall-month"><strong aria-hidden="true">{monthName(today.slice(0,7))}</strong><div>{['Mo','Tu','We','Th','Fr','Sa','Su'].map(name=><small key={name} aria-hidden="true">{name}</small>)}{days.map(day=>day.startsWith(today.slice(0,7))?<button type="button" key={day} aria-current={day===today?'date':undefined} aria-label={'Something due on '+fullDate(localDate(day),undefined,{day:'numeric',month:'long'})} onClick={()=>pick(day)}>{Number(day.slice(8))}</button>:<i key={day}/>)}</div></div></Corner>;
}

export const Shelf=({pick})=><Corner kind="jars" label="Start with what to keep it in"><ul className="still-shelf">{['Jam jar','Piggy bank','Suitcase','Little house'].map(name=><li key={name}><button type="button" className="still-jar" onClick={()=>pick(name)}><SavingsVessel style={name} filled={0} unit={.85}/><span>{name}</span></button></li>)}</ul></Corner>;
export const Tags=()=><Corner kind="tags"><div className="tag-string">{[['bike','#f6ead0'],['library','#e1e8e3'],['trips','#f0dbd2']].map(([icon,color])=><div key={icon}><span style={{'--tag':color}}><i/><PixelIcon name={icon} size={48}/><em/></span></div>)}</div></Corner>;
export const CoinStill=()=><Corner kind="coins"><div className="on-ledge"><Coins piles={[2,5,3]}/><span className="coin-fall"><img src="/rooms/coin.png" alt="" draggable="false"/><img src="/rooms/coin.png" alt="" draggable="false"/><SavingsVessel style="Jam jar" filled={0} unit={1.35}/></span><Coins piles={[4,1]}/></div></Corner>;

// The almanac before its first story: the headings are printed and the chart has only its axes.
export const AlmanacStill=({title})=><Corner kind="almanac"><div className="blank-book"><div><img src="/rooms/ornament3.png" alt="" draggable="false"/><strong>{title}</strong><ul>{['Came in','Went out','Kept'].map(name=><li key={name}><span>{name}</span><i/></li>)}</ul></div><div><svg viewBox="0 0 200 130"><g stroke="#7f98a8" strokeOpacity=".45" strokeDasharray="3 4">{[20,45,70,95].map(y=><path key={y} d={`M14 ${y}H192`}/>)}</g><path d="M14 8V118H194" fill="none" stroke="#5a5148" strokeWidth="2"/><g stroke="#5a5148">{[44,74,104,134,164].map(x=><path key={x} d={`M${x} 118v5`}/>)}</g></svg></div></div></Corner>;
export const QuestionStill=({questions,pick})=><Corner kind="questions" label="Start with a question"><div className="question-page"><ul>{questions.map(question=><li key={question}><button type="button" onClick={()=>pick(question)}>{question}</button></li>)}</ul></div></Corner>;

// The rows of the month sheet, waiting, for a month in which nothing was written down.
export const WaitingRows=({pick})=><ul className="waiting-rows" aria-label="Start with a category">{['Groceries','Housing','Transport','Eating out','Entertainment'].map(name=><Line key={name} name={name} onClick={()=>pick(name)}/>)}</ul>;
