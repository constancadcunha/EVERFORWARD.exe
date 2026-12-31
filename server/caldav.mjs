import { createCipheriv,createDecipheriv,randomBytes,randomUUID } from 'node:crypto';
import { existsSync,readFileSync,writeFileSync } from 'node:fs';
import { XMLParser } from 'fast-xml-parser';
import { z } from 'zod';
import { addDays,dateKey } from '../src/dates.js';
import { eventFields,readEvent,syncFields,timing,writeEvent } from '../src/calendar-sync.js';
import { sendRequest } from './net.mjs';

// Two-way sync with one calendar over CalDAV, the open standard behind iCloud, Fastmail, Nextcloud and others.
// Nothing is overwritten without asking: when both sides changed the same detail, or one side removed an event, it waits for a decision.
const parser=new XMLParser({ignoreAttributes:false,attributeNamePrefix:'@',removeNSPrefix:true,processEntities:false,parseTagValue:false,trimValues:false,maxNestedTags:40});
const list=value=>Array.isArray(value)?value:value===undefined||value===''?[]:[value];
const named={amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"};
const decode=value=>{
  const text=typeof value==='object'?value?.['#text']??value?.['#cdata']:value;
  return String(text??'').replace(/&(#x[0-9a-f]+|#\d+|amp|lt|gt|quot|apos);/gi,(_,code)=>code[0]!=='#'?named[code.toLowerCase()]:String.fromCodePoint(Math.min(0x10ffff,/^#x/i.test(code)?parseInt(code.slice(2),16):Number(code.slice(1)))));
};
const encode=text=>text.replace(/[&<>]/g,letter=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[letter]);
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
const differing=(a,b)=>syncFields.filter(field=>field in a&&field in b&&a[field]!==b[field]);
const space='xmlns:D="DAV:" xmlns:C="urn:ietf:params:xml:ns:caldav"';
const refusal='The calendar didn’t accept this name and password. iCloud and Fastmail need an app password, made in your account settings there.';

// Speaks to one calendar server. The password only goes to that server or to its own subdomains, and only over HTTPS.
function client({url,username,password},problem) {
  const home=new URL(url).hostname,family=home.split('.').slice(1).join('.');
  const trusted=host=>host===home||family.includes('.')&&host.endsWith('.'+family);
  async function call(method,address,{body,headers={},depth,hops=4}={}) {
    const target=new URL(address,url);
    if(!trusted(target.hostname))throw problem(424,'This calendar points to another website, so your password wasn’t sent.');
    let answer;
    try{answer=await sendRequest(target.href,{method,body,headers:{Authorization:'Basic '+Buffer.from(username+':'+password).toString('base64'),...(depth===undefined?{}:{Depth:String(depth)}),...(body&&!headers['Content-Type']?{'Content-Type':'application/xml; charset=utf-8'}:{}),...headers}});}
    catch{throw problem(424,'The calendar server could not be reached.');}
    if([301,302,307,308].includes(answer.status)&&answer.headers.location&&hops)return call(method,new URL(answer.headers.location,target).href,{body,headers,depth,hops:hops-1});
    if(answer.status===401||answer.status===403&&method==='PROPFIND')throw Object.assign(problem(424,refusal),{refused:true});
    return {...answer,url:target.href};
  }
  async function ask(method,address,body,depth) {
    const answer=await call(method,address,{body:'<?xml version="1.0" encoding="utf-8"?>'+body,depth});
    if(answer.status!==207||/<!DOCTYPE/i.test(answer.text.slice(0,2000)))throw Object.assign(problem(424,'This address does not answer like a calendar server.'),{status2:answer.status});
    return list(parser.parse(answer.text).multistatus?.response).map(item=>({
      href:new URL(decode(item.href).trim(),answer.url).href,
      gone:/ 404/.test(decode(item.status)),
      props:Object.assign({},...list(item.propstat).filter(part=>/ 200/.test(decode(part.status))).map(part=>part.prop)),
    }));
  }
  return {call,ask};
}
async function findCalendars(link,problem) {
  const {ask}=client(link,problem);
  const wanted=`<D:propfind ${space}><D:prop><D:current-user-principal/><C:calendar-home-set/></D:prop></D:propfind>`;
  let first;
  for(const address of [link.url,new URL('/.well-known/caldav',link.url).href,new URL('/',link.url).href]){
    try{first=(await ask('PROPFIND',address,wanted,0))[0];}catch(error){if(error.refused)throw error;continue;}
    if(first?.props['current-user-principal']?.href||first?.props['calendar-home-set']?.href)break;
  }
  const principal=decode(first?.props['current-user-principal']?.href).trim();
  let home=decode(first?.props['calendar-home-set']?.href).trim();
  if(!home&&principal)home=decode((await ask('PROPFIND',new URL(principal,first.href).href,wanted,0))[0]?.props['calendar-home-set']?.href).trim();
  if(!home)throw problem(424,'No calendars were found at this address.');
  const found=await ask('PROPFIND',new URL(home,first.href).href,`<D:propfind ${space}><D:prop><D:resourcetype/><D:displayname/><C:supported-calendar-component-set/><D:current-user-privilege-set/></D:prop></D:propfind>`,1);
  return found.filter(({props})=>{
    const types=list(props['supported-calendar-component-set']?.comp).map(item=>item['@name']);
    const rights=list(props['current-user-privilege-set']?.privilege).flatMap(item=>Object.keys(item||{}));
    return props.resourcetype&&typeof props.resourcetype==='object'&&'calendar' in props.resourcetype&&(!types.length||types.includes('VEVENT'))&&(!rights.length||rights.some(right=>['all','write','write-content','bind'].includes(right)));
  }).map(({href,props})=>({url:href,name:decode(props.displayname).trim().slice(0,120)||'Calendar'}));
}

export function calendarSync({database,query,transaction,problem,profile,records,readRecord,saveRecord,removeRecord}) {
  // The key stays beside the database in its own file, so a copy of the database alone can't open the password.
  const keyFile=database+'.key';
  let secret;
  const key=()=>{
    if(!secret){
      if(!existsSync(keyFile))writeFileSync(keyFile,randomBytes(32).toString('hex'),{mode:0o600,flag:'wx'});
      secret=Buffer.from(readFileSync(keyFile,'utf8').trim(),'hex');
    }
    return secret;
  };
  const seal=(owner,text)=>{const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key(),iv).setAAD(Buffer.from(owner));const body=Buffer.concat([cipher.update(text,'utf8'),cipher.final()]);return [iv,cipher.getAuthTag(),body].map(part=>part.toString('base64')).join('.');};
  const unseal=(owner,text)=>{
    const [iv,tag,body]=text.split('.').map(part=>Buffer.from(part,'base64'));
    try{const open=createDecipheriv('aes-256-gcm',key(),iv).setAAD(Buffer.from(owner)).setAuthTag(tag);return Buffer.concat([open.update(body),open.final()]).toString('utf8');}
    catch{throw Object.assign(problem(424,'The saved password can’t be opened on this server. Disconnect the calendar, then connect it again.'),{refused:true});}
  };
  const linkOf=owner=>query('SELECT * FROM calendar_accounts WHERE owner=?').get(owner);
  const items=owner=>query('SELECT * FROM calendar_items WHERE owner=?').all(owner);
  const put=(owner,item)=>query('INSERT INTO calendar_items (owner,href,etag,record_id,base,state,remote) VALUES (?,?,?,?,?,?,?) ON CONFLICT(owner,href) DO UPDATE SET etag=excluded.etag,record_id=excluded.record_id,base=excluded.base,state=excluded.state,remote=excluded.remote').run(owner,item.href,item.etag||'',item.record_id||'',item.base||'',item.state||'',item.remote||'');
  const drop=(owner,href)=>query('DELETE FROM calendar_items WHERE owner=? AND href=?').run(owner,href);
  const current=(owner,since,entry)=>entry.date>=since||Boolean(entry.recurrence)&&(!entry.recurrenceEnd||entry.recurrenceEnd>=since);
  const live=(owner,link)=>linkOf(owner)?.created===link.created;
  const keepHere=(owner,fields,record)=>saveRecord(owner,{...(record||{kind:'event'}),...Object.fromEntries(['title','date','time','duration','recurrence','recurrenceEnd','notes'].filter(name=>name in fields).map(name=>[name,fields[name]])),data:{...record?.data,place:fields.place}});

  async function work(owner,{allowRemovals=false}={}) {
    const link=linkOf(owner);
    if(!link)throw problem(404,'No calendar is connected.');
    const zone=profile(owner).timeZone||'UTC',notes=Boolean(link.notes),server=client({...link,password:unseal(owner,link.secret)},problem);
    const count={received:0,sent:0};
    const listed=new Map((await server.ask('REPORT',link.calendar,`<C:calendar-query ${space}><D:prop><D:getetag/></D:prop><C:filter><C:comp-filter name="VCALENDAR"><C:comp-filter name="VEVENT"/></C:comp-filter></C:filter></C:calendar-query>`,1)).filter(item=>item.props.getetag!==undefined).map(item=>[item.href,decode(item.props.getetag)]));
    const known=new Map(items(owner).map(item=>[item.href,item]));
    // Only events that are new or changed over there are downloaded.
    const wanted=[...listed].filter(([href,etag])=>!known.has(href)||known.get(href).etag!==etag).map(([href])=>href).slice(0,5000);
    const texts=new Map();
    for(let at=0;at<wanted.length;at+=50){
      const part=wanted.slice(at,at+50).map(href=>'<D:href>'+encode(new URL(href).pathname)+'</D:href>').join('');
      for(const item of await server.ask('REPORT',link.calendar,`<C:calendar-multiget ${space}><D:prop><D:getetag/><C:calendar-data/></D:prop>${part}</C:calendar-multiget>`,1))if(item.props['calendar-data']!==undefined)texts.set(item.href,{text:decode(item.props['calendar-data']),etag:decode(item.props.getetag)});
    }
    if(!live(owner,link))return count;
    transaction(()=>{
      const mine=new Map(records(owner).filter(entry=>entry.kind==='event').map(entry=>[entry.id,entry]));
      const linked=new Set(items(owner).map(item=>item.record_id).filter(Boolean));
      const alike=new Map([...mine.values()].filter(entry=>!linked.has(entry.id)).map(entry=>[JSON.stringify([entry.title.toLowerCase(),entry.date,entry.time]),entry]));
      for(const [href,{text,etag}] of texts){
        const item=known.get(href),record=item?.record_id&&mine.get(item.record_id);
        let fields;
        try{fields=readEvent(text,zone,notes);}
        catch{put(owner,{...item,href,etag,state:'left',remote:''});continue;}
        if(item?.record_id&&!record)continue; // Deleted here. The step below decides.
        if(!record){
          if(!current(owner,link.since,fields)){put(owner,{href,etag,state:'old'});continue;}
          const twin=alike.get(JSON.stringify([fields.title.toLowerCase(),fields.date,fields.time]));
          if(twin){alike.delete(JSON.stringify([fields.title.toLowerCase(),fields.date,fields.time]));put(owner,{href,etag,record_id:twin.id,base:JSON.stringify(fields)});continue;}
          const saved=keepHere(owner,fields);
          put(owner,{href,etag,record_id:saved.id,base:JSON.stringify(fields)});count.received++;continue;
        }
        const here=eventFields(record,notes),base=item.base?JSON.parse(item.base):here;
        const theirs=differing(fields,base),ours=differing(here,base);
        const group=names=>new Set(names.map(name=>timing.includes(name)?'when':name));
        const clash=[...group(theirs)].some(name=>group(ours).has(name))&&!same(fields,here);
        if(clash){put(owner,{...item,etag,state:'conflict',remote:JSON.stringify(fields)});continue;}
        if(theirs.length){keepHere(owner,{...here,...Object.fromEntries(theirs.map(name=>[name,fields[name]]))},record);count.received++;}
        put(owner,{...item,etag,base:JSON.stringify(fields),state:'',remote:''});
      }
      for(const item of known.values())if(!listed.has(item.href)){
        if(item.record_id&&mine.has(item.record_id)&&item.state!=='left')query("UPDATE calendar_items SET state='gone' WHERE owner=? AND href=?").run(owner,item.href);
        else drop(owner,item.href);
      }
    });
    // Then send what changed here. The original is read again first, so only the changed details are replaced.
    const mine=new Map(records(owner).filter(entry=>entry.kind==='event').map(entry=>[entry.id,entry]));
    const now=items(owner);
    const removed=now.filter(item=>item.record_id&&!mine.has(item.record_id)&&['','conflict'].includes(item.state));
    if(removed.length>5&&!allowRemovals)for(const item of removed)query("UPDATE calendar_items SET state='removed' WHERE owner=? AND href=?").run(owner,item.href);
    else for(const item of removed){
      const answer=await server.call('DELETE',item.href,{headers:item.etag?{'If-Match':item.etag}:{}});
      if([200,202,204,404,410].includes(answer.status)){drop(owner,item.href);count.sent++;}
      else if(answer.status===412)drop(owner,item.href); // It changed over there meanwhile, so it comes back instead of being lost.
    }
    for(const item of now){
      const record=mine.get(item.record_id);
      if(!record||item.state)continue;
      const here=eventFields(record,notes),changed=differing(here,JSON.parse(item.base));
      if(!changed.length)continue;
      const original=await server.call('GET',item.href);
      if(original.status!==200)continue;
      let there;try{there=readEvent(original.text,zone,notes);}catch{continue;}
      if(differing(there,JSON.parse(item.base)).length)continue; // Someone edited it a moment ago. The next round compares both.
      const etag=original.headers.etag||item.etag;
      const answer=await server.call('PUT',item.href,{body:writeEvent(original.text,here,changed,zone),headers:{'Content-Type':'text/calendar; charset=utf-8',...(etag?{'If-Match':etag}:{})}});
      if([200,201,204].includes(answer.status)&&live(owner,link)){put(owner,{...item,etag:answer.headers.etag,base:JSON.stringify(here)});count.sent++;}
    }
    const taken=new Set(items(owner).map(item=>item.record_id).filter(Boolean));
    for(const record of mine.values()){
      if(taken.has(record.id)||!current(owner,link.since,record))continue;
      const here=eventFields(record,notes),uid=randomUUID(),href=new URL(uid+'.ics',link.calendar).href;
      const answer=await server.call('PUT',href,{body:writeEvent('',here,Object.keys(here),zone,uid),headers:{'Content-Type':'text/calendar; charset=utf-8','If-None-Match':'*'}});
      if(![200,201,204].includes(answer.status))throw problem(424,'The calendar didn’t accept “'+record.title.slice(0,80)+'”.');
      if(!live(owner,link))return count;
      put(owner,{href,etag:answer.headers.etag,record_id:record.id,base:JSON.stringify(here)});count.sent++;
    }
    return count;
  }
  const running=new Map();
  async function sync(owner,options) {
    if(running.has(owner))await running.get(owner).catch(()=>{});
    const run=(async()=>{
      const began=Date.now();
      try{const count=await work(owner,options);query("UPDATE calendar_accounts SET synced=?,error='',paused=0 WHERE owner=?").run(began,owner);return count;}
      catch(error){query('UPDATE calendar_accounts SET synced=?,error=?,paused=? WHERE owner=?').run(Date.now(),error.known?error.message:'The calendar could not be synced.',error.refused?1:0,owner);throw error;}
    })();
    running.set(owner,run);
    try{return await run;}finally{if(running.get(owner)===run)running.delete(owner);}
  }
  function status(owner) {
    const link=linkOf(owner);
    if(!link)return {connected:false};
    const all=items(owner);
    const waiting=all.filter(item=>['conflict','gone','removed'].includes(item.state)).map(item=>{const record=item.record_id&&readRecord(owner,item.record_id);return {id:item.href,why:item.state,here:record?eventFields({...record},Boolean(link.notes)):null,there:item.remote?JSON.parse(item.remote):item.state==='removed'&&item.base?JSON.parse(item.base):null};});
    return {connected:true,name:link.name,username:link.username,notes:Boolean(link.notes),synced:link.synced||null,error:link.error,shared:all.filter(item=>item.record_id&&!item.state).length,left:all.filter(item=>item.state==='left').length,waiting};
  }
  const loginSchema=z.object({url:z.url({protocol:process.env.EVERFORWARD_ALLOW_PRIVATE_FETCH==='1'?/^https?$/:/^https$/}).max(500),username:z.string().trim().min(1).max(254),password:z.string().min(1).max(256)});
  return {
    status,sync,
    find:body=>findCalendars(loginSchema.parse(body),problem),
    async connect(owner,body) {
      const link=loginSchema.extend({calendar:z.url().max(1000),notes:z.boolean().default(false)}).parse(body);
      const found=(await findCalendars(link,problem)).find(item=>item.url===link.calendar);
      if(!found)throw problem(404,'That calendar is no longer there.');
      const today=dateKey(new Date(),profile(owner).timeZone||'UTC');
      transaction(()=>{
        query('DELETE FROM calendar_accounts WHERE owner=?').run(owner);
        query("INSERT INTO calendar_accounts (owner,url,username,secret,calendar,name,notes,since,synced,error,paused,created) VALUES (?,?,?,?,?,?,?,?,0,'',0,?)").run(owner,link.url,link.username,seal(owner,link.password),link.calendar.replace(/\/?$/,'/'),found.name,link.notes?1:0,addDays(today,-30),Date.now());
      });
      return sync(owner);
    },
    disconnect:owner=>query('DELETE FROM calendar_accounts WHERE owner=?').run(owner),
    async decide(owner,body) {
      const {ids,keep}=z.object({ids:z.array(z.string().max(1000)).min(1).max(5000),keep:z.enum(['here','there'])}).parse(body);
      let allowRemovals=false;
      transaction(()=>{
        const chosen=items(owner).filter(entry=>ids.includes(entry.href)&&['conflict','gone','removed'].includes(entry.state));
        if(!chosen.length)throw problem(404,'This was already settled.');
        for(const item of chosen){
          const record=item.record_id&&readRecord(owner,item.record_id);
          if(item.state==='conflict'&&record){
            if(keep==='there')keepHere(owner,JSON.parse(item.remote),record);
            put(owner,{...item,base:item.remote,state:'',remote:''}); // Keeping the version here sends it with the next round.
          }else if(item.state==='gone'){
            drop(owner,item.href); // Kept here, it is sent again as a new event.
            if(keep==='there'&&record)removeRecord(owner,item.record_id);
          }else if(item.state==='removed'&&keep==='there')put(owner,{href:item.href});
          else {allowRemovals=true;put(owner,{...item,state:''});}
        }
      });
      return allowRemovals;
    },
    async tick() {
      const now=Date.now();
      for(const {owner,synced,error} of query('SELECT owner,synced,error FROM calendar_accounts WHERE paused=0').all()){
        const latest=query("SELECT MAX(updated) AS at FROM records WHERE owner=? AND json_extract(payload,'$.kind')='event'").get(owner).at;
        if(now-synced>15*60000||!error&&latest&&Date.parse(latest)>synced)await sync(owner).catch(failure=>{if(!failure.known)console.error(failure);});
      }
    },
  };
}
