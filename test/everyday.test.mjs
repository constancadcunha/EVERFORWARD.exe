import assert from 'node:assert/strict';
import { test } from 'node:test';
import { strToU8,zipSync } from 'fflate';
import { proposeCapture } from '../src/capture.js';
import { linksFromText } from '../src/documents.js';
import { dueNotices } from '../src/engine.js';
import { healthReader,readHealth } from '../src/health.js';
import { start } from './helpers.mjs';

const today='2026-11-04'; // A Wednesday.
test('everyday phrases become proposals only when they are clear',()=>{
  const book={id:'b1',kind:'book',title:'Middlemarch',state:'Reading'};
  assert.deepEqual(proposeCapture('I finished chapter three of my book',today,[book]),{kind:'readingSession',title:'Middlemarch',notes:'Finished chapter three.',date:today,data:{book:'b1'}});
  assert.equal(proposeCapture('I finished chapter three of my book',today,[book,{...book,id:'b2',title:'Emma'}]),null,'two books in progress is ambiguous');
  assert.equal(proposeCapture('I finished chapter 2 of Middlemarch yesterday',today,[book]).date,'2026-11-03');
  assert.deepEqual(proposeCapture('Schedule a study session on Thursday',today),{kind:'event',title:'Study session',date:'2026-11-05',duration:60,time:''});
  assert.equal(proposeCapture('Schedule dentist tomorrow at 9:30',today).time,'09:30');
  assert.equal(proposeCapture('Schedule 2 hours for writing on Friday',today).duration,120);
  assert.equal(proposeCapture('Schedule something nice',today),null);
  assert.deepEqual(proposeCapture('Remind me to call Ana tomorrow at 6pm',today),{kind:'reminder',title:'Call Ana',date:'2026-11-05',time:'18:00'});
  assert.equal(proposeCapture('Remind me about the dentist at 9:30 on Friday',today).time,'09:30');
  assert.deepEqual(proposeCapture('I slept 7.5 hours',today),{kind:'sleep',title:'Sleep',amount:7.5,date:today});
  assert.equal(proposeCapture('I slept badly',today),null);assert.equal(proposeCapture('Schedule 1 hour for reading on Saturday at noonish',today),null);
});
test('pasted links become bookmarks once each',()=>{
  const rows=linksFromText('Good reads:\n- A long essay: https://example.com/essay.\nhttps://www.example.com/two/ https://example.org/x\nhttps://example.com/essay');
  assert.deepEqual(rows.map(row=>[row.title,row.url]),[['A long essay','https://example.com/essay'],['example.com/two','https://www.example.com/two/'],['example.org/x','https://example.org/x']]);
});
const health=`<?xml version="1.0"?><!DOCTYPE HealthData [ ]><HealthData locale="en">
<Record type="HKCategoryTypeIdentifierSleepAnalysis" sourceName="Phone" startDate="2026-11-02 23:30:00 +0000" endDate="2026-11-03 06:30:00 +0000" value="HKCategoryValueSleepAnalysisAsleepCore"/>
<Record type="HKCategoryTypeIdentifierSleepAnalysis" sourceName="Watch" startDate="2026-11-03 00:00:00 +0000" endDate="2026-11-03 07:00:00 +0000" value="HKCategoryValueSleepAnalysisAsleepREM"/>
<Record type="HKCategoryTypeIdentifierSleepAnalysis" sourceName="Phone" startDate="2026-11-02 22:00:00 +0000" endDate="2026-11-03 09:00:00 +0000" value="HKCategoryValueSleepAnalysisInBed"/>
<Record type="HKQuantityTypeIdentifierDietaryWater" unit="mL" startDate="2026-11-03 10:00:00 +0000" endDate="2026-11-03 10:00:00 +0000" value="250"/>
<Record type="HKQuantityTypeIdentifierDietaryWater" unit="L" startDate="2026-11-03 12:00:00 +0000" endDate="2026-11-03 12:00:00 +0000" value="0.5"><MetadataEntry key="a" value="b"/></Record>
<Record type="HKQuantityTypeIdentifierHeartRate" unit="count/min" startDate="2026-11-03 12:00:00 +0000" endDate="2026-11-03 12:00:00 +0000" value="60"/>
<Workout workoutActivityType="HKWorkoutActivityTypeTraditionalStrengthTraining" duration="42.4" durationUnit="min" startDate="2026-11-03 18:00:00 +0000" endDate="2026-11-03 18:42:00 +0000"></Workout>
</HealthData>`;
test('an Apple Health export is read in pieces, counting overlapping sleep once',async()=>{
  const reader=healthReader();
  for(let at=0;at<health.length;at+=37)reader.push(health.slice(at,at+37));
  const rows=reader.result(250),find=kind=>rows.find(row=>row.kind===kind);
  assert.equal(rows.length,3);
  assert.equal(find('sleep').amount,7.5);
  assert.deepEqual([find('sleep').date,find('sleep').data],['2026-11-03',{bedtime:'23:30',wake:'07:00'}]);
  assert.deepEqual([find('water').amount,find('water').data.ml],[3,750]);
  assert.deepEqual([find('workout').amount,find('workout').data.activity,find('workout').title],[42,'Strength','Traditional Strength Training']);
  const zip=new File([zipSync({'apple_health_export/export.xml':strToU8(health),'apple_health_export/export_cda.xml':strToU8('<x/>')})],'export.zip');
  assert.deepEqual(await readHealth(zip,250),rows);
  await assert.rejects(readHealth(new File([zipSync({'a.txt':strToU8('hi')})],'other.zip')),/no Apple Health/);
  await assert.rejects(readHealth(new File(['<note/>'],'note.xml')),/not an Apple Health/);
});
test('a summary arrives only when chosen, and only when there is something in it',()=>{
  const records=[{id:'e',kind:'event',title:'Call',date:today,time:'16:00'},{id:'t',kind:'task',title:'Read',date:today,state:'planned'},{id:'d',kind:'task',title:'Send it',data:{due:'2026-11-06'},state:'planned'},{id:'done',kind:'task',title:'Old',date:today,done:true}];
  const summary=(digest,day,list=records)=>dueNotices(list,day,'10:00',{notices:{digest}}).find(notice=>notice.topic==='digest');
  assert.equal(summary('',today),undefined);
  assert.equal(summary('daily',today).detail,'1 event · 1 task');
  assert.equal(summary('weekly',today),undefined);
  assert.equal(summary('weekly','2026-11-02').detail,'1 event · 1 task · 1 deadline');
  assert.equal(summary('daily',today,[]),undefined);
});
test('unlocking checks this account’s password and limits guesses per account',async t=>{
  const {request,register,json,save}=await start(t);
  const ana=await register('Ana'),bea=await register('Bea');
  await request('unlock',{method:'POST',body:{password:'test-account-passphrase'},expected:401});
  await request('unlock',{method:'POST',cookie:ana,body:{password:'test-account-passphrase'}});
  for(let i=0;i<11;i++)await request('unlock',{method:'POST',cookie:ana,body:{password:'not-the-passphrase'},expected:403});
  await request('unlock',{method:'POST',cookie:ana,body:{password:'test-account-passphrase'},expected:429});
  await request('unlock',{method:'POST',cookie:bea,body:{password:'test-account-passphrase'}});
  assert.equal((await json('profile',{method:'PUT',cookie:bea,body:{lockMinutes:15,notices:{digest:'daily'}}})).lockMinutes,15);
  await request('profile',{method:'PUT',cookie:bea,body:{lockMinutes:-1},expected:400});
  // A session without a planned length, as the stopwatch saves it.
  assert.equal((await save(bea,{kind:'focus',title:'Open-ended',date:today,amount:12.5,done:true,data:{}})).amount,12.5);
});
