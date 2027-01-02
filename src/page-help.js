import { permitted } from './engine.js';
import { hasInk } from './strokes.js';

/* What the companion can do with a page. Everything here is a few plain rules that run on this device: it finds sentences,
   counts words and asks questions. It never writes in someone's place, and it never says what a feeling means. */
export const prompts=['What did today smell, sound or taste like?','Who did you think about today?','What are you putting off, and what is it protecting?','Describe the room you’re in as if you’ll forget it.','What would make tomorrow a little easier?','What did you laugh at?','What do you want more of this season?','Write about something you own and why you keep it.','What did you change your mind about?','What was the best ordinary moment of the week?','If a friend lived your day, what would you tell them?','What are you proud of that nobody has noticed?','What did you hear today that you would like to remember?','Which place feels like yours at the moment?','What would you say to the person you were a year ago?','What are you learning slowly?'];
export const helps={prompt:'Give me a prompt',today:'Reflect on today',organize:'Organize my thoughts',patterns:'Look for patterns',appreciate:'One thing to appreciate',step:'Turn this into a next step'};
// What each kind of help may ask to look at. Nothing is looked at until it is ticked.
export const lookingAt={planner:['Today in my planner',['task','event','habit','habitLog','workout','meal']],wellness:['My mood check-ins',['checkin']],memories:['My memories and evidence',['memory','evidence','trip']],library:['Books, films and music',['book','movie','series','album','concert']],journal:['My other journal pages',['journal']]};
export const asks={prompt:[],today:['planner','wellness','library'],organize:[],patterns:['journal','wellness'],appreciate:['memories','journal','library'],step:[]};
export const readsPage={organize:true,patterns:false,step:true};
const sentences=text=>String(text||'').split(/\n+|(?<=[.!?…])\s+/).map(line=>line.replace(/^[-*•\d.)\s]+/,'').trim()).filter(line=>line.length>2);
const doing=/\b(?:i\s+)?(?:need to|have to|should|must|want to|would like to|going to|gotta|have got to|’d like to|'d like to|plan to|remember to|don[’']t forget to)\s+(.+)/i;
const feelings=/\b(?:i(?:’m|'m| am| feel| felt| was| am feeling)?\s+(?:so |very |a bit |a little |really |quite )?)(happy|sad|tired|calm|anxious|worried|excited|proud|lonely|grateful|angry|hopeful|scared|afraid|restless|overwhelmed|content|nervous|relieved|hurt|stressed|lost|loved|bored|peaceful)\b/i;
const tidy=text=>{const line=text.replace(/[.!?…,;\s]+$/,'').trim();return line?line[0].toUpperCase()+line.slice(1):'';};
// The same sentences, sorted into a few piles. Not one word is changed.
export function organize(text) {
  const piles={feeling:[],doing:[],asking:[],rest:[]};
  for(const line of sentences(text))piles[/\?$/.test(line)?'asking':doing.test(line)?'doing':feelings.test(line)?'feeling':'rest'].push(line);
  return [['What you say you feel',piles.feeling],['What you say you want to do',piles.doing],['What you’re asking yourself',piles.asking],['Everything else',piles.rest]].filter(([,lines])=>lines.length);
}
export const stepsIn=text=>[...new Set(sentences(text).filter(line=>!/\?$/.test(line)).map(line=>tidy(line.match(doing)?.[1]||'')).filter(step=>step.length>2&&step.length<160))].slice(0,6);
// Records the person has ticked, without private ones and without notebooks that are kept away.
export function shown(records,ticked,profile,except) {
  const wanted=new Set(ticked.flatMap(id=>lookingAt[id]?.[1]||[])),closed=profile?.companion?.closedNotebooks||[];
  return permitted(records,['goals','tasks','routines','schedule','library','memories','journal','wellness'],closed).filter(entry=>wanted.has(entry.kind)&&entry.id!==except&&!entry.data?.archived);
}
export function aboutToday(records,today) {
  const on=records.filter(entry=>entry.date===today),found=[];
  for(const entry of on.filter(item=>item.kind==='task'&&item.done).slice(0,2))found.push('You finished “'+entry.title+'”. What was that like?');
  for(const entry of on.filter(item=>item.kind==='event').slice(0,2))found.push('“'+entry.title+'” was in your calendar. What do you want to remember from it?');
  if(on.some(entry=>entry.kind==='workout'&&entry.done))found.push('You moved today. How does your body feel now?');
  const mood=on.filter(entry=>entry.kind==='checkin').at(-1);
  if(mood)found.push('You checked in today. What was happening around then?');
  for(const entry of records.filter(item=>['book','movie','series','album','concert'].includes(item.kind)&&item.date===today).slice(0,1))found.push('What stayed with you from “'+entry.title+'”?');
  return [...found,'What would you like to keep from today?','Is there something you’d rather leave here, on the page?'].slice(0,5);
}
const small=new Set('about above after again all also always and any are because been before being below between both but came can come could day days did didn does doing don down during each even ever every few for from further get getting going got had has have having her here hers herself him himself his how into isn its itself just know like little lot made make many maybe more most much myself need new not nothing now off once only other our out over own people really same she should some something still such than that the their them then there these they thing things think this those through time today tomorrow too under until upon very want was way went were what when where which while who whom why will with without won would yesterday you your yours feel felt feeling good bad well back around one two three first last next'.split(' '));
/* Counts, and nothing more: words that come back, tags, and how often someone wrote. What they mean is for the writer to say. */
export function patterns(records) {
  const pages=records.filter(entry=>entry.kind==='journal');
  if(pages.length<3)return {pages:pages.length,lines:[]};
  const words=new Map(),tags=new Map(),note=(map,key)=>map.set(key,(map.get(key)||0)+1);
  for(const entry of pages){
    for(const word of new Set(String(entry.notes||'').toLowerCase().match(/[\p{L}’']{4,}/gu)||[]))if(!small.has(word.replace(/[’'].*$/,'')))note(words,word);
    for(const tag of new Set([...(entry.tags||[]),...(entry.data?.emotions||[])]))note(tags,tag);
  }
  const top=(map,least)=>[...map].filter(([,count])=>count>=least).sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0]));
  const lines=top(words,3).slice(0,5).map(([word,count])=>'“'+word+'” is on '+count+' of '+pages.length+' pages.');
  for(const [tag,count] of top(tags,2).slice(0,3))lines.push('You tagged '+count+' pages with “'+tag+'”.');
  const checks=records.filter(entry=>entry.kind==='checkin'&&entry.rating),written=new Set(pages.map(entry=>entry.date)),mean=list=>list.reduce((sum,entry)=>sum+entry.rating,0)/list.length,on=checks.filter(entry=>written.has(entry.date)),off=checks.filter(entry=>!written.has(entry.date));
  if(on.length>=5&&off.length>=5)lines.push('Your check-ins average '+mean(on).toFixed(1)+' of 5 on days you wrote ('+on.length+') and '+mean(off).toFixed(1)+' on days you didn’t ('+off.length+'). One doesn’t have to cause the other.');
  return {pages:pages.length,lines};
}
export function toAppreciate(records,turn=0) {
  const good=records.filter(entry=>['evidence','memory'].includes(entry.kind)||entry.favorite).sort((a,b)=>(b.date||b.created||'').localeCompare(a.date||a.created||''));
  return good.length?good[turn%good.length]:null;
}
export const canRead=(page,profile)=>!page.data?.private&&!(profile?.companion?.closedNotebooks||[]).includes(page.data?.notebook);
export const handOnly=page=>!page.notes.trim()&&hasInk(page.data?.ink);
