import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { guidePrompts, guidedReply, intentOf } from '../src/guide.js';
import { assetIds } from '../src/catalogue.js';
import { editionStories } from '../src/news.js';
import { bucketsFor, series } from '../src/engine.js';
import { planFromText, tasksFromText } from '../src/documents.js';

const today='2027-01-06';
const make=(kind,fields={})=>({id:randomUUID(),kind,title:kind,date:'',time:'',amount:0,done:false,notes:'',category:'',created:'2027-01-01T08:00:00.000Z',data:{},...fields});
const profile=(...topics)=>({companion:{topics},personality:'gentle'});

test('the companion asks for permission, explains itself and only proposes',()=>{
  const records=[make('task',{title:'Send the draft',date:today,nextAction:'Open the file'}),make('task',{title:'A private matter',date:today,priority:true,data:{private:true}})];
  const ask=(intent,who,extra={})=>guidedReply(intent,{records,today,clock:'09:00',profile:who,...extra});
  const refused=ask('next',profile());
  assert.ok(refused.permission);
  assert.doesNotMatch(refused.text,/Send the draft/);
  const next=ask('next',profile('tasks'));
  assert.match(next.text,/Send the draft/);
  assert.match(next.text,/You planned it for today/);
  assert.deepEqual(next.used,['Tasks and projects']);
  for(const intent of Object.keys(guidePrompts))assert.doesNotMatch(JSON.stringify(ask(intent,profile('tasks','goals','schedule','routines'))),/private matter/,intent);
  const kept=ask('remember',profile(),{text:'Remember that I love rain'});
  assert.deepEqual(kept.proposals,[{kind:'companionMemory',title:'I love rain'}]);
  for(const intent of Object.keys(guidePrompts))assert.ok(guidedReply(intent,{records:[],today,clock:'09:00',profile:profile('tasks','goals','schedule','routines')}).text,intent+' works in an empty workspace');
});
test('a message about self-harm is answered with real help, whatever else it says',()=>{
  assert.equal(intentOf('plan my day, I want to end my life'),'care');
  const reply=guidedReply('care',{records:[],today,profile:profile()});
  assert.match(reply.text,/emergency/);
  assert.ok(!reply.proposals);
});
test('page counts are not mistaken for yearbook pages',()=>{
  assert.deepEqual(assetIds(make('book',{data:{pages:228}})),[]);
  assert.deepEqual(assetIds(make('collage',{assets:['a'],data:{elements:[{asset:'b'},{text:'no file'}]}})),['a','b']);
});
test('one event is one story, and muted words stay out of the paper',()=>{
  const article=(title,published,url=title)=>({title,published,url:'https://example.test/'+encodeURIComponent(url)});
  const edition={sources:[{topic:'World',articles:[article('Old bridge reopens after long repair','2027-01-06T08:00:00Z'),article('Football final tonight','2027-01-06T07:00:00Z')]},{topic:'Culture',articles:[article('City bridge reopens following long repair','2027-01-06T06:00:00Z')]}]};
  const {groups,hidden}=editionStories(edition,{muted:['football']});
  assert.equal(hidden,1);
  assert.equal(groups.length,1);
  assert.equal(groups[0].others.length,1);
  assert.equal(editionStories(edition,{topics:['Culture']}).groups.length,1);
});
test('statistics keep missing days apart from zero',()=>{
  const buckets=bucketsFor('2027-01-01','2027-01-03');
  const rows=[make('water',{date:'2027-01-01',amount:0}),make('water',{date:'2027-01-03',amount:2}),make('water',{date:'2027-01-03',amount:4})];
  assert.deepEqual(series(rows,buckets,entry=>entry.amount),[0,null,6]);
  assert.deepEqual(series(rows,buckets,entry=>entry.amount,'mean'),[0,null,3]);
});
test('pasted plans and tasks keep the dates that were written, and no others',()=>{
  const tasks=tasksFromText('- Tuesday 5 January 2027 10:00 Dentist\n- Book hotel by 12 January 2027\n- Buy bread\n- Call Ana in May\n- Pay rent 2027-02-01\n- [x] Post letter on 3 Jan 2027');
  assert.deepEqual(tasks.map(task=>[task.title,task.date||'',task.time||'',task.data?.due||'',task.done]),[
    ['Dentist','2027-01-05','10:00','',false],['Book hotel','','','2027-01-12',false],['Buy bread','','','',false],['Call Ana in May','','','',false],['Pay rent','2027-02-01','','',false],['Post letter','2027-01-03','','',true]]);
  const plan=planFromText('Goal: Learn ceramics\n- Milestone: finish the course by 1 June 2027\n- Throw ten bowls\n\nGoal: Portfolio');
  assert.deepEqual(plan.map(row=>[row.kind,row.title]),[['goal','Learn ceramics'],['milestone','finish the course by 1 June 2027'],['milestone','Throw ten bowls'],['goal','Portfolio']]);
  assert.equal(plan[1].date,'2027-06-01');
});
test('the companion talks about books and money only with permission, and only from records',()=>{
  const records=[make('book',{title:'The Waves',creator:'Virginia Woolf',category:'Novel',state:'Finished',done:true,rating:5}),make('book',{title:'Orlando',creator:'Virginia Woolf',state:'To read'}),make('book',{title:'Hidden shelf',creator:'Virginia Woolf',state:'To read',data:{private:true}}),
    make('transaction',{title:'Rent',date:'2027-01-02',amount:640,category:'Home',data:{type:'Expense'}}),make('transaction',{title:'Secret gift',date:'2027-01-03',amount:9999,category:'Hidden gifts',data:{type:'Expense',private:true}})];
  const ask=(intent,topics,extra={})=>guidedReply(intent,{records,today,clock:'09:00',profile:profile(...topics),currency:'EUR',...extra});
  for(const intent of ['discuss','suggest','budget']){
    const refused=ask(intent,['tasks']);
    assert.ok(refused.permission,intent);
    assert.doesNotMatch(JSON.stringify(refused),/Waves|Orlando|640|Secret|Hidden/,intent);
    assert.doesNotMatch(JSON.stringify(ask(intent,['library','money'])),/Secret|Hidden|9,?999|10,?639/,intent);
  }
  const pick=ask('suggest',['library']);
  assert.match(pick.text,/Orlando.*you loved .*The Waves.* by the same person/);
  const talk=ask('discuss',['library'],{subject:records[0].id});
  assert.match(talk.text,/only know .*The Waves.*You gave it 5 of 5/);
  assert.match(ask('budget',['money']).text,/640/);
  assert.equal(intentOf('what should I read next?'),'suggest');
});
