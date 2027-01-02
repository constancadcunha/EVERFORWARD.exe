import { download } from './model.js';
import { currentRegion } from './dates.js';
import { cents,jarTotal,monthPlan,monthSummary } from './engine.js';

/* A month or a year as one plain page, to read, print or keep. It is made on this device from what was written down. */
const safe=text=>String(text??'').replace(/[&<>"]/g,mark=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[mark]));
export function reportPage({records,period,unit,main=unit}) {
  const yearly=period.length===4,show=value=>safe(new Intl.NumberFormat(currentRegion(),{style:'currency',currency:unit}).format(value/100)),name=key=>new Date(key+'-15T12:00:00').toLocaleDateString(currentRegion(),{month:'long',year:'numeric'}),went=monthSummary(records,period,unit,main),title=yearly?period:name(period);
  const table=(head,rows)=>`<table><thead><tr>${head.map(cell=>`<th>${safe(cell)}</th>`).join('')}</tr></thead><tbody>${rows.map(row=>`<tr>${row.map((cell,index)=>index?`<td>${cell}</td>`:`<th>${cell}</th>`).join('')}</tr>`).join('')}</tbody></table>`;
  const parts=[`<h2>In short</h2>`+table(['',unit],[['Income',show(went.income)],['Expenses',show(went.expenses)],['Net',show(went.net)],['Put into savings',show(went.saved)],...(went.repaid?[['Paid on debts',show(went.repaid)]]:[])])];
  if(went.categories.length)parts.push('<h2>Where it went</h2>'+table(['Category',unit],went.categories.map(item=>[safe(item.name),show(item.cents)])));
  if(yearly){const months=Array.from({length:12},(_,index)=>period+'-'+String(index+1).padStart(2,'0'));parts.push('<h2>Month by month</h2>'+table(['Month','Income','Expenses','Net'],months.map(key=>{const month=monthSummary(records,key,unit,main);return month.rows.length?[safe(name(key)),show(month.income),show(month.expenses),show(month.net)]:[safe(name(key)),'Nothing written down','',''];})));}
  else{const plan=monthPlan(records,period,unit,main);if(plan.lines.length)parts.push('<h2>Planned and actual</h2>'+table(['Category','Planned','Actual','Remaining'],plan.lines.map(line=>[safe(line.limit.category),show(line.available),show(line.spent),show(line.remaining)])));}
  const jars=records.filter(entry=>entry.kind==='saving'&&(entry.currency||main)===unit);if(jars.length)parts.push('<h2>Savings goals today</h2>'+table(['Goal','Saved','Target'],jars.map(jar=>[safe(jar.title),show(jarTotal(jar,records)),show(cents(jar.target))])));
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>${safe(title)}</title><style>body{max-width:680px;margin:40px auto;padding:0 20px;color:#2f2a25;background:#fffdf6;font:16px/1.5 Georgia,serif}h1{margin:0;font-size:34px;font-weight:500}h2{margin:32px 0 8px;font-size:20px;font-weight:500}table{width:100%;border-collapse:collapse}th,td{padding:7px 0;border-bottom:1px solid #d9cfba;text-align:right;font-weight:400;font-variant-numeric:tabular-nums}th:first-child{text-align:left}thead th{color:#6b6157;font-size:14px}p{color:#6b6157}@media print{body{margin:0;background:none}}</style></head><body><h1>${safe(title)}</h1><p>From ${went.rows.length} transactions in ${safe(unit)}, written down by hand or imported. Transfers between accounts are left out.</p>${parts.join('')}</body></html>`;
}
export const printReport=options=>download(reportPage(options),'money-'+options.period+'.html','text/html');
