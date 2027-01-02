import { dateKey,fullDate,localDate,shortDate } from './model.js';
import { hasInk } from './strokes.js';

/* What a journal page is, without how it looks: its day, its name, the words that haven't been sent yet, and its copies. */
const same=(a,b)=>JSON.stringify(a??null)===JSON.stringify(b??null);
// A page without a date belongs to the day it was written, where its writer was.
export const dayOf=(entry,zone)=>entry.date||(entry.created?dateKey(new Date(entry.created),zone):'');
export const dayTitle=day=>fullDate(localDate(day),undefined,{weekday:'long',day:'numeric',month:'long'});
// A page named after its day was never given a title, so the line for one stays empty.
export const ownTitle=entry=>entry?.title&&entry.title!==dayTitle(entry.date||dateKey(new Date(entry.created||Date.now())))?entry.title:'';
export const byNewest=zone=>(a,b)=>dayOf(b,zone).localeCompare(dayOf(a,zone))||(b.created||'').localeCompare(a.created||'');
export const shapeOf=(entry,start,today)=>({title:ownTitle(entry)||start?.title||'',date:entry?entry.date||'':start?.date||today,notes:entry?.notes||start?.notes||'',tags:entry?.tags||[],assets:entry?.assets||start?.assets||[],links:entry?.links||start?.links||[],favorite:Boolean(entry?.favorite),pinned:Boolean(entry?.pinned),trip:entry?.trip||start?.trip||'',project:entry?.project||start?.project||'',parent:entry?.parent||start?.parent||'',data:{...start?.data,...entry?.data}});
export const worth=page=>Boolean(page.notes.trim()||page.title.trim()||page.assets.length||page.data.stickers?.length||hasInk(page.data.ink));
/* Two versions of the same page. Whatever only one side changed is kept from that side. `clash` means both wrote on the same part. */
export function mergePages(before,mine,theirs) {
  const merged={...mine,data:{...mine.data}};let clash=false;
  const weigh=(old,here,there,put)=>{if(same(here,there)||same(there,old))return;if(same(here,old))put(there);else clash=true;};
  for(const key of Object.keys({...before,...mine,...theirs}))if(key!=='data')weigh(before[key],mine[key],theirs[key],value=>{merged[key]=value;});
  // The words and how they are formatted are one thing.
  for(const key of Object.keys({...before.data,...mine.data,...theirs.data}))if(key!=='html')weigh(before.data[key],mine.data[key],theirs.data[key],value=>{merged.data[key]=value;});
  if(same(mine.notes,before.notes)&&same(mine.data.html,before.data.html))merged.data.html=theirs.data.html;
  else if(!same(theirs.data.html,before.data.html)&&!same(theirs.data.html,mine.data.html))clash=true;
  return {page:merged,clash};
}

/* ---------- Words that are still on this device ---------- */
/* Every page that is being written is kept here as well until the workspace has it, so a closed tab or a lost connection
   loses nothing. They go when the page is saved, and when someone signs out. */
const front=(scope,folder='page')=>'everforward-draft:'+scope+':'+folder+':';
export const slotOf=(scope,id,folder)=>front(scope,folder)+id;
export const readDraft=slot=>{try{return JSON.parse(localStorage.getItem(slot));}catch{return null;}};
const ended=new Set();
export const keepDraft=(slot,value)=>{if([...ended].some(scope=>slot.startsWith('everforward-draft:'+scope+':')))return false;try{localStorage.setItem(slot,JSON.stringify(value));return true;}catch{return false;}};
export const dropDraft=slot=>{try{localStorage.removeItem(slot);}catch{/* Storage may be turned off. */}};
export function draftsIn(scope) {
  try{return Object.keys(localStorage).filter(key=>key.startsWith(front(scope))).map(slot=>({slot,id:slot.slice(front(scope).length),...readDraft(slot)})).filter(item=>item.draft);}catch{return [];}
}
export const allowDrafts=scope=>ended.delete(scope);
export function clearDrafts(scope) {
  // A page that closes while someone signs out has nothing left to keep here.
  ended.add(scope);
  for(const store of [()=>localStorage,()=>sessionStorage])try{for(const key of Object.keys(store()))if(key.startsWith('everforward-draft:'+scope+':'))store().removeItem(key);}catch{/* Storage may be turned off. */}
}
// One window holds a page at a time, so two of them never send the same new page twice.
const busy=new Set();
export async function alone(slot,act) {
  if(busy.has(slot))return undefined;
  busy.add(slot);
  try{return await(globalThis.navigator?.locks?navigator.locks.request('everforward-page:'+slot,{ifAvailable:true},lock=>lock?act():undefined):act());}
  finally{busy.delete(slot);}
}
// Sends pages that were left behind by a closed window or a lost connection. Stops at the first one that doesn't get through.
export async function sendWaiting({scope,records,save,today,except}) {
  let sent=0;
  for(const {slot,id,version,draft,at} of draftsIn(scope)){
    if(slot===except||!worth(draft)||!globalThis.navigator?.locks&&Date.now()-at<60000)continue;
    const entry=records.find(item=>item.id===id);
    // One that was changed somewhere else in the meantime waits until it is opened, and then its writer chooses.
    if(!id.startsWith('new-')&&entry?.version!==version)continue;
    const done=await alone(slot,async()=>{
      if(!readDraft(slot))return true;
      try{await save({...entry,kind:'journal',...draft,title:draft.title.trim()||dayTitle(draft.date||today)},'throw',true);dropDraft(slot);sent++;return true;}catch{return false;}
    });
    if(done===false)break;
  }
  return sent;
}

/* ---------- Copies to take away ---------- */
function marked(node,depth=0) {
  if(node.nodeType===3)return node.data.replace(/\s+/g,' ').replace(/([\\`*_[\]])/g,'\\$1');
  if(node.nodeType!==1)return '';
  const inner=()=>[...node.childNodes].map(child=>marked(child,depth)).join(''),around=mark=>{const text=inner(),words=text.trim();return words?text.replace(words,()=>mark+words+mark):text;};
  switch(node.tagName) {
    case 'B':case 'STRONG':return around('**');
    case 'I':case 'EM':return around('*');
    case 'S':case 'STRIKE':return around('~~');
    case 'U':return '<u>'+inner()+'</u>';
    case 'A':return '['+inner()+']('+node.getAttribute('href')+')';
    case 'BR':return '\n';
    case 'HR':return '\n---\n\n';
    case 'IMG':return '*(a picture)*';
    case 'H2':return '## '+inner().trim()+'\n\n';
    case 'H3':return '### '+inner().trim()+'\n\n';
    case 'BLOCKQUOTE':return inner().trim().split('\n').map(line=>'> '+line).join('\n')+'\n\n';
    case 'UL':case 'OL':return (depth?'\n':'')+[...node.children].map((item,index)=>'  '.repeat(depth)+(node.tagName==='OL'?index+1+'. ':node.dataset.list==='check'?(item.dataset.done?'- [x] ':'- [ ] '):'- ')+[...item.childNodes].map(child=>marked(child,depth+1)).join('').trim()).join('\n')+(depth?'':'\n\n');
    case 'P':case 'DIV':{const text=inner();return text.trim()?text.trim()+'\n\n':'';}
    default:return inner();
  }
}
// The words of a page with their formatting, as Markdown. Needs a browser to read the page.
export function pageToMarkdown(entry,zone) {
  const html=entry.data?.html,body=html?marked(new DOMParser().parseFromString(html,'text/html').body).replace(/\n{3,}/g,'\n\n').trim():entry.notes||'';
  const captions=(entry.data?.media||[]).filter(row=>row.caption||row.date).map(row=>'- '+[row.look,row.caption,row.date&&shortDate(row.date)].filter(Boolean).join(' · ')),kept=[];
  if(captions.length)kept.push('Kept with this page:\n\n'+captions.join('\n'));
  const left=[entry.assets?.length&&'photos or files',hasInk(entry.data?.ink)&&'handwriting'].filter(Boolean);
  if(left.length)kept.push('(This page also has '+left.join(' and ')+', which is in the full backup.)');
  const facts=[dayOf(entry,zone),entry.data?.format,entry.data?.notebook&&'Notebook: '+entry.data.notebook,entry.tags?.length&&entry.tags.map(tag=>'#'+tag.replace(/\s+/g,'-')).join(' ')].filter(Boolean);
  return '# '+(entry.title||dayTitle(dayOf(entry,zone)))+'\n\n'+facts.join(' · ')+'\n\n'+[body,...kept].filter(Boolean).join('\n\n')+'\n';
}
/* ---------- Moods ---------- */
/* Moods are the check-ins of the wellness folder and nothing else. A day with several shows their average, rounded, and each
   one can still be opened. A day without one has no mood, which is not the same as a low one. */
export function moodsByDay(records) {
  const days=new Map();
  for(const entry of records)if(entry.kind==='checkin'&&entry.date&&entry.rating)days.set(entry.date,[...days.get(entry.date)||[],entry]);
  for(const list of days.values())list.sort((a,b)=>(a.created||'').localeCompare(b.created||''));
  return days;
}
export const meanMood=list=>list?.length?Math.round(list.reduce((sum,entry)=>sum+entry.rating,0)/list.length):0;
