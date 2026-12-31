import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync,readFileSync } from 'node:fs';
import { start } from './helpers.mjs';
import * as engine from '../src/engine.js';
import { addDays } from '../src/dates.js';

let made=0;
const make=(kind,rest={})=>({id:'00000000-0000-4000-8000-'+String(++made).padStart(12,'0'),kind,title:kind,date:'',time:'',done:false,amount:0,notes:'',tags:[],links:[],assets:[],dependencies:[],data:{},created:'2027-01-01T00:00:00.000Z',updated:'2027-01-01T00:00:00.000Z',...rest});
const today='2027-03-01',ago=days=>addDays(today,-days);

test('many people can write at the same time, and nobody sees another’s records',async t=>{
  const app=await start(t),cookies=[];
  for(let i=0;i<12;i++)cookies.push(await app.register('Person'+i));
  await Promise.all(cookies.map(async(cookie,i)=>{for(let n=0;n<25;n++)await app.save(cookie,{kind:'task',title:'P'+i+' task '+n});}));
  for(const [i,cookie] of cookies.entries()){const all=await app.all(cookie);assert.equal(all.length,25);assert.ok(all.every(entry=>entry.title.startsWith('P'+i+' ')));}
});

test('every kind of pattern appears with enough records, carries its evidence, and stays silent with fewer',()=>{
  const find=(records,topic)=>engine.findInsights(records,today,[topic]);
  const days=count=>Array.from({length:count},(_,index)=>index);
  const cases={
    productivity:[count=>days(count).map(()=>make('task',{data:{postponed:3}})),3,/without a clear next step/],
    'productivity ':[count=>days(count).map(index=>make('task',{date:ago(index+1),done:true,state:'done',estimate:30,actual:60})),5,/longer than you plan/],
    ' productivity':[count=>days(count).map(index=>make('focus',{date:ago(index+1),amount:30,data:{startedAt:'09:15'}})),6,/in the morning/],
    mood:[count=>days(count*2).map(index=>make('checkin',{date:ago(index+1),rating:3,energy:index%2?5:2,data:{activities:[index%2?'Outside':'Desk']}})),4,/higher energy on days that include “outside”/],
    sleep:[count=>days(count*2).flatMap(index=>[make('sleep',{date:ago(index+1),amount:index%2?8:5}),make('checkin',{date:ago(index+1),rating:3,energy:index%2?5:2})]),4,/Longer nights go with higher energy/],
    hobbies:[count=>days(count*2).flatMap(index=>{const date=addDays('2026-11-07',index*7);return [make('checkin',{date,rating:index%2?5:3,energy:3}),...(index%2?[make('hobbyEntry',{date})]:[])];}),4,/weekends seem more enjoyable/],
    'hobbies ':[count=>[...days(count).map(index=>make('focus',{date:ago(index+1),amount:60})),make('calm',{date:ago(1),data:{minutes:30}}),make('hobbyEntry',{date:ago(2),data:{minutes:90}})],4,/balance of focus and enjoyment/],
    goals:[count=>{const skill=make('skill',{title:'Interviewing'});return [skill,...days(count).map(index=>make('focus',{date:ago(index*7+1),amount:30,data:{skill:skill.id}}))];},3,/consistent progress on “Interviewing”/],
  };
  for(const [name,[records,enough,words]] of Object.entries(cases)){
    const topic=name.trim(),found=find(records(enough),topic),hit=found.find(item=>words.test(item.title));
    assert.ok(hit,topic+' '+words);assert.ok(hit.evidence.length>=enough,topic+' has evidence');
    if(hit.type==='pattern')assert.match(hit.caution,/may not cause|your own check-ins/);
    assert.ok(!find(records(enough-1),topic).some(item=>words.test(item.title)),topic+' needs '+enough);
    assert.deepEqual(engine.findInsights(records(enough),today,[]),[],'nothing without permission');
  }
  const habit=make('habit',{title:'Stretch',date:ago(28),data:{frequency:'Every day',measure:'Done or not'}});
  const logs=days(28).map(index=>make('habitLog',{parent:habit.id,date:ago(index)}));
  assert.ok(find([habit,...logs],'habits').some(item=>/steady part/.test(item.title)));
  assert.ok(!find([habit,...logs.slice(0,10)],'habits').length);
});

test('nothing the app says blames someone for being away or missing a day',()=>{
  const blame=/\byou(?:’ve| have)? (?:failed|forgot|missed|neglected|broke|gave up|let (?:me|yourself) down)\b|\b(?:(?:being|so|are|’re) lazy|disappoint\w*|asham\w*|shameful|guilty|slacking|streak (?:lost|broken|ended))\b|\bwhere have you been\b|\b(?:I|we)(?:’m| am| are) sad\b|\byou should have\b/i;
  for(const name of readdirSync('src').filter(file=>/\.jsx?$/.test(file)))for(const [index,line] of readFileSync('src/'+name,'utf8').split('\n').entries())assert.ok(!blame.test(line)||line.includes('Write what you missed')||/^\s*\/\//.test(line)||/=\/|\/i|\.test\(/.test(line),name+':'+(index+1)+' '+(line.match(blame)||[''])[0]);
  // Someone back after two months, with everything overdue.
  const habit=make('habit',{title:'Stretch',date:ago(200),data:{frequency:'Every day',measure:'Done or not'}});
  const records=[habit,...Array.from({length:20},(_,index)=>make('task',{title:'Old task '+index,date:ago(60+index)})),make('goal',{title:'A goal',date:ago(70)}),make('reminder',{title:'Call',date:ago(65),time:'09:00'})];
  for(const notice of engine.dueNotices(records,today,'10:00',{notices:{nudges:Object.fromEntries(Object.keys(engine.nudgeTypes).map(name=>[name,'09:00']))}}))assert.ok(!blame.test([notice.title,notice.detail].join(' ')),notice.title);
});
