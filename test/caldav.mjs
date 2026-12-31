import { fake } from './helpers.mjs';

// A small calendar server for tests. It keeps events in memory and answers the few questions the app asks.
export async function calendarServer(t,seed={}) {
  const events=new Map(Object.entries(seed).map(([name,text],index)=>['/home/'+name+'.ics',{text,etag:'"'+(index+1)+'"'}]));
  let next=1000;
  const escape=text=>text.replace(/&/g,'&amp;').replace(/</g,'&lt;');
  const many=parts=>({status:207,type:'application/xml',content:'<?xml version="1.0"?><d:multistatus xmlns:d="DAV:" xmlns:c="urn:ietf:params:xml:ns:caldav">'+parts.map(([href,props])=>`<d:response><d:href>${href}</d:href><d:propstat><d:prop>${props}</d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response>`).join('')+'</d:multistatus>'});
  const seen=[];
  const origin=await fake(t,({method,url,body,headers})=>{
    seen.push(method+' '+url);
    if(headers.authorization!=='Basic '+Buffer.from('ana:app-pass').toString('base64'))return {status:401,content:''};
    const held=events.get(url);
    if(method==='PROPFIND'&&url==='/')return many([['/','<d:current-user-principal><d:href>/me/</d:href></d:current-user-principal>']]);
    if(method==='PROPFIND'&&url==='/me/')return many([['/me/','<c:calendar-home-set><d:href>/all/</d:href></c:calendar-home-set>']]);
    if(method==='PROPFIND'&&url==='/all/')return many([['/all/','<d:resourcetype><d:collection/></d:resourcetype>'],['/home/','<d:resourcetype><d:collection/><c:calendar/></d:resourcetype><d:displayname>Home &amp; away</d:displayname>']]);
    if(method==='REPORT'){
      const wanted=body.includes('calendar-multiget')?[...body.matchAll(/<D:href>(.*?)<\/D:href>/g)].map(match=>match[1]):[...events.keys()];
      return many(wanted.filter(href=>events.has(href)).map(href=>[href,`<d:getetag>${escape(events.get(href).etag)}</d:getetag>`+(body.includes('multiget')?`<c:calendar-data>${escape(events.get(href).text)}</c:calendar-data>`:'')]));
    }
    if(method==='GET')return held?{type:'text/calendar',headers:{ETag:held.etag},content:held.text}:{status:404,content:''};
    if(headers['if-match']&&headers['if-match']!==held?.etag||headers['if-none-match']&&held)return {status:412,content:''};
    if(method==='PUT'){const etag='"'+next+++'"';events.set(url,{text:body,etag});return {status:201,headers:{ETag:etag},content:''};}
    if(method==='DELETE'){events.delete(url);return {status:204,content:''};}
    return {status:404,content:''};
  });
  return {origin,events,seen,change:(name,from,to)=>{const href='/home/'+name+'.ics',held=events.get(href);if(!held.text.includes(from))throw new Error('Nothing to change');events.set(href,{text:held.text.replace(from,to),etag:'"'+next+++'"'});}};
}
export const calendarFile=(uid,lines)=>['BEGIN:VCALENDAR','VERSION:2.0','PRODID:-//Other//EN','BEGIN:VEVENT','UID:'+uid,'DTSTAMP:20260101T000000Z',...lines,'END:VEVENT','END:VCALENDAR',''].join('\r\n');
