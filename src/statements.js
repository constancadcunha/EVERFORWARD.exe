// Reading money out of files: the formats banks export, statements that are only text, and receipts. Nothing here saves anything.
// Whatever could not be read for certain is marked, and the person who owns the file looks at it before it is kept.
import { dateOrder,readAmount,readDate } from './documents.js';

const cents=value=>Math.round((value||0)*100);
const codes=/^(EUR|USD|GBP|CAD|AUD|JPY|BRL)$/;
const tidy=text=>String(text||'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/\s+/g,' ').trim().slice(0,300);
const line=(date,title,amount,more={})=>({kind:'transaction',title:title||'Transaction',date,amount:Math.round(amount*100)/100,...more});

// OFX and QFX, which most banks call “Money” or “Quicken”.
export function fromOfx(text) {
  const currency=text.match(/<CURDEF>\s*([A-Z]{3})/i)?.[1]?.toUpperCase(),skipped=[];
  const records=text.split(/<STMTTRN>/i).slice(1).flatMap((part,index)=>{
    const block=part.split(/<\/STMTTRN>|<\/BANKTRANLIST>/i)[0],read=name=>tidy(block.match(new RegExp('<'+name+'>([^<\\r\\n]*)','i'))?.[1]);
    const day=read('DTPOSTED').match(/^(\d{4})(\d{2})(\d{2})/),amount=readAmount(read('TRNAMT')),name=read('NAME')||read('MEMO');
    if(!day||!amount){skipped.push(index+1);return [];}
    return [line(day.slice(1).join('-'),name,amount,{...(codes.test(currency||'')?{currency}:{}),...(read('NAME')&&read('MEMO')&&read('MEMO')!==name?{notes:read('MEMO')}:{})})];
  });
  return {records,skipped};
}
export function fromQif(text) {
  const blocks=text.split(/^\^\s*$/m).map(block=>Object.fromEntries(block.split(/\r?\n/).filter(row=>/^[A-Z]/.test(row)).map(row=>[row[0],row.slice(1).trim()]))).filter(block=>block.D),{order}=dateOrder(blocks.map(block=>block.D.replace(/'/g,'/'))),skipped=[];
  const records=blocks.flatMap((block,index)=>{const date=readDate(block.D.replace(/'\s*(\d\d)$/,'/20$1').replace(/\s/g,''),order),amount=readAmount(block.T||block.U);if(!date||!amount){skipped.push(index+1);return [];}return [line(date,tidy(block.P||block.M),amount,{category:tidy(block.L).replace(/^\[.*\]$/,'').slice(0,80),...(block.M&&block.P?{notes:tidy(block.M)}:{})})];});
  return {records,skipped};
}
/* A statement that is only words, from a PDF or a picture: a date, what it was, an amount, and often the balance after it.
   The sign is read when there is one. When there is none, the balance says which way the money went, and when that is missing too the line is marked. */
export function fromStatementText(text,{year=new Date().getFullYear()}={}) {
  const day=String.raw`(\d{4}[-/.]\d{2}[-/.]\d{2}|\d{1,2}[-/.]\d{1,2}(?:[-/.]\d{2,4})?|\d{1,2}\s+[A-Za-zÀ-ÿ]{3,9}\.?(?:\s+\d{4})?)`,number=String.raw`[-+−–(]?\s?[€$£]?\s?\d{1,3}(?:[ .,'\u00a0]\d{3})*[.,]\d{2}\)?\s?(?:-|CR|DR|[CD])?(?=\s|$|[€$£])`;
  const first=new RegExp('^\\s*'+day+'\\s+'),amounts=new RegExp(number,'gi'),found=[];
  for(const row of text.split(/\r?\n/)){
    const head=row.match(first);if(!head)continue;
    let rest=row.slice(head[0].length);const again=rest.match(first);if(again)rest=rest.slice(again[0].length);
    const numbers=[...rest.matchAll(amounts)];if(!numbers.length)continue;
    const title=tidy(rest.slice(0,numbers[0].index).replace(/[€$£]\s*$/,''));if(!/[A-Za-zÀ-ÿ]{2}/.test(title))continue;
    found.push({day:head[1],title,numbers:numbers.map(item=>item[0].trim())});
  }
  const {order,sure}=dateOrder(found.map(item=>item.day)),signed=item=>/^[-+−–(]|(-|CR|DR|[CD])$/i.test(item.numbers[0]),value=text=>{const amount=readAmount(text.replace(/\s?(CR|DR|[CD])$/i,''));return /(DR|D)$/i.test(text)?-Math.abs(amount):/(CR|C)$/i.test(text)?Math.abs(amount):amount;};
  let before=null;
  const records=found.flatMap(item=>{
    const date=readDate(/\d{4}/.test(item.day)?item.day:/[A-Za-z]/.test(item.day)?item.day+' '+year:item.day.split(/[-/.]/).length<3?item.day+'/'+year:item.day,order),size=value(item.numbers[0]),balance=item.numbers.length>1?value(item.numbers.at(-1)):null;
    if(!date||!size){before=balance??before;return [];}
    let amount=size,doubt='';
    if(!signed(item)){
      const moved=balance!==null&&before!==null?cents(balance)-cents(before):null;
      if(moved!==null&&Math.abs(moved)===Math.abs(cents(size)))amount=moved/100;else{amount=-Math.abs(size);doubt='No sign was printed, so this was read as money out.';}
    }
    if(!sure)doubt=(doubt+' The day and the month could be the other way round.').trim();
    if(!/\d{4}/.test(item.day))doubt=(doubt+' The year isn’t printed.').trim();
    before=balance??before;
    return [line(date,item.title,amount,doubt?{doubt}:{})];
  });
  return {records,skipped:[],sure};
}
// A receipt: who it is from, the day, and the total. The total is the line that says so, and never a guess from the prices.
export function fromReceipt(text,today) {
  const rows=text.split(/\r?\n/).map(row=>row.trim()).filter(Boolean),number=/\d{1,3}(?:[ .,]\d{3})*[.,]\d{2}(?!\d)/g;
  const says=rows.map((row,index)=>({row,index,rank:/sub-?\s?total|iva|vat|tax|troco|change|cash|desconto|discount/i.test(row)?0:/(grand\s)?total|a pagar|amount due|montant|importe|summe|gesamt/i.test(row)?2:0})).filter(item=>item.rank);
  const amount=says.flatMap(item=>[...(item.row.match(number)||[]),...(item.row.match(number)?[]:rows[item.index+1]?.match(number)||[])]).map(readAmount).filter(Boolean).sort((a,b)=>b-a)[0];
  const days=rows.flatMap(row=>row.match(/\b\d{4}[-/.]\d{2}[-/.]\d{2}\b|\b\d{1,2}[-/.]\d{1,2}[-/.]\d{2,4}\b/g)||[]),{order}=dateOrder(days),date=days.map(day=>readDate(day,order)).find(day=>day&&day<=today);
  const title=rows.slice(0,6).find(row=>/[A-Za-zÀ-ÿ]{3}/.test(row)&&!/receipt|invoice|fatura|recibo|tel|nif|www|@/i.test(row))||'Receipt';
  const missing=[!amount&&'the total',!date&&'the date'].filter(Boolean);
  return {kind:'transaction',title:tidy(title).slice(0,120),date:date||today,amount:amount?-amount:0,doubt:missing.length?'Couldn’t read '+missing.join(' or ')+'. Please fill it in.':'Read from a picture. Compare it with the receipt.'};
}
// Names on statements carry numbers and dates that change every time. Without them, the same shop is the same shop.
export const plainName=title=>title.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[\d*#/.:,-]+/g,' ').replace(/\s+/g,' ').trim();
/* A category someone already gave to the same name, most recent first. Nothing is guessed from what a name sounds like. */
export function usualCategories(records) {
  const known=new Map();
  for(const entry of records.filter(item=>item.kind==='transaction'&&item.category).sort((a,b)=>b.date.localeCompare(a.date))){const name=plainName(entry.title);if(name&&!known.has(name))known.set(name,entry.category);}
  return known;
}
// Lines that look like something already written down: the same amount, within three days, and the same name or the very same day.
export function alreadyHere(rows,records) {
  const mine=new Map(),taken=new Set(),found=new Map();
  for(const entry of records)if(entry.kind==='transaction'){const key=cents(entry.amount);mine.set(key,[...mine.get(key)||[],entry]);}
  const apart=(a,b)=>Math.abs(Date.parse(a)-Date.parse(b))/86400000;
  rows.forEach((row,index)=>{
    if(row.kind!=='transaction'||!row.date)return;
    const name=plainName(row.title),match=(mine.get(cents(row.amount))||[]).filter(entry=>!taken.has(entry.id)&&(!row.currency||!entry.currency||row.currency===entry.currency)&&apart(entry.date,row.date)<=3).map(entry=>({entry,same:plainName(entry.title)===name,near:apart(entry.date,row.date)})).filter(item=>item.same||item.near===0).sort((a,b)=>Number(b.same)-Number(a.same)||a.near-b.near)[0];
    if(match){taken.add(match.entry.id);found.set(index,match.entry);}
  });
  return found;
}
// An amount, as people write it: with a comma or a point, with or without spaces. Money has two decimals at most, so three digits after
// the only mark are thousands. Null when it is not a number.
export function amountFrom(text) {
  let plain=String(text??'').trim().replace(/[\s\u00a0']/g,'').replace(/^[^\d.,+-]+|[^\d.,]+$/g,'');
  if(!plain)return null;
  const comma=plain.lastIndexOf(','),point=plain.lastIndexOf('.');
  if(comma>=0&&point>=0)plain=comma>point?plain.replace(/\./g,'').replace(',','.'):plain.replace(/,/g,'');
  else {const mark=comma>=0?',':'.',parts=plain.split(mark);if(parts.length>2||parts.length===2&&parts[1].length===3&&!/^[+-]?0?$/.test(parts[0]))plain=parts.join('');else plain=plain.replace(',','.');}
  const value=Number(plain);
  return Number.isFinite(value)?Math.round(value*100)/100:null;
}
