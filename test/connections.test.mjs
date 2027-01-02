import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync,statSync } from 'node:fs';
import { computerOnly,fake,start } from './helpers.mjs';
import { calendarFile,calendarServer } from './caldav.mjs';
import { readEvent,writeEvent,zoneText } from '../src/calendar-sync.js';
import { addDays } from '../src/dates.js';

const soon=addDays(new Date().toISOString().slice(0,10),40),basic=soon.replaceAll('-','');
const events=async(app,cookie)=>(await app.all(cookie)).filter(entry=>entry.kind==='event');
async function linked(t,seed) {
  const other=await calendarServer(t,seed),app=await start(t,{EVERFORWARD_ALLOW_PRIVATE_FETCH:'1'}),cookie=await app.register('Ana');
  const post=(path,body={},expected=200)=>app.json('calendar-account'+path,{method:'POST',cookie,body,expected});
  const login={url:other.origin+'/',username:'ana',password:'app-pass'};
  return {other,app,cookie,post,login,sync:()=>post('/sync'),connect:async(more={})=>{const {calendars}=await post('/find',login);return post('',{...login,calendar:calendars[0].url,...more},201);}};
}

test('events survive the trip to a calendar file and back, in several time zones and across clock changes',()=>{
  const all=['title','date','time','duration','recurrence','recurrenceEnd','place','notes'];
  for(const zone of ['Europe/Lisbon','America/New_York','Asia/Tokyo','Australia/Sydney','UTC'])for(const fields of [
    {title:'A, b; c\nd',date:'2027-03-27',time:'23:30',duration:120,recurrence:'',recurrenceEnd:'',place:'Rua 1',notes:'é\nline'},
    {title:'Class',date:'2027-10-30',time:'18:00',duration:90,recurrence:'weekly',recurrenceEnd:'2027-12-04',place:'',notes:''},
    {title:'Rent',date:'2027-01-31',time:'',duration:0,recurrence:'monthly',recurrenceEnd:'',place:'',notes:''},
  ])assert.deepEqual(readEvent(writeEvent('',fields,all,zone,'one'),zone,true),fields,zone+' '+fields.title);
  assert.match(zoneText('Europe/Lisbon',2027),/BYMONTH=3;BYDAY=-1SU[\s\S]*BYMONTH=10;BYDAY=-1SU/);
  assert.match(zoneText('America/New_York',2027),/BYMONTH=3;BYDAY=2SU[\s\S]*BYMONTH=11;BYDAY=1SU/);
});

test('a calendar syncs both ways, keeps what it does not know, and never touches meetings with guests',{skip:computerOnly},async t=>{
  const {other,app,cookie,post,login,sync,connect}=await linked(t,{
    dentist:calendarFile('dentist',['SUMMARY:Dentist & tea',`DTSTART:${basic}T140000Z`,`DTEND:${basic}T150000Z`,'LOCATION:Rua 1','DESCRIPTION:Bring the card','BEGIN:VALARM','ACTION:DISPLAY','DESCRIPTION:x','TRIGGER:-PT15M','END:VALARM']),
    guests:calendarFile('guests',['SUMMARY:Board meeting',`DTSTART:${basic}T140000Z`,'ATTENDEE:mailto:b@example.test']),
    ancient:calendarFile('ancient',['SUMMARY:Long ago','DTSTART;VALUE=DATE:20200101']),
  });
  await app.save(cookie,{kind:'event',title:'Yoga',date:soon,time:'18:00',duration:60,notes:'a private note'});
  await post('/find',{...login,password:'wrong'},424);
  const state=await connect();
  assert.deepEqual([state.name,state.shared,state.left],['Home & away',2,1]);
  assert.ok(!JSON.stringify(state).includes('app-pass'));
  let all=await events(app,cookie);
  assert.deepEqual(all.map(entry=>entry.title).sort(),['Dentist & tea','Yoga']);
  const texts=()=>[...other.events.values()].map(item=>item.text).join('\n');
  assert.match(texts(),/SUMMARY:Yoga/);assert.ok(!texts().includes('private note'));
  const dentist=all.find(entry=>entry.title.startsWith('Dentist'));
  assert.equal(dentist.data.place,'Rua 1');assert.equal(dentist.notes,'');
  await app.save(cookie,{...dentist,title:'Dentist',time:'09:30'});
  await sync();
  const sent=other.events.get('/home/dentist.ics').text;
  assert.match(sent,/SUMMARY:Dentist\r/);assert.match(sent,/VALARM/);assert.match(sent,/Bring the card/);
  assert.deepEqual((await sync()).count,{received:0,sent:0});
  assert.ok(!other.seen.some(line=>/^(PUT|DELETE) \/home\/(guests|ancient)/.test(line)));
  // The password is encrypted, and neither it nor its key is in the database or an export.
  assert.ok(!readFileSync(app.file).includes('app-pass'));
  assert.equal(statSync(app.file+'.key').mode&0o777,0o600);
  assert.ok(!(await (await app.request('export',{cookie})).text()).includes('calendar_accounts'));
  const stranger=await app.register('Bia');
  assert.deepEqual(await app.json('calendar-account',{cookie:stranger}),{connected:false});
  await app.json('calendar-account/sync',{method:'POST',cookie:stranger,body:{},expected:404});
  await app.json('calendar-account',{method:'DELETE',cookie});
  assert.equal((await events(app,cookie)).length,2);assert.ok(other.events.size>=4);
});

test('changes on both sides are joined when they differ, and wait for a decision when they collide',{skip:computerOnly},async t=>{
  const {other,app,cookie,post,sync,connect}=await linked(t,{tea:calendarFile('tea',['SUMMARY:Tea',`DTSTART:${basic}T140000Z`,'LOCATION:Kitchen'])});
  await connect();
  const own=async()=>(await events(app,cookie))[0];
  await app.save(cookie,{...await own(),title:'Green tea'});other.change('tea','LOCATION:Kitchen','LOCATION:Garden');
  let state=await sync();
  assert.equal(state.waiting.length,0);
  assert.deepEqual([(await own()).title,(await own()).data.place],['Green tea','Garden']);
  assert.match(other.events.get('/home/tea.ics').text,/Green tea[\s\S]*Garden|Garden[\s\S]*Green tea/);
  const collide=async(title)=>{await app.save(cookie,{...await own(),title:'Mine'});other.change('tea',/SUMMARY:.*/.exec(other.events.get('/home/tea.ics').text)[0],'SUMMARY:'+title);return sync();};
  state=await collide('Theirs');
  assert.equal(state.waiting[0].why,'conflict');assert.equal((await own()).title,'Mine');assert.match(other.events.get('/home/tea.ics').text,/Theirs/);
  state=await post('/decide',{ids:[state.waiting[0].id],keep:'there'});
  assert.equal((await own()).title,'Theirs');assert.equal((await events(app,cookie)).length,1,'no copy is made');
  state=await collide('Theirs again');
  await post('/decide',{ids:[state.waiting[0].id],keep:'here'});
  assert.match(other.events.get('/home/tea.ics').text,/SUMMARY:Mine/);
});

test('an event deleted over there is kept until someone decides, and many deletions here are not passed on by themselves',{skip:computerOnly},async t=>{
  const seed=Object.fromEntries(Array.from({length:7},(_,index)=>['e'+index,calendarFile('e'+index,['SUMMARY:Event '+index,`DTSTART;VALUE=DATE:${basic}`])]));
  const {other,app,cookie,post,sync,connect}=await linked(t,seed);
  await connect();
  other.events.delete('/home/e0.ics');
  let state=await sync();
  assert.equal(state.waiting[0].why,'gone');assert.equal((await events(app,cookie)).length,7);
  await post('/decide',{ids:[state.waiting[0].id],keep:'here'});
  assert.equal(other.events.size,7);
  for(const entry of await events(app,cookie))await app.json('records/'+entry.id+'?version='+entry.version,{method:'DELETE',cookie});
  state=await sync();
  assert.equal(state.waiting.filter(item=>item.why==='removed').length,7);assert.equal(other.events.size,7);
  const [first,...rest]=state.waiting.map(item=>item.id);
  await post('/decide',{ids:[first],keep:'here'});
  assert.equal(other.events.size,6,'one decision removes one event');
  await post('/decide',{ids:rest,keep:'there'});
  assert.equal((await events(app,cookie)).length,6);
});

test('a phone can add readings without replacing what someone wrote',{skip:computerOnly},async t=>{
  const app=await start(t),cookie=await app.register('Ana');
  const {path}=await app.json('reading-link',{method:'POST',cookie,body:{},expected:201});
  const send=(body,expected=200)=>fetch(app.origin+path,{method:'POST',body:JSON.stringify(body)}).then(async response=>{assert.equal(response.status,expected);return response.json();});
  await app.save(cookie,{kind:'sleep',title:'Sleep log',date:'2026-03-02',amount:6});
  assert.deepEqual(await send([{date:'2026-03-01',sleepHours:'7,5',bedtime:'23:10',wake:'07:00',waterMl:500,workouts:[{name:'running',minutes:30}]},{date:'2026-03-02',sleepHours:8}]),{added:3,updated:0,kept:1});
  assert.deepEqual(await send({date:'2026-03-01',sleepHours:7.5,waterMl:750,workouts:[{name:'running',minutes:30}]}),{added:0,updated:1,kept:0});
  const find=async(kind,date)=>(await app.all(cookie)).filter(entry=>entry.kind===kind&&entry.date===date);
  const [water]=await find('water','2026-03-01');assert.deepEqual([water.amount,water.data.ml],[3,750]);
  assert.equal((await find('sleep','2026-03-02'))[0].amount,6);assert.equal((await find('workout','2026-03-01')).length,1);
  await app.save(cookie,{...water,amount:5});
  assert.equal((await send({date:'2026-03-01',waterMl:900})).kept,1);assert.equal((await find('water','2026-03-01'))[0].amount,5);
  await send({sleepHours:40},400);await send({},200);
  assert.equal((await fetch(app.origin+path)).headers.get('content-type')?.includes('json'),false,'the address shows nothing');
  await app.json('reading-link',{method:'DELETE',cookie});await send({sleepHours:7},404);
});

test('a page gives its own title and description, and never its text',async t=>{
  const page=await fake(t,()=>({type:'text/html; charset=utf-8',content:'<html><head><title>Plain</title><meta content="Tides &amp; moons" property="og:title"><meta name=description content="Why the sea moves."><meta name="description" content="Why the sea moves."><meta name="author" content="R. Costa"></head><body>The whole article</body></html>'}));
  const app=await start(t,{EVERFORWARD_ALLOW_PRIVATE_FETCH:'1'}),cookie=await app.register('Ana');
  const found=await app.json('page?url='+encodeURIComponent(page+'/a'),{cookie});
  assert.deepEqual([found.title,found.description,found.author],['Tides & moons','Why the sea moves.','R. Costa']);assert.ok(!JSON.stringify(found).includes('whole article'));
  const guarded=await start(t),other=await guarded.register('Bia');
  await guarded.json('page?url='+encodeURIComponent(page+'/a'),{cookie:other,expected:424});
  await guarded.json('calendar-account/find',{method:'POST',cookie:other,body:{url:page,username:'a',password:'b'},expected:400});
});
