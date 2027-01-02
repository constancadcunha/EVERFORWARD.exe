// What Wellness counts and says, without a browser: nothing is invented, and a private page is read by nobody else.
import assert from 'node:assert/strict';
import test from 'node:test';
import { permitted,topics } from '../src/engine.js';
import { challengeDays,guarded,habitDay,isPaused,mlOf,nextSteps,parts,planIntoWeek,servingsOf,sleepFacts,sleepHours,toMl,trackerDay,waterEntry,waterOn,wellnessSummary } from '../src/wellbeing.js';
import { weekdays } from '../src/catalogue.js';
import { start } from './helpers.mjs';

const day='2026-03-11',entry=(kind,rest={})=>({id:kind+Math.random(),kind,title:kind,date:day,data:{},amount:0,...rest});

test('period and health notes stay out of the companion, the insights and the next step',()=>{
  const records=[entry('cycleLog',{title:'SECRET'}),entry('healthNote',{title:'SECRET'})];
  for(const kind of guarded){assert.ok(!Object.values(topics).some(([,kinds])=>kinds.includes(kind)),kind+' is in no topic');assert.ok(!Object.values(parts).some(([,kinds])=>kinds.includes(kind)),kind+' is in no part');}
  assert.deepEqual(permitted(records,Object.keys(topics)),[]);
  assert.deepEqual(wellnessSummary(records,[...Object.keys(parts),...guarded],'2026-03-01','2026-03-31',null),[]);
  assert.ok(!JSON.stringify(nextSteps(records,day,null)).includes('SECRET'));
});
test('a part that was not let in is not looked at, and a day without a log is not a zero',()=>{
  const records=[entry('water',{date:'2026-03-02',data:{ml:1000}}),entry('water',{date:'2026-03-09',data:{ml:2000}}),entry('sleep',{amount:8}),entry('sleep',{amount:1,data:{nap:true}})];
  const lines=wellnessSummary(records,['water'],'2026-03-01','2026-03-31',{waterUnit:'ml'});
  assert.equal(lines.length,1);assert.match(lines[0].title,/^1,?500 ml/,'the average of the two days that were logged');assert.equal(lines[0].evidence.length,2);
  assert.match(wellnessSummary(records,['sleep'],'2026-03-01','2026-03-31',null)[0].title,/^8 h/,'a nap is not a night');
  assert.deepEqual(wellnessSummary([],Object.keys(parts),'2026-03-01','2026-03-31',null),[]);
  assert.equal(sleepFacts([]).hours||0,0);
});
test('water keeps its amount in any unit',()=>{
  const profile={waterServing:300,waterUnit:'ml'},log=waterEntry(450,day,profile);
  assert.equal(mlOf(log,profile),450);assert.equal(toMl(0.5,{waterUnit:'L'}),500);assert.ok(servingsOf(profile).some(({ml})=>ml===300));
  assert.equal(waterOn([{...log,id:'a'}],day,profile).drunk,450);
});
test('a night over midnight, and one when the clocks change',()=>{
  assert.equal(sleepHours('2026-03-11','23:15','06:45','Europe/Lisbon'),7.5);
  assert.equal(sleepHours('2026-03-29','23:00','07:00','Europe/Lisbon'),7,'an hour was skipped that night');
});
test('a paused habit asks for nothing and comes back by itself',()=>{
  const habit=entry('habit',{state:'paused',data:{frequency:'Every day',pausedUntil:'2026-03-12'}});
  assert.equal(isPaused(habit,day),true);assert.equal(isPaused(habit,'2026-03-12'),false);assert.equal(habitDay(habit,undefined,day),'paused');
});
test('a plan goes into a week once, and never into a day that has passed',()=>{
  const plan=entry('workoutPlan',{id:'plan',data:{days:[{day:'Monday',exercise:'Row'},{day:'Friday',exercise:'Plank'}]}}),rows=planIntoWeek(plan,'2026-03-09',[],weekdays,day);
  assert.deepEqual(rows.map(row=>[row.date,row.why]),[['2026-03-09','Already past'],['2026-03-13','']]);
  assert.equal(planIntoWeek(plan,'2026-03-09',[entry('workout',{date:'2026-03-13',data:{plan:'plan'}})],weekdays,day)[1].why,'Already there');
});
test('a challenge counts the days taken part in, and a tracker without an answer says so',()=>{
  const facts=challengeDays(entry('challenge',{date:'2026-03-02',data:{until:'2026-03-15',checkins:[{when:'2026-03-03'},{when:day}]}}),day);
  assert.equal(facts.length,14);assert.equal(facts.day,10);assert.equal(facts.week,1);assert.equal(facts.today,true);
  const tracker={id:'t',fields:[{id:'f',type:'checkbox'}],data:{}};
  assert.equal(trackerDay(tracker,[],day).value,undefined);assert.equal(trackerDay(tracker,[],day).text,'');
});
test('the companion’s own address refuses a period or health record, even when sensitive ones are allowed',async t=>{
  const app=await start(t,{EVERFORWARD_OPENAI_API_KEY:'not-a-real-key',EVERFORWARD_OPENAI_MODEL:'none',EVERFORWARD_OPENAI_BASE_URL:'http://127.0.0.1:9'}),cookie=await app.register('Private');
  for(const kind of guarded){
    const saved=await app.json('records',{method:'POST',cookie,body:{kind,title:'Mine alone',date:day,data:kind==='cycleLog'?{phase:'Period started'}:{}},expected:201});
    const answer=await app.request('companion',{method:'POST',cookie,body:{allowProvider:true,allowSensitive:true,context:[saved.id],messages:[{role:'user',content:'Hello'}]},expected:400});assert.ok(answer);
  }
});
