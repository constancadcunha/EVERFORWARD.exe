import test from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createServer } from 'node:net';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';
import { SMTPServer } from 'smtp-server';

test('private workspace persists linked records, files, and approved imports', async (t) => {
  const temp = await mkdtemp(join(tmpdir(),'everforward-test-'));
  const listener = createServer().listen(0,'127.0.0.1');
  await once(listener,'listening');
  const {port} = listener.address();
  await new Promise(resolve=>listener.close(resolve));
  const origin = 'http://127.0.0.1:'+port;
  const mailbox=[];
  const smtp=new SMTPServer({
    authOptional:true,disabledCommands:['STARTTLS'],
    onData(stream,session,done){
      let message='';
      stream.on('data',part=>{message+=part;});
      stream.on('end',()=>{mailbox.push({to:session.envelope.rcptTo[0].address,message});done();});
    },
  });
  await new Promise(resolve=>smtp.listen(0,'127.0.0.1',resolve));
  t.after(()=>new Promise(resolve=>smtp.close(resolve)));
  async function mailToken(email,purpose){
    for(let i=0;i<60;i++){
      const message=mailbox.find(item=>item.to===email&&item.message.replace(/=\r?\n/g,'').includes('#'+purpose+'=3D'));
      const token=message?.message.replace(/=\r?\n/g,'').match(new RegExp('#'+purpose+'=3D([a-f0-9]{64})'))?.[1];
      if(token)return token;
      await new Promise(resolve=>setTimeout(resolve,25));
    }
    throw new Error('Missing local SMTP message for '+purpose);
  }
  const server = spawn(process.execPath,['server.mjs'],{
    env:{...process.env,PORT:String(port),HOST:'127.0.0.1',NODE_ENV:'test',EVERFORWARD_HTTPS:'0',EVERFORWARD_ORIGIN:origin,EVERFORWARD_DB:join(temp,'test.sqlite'),EVERFORWARD_SMTP_URL:'smtp://127.0.0.1:'+smtp.server.address().port,EVERFORWARD_MAIL_FROM:'no-reply@example.test'},
  });
  t.after(async()=>{
    if(server.exitCode===null&&server.signalCode===null){server.kill();await once(server,'exit');}
    await rm(temp,{recursive:true,force:true});
  });
  await Promise.race([
    once(server.stdout,'data'),
    once(server,'exit').then(([code])=>{throw new Error('Test server exited with code '+code);}),
  ]);
  const request = async (path,{method='GET',body,cookie,expected=200,from=origin}={}) => {
    const headers={origin:from};
    if(cookie) headers.cookie=cookie;
    if(body!==undefined) headers['content-type']=body instanceof Uint8Array?'application/octet-stream':'application/json';
    const response=await fetch(origin+'/api/'+path,{method,headers,body:body===undefined||body instanceof Uint8Array?body:JSON.stringify(body)});
    assert.equal(response.status,expected,method+' '+path+' '+(response.status!==expected?await response.clone().text():''));
    return response;
  };
  const writer=(cookie,body,expected=201)=>request('records',{method:'POST',body,cookie,expected}).then(response=>response.json());
  const password='test-account-passphrase';
  const register=async (name,email)=>{
    const response=await request('register',{method:'POST',body:{name,email,password},expected:201});
    return response.headers.get('set-cookie').split(';')[0];
  };
  const owner=await register('Owner','owner@example.test');
  const other=await register('Other','other@example.test');
  const verify=await mailToken('owner@example.test','verify');
  await request('account/verify-email',{method:'POST',body:{token:verify}});
  await request('account/verify-email',{method:'POST',body:{token:verify},expected:400});
  assert.equal((await (await request('workspace',{cookie:owner})).json()).emailStatus.verified,true);
  const scope=(await (await request('workspace',{cookie:owner})).json()).draftScope;
  const sync={scope,operation:randomUUID(),createId:randomUUID(),record:{kind:'task',title:'Created offline'}};
  await request('sync',{method:'POST',cookie:other,body:sync,expected:403});
  const syncedTask=await (await request('sync',{method:'POST',cookie:owner,body:sync})).json();
  assert.equal(syncedTask.id,sync.createId);
  assert.equal((await (await request('sync',{method:'POST',cookie:owner,body:sync})).json()).id,syncedTask.id);
  await request('sync',{method:'POST',cookie:owner,body:{...sync,record:{...sync.record,title:'Changed retry'}},expected:409});
  await writer(owner,{...syncedTask,title:'Updated on a second device'});
  await request('sync',{method:'POST',cookie:owner,body:{scope,operation:randomUUID(),record:{...syncedTask,title:'Stale offline change'}},expected:409});
  const goal=await writer(owner,{kind:'goal',title:'Build a portfolio'});
  const annual=await writer(owner,{kind:'goal',title:'Annual portfolio',goalPeriod:'annual'});
  const quarter=await writer(owner,{kind:'goal',title:'Quarterly case study',goalPeriod:'quarterly',parent:annual.id});
  await writer(owner,{...annual,parent:quarter.id},400);
  const preparatory=await writer(owner,{kind:'goal',title:'Foundational research',goalPeriod:'annual'});
  const updated=await writer(owner,{...annual,dependencies:[preparatory.id],success:'Two public projects'});
  await writer(owner,{...preparatory,dependencies:[updated.id]},400);
  const revisions=await (await request('revisions/'+annual.id,{cookie:owner})).json();
  assert.equal(revisions[0].version,1);
  assert.equal(revisions[0].record.title,annual.title);
  await request('revisions/'+annual.id,{cookie:other,expected:404});
  const identity=await writer(owner,{kind:'identity',title:'Boundaries',category:'Boundaries',notes:'Original boundary'});
  await writer(owner,{...identity,notes:'Revised boundary'});
  assert.equal((await (await request('revisions/'+identity.id,{cookie:owner})).json())[0].record.notes,'Original boundary');
  const role=await writer(owner,{kind:'careerRole',title:'Design research',company:'Example company',parent:annual.id});
  assert.equal(role.company,'Example company');
  const skill=await writer(owner,{kind:'skill',title:'Research interviews',level:3,target:6,parent:annual.id});
  const course=await writer(owner,{kind:'careerItem',title:'Interview techniques',category:'Course',skill:skill.id,done:true});
  assert.equal(course.skill,skill.id);
  const recurring=await writer(owner,{kind:'task',title:'Weekly review',date:'2027-01-03',recurrence:'weekly',state:'planned'});
  const occurrence=await writer(owner,{kind:'taskLog',title:recurring.title,parent:recurring.id,date:'2027-01-10',done:true});
  assert.equal((await writer(owner,{kind:'taskLog',title:recurring.title,parent:recurring.id,date:'2027-01-10',done:true})).id,occurrence.id);
  const displaced=await writer(owner,{kind:'task',title:'Unfinished task',date:'2027-01-04',state:'planned'});
  const reset=await (await request('reset',{method:'POST',cookie:owner,expected:201,body:{label:'Sunday',date:'2027-01-05',moves:[{id:displaced.id,version:displaced.version,action:'reschedule',date:'2027-01-05'}],actions:{essential:'Make tea',future:'',rest:''}}})).json();
  assert.equal(reset.entry.resetChanges[0].date,'2027-01-04');
  assert.equal(reset.added.find(record=>record.id===displaced.id).date,'2027-01-05');
  const heavy=await writer(owner,{kind:'task',title:'Sort the cupboard',date:'2027-01-04',time:'10:00',priority:true,state:'planned'});
  const lighter=await (await request('reset',{method:'POST',cookie:owner,expected:201,body:{label:'Today',date:'2027-01-05',moves:[{id:heavy.id,version:heavy.version,action:'wait',date:'2027-01-05'}],actions:{essential:'',future:'',rest:''}}})).json();
  const waiting=lighter.added.find(record=>record.id===heavy.id);
  assert.equal(waiting.date,'');assert.equal(waiting.done,false);assert.notEqual(waiting.state,'archived');assert.equal(lighter.entry.resetChanges[0].date,'2027-01-04');
  const step=await writer(owner,{kind:'milestone',title:'Finish portfolio project',parent:goal.id,done:true});
  const task=await writer(owner,{kind:'task',title:'Draft the case study',parent:goal.id,date:'2027-01-03'});
  await writer(owner,{...task,done:true});
  await writer(owner,task,409);
  await writer(other,{...task,done:true},400);
  await writer(other,{...task,parent:''},404);
  await writer(other,{kind:'milestone',title:'Invalid goal link',parent:goal.id},400);
  await request('records/'+task.id+'?version=2',{method:'DELETE',cookie:other,expected:404});
  await request('records',{method:'POST',cookie:owner,body:{kind:'task',title:'Cross-origin'},expected:403,from:'https://example.test'});

  const day='2027-01-03';
  const habit=await writer(owner,{kind:'habit',title:'Read'});
  const habitLog=await writer(owner,{kind:'habitLog',title:'Habit check-in',parent:habit.id,date:day});
  const duplicateLog=await writer(owner,{kind:'habitLog',title:'Habit check-in',parent:habit.id,date:day});
  assert.equal(duplicateLog.id,habitLog.id);
  await writer(owner,{kind:'water',title:'Water log',date:day,amount:2});
  await writer(owner,{kind:'sleep',title:'Sleep log',date:day,amount:7.5});
  const journal=await writer(owner,{kind:'journal',title:'A new chapter',notes:'Private notes',date:day});
  await writer(owner,{...journal,notes:'Revised private notes'});
  await writer(owner,{kind:'event',title:'Appointment',date:day,time:'14:30'});
  const file=await (await request('assets?name=notes.txt',{method:'POST',cookie:owner,body:new TextEncoder().encode('private attachment'),expected:201})).json();
  await request('assets/'+file.asset,{expected:401});
  await request('assets/'+file.asset,{cookie:other,expected:404});
  assert.equal(await (await request('assets/'+file.asset,{cookie:owner})).text(),'private attachment');
  const snapshot=await (await request('export',{cookie:owner})).json();
  assert.equal(Buffer.from(snapshot.assets[0].data,'base64').toString(),'private attachment');

  const items=[
    {kind:'transaction',title:'Coffee',amount:-3.25,date:day},
    {kind:'transaction',title:'Coffee',amount:-3.25,date:day},
    {kind:'goal',title:'Learn more about design'},
  ];
  const batch=await (await request('import',{method:'POST',cookie:owner,body:items})).json();
  assert.equal(batch.added.length,2);
  assert.equal(batch.skipped,1);
  assert.equal((await (await request('import',{method:'POST',cookie:owner,body:items})).json()).skipped,3);
  assert.deepEqual((await (await request('workspace',{cookie:other})).json()).records,[]);

  const session=await request('login',{method:'POST',body:{email:'owner@example.test',password}});
  const secondDevice=session.headers.get('set-cookie').split(';')[0];
  const synced=await (await request('workspace',{cookie:secondDevice})).json();
  assert.equal(synced.profile.name,'Owner');
  assert.ok(synced.records.some(entry=>entry.id===step.id&&entry.done));
  assert.ok(synced.records.some(entry=>entry.id===task.id&&entry.done));
  assert.ok(synced.records.some(entry=>entry.id===journal.id&&entry.notes==='Revised private notes'));
  assert.ok(synced.records.some(entry=>entry.kind==='sleep'&&entry.amount===7.5));
  assert.ok(synced.records.some(entry=>entry.kind==='water'&&entry.amount===2));
  assert.ok(synced.records.some(entry=>entry.id===habitLog.id));
  await request('records/'+goal.id+'?version=1',{method:'DELETE',cookie:owner});
  const afterDelete=await (await request('workspace',{cookie:secondDevice})).json();
  assert.ok(afterDelete.records.some(entry=>entry.id===task.id&&entry.parent===''));
  assert.ok(afterDelete.records.some(entry=>entry.id===step.id));
  const year=2027;
  const roadmap=await (await request('career-roadmap',{method:'POST',cookie:owner,body:{target:'Product design',year},expected:201})).json();
  assert.equal(roadmap.added.filter(entry=>entry.kind==='goal').length,5);
  assert.equal(roadmap.added.filter(entry=>entry.kind==='milestone').length,5);
  assert.equal((await (await request('career-roadmap',{method:'POST',cookie:owner,body:{target:'Product design',year},expected:201})).json()).skipped,5);
  const reminder=await writer(owner,{kind:'reminder',title:'Review roadmap',date:day,time:'14:30'});
  assert.equal(reminder.time,'14:30');
  const project=await writer(owner,{kind:'project',title:'Case study'});
  await writer(owner,{kind:'task',title:'Project task',project:project.id});
  await writer(owner,{kind:'focus',title:'Work on the case study',project:project.id,amount:20,date:day});
  await writer(other,{kind:'task',title:'Wrong workspace project',project:project.id},400);
  const field='cd2a2fc3-1d58-4e51-8a27-d6417b293cf0';
  const tracker=await writer(owner,{kind:'collection',title:'Language practice',fields:[{id:field,name:'Minutes',type:'number'}]});
  const trackerEntry=await writer(owner,{kind:'collectionEntry',title:'Practice',parent:tracker.id,date:day,values:{[field]:30}});
  assert.equal(trackerEntry.values[field],30);
  await writer(owner,{kind:'collectionEntry',title:'Invalid type',parent:tracker.id,values:{[field]:'thirty'}},400);
  await writer(other,{kind:'collectionEntry',title:'Private tracker',parent:tracker.id},400);
  const limit=await writer(owner,{kind:'budgetLimit',title:'Food budget',category:'Food',date:day,amount:50});
  assert.equal(limit.currency,'EUR');
  await writer(owner,{kind:'budgetLimit',title:'Duplicate limit',category:'food',date:'2027-01-15',amount:40},409);

  const restored=await (await request('restore',{method:'POST',cookie:other,body:snapshot})).json();
  assert.equal(restored.added,snapshot.records.length);
  const restoredAccount=await (await request('workspace',{cookie:other})).json();
  assert.equal(restoredAccount.profile.name,'Other');
  assert.equal(restoredAccount.records.find(entry=>entry.id===step.id).parent,goal.id);
  assert.equal(await (await request('assets/'+file.asset,{cookie:other})).text(),'private attachment');
  assert.equal((await (await request('restore',{method:'POST',cookie:other,body:snapshot})).json()).skipped,snapshot.records.length);
  const png=await (await request('assets?name=vision.png&kind=vision',{method:'POST',cookie:owner,body:new Uint8Array([137,80,78,71,13,10,26,10]),expected:201})).json();
  assert.equal((await request('assets/'+png.asset+'?preview=1',{cookie:owner})).headers.get('content-type'),'image/png');
  await request('assets/'+png.asset+'?preview=1',{cookie:other,expected:404});
  await request('assets?name=fake.png&kind=vision',{method:'POST',cookie:owner,body:new TextEncoder().encode('<svg>'),expected:400});

  await request('account/request-recovery',{method:'POST',body:{email:'missing@example.test'},expected:202});
  await request('account/request-recovery',{method:'POST',body:{email:'owner@example.test'},expected:202});
  const recovery=await mailToken('owner@example.test','recover');
  const changedPassword='new-account-passphrase';
  await request('account/reset-password',{method:'POST',body:{token:recovery,password:changedPassword}});
  await request('account/reset-password',{method:'POST',body:{token:recovery,password:changedPassword},expected:400});
  assert.equal((await (await request('workspace',{cookie:owner})).json()).profile,null);
  await request('login',{method:'POST',body:{email:'owner@example.test',password},expected:401});
  const renewed=(await request('login',{method:'POST',body:{email:'owner@example.test',password:changedPassword}})).headers.get('set-cookie').split(';')[0];
  await request('account',{method:'DELETE',cookie:renewed,body:{password:changedPassword}});
  assert.equal((await (await request('workspace',{cookie:secondDevice})).json()).profile,null);
  await request('assets/'+file.asset,{cookie:secondDevice,expected:401});
});

test('calendar imports and recurrence preserve dates and skip unsupported rules',async()=>{
  const {parseCalendar}=await import('../src/calendar-import.js');
  const {calendarEntries}=await import('../src/model.js');
  const text=[
    'BEGIN:VCALENDAR','VERSION:2.0',
    'BEGIN:VEVENT','UID:weekly','SUMMARY:Weekly workshop','DTSTART:20270109T140000',
    'DURATION:PT45M','RRULE:FREQ=WEEKLY;UNTIL=20270130T235959','END:VEVENT',
    'BEGIN:VEVENT','UID:complex','SUMMARY:Complex repeat','DTSTART:20270112T120000',
    'RRULE:FREQ=WEEKLY;COUNT=3;BYDAY=TU,FR','END:VEVENT','END:VCALENDAR',
  ].join('\r\n');
  const result=parseCalendar(text,'Europe/Lisbon');
  assert.equal(result.records[0].duration,45);
  assert.equal(result.omitted.length,1);
  assert.deepEqual(calendarEntries(result.records,'2027-01-01','2027-02-05').map(occurrence=>occurrence.occurrence),[
    '2027-01-09','2027-01-16','2027-01-23','2027-01-30',
  ]);
});
