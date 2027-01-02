// Reads files into rows and text, then proposes records. Nothing here saves anything: every result goes to an editable preview.
import { unzipSync,strFromU8 } from 'fflate';
import { XMLParser } from 'fast-xml-parser';
import Papa from 'papaparse';
import { journalFormats,weekdays } from './catalogue.js';

const list=value=>Array.isArray(value)?value:value===undefined||value===''?[]:[value];
const xml=options=>new XMLParser({ignoreAttributes:false,attributeNamePrefix:'@',parseTagValue:false,trimValues:false,processEntities:true,...options});
const biggest=60*1024*1024;
function unzip(bytes,test) {
  let total=0;
  return unzipSync(new Uint8Array(bytes),{filter:file=>{
    if(!test(file.name))return false;
    total+=file.originalSize;
    if(total>biggest)throw new Error('This document is too large to read. You can keep it as an attachment.');
    return true;
  }});
}
const isoDate=(serial,early)=>{const day=new Date(Date.UTC(early?1904:1899,early?0:11,early?1:30)+Math.round(serial*86400000));return day.toISOString();};
const textOf=node=>node===undefined?'':typeof node==='string'?node:Array.isArray(node)?node.map(textOf).join(''):typeof node==='object'?(node['#text']!==undefined?String(node['#text']):'')+(node.t!==undefined?textOf(node.t):'')+list(node.r).map(textOf).join(''):String(node);

export function readWorkbook(bytes) {
  let files;
  try{files=unzip(bytes,name=>/^xl\/(workbook|sharedStrings|styles|worksheets\/[^/]+|_rels\/workbook)\.xml(\.rels)?$/.test(name));}
  catch(error){throw /too large/.test(error.message)?error:new Error('This spreadsheet could not be opened. Save it as .xlsx or CSV and try again.');}
  if(!files['xl/workbook.xml'])throw new Error('This file is not an Excel workbook. Older .xls files need to be saved as .xlsx first.');
  const parse=name=>files[name]?xml().parse(strFromU8(files[name])):{};
  const book=parse('xl/workbook.xml').workbook;
  const early=['1','true'].includes(book.workbookPr?.['@date1904']);
  const targets=new Map(list(parse('xl/_rels/workbook.xml.rels').Relationships?.Relationship).map(item=>[item['@Id'],item['@Target']]));
  const strings=list(parse('xl/sharedStrings.xml').sst?.si).map(textOf);
  const styles=parse('xl/styles.xml').styleSheet||{};
  const custom=new Map(list(styles.numFmts?.numFmt).map(item=>[item['@numFmtId'],item['@formatCode']||'']));
  const dated=list(styles.cellXfs?.xf).map(item=>{
    const id=Number(item['@numFmtId']);
    return id>=14&&id<=22||id>=45&&id<=47||/[dmyhs]/i.test((custom.get(item['@numFmtId'])||'').replace(/"[^"]*"|\[[^\]]*\]|\\./g,''));
  });
  return list(book.sheets?.sheet).flatMap(sheet=>{
    const target=targets.get(sheet['@r:id'])||'';
    const path=target.startsWith('/')?target.slice(1):'xl/'+target;
    if(!files[path])return [];
    const rows=[];
    for(const row of list(parse(path).worksheet?.sheetData?.row)){
      const cells=[];
      for(const cell of list(row.c)){
        const letters=(cell['@r']||'').replace(/\d/g,'');
        const column=letters?[...letters].reduce((sum,letter)=>sum*26+letter.charCodeAt(0)-64,0)-1:cells.length;
        if(column>200)continue;
        const raw=textOf(cell.v);
        let value=raw;
        if(cell['@t']==='s')value=strings[Number(raw)]??'';
        else if(cell['@t']==='inlineStr')value=textOf(cell.is);
        else if(cell['@t']==='b')value=raw==='1'?'Yes':'No';
        else if(raw!==''&&!cell['@t']&&dated[Number(cell['@s'])]&&Number.isFinite(Number(raw))){
          const iso=isoDate(Number(raw),early);
          value=Number(raw)<1?iso.slice(11,16):Number(raw)%1?iso.slice(0,16).replace('T',' '):iso.slice(0,10);
        }
        cells[column]=String(value).trim();
      }
      rows.push(Array.from(cells,value=>value??''));
    }
    return [{name:sheet['@name'],rows:rows.filter(row=>row.some(Boolean))}];
  }).filter(sheet=>sheet.rows.length);
}
// Budgets often start with a title. The header is the first row that has several filled, mostly non-numeric cells.
export function tableFrom(rows) {
  const width=Math.max(...rows.map(row=>row.filter(Boolean).length));
  const header=Math.max(0,rows.slice(0,15).findIndex(row=>row.filter(Boolean).length>=Math.max(1,Math.min(width,Math.ceil(width*.6)))&&row.filter(cell=>cell&&Number.isNaN(Number(cell))).length>=row.filter(Boolean).length*.7));
  const seen=new Map();
  const names=rows[header].map((cell,index)=>{const name=cell||'Column '+(index+1);const count=seen.get(name)||0;seen.set(name,count+1);return count?name+' '+(count+1):name;});
  return rows.slice(header+1).map(row=>Object.fromEntries(names.map((name,index)=>[name,row[index]??''])));
}
export function readWord(bytes) {
  let files;
  try{files=unzip(bytes,name=>name==='word/document.xml');}
  catch(error){throw /too large/.test(error.message)?error:new Error('This document could not be opened. Older .doc files need to be saved as .docx first.');}
  if(!files['word/document.xml'])throw new Error('This file is not a Word document.');
  const tree=new XMLParser({ignoreAttributes:false,attributeNamePrefix:'@',preserveOrder:true,parseTagValue:false,trimValues:false}).parse(strFromU8(files['word/document.xml']));
  const lines=[];
  const nameOf=node=>Object.keys(node).find(key=>key!==':@');
  function words(nodes){
    let text='';
    for(const node of nodes){
      const name=nameOf(node);
      if(name==='w:t')text+=node[name].map(part=>part['#text']??'').join('');
      else if(name==='w:tab')text+='\t';
      else if(name==='w:br')text+='\n';
      else if(Array.isArray(node[name])&&!['w:pPr','w:rPr','w:del','w:instrText'].includes(name))text+=words(node[name]);
    }
    return text;
  }
  function walk(nodes){
    for(const node of nodes){
      const name=nameOf(node);
      if(name==='w:p'){
        const props=node[name].find(child=>child['w:pPr'])?.['w:pPr']||[];
        const style=props.find(child=>child['w:pStyle'])?.[':@']?.['@w:val']||'';
        const numbering=props.find(child=>child['w:numPr'])?.['w:numPr'];
        const level=numbering?Number(numbering.find(child=>child['w:ilvl'])?.[':@']?.['@w:val']||0):0;
        const heading=/^(?:heading|t[ií]tulo|ttulo)\s*(\d)/i.exec(style);
        const text=words(node[name]).trimEnd();
        if(text.trim())lines.push(heading?'#'.repeat(Number(heading[1]))+' '+text.trim():/^title$/i.test(style)?'# '+text.trim():numbering?'  '.repeat(level)+'- '+text.trim():text);
      }else if(name==='w:tr'){
        lines.push(node[name].filter(cell=>cell['w:tc']).map(cell=>words(cell['w:tc']).replace(/\s+/g,' ').trim()).join(' | '));
      }else if(Array.isArray(node[name]))walk(node[name]);
    }
  }
  walk(tree);
  return lines.join('\n');
}
export async function openPdf(bytes) {
  const pdfjs=await import('pdfjs-dist');
  if(typeof window!=='undefined'){
    const worker=await import('pdfjs-dist/build/pdf.worker.min.mjs?url');
    pdfjs.GlobalWorkerOptions.workerSrc=worker.default;
  }
  try{return await pdfjs.getDocument({data:new Uint8Array(bytes),isEvalSupported:false,useSystemFonts:true}).promise;}
  catch(error){throw new Error(error?.name==='PasswordException'?'This PDF is protected with a password. Save an unlocked copy to import its text.':'This PDF could not be read. You can keep it as an attachment.');}
}
export async function readPdf(bytes) {
  const file=await openPdf(bytes);
  try{
    const pages=[];
    for(let number=1;number<=Math.min(file.numPages,200);number++){
      const {items}=await (await file.getPage(number)).getTextContent();
      let text='',y=null,end=0;
      for(const item of items){
        if(item.str===undefined)continue;
        const [,,,,x,line]=item.transform;
        if(y!==null&&Math.abs(line-y)>3)text+='\n'+' '.repeat(0);
        else if(y!==null&&x-end>14)text+='\t';
        else if(y!==null&&x-end>1.5&&!text.endsWith(' '))text+=' ';
        text+=item.str;y=line;end=x+item.width;
      }
      pages.push(text);
    }
    const text=pages.join('\n').replace(/[ \t]+\n/g,'\n').trim();
    if(!text)throw Object.assign(new Error('This PDF contains only images, so there is no text to read. You can keep it as an attachment.'),{scanned:true});
    return text;
  }finally{await file.loadingTask.destroy();}
}

/* ---------- Dates and amounts ---------- */
const months={jan:1,january:1,janeiro:1,feb:2,fev:2,february:2,fevereiro:2,mar:3,march:3,março:3,marco:3,apr:4,abr:4,april:4,abril:4,may:5,mai:5,maio:5,jun:6,june:6,junho:6,jul:7,july:7,julho:7,aug:8,ago:8,august:8,agosto:8,sep:9,sept:9,set:9,september:9,setembro:9,oct:10,out:10,october:10,outubro:10,nov:11,november:11,novembro:11,dec:12,dez:12,december:12,dezembro:12};
const make=(year,month,day)=>{
  const full=Number(year)<100?2000+Number(year):Number(year);
  const date=new Date(Date.UTC(full,month-1,day));
  return date.getUTCMonth()===month-1&&date.getUTCDate()===Number(day)?date.toISOString().slice(0,10):'';
};
export function readDate(value,order='dmy') {
  const text=String(value??'').trim().toLowerCase();
  if(!text)return '';
  let match=text.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if(match)return make(match[1],Number(match[2]),match[3]);
  match=text.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})/);
  if(match)return order==='mdy'?make(match[3],Number(match[1]),match[2]):make(match[3],Number(match[2]),match[1]);
  match=text.match(/^(\d{1,2})(?:st|nd|rd|th)?[\s-]+(?:de\s+)?([a-zç]+)\.?,?[\s-]+(?:de\s+)?(\d{2,4})/);
  if(match&&months[match[2]])return make(match[3],months[match[2]],match[1]);
  match=text.match(/^([a-zç]+)\.?\s+(\d{1,2})(?:st|nd|rd|th)?,?\s+(\d{4})/);
  if(match&&months[match[1]])return make(match[3],months[match[1]],match[2]);
  return '';
}
// Looks at every date in a column: a first number above 12 can only be a day, and a second number above 12 can only follow a month.
export function dateOrder(values) {
  const parts=values.map(value=>String(value||'').trim().match(/^(\d{1,2})[-/.](\d{1,2})[-/.]\d{2,4}/)).filter(Boolean);
  if(parts.some(part=>Number(part[1])>12))return {order:'dmy',sure:true};
  if(parts.some(part=>Number(part[2])>12))return {order:'mdy',sure:true};
  return {order:'dmy',sure:!parts.length};
}
export function readAmount(value) {
  let text=String(value??'').replace(/[\s\u00a0\u202f']/g,'').replace(/[−–]/g,'-');
  if(!/\d/.test(text))return null;
  const negative=/^\(.*\)$/.test(text)||/-/.test(text)||/\d(?:dr|d)$/i.test(text);
  text=text.replace(/[^\d.,]/g,'');
  const comma=text.lastIndexOf(','),dot=text.lastIndexOf('.');
  if(comma>=0&&dot>=0)text=comma>dot?text.replace(/\./g,'').replace(',','.'):text.replace(/,/g,'');
  else if(comma>=0)text=text.split(',').length===2&&!/,\d{3}$/.test(text)?text.replace(',','.'):text.replace(/,/g,'');
  else if(text.split('.').length>2)text=text.replace(/\./g,'');
  const amount=Number(text);
  return Number.isFinite(amount)?(negative?-amount:amount):null;
}

/* ---------- Known exports ---------- */
const has=(columns,...names)=>names.every(name=>columns.includes(name));
export function recognize(columns) {
  if(has(columns,'Exclusive Shelf','My Rating'))return 'goodreads';
  if(has(columns,'Name','Letterboxd URI'))return 'letterboxd';
  const lower=columns.map(column=>column.toLowerCase());
  const any=(...words)=>lower.some(column=>words.some(word=>column.includes(word)));
  if(any('date','data','datum')&&(any('amount','valor','montante','importe','betrag')||any('debit','débito','debito')&&any('credit','crédito','credito'))&&any('desc','payee','merchant','details','narrative','movimento','reference','name'))return 'statement';
  return '';
}
export const knownFormats={goodreads:'Goodreads library',letterboxd:'Letterboxd',statement:'Bank statement'};
const cleanIsbn=value=>String(value||'').replace(/[="]/g,'');
export const fromGoodreads=rows=>rows.map(row=>{
  const shelf=row['Exclusive Shelf'];
  const state={read:'Read','currently-reading':'Reading','to-read':'To read'}[shelf]||(/dnf|did-not-finish|abandoned/.test(shelf)?'Did not finish':/pause|hold/.test(shelf)?'Paused':'To read');
  const pages=Number(row['Number of Pages'])||undefined;
  return {kind:'book',title:row.Title,creator:row.Author||'',rating:Number(row['My Rating'])||0,date:readDate(row['Date Read']),state,done:state==='Read',notes:(row['My Review']||'').replace(/<br\s*\/?>/g,'\n').replace(/<[^>]*>/g,''),
    tags:String(row.Bookshelves||'').split(',').map(tag=>tag.trim()).filter(tag=>tag&&tag!==shelf).map(tag=>tag.slice(0,40)).slice(0,30),
    data:{pages,page:state==='Read'?pages:undefined,isbn:cleanIsbn(row.ISBN13)||cleanIsbn(row.ISBN)||undefined}};
}).filter(row=>row.title);
export const fromLetterboxd=(rows,name='')=>{
  const watchlist=/watchlist/i.test(name);
  const films=new Map();
  for(const row of rows){
    if(!row.Name)continue;
    const watched=readDate(row['Watched Date'])||(row.Rating||/watched|diary|review|rating/i.test(name)?readDate(row.Date):'');
    const seen=!watchlist&&Boolean(watched||row.Rating||/watched|films/i.test(name));
    const key=row.Name+'|'+row.Year;
    const earlier=films.get(key);
    if(earlier&&watched&&earlier.done){
      // A second diary row for the same film is a rewatch. The first viewing stays as the main date.
      const dates=[earlier.date,...(earlier.data.rewatches||[]).map(item=>item.when),watched].filter(Boolean).sort();
      earlier.date=dates[0];earlier.data.rewatches=dates.slice(1).map(when=>({when}));
      earlier.rating=Number(row.Rating)||earlier.rating;if(row.Review)earlier.notes=[earlier.notes,row.Review].filter(Boolean).join('\n\n');
      continue;
    }
    films.set(key,{kind:'movie',title:row.Name,date:seen?watched:'',rating:Number(row.Rating)||0,state:seen?'Watched':'Watchlist',done:seen,notes:row.Review||'',url:/^https?:/.test(row['Letterboxd URI'])?row['Letterboxd URI']:'',tags:String(row.Tags||'').split(',').map(tag=>tag.trim().slice(0,40)).filter(Boolean),data:{year:Number(row.Year)||undefined}});
  }
  return [...films.values()];
};
export function statementColumns(columns) {
  const find=(...tests)=>columns.find(column=>tests.some(test=>test.test(column)))||'';
  return {
    date:find(/^(transaction |booking |posting )?date$/i,/data.*(mov|oper|lan)/i,/date|data|datum/i),
    title:find(/desc|payee|merchant|narrative|movimento|details/i,/^name$/i,/reference/i),
    amount:find(/^(amount|valor|montante|importe|betrag)/i,/amount|montante/i),
    debit:find(/debit|débito|debito|paid out|withdraw|money out/i),credit:find(/credit|crédito|credito|paid in|deposit|money in/i),
    category:find(/categor/i),currency:find(/currency|moeda|divisa/i),
  };
}
export function fromStatement(rows,map,{account='',currency='',flip=false,order:chosen=''}={}) {
  const seen=dateOrder(rows.map(row=>row[map.date])),order=chosen||seen.order,sure=seen.sure||Boolean(chosen);
  const skipped=[];
  const records=rows.flatMap((row,index)=>{
    const split=map.debit&&map.credit;
    const out=split?readAmount(row[map.debit]):null,into=split?readAmount(row[map.credit]):null;
    const amount=split?(into?Math.abs(into):0)-(out?Math.abs(out):0):(readAmount(row[map.amount])??0)*(flip?-1:1);
    const date=readDate(row[map.date],order);
    const title=String(row[map.title]||'').replace(/\s+/g,' ').trim();
    if(!date||!amount||!title){if(Object.values(row).some(Boolean))skipped.push(index+2);return [];}
    const code=String(row[map.currency]||'').trim().toUpperCase();
    return [{kind:'transaction',title:title.slice(0,300),date,amount:Math.round(amount*100)/100,category:String(row[map.category]||'').slice(0,80),...(currency||/^(EUR|USD|GBP|CAD|AUD|JPY|BRL)$/.test(code)?{currency:currency||code}:{}),data:{account:account||undefined}}];
  });
  return {records,skipped,order,sure};
}

/* ---------- Unstructured text ---------- */
const bullet=/^\s*(?:[-*•◦▪‣–—]|\d{1,2}[.)]|\[[ xX]?\]|☐|☑|✓)\s+/;
const bare=line=>line.replace(/^#+\s*/,'').replace(bullet,'').replace(/^\[[ xX]?\]\s+/,'').replace(/^\*\*(.+?)\*\*:?$/,'$1').trim();
function outline(text) {
  return text.split(/\r?\n/).filter(line=>line.trim()&&!/^[-=_*\s]{3,}$/.test(line)).map(line=>{
    const heading=line.match(/^(#+)\s/);
    const list=bullet.test(line);
    const text=bare(line);
    const looksLikeHeading=!heading&&!list&&text.length<=80&&(/:$/.test(text)||/^(?:19|20)\d{2}\b/.test(text)||/^(?:year|q[1-4]|quarter|ano)\b/i.test(text)||/^[A-ZÀ-Ý0-9 &'’–-]{4,}$/.test(text));
    return {text:text.replace(/:$/,''),list,indent:line.match(/^[ \t]*/)[0].replace(/\t/g,'  ').length,heading:heading?heading[1].length:looksLikeHeading?9:0,done:/^\s*(?:[-*]\s+)?(?:\[[xX]\]|☑|✓)/.test(line)};
  }).filter(row=>row.text);
}
// Turns a written plan into goals and milestones by following its years, headings and lists. Dates are kept only when written down.
export function planFromText(text,{firstYear,title=''}={}) {
  // “Goal:” and “Milestone:” labels say what a line is, so they decide its place and leave the title.
  const rows=outline(text).map(row=>{
    const label=row.text.match(/^(goal|objective|objetivo|milestone|step|marco|etapa)\s*\d*\s*[:–—-]\s*(.+)$/i);
    if(!label)return row;
    return /^(goal|obj)/i.test(label[1])?{...row,text:label[2],heading:row.heading||9,list:false}:{...row,text:label[2],heading:0,list:true};
  });
  const records=[];
  let count=0;
  const add=record=>{const key='p'+count++;records.push({...record,key});return key;};
  const years=rows.some(row=>/\b(?:19|20)\d{2}\b|\byear\s*(?:\d|one|two|three|four|five)\b/i.test(row.text)&&(row.heading||!row.list));
  const lead=rows[0]&&rows[0].heading&&!/\b(?:19|20)\d{2}\b/.test(rows[0].text)&&!/^year\b/i.test(rows[0].text)?rows.shift():null;
  const start=firstYear||Number(text.match(/\b20\d{2}\b/)?.[0])||undefined;
  const root=years?add({kind:'goal',title:(lead?.text||title||'My five-year plan').slice(0,300),goalPeriod:'five-year',year:start,notes:''}):null;
  if(!years&&lead)rows.unshift(lead);
  const words={one:1,two:2,three:3,four:4,five:5};
  let year=start,annual=null,section=null,last=null;
  for(const row of rows){
    const found=row.text.match(/\b(20\d{2}|19\d{2})\b/),numbered=row.text.match(/^year\s*(\d|one|two|three|four|five)\b/i);
    if(years&&(row.heading||!row.list)&&row.text.length<=120&&(found||numbered)){
      year=found?Number(found[1]):start?start+(Number(numbered[1])||words[numbered[1].toLowerCase()])-1:undefined;
      const rest=row.text.replace(/^(?:year\s*\w+|(?:19|20)\d{2})\s*[:–—·-]*\s*(?:\((?:19|20)\d{2}\)\s*[:–—-]*)?\s*/i,'').trim();
      annual=add({kind:'goal',title:(rest||(numbered?row.text:year+' goals')).slice(0,300),goalPeriod:'annual',year,refs:{parent:root}});
      section=null;last=annual;continue;
    }
    const due=readDate(row.text.match(/\b(?:by|before|due|até)\s+(.+?)[.)]?$/i)?.[1]);
    if(row.heading){section=add({kind:'goal',title:row.text.slice(0,300),goalPeriod:annual?'quarterly':'annual',year,...(annual||root?{refs:{parent:annual||root}}:{})});last=section;continue;}
    const parent=section||annual||root;
    if(row.list&&parent){last=parent;add({kind:'milestone',title:row.text.slice(0,300),date:due,done:row.done,refs:{parent}});continue;}
    if(row.list||!parent&&row.text.length<=160){last=add({kind:'goal',title:row.text.slice(0,300),date:due,done:row.done,year});continue;}
    // A plain sentence explains the goal above it.
    const target=records.find(record=>record.key===(last||parent));
    if(target)target.notes=[target.notes,row.text].filter(Boolean).join('\n');
  }
  return records;
}
const quantityPattern=/^([\d.,/½¼¾⅓⅔]+(?:\s*[-–]\s*[\d.,]+)?(?:\s+(?:\d\/\d|[½¼¾⅓⅔]))?)\s*(kg|g|mg|ml|cl|dl|l|tbsp|tsp|cups?|oz|lb|cloves?|slices?|cans?|bunch(?:es)?|pinch(?:es)?|tablespoons?|teaspoons?|colheres?(?:\s+de\s+\w+)?)?\b\.?\s+(?:of\s+)?(.+)$/i;
const fractions={'½':.5,'¼':.25,'¾':.75,'⅓':.333,'⅔':.667};
export function readIngredient(line) {
  const match=bare(line).match(quantityPattern);
  if(!match)return {item:bare(line).slice(0,300)};
  const quantity=match[1].split(/[-–]/)[0].trim().split(/\s+/).reduce((sum,part)=>{
    const [,whole='',sign]=part.match(/^([\d.,]*)([½¼¾⅓⅔])?$/)||[];
    if(part.includes('/')){const [a,b]=part.split('/').map(Number);return sum+(b?a/b:0);}
    return sum+(Number(whole.replace(',','.'))||0)+(fractions[sign]||0);
  },0);
  return {item:match[3].trim().slice(0,300),quantity:Math.round(quantity*1000)/1000||undefined,unit:match[2]||undefined};
}
export function recipeFromText(text) {
  const lines=text.split(/\r?\n/).map(line=>line.trim()).filter(Boolean);
  if(!lines.length)return [];
  const ingredients=[],steps=[],notes=[];
  let part='',servings;
  for(const line of lines.slice(1)){
    const plain=bare(line);
    const amount=plain.match(/^(?:serves|servings|yield|makes|doses)\s*:?\s*(\d+)/i);
    if(amount){servings=Number(amount[1]);continue;}
    if(/^(ingredients|ingredientes)\b/i.test(plain)){part='ingredients';continue;}
    if(/^(method|directions|instructions|preparation|steps|preparação|modo de)/i.test(plain)){part='steps';continue;}
    if(part==='steps')steps.push(plain);
    else if(part==='ingredients'||bullet.test(line)||quantityPattern.test(plain))ingredients.push(readIngredient(line));
    else if(ingredients.length)steps.push(plain);
    else notes.push(plain);
  }
  return [{kind:'recipe',title:bare(lines[0]).slice(0,300),notes:notes.join('\n'),data:{servings,ingredients,steps:steps.join('\n').slice(0,19000)}}];
}
const mealWords={breakfast:'Breakfast','pequeno-almoço':'Breakfast',lunch:'Lunch',almoço:'Lunch',dinner:'Dinner',supper:'Dinner',jantar:'Dinner',snack:'Snack',snacks:'Snack',lanche:'Snack'};
const dayIndex=text=>weekdays.findIndex(day=>new RegExp('^'+day.slice(0,3)+'(?:'+day.slice(3)+')?\\b','i').test(text));
export function mealsFromText(text,monday,addDays) {
  const records=[];let day=0,type='';
  for(const row of outline(text)){
    let rest=row.text;
    const index=dayIndex(rest);
    if(index>=0){day=index;type='';rest=rest.replace(/^\w+\s*[:–—|-]*\s*/,'');}
    for(const part of rest.split(/\s*[|;\t]\s*/).filter(Boolean)){
      const match=part.match(/^([\wç-]+)\s*[:–—-]\s*(.*)$/);
      const named=mealWords[(match?.[1]||part).toLowerCase()];
      if(named)type=named;
      const title=named?match?.[2]:part;
      if(title)records.push({kind:'meal',title:title.slice(0,300),date:addDays(monday,day),state:'Planned',data:{type:type||'Dinner'}});
    }
  }
  return records;
}
export function workoutFromText(text,title='') {
  const days=[];let day,focus;const notes=[];
  for(const row of outline(text)){
    const index=dayIndex(row.text);
    if(index>=0){day=weekdays[index];focus=row.text.replace(/^\w+\s*[:–—-]*\s*/,'').slice(0,100)||undefined;if(!/\d\s*[x×]\s*\d/.test(focus||''))continue;}
    const set=(index>=0?focus:row.text).match(/^(.+?)[\s:–—,-]+(\d{1,2})\s*(?:sets?\s*(?:of)?|[x×])\s*(\d{1,3})(?:\s*(?:reps?)?)(?:\s*(?:@|at|[x×])?\s*([\d.,]+)\s*kg)?/i);
    const timed=row.text.match(/^(.+?)[\s:–—,-]+(\d{1,3})\s*(?:min|minutes)\b/i);
    if(set)days.push({day,focus:index>=0?undefined:focus,exercise:set[1].trim(),sets:Number(set[2]),reps:Number(set[3]),weight:set[4]?Number(set[4].replace(',','.')):undefined});
    else if(timed)days.push({day,focus,exercise:timed[1].trim(),minutes:Number(timed[2])});
    else if(row.list&&day)days.push({day,focus,exercise:row.text.slice(0,300)});
    else notes.push(row.text);
  }
  // Pasted text has no file name, so a line above the exercises names the plan.
  const name=title||(notes.length&&outline(text)[0].text===notes[0]?notes.shift().slice(0,300):'')||'Imported plan';
  return [{kind:'workoutPlan',title:name,notes:notes.join('\n'),data:{days}}];
}
export function itineraryFromText(text,{year}={}) {
  const records=[];let date='',type='Itinerary';
  for(const row of outline(text)){
    const written=readDate(row.text)||(year&&readDate(row.text.match(/^\d{1,2}(?:st|nd|rd|th)?\s+[a-zç]+|^[a-zç]+\s+\d{1,2}/i)?.[0]+' '+year));
    if(/^(packing|pack|bring|mala)/i.test(row.text)&&row.heading){type='Packing';date='';continue;}
    if(/^(reservations?|bookings?|reservas)/i.test(row.text)&&row.heading){type='Reservation';continue;}
    if(/^(restaurants?|food|eat|restaurantes)/i.test(row.text)&&row.heading){type='Restaurant';date='';continue;}
    if(/^(museums?|museus)/i.test(row.text)&&row.heading){type='Museum';date='';continue;}
    if(written&&!row.list&&row.text.length<60){date=written;type='Itinerary';continue;}
    const time=row.text.match(/^(\d{1,2})[:h.](\d{2})\s*(am|pm)?\s*[-–—:]?\s*/i);
    const hour=time?Number(time[1])%(time[3]?12:24)+(/pm/i.test(time[3]||'')?12:0):0;
    records.push({kind:'tripItem',title:(time?row.text.slice(time[0].length):row.text).slice(0,300)||row.text,date:type==='Packing'?'':date,time:time&&Number(time[2])<60?String(hour).padStart(2,'0')+':'+time[2]:'',done:row.done,data:{type}});
  }
  return records;
}
/* The Markdown this journal writes, read back with its dates, notebooks, tags and formatting. */
const pageStart=/# [^\n]+\n\n\d{4}-\d{2}-\d{2}(?: · [^\n]*)?(?:\n|$)/;
const inText=text=>text.replace(/\\([\\`*_[\]])/g,(_,mark)=>'\u0001'+mark.charCodeAt(0)+'\u0002').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;')
  .replace(/&lt;(\/?)u&gt;/g,'<$1u>').replace(/\[([^\]\n]+)\]\(((?:https?:\/\/|mailto:)[^)\s]+)\)/g,(_,words,href)=>`<a href="${href.replace(/"/g,'%22')}">${words}</a>`)
  .replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/~~(.+?)~~/g,'<s>$1</s>').replace(/\*(.+?)\*/g,'<i>$1</i>').replace(/\u0001(\d+)\u0002/g,(_,code)=>String.fromCharCode(code));
export function htmlFromMarkdown(text) {
  const out=[],lists=[];
  const shut=(to=0)=>{while(lists.length>to)out.push('</li></'+lists.pop()+'>');};
  for(const line of text.split(/\r?\n/)){
    const item=line.match(/^(\s*)(?:([-*])|(\d+)\.)\s+(?:\[([ xX])\]\s+)?(.*)$/);
    if(item&&!/^\s*-{3,}\s*$/.test(line)){
      const depth=Math.min(6,Math.floor(item[1].length/2)+1),tag=item[3]?'ol':'ul',done=item[4]?.trim()?' data-done="1"':'';
      if(lists.length>=depth){shut(depth);if(lists[depth-1]===tag)out.push('</li>');else shut(depth-1);}
      while(lists.length<depth){out.push('<'+tag+(item[4]!==undefined?' data-list="check"':'')+'>');lists.push(tag);if(lists.length<depth)out.push('<li>');}
      out.push('<li'+done+'>'+inText(item[5]));continue;
    }
    if(!line.trim()){shut();continue;}
    shut();
    const heading=line.match(/^(#{1,3})\s+(.*)$/),quote=line.match(/^>\s?(.*)$/);
    if(heading)out.push(heading[1].length===3?'<h3>'+inText(heading[2])+'</h3>':'<h2>'+inText(heading[2])+'</h2>');
    else if(quote)out.push('<blockquote>'+inText(quote[1])+'</blockquote>');
    else if(/^-{3,}$/.test(line.trim()))out.push('<hr>');
    else out.push('<p>'+inText(line)+'</p>');
  }
  shut();return out.join('');
}
const plainFrom=html=>html.replace(/<\/(p|h2|h3|blockquote|li)>|<hr>/g,'\n').replace(/<[^>]+>/g,'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/\n{3,}/g,'\n\n').trim();
function pagesFromMarkdown(text) {
  return text.replace(/\r\n/g,'\n').split(new RegExp('\\n---\\n+(?='+pageStart.source+')')).flatMap(part=>{
    const found=part.trim().match(/^# ([^\n]+)\n\n(\d{4}-\d{2}-\d{2})([^\n]*)\n*([\s\S]*)$/);
    if(!found)return [];
    const facts=found[3].split(' · ').map(item=>item.trim()).filter(Boolean),tags=facts.find(item=>/^#\S/.test(item)),notebook=facts.find(item=>item.startsWith('Notebook: ')),format=facts.find(item=>journalFormats.includes(item));
    const html=htmlFromMarkdown(found[4].replace(/\n*\(This page also has [^\n]*full backup\.\)\s*$/,'').trim());
    return [{kind:'journal',title:found[1].trim().slice(0,300),date:found[2],notes:plainFrom(html).slice(0,30000),...(tags?{tags:tags.split(/\s+/).map(tag=>tag.replace(/^#/,'')).filter(Boolean).slice(0,30)}:{}),data:{html,...(format?{format}:{}),...(notebook?{notebook:notebook.slice(10).slice(0,60)}:{})}}];
  });
}
export function journalFromText(text,fallback) {
  if(new RegExp('^'+pageStart.source).test(text.replace(/\r\n/g,'\n').trimStart()))return pagesFromMarkdown(text);
  const records=[];
  for(const line of text.split(/\r?\n/)){
    const date=line.length<60?readDate(bare(line).replace(/^(?:mon|tues?|wed(?:nes)?|thur?s?|fri|sat(?:ur)?|sun)(?:day)?,?\s+/i,'')):'';
    if(date)records.push({kind:'journal',title:'Entry from '+date,date,notes:''});
    else if(records.length)records.at(-1).notes+=line+'\n';
    else if(line.trim())records.push({kind:'journal',title:bare(line).slice(0,100),date:fallback,notes:line+'\n'});
  }
  return records.map(row=>({...row,notes:row.notes.trim().slice(0,30000)})).filter(row=>row.notes||row.title);
}
const datePhrase=/(?:\b(by|before|due|on|até|em)\s+)?(?:\b(?:mon|tues?|wed(?:nes)?|thur?s?|fri|sat(?:ur)?|sun)(?:day)?,?\s+)?(\d{4}-\d{1,2}-\d{1,2}|\d{1,2}[/.]\d{1,2}[/.]\d{2,4}|\d{1,2}(?:st|nd|rd|th)?\s+(?:de\s+)?[a-zç]{3,9}\.?,?\s+(?:de\s+)?\d{4}|[a-z]{3,9}\.?\s+\d{1,2}(?:st|nd|rd|th)?,?\s+\d{4})(?:,?\s+(?:at\s+)?(\d{1,2}):(\d{2}))?/i;
// Tasks keep a full written date as their day, or as their deadline after a word like “by”. Partial dates stay in the title.
export function tasksFromText(text) {
  return linesAs(text,'task').map(row=>{
    const found=row.title.match(datePhrase),date=readDate(found?.[2]);
    if(!date)return row;
    const title=row.title.replace(found[0],' ').replace(/\s{2,}/g,' ').replace(/^[\s,:;–—-]+|[\s,:;(–—-]+$/g,'').trim();
    const deadline=/^(by|before|due|até)$/i.test(found[1]||'');
    const time=found[3]&&Number(found[3])<24&&Number(found[4])<60?found[3].padStart(2,'0')+':'+found[4]:'';
    return {...row,title:title||row.title,...(deadline?{data:{due:date}}:{date,...(time?{time}:{})})};
  });
}
export function linesAs(text,kind,extra={}) {
  return outline(text).filter(row=>!row.heading||row.list).map(row=>({kind,title:row.text.slice(0,300),done:row.done,...(kind==='task'?{state:row.done?'done':'planned'}:{}),...extra}));
}
export function flashcardsFromText(text,deck) {
  return text.split(/\r?\n/).flatMap(line=>{
    const [front,...rest]=line.split(/\t|\s+[–—=|]\s+|\s+-\s+|;/);
    return front?.trim()&&rest.join(' ').trim()?[{kind:'flashcard',title:front.trim().slice(0,300),data:{deck,answer:rest.join(' ').trim().slice(0,2000)}}]:[];
  });
}
export function courseFromText(text,title) {
  const rows=outline(text);
  const units=rows.filter(row=>row.list||row.heading||/^(?:week|unit|module|chapter|lesson|semana|unidade)\b/i.test(row.text));
  return [{kind:'course',title:title||rows[0]?.text.slice(0,300)||'Imported course',state:'Planned',notes:rows.filter(row=>!units.includes(row)).map(row=>row.text).join('\n').slice(0,20000),data:{units:units.map(row=>({title:row.text.slice(0,300)})).slice(0,400)}}];
}
export function linksFromText(text) {
  const seen=new Set();
  return text.split(/\r?\n/).flatMap(line=>[...line.matchAll(/https?:\/\/[^\s<>"]+/g)].map(([found],_,all)=>{
    const url=found.replace(/[)\].,;!?]+$/,'');
    const words=all.length===1?line.replace(found,'').replace(/^[\s*•\-–—[(]+|[\s\])(:–—\-|]+$/g,'').trim():'';
    return {kind:'bookmark',title:(words||url.replace(/^https?:\/\/(www\.)?/,'').replace(/\/$/,'')).slice(0,300),url};
  })).filter(row=>URL.canParse(row.url)&&!seen.has(row.url)&&seen.add(row.url));
}
export function bookmarksFromHtml(text) {
  const decode=value=>value.replace(/<[^>]*>/g,'').replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;/g,"'").trim();
  const folders=[];const records=[];let pending='';
  for(const [,heading,href,label,close] of text.matchAll(/<H3[^>]*>([\s\S]*?)<\/H3>|<A[^>]*HREF="([^"]+)"[^>]*>([\s\S]*?)<\/A>|(<\/DL>|<DL>)/gi)){
    if(heading!==undefined)pending=decode(heading);
    else if(close){if(/^<DL/i.test(close)){folders.push(pending);pending='';}else folders.pop();}
    else if(/^https?:/i.test(href))records.push({kind:'bookmark',title:(decode(label)||href).slice(0,300),url:decode(href),data:{folder:folders.filter(Boolean).at(-1)?.slice(0,200)}});
  }
  return records;
}
export const readCsv=text=>{
  const parsed=Papa.parse(text.replace(/^\ufeff/,''),{header:false,skipEmptyLines:'greedy'});
  if(parsed.errors.some(error=>error.type!=='Delimiter'))throw new Error('Check the CSV rows. '+parsed.errors[0].message);
  return parsed.data.map(row=>row.map(cell=>String(cell).trim()));
};
// Reads any supported file into either a table or plain text.
export async function openDocument(file) {
  const name=file.name.toLowerCase();
  if(/\.(xlsx|xlsm)$/.test(name))return {sheets:readWorkbook(await file.arrayBuffer())};
  if(name.endsWith('.docx'))return {text:readWord(await file.arrayBuffer())};
  if(name.endsWith('.pdf'))return {text:await readPdf(await file.arrayBuffer())};
  if(/\.(png|jpe?g|webp|gif|hei[cf]|mp[34]|m4a|mov|webm|wav|ogg|zip|xls|doc|pages|numbers)$/.test(name))throw new Error(/\.(xls|doc|pages|numbers)$/.test(name)?'Save this file as .xlsx, .docx, PDF or CSV to read its contents, or keep it as an attachment.':'This kind of file is kept as an attachment. Choose “Keep files” above.');
  const text=await file.text();
  if(text.includes('\u0000'))throw new Error('This file does not contain readable text. You can keep it as an attachment.');
  if(name.endsWith('.csv')||name.endsWith('.tsv'))return {sheets:[{name:file.name,rows:readCsv(text)}]};
  if(/^\s*<!DOCTYPE NETSCAPE-Bookmark/i.test(text))return {bookmarks:bookmarksFromHtml(text)};
  return {text};
}
