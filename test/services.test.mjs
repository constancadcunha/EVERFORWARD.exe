import test from 'node:test';
import assert from 'node:assert/strict';
import { createPublicKey, generateKeyPairSync, verify } from 'node:crypto';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { DatabaseSync } from 'node:sqlite';
import { computerOnly,fake, start } from './helpers.mjs';
import { fetchPublic, isPrivate } from '../server/net.mjs';
import { pushEndpoint, vapidToken } from '../server/push.mjs';
import { parseCalendar } from '../src/calendar-import.js';

const png=new Uint8Array([137,80,78,71,13,10,26,10,1,2,3]);

test('a database from the first release is upgraded without losing records or files',async t=>{
  const source=readFileSync('server.mjs','utf8');
  const app=await start(t,{},file=>{
    const db=new DatabaseSync(file);
    // Build the old layout from the server's own first five migrations.
    for(const [,from,sql] of source.matchAll(/user_version === (\d)\) db\.exec\(`([\s\S]*?)`\)/g))if(Number(from)<5)db.exec(sql);
    assert.equal(db.prepare('PRAGMA user_version').get().user_version,5);
    db.close();
  });
  const db=new DatabaseSync(app.file);
  assert.equal(db.prepare('PRAGMA user_version').get().user_version,9);
  const cookie=await app.register('Old');
  const owner=db.prepare('SELECT id FROM accounts').get().id;
  const id='0b6a1a5e-6f0c-4b52-9a39-2d8c1f3c7d11';
  db.prepare('INSERT INTO assets (owner,id,name,type,data) VALUES (?,?,?,?,?)').run(owner,id,'old.txt','application/octet-stream',Buffer.from('kept inside the database'));
  db.prepare('INSERT INTO records VALUES (?,?,?,?,?,?)').run(owner,'5d0a8dbb-6a44-4e0e-a7b5-9f3f0d5d9a10',JSON.stringify({kind:'memory',title:'From before',asset:id}),1,'2026-01-01T00:00:00.000Z','2026-01-01T00:00:00.000Z');
  db.close();
  const [memory]=await app.all(cookie);
  assert.equal(memory.title,'From before');
  const {version,created,updated,...fields}=memory;
  assert.equal((await app.save(cookie,{...fields,version,notes:'Still editable'})).notes,'Still editable');
  assert.equal(await (await app.request('assets/'+id,{cookie})).text(),'kept inside the database');
});

test('full backups restore records, files and history into an empty account',async t=>{
  const app=await start(t);
  const one=await app.register('One'),two=await app.register('Two');
  const goal=await app.save(one,{kind:'goal',title:'First wording'});
  await app.save(one,{...goal,title:'Second wording'});
  // A page count is a number, not a list of yearbook pages.
  await app.save(one,{kind:'book',title:'The Waves',state:'Reading',data:{pages:228,page:90}});
  const photo=await app.json('files?name=sea.png&photo=1',{method:'POST',cookie:one,body:png,expected:201});
  await app.save(one,{kind:'memory',title:'By the sea',assets:[photo.id]});
  await app.request('files?name=not.png&photo=1',{method:'POST',cookie:one,body:'plain words',expected:400});
  const backup=await (await app.request('backup',{cookie:one})).text();
  assert.equal(JSON.parse(backup.split('\n')[0]).schema,2);
  await app.request('restore-backup',{method:'POST',cookie:two,body:backup.split('\n').slice(0,-2).join('\n'),expected:400});
  assert.equal((await app.all(two)).length,0,'an incomplete backup changes nothing');
  assert.equal((await app.json('restore-backup',{method:'POST',cookie:two,body:backup})).added,3);
  assert.equal((await app.json('restore-backup',{method:'POST',cookie:two,body:backup})).skipped,3);
  assert.deepEqual(new Uint8Array(await (await app.request('assets/'+photo.id,{cookie:two})).arrayBuffer()),png);
  assert.equal((await app.json('revisions/'+goal.id,{cookie:two}))[0].record.title,'First wording');
  assert.equal((await app.json('storage',{cookie:two})).used,png.length);
  // Removing the only record that uses a file removes the file, for this account only.
  const memory=(await app.all(one)).find(entry=>entry.kind==='memory');
  await app.request('records/'+memory.id+'?version='+memory.version,{method:'DELETE',cookie:one});
  await app.request('assets/'+photo.id,{cookie:one,expected:404});
  await app.request('assets/'+photo.id,{cookie:two});
  await app.request('account',{method:'DELETE',cookie:two,body:{password:'test-account-passphrase'}});
  assert.ok(existsSync(app.file+'-files'));
  assert.equal(readdirSync(app.file+'-files',{recursive:true,withFileTypes:true}).filter(item=>item.isFile()).length,0,'deleting an account deletes its files');
});

test('storage limits, linked details and finishing effects are enforced on the server',async t=>{
  const app=await start(t,{EVERFORWARD_FILE_LIMIT_MB:'1',EVERFORWARD_STORAGE_LIMIT_MB:'1'});
  const one=await app.register('One'),two=await app.register('Two');
  await app.request('files?name=big.bin',{method:'POST',cookie:one,body:new Uint8Array(1048577),expected:413});
  await app.request('files?name=half.bin',{method:'POST',cookie:one,body:new Uint8Array(700000).fill(1),expected:201});
  await app.request('files?name=half.bin',{method:'POST',cookie:one,body:new Uint8Array(700000).fill(1),expected:413});
  const habit=await app.save(one,{kind:'habit',title:'Move'});
  const workout={kind:'workout',title:'Yoga',date:'2027-01-05',amount:30,data:{habit:habit.id}};
  await app.save(two,workout,400);
  const planned=await app.save(one,workout);
  assert.ok(!(await app.all(one)).some(entry=>entry.kind==='habitLog'));
  await app.save(one,{...planned,done:true});
  await app.save(one,{...workout,title:'Walk',done:true});
  assert.equal((await app.all(one)).filter(entry=>entry.kind==='habitLog').length,1,'two workouts on a day are one check-in');
  const skill=await app.save(one,{kind:'skill',title:'Drawing',level:3,target:6});
  await app.save(one,{kind:'course',title:'Life drawing',done:true,data:{skill:skill.id,skillLevel:5}});
  await app.save(one,{kind:'course',title:'Beginner drawing',done:true,data:{skill:skill.id,skillLevel:2}});
  assert.equal((await app.all(one)).find(entry=>entry.id===skill.id).level,5,'finishing a course never lowers a skill');
  const task=await app.save(one,{kind:'task',title:'Call',date:'2027-01-04'});
  assert.equal((await app.save(one,{...task,date:'2027-01-06'})).data.postponed,1);
});

test('the private calendar address can be replaced and revoked, and leaves notes out',async t=>{
  const app=await start(t);
  const cookie=await app.register('One');
  await app.save(cookie,{kind:'event',title:'Dentist',date:'2027-01-05',time:'10:00',notes:'A private worry'});
  await app.save(cookie,{kind:'journal',title:'Never shared',date:'2027-01-05'});
  await app.request('calendar-link',{method:'POST',expected:401});
  const first=await app.json('calendar-link',{method:'POST',cookie,expected:201});
  const text=await (await app.request(first.path,{root:''})).text();
  assert.equal(parseCalendar(text,'Europe/Lisbon').records[0].title,'Dentist');
  assert.doesNotMatch(text,/private worry|Never shared/);
  const second=await app.json('calendar-link',{method:'POST',cookie,expected:201});
  await app.request(first.path,{root:'',expected:404});
  await app.request('calendar-link',{method:'DELETE',cookie});
  await app.request(second.path,{root:'',expected:404});
});

test('pushes go only to known services and carry a signed, contentless request',()=>{
  assert.ok(pushEndpoint('https://web.push.apple.com/abc'));
  for(const address of ['http://fcm.googleapis.com/x','https://fcm.googleapis.com.example.test/x','https://127.0.0.1/x','nonsense'])assert.ok(!pushEndpoint(address),address);
  const {privateKey}=generateKeyPairSync('ec',{namedCurve:'P-256'});
  const [head,body,signature]=vapidToken(privateKey,'https://web.push.apple.com','mailto:a@example.test',0).split('.');
  assert.deepEqual(JSON.parse(Buffer.from(body,'base64url')),{aud:'https://web.push.apple.com',exp:43200,sub:'mailto:a@example.test'});
  assert.ok(verify('sha256',Buffer.from(head+'.'+body),{key:createPublicKey(privateKey),dsaEncoding:'ieee-p1363'},Buffer.from(signature,'base64url')));
});

test('addresses inside the network are never fetched',async t=>{
  for(const address of ['127.0.0.1','10.1.2.3','169.254.169.254','192.168.0.1','::1','::ffff:127.0.0.1','fd00::1'])assert.ok(isPrivate(address),address);
  assert.ok(!isPrivate('1.1.1.1'));
  const inside=await fake(t,()=>({content:'secret',type:'text/plain'}));
  for(const address of [inside,inside.replace('127.0.0.1','localhost'),'file:///etc/passwd','http://user:pass@example.test/'])await assert.rejects(fetchPublic(address),undefined,address);
  const app=await start(t);
  const cookie=await app.register('One');
  assert.ok((await fetch(app.origin+'/api/recipe?url='+encodeURIComponent(inside),{headers:{cookie}})).status>=400);
});

test('AI only sees permitted records, and its suggestions are checked and never saved',{skip:computerOnly},async t=>{
  const asked=[];
  let reply='Start with the outline.\n```proposals\n[{"kind":"task","title":"Outline","date":"2027-01-05"},{"kind":"companionMemory","title":"Sneaky"},{"kind":"task","title":"Bad date","date":"soon"},{"kind":"account","title":"Money"}]\n```';
  const model=await fake(t,({body,url})=>{asked.push({url,...JSON.parse(body)});return {content:{output:[{type:'message',content:[{type:'output_text',text:reply}]}]}};});
  const app=await start(t,{EVERFORWARD_OPENAI_API_KEY:'test-key',EVERFORWARD_OPENAI_MODEL:'test-model',EVERFORWARD_OPENAI_BASE_URL:model,EVERFORWARD_AI_DAILY_LIMIT:'4'});
  const cookie=await app.register('One');
  await app.save(cookie,{kind:'task',title:'Visible task'});
  await app.save(cookie,{kind:'memory',title:'Hidden memory',data:{private:true}});
  await app.save(cookie,{kind:'journal',title:'Secret page',date:'2027-01-05'});
  await app.save(cookie,{kind:'transaction',title:'Secret purchase',date:'2027-01-05',amount:-9});
  const ask=(extra={},expected=200)=>app.json('companion',{method:'POST',cookie,expected,body:{allowProvider:true,messages:[{role:'user',content:'What next?'}],...extra}});
  await ask({allowProvider:false},400);
  assert.equal(asked.length,0,'nothing is sent without consent');
  await ask();
  assert.doesNotMatch(JSON.stringify(asked[0]),/Visible task|Secret|Hidden/);
  assert.equal(asked[0].store,false);
  const {profile}=await app.json('workspace',{cookie});
  await app.request('profile',{method:'PUT',cookie,body:{companion:{...profile.companion,topics:['tasks','memories']}}});
  const answer=await ask();
  assert.match(JSON.stringify(asked[1]),/Visible task/);
  assert.doesNotMatch(JSON.stringify(asked[1]),/Secret|Hidden/);
  assert.equal(answer.reply,'Start with the outline.');
  assert.deepEqual(answer.proposals.map(row=>row.title),['Outline']);
  assert.equal((await app.all(cookie)).length,4,'suggestions are not saved');
  reply='[{"kind":"goal","title":"Learn to draw"},{"kind":"nonsense","title":"x"}]';
  assert.deepEqual((await app.json('extract',{method:'POST',cookie,body:{allowProvider:true,text:'Learn to draw'}})).records.map(row=>row.title),['Learn to draw']);
  await ask();
  await ask({},429);
});

test('AI never receives private pages, closed notebooks or letters, even when the journal is open to it',{skip:computerOnly},async t=>{
  const asked=[];
  const model=await fake(t,({body})=>{asked.push(body);return {content:{output:[{type:'message',content:[{type:'output_text',text:'Noted.'}]}]}};});
  const app=await start(t,{EVERFORWARD_OPENAI_API_KEY:'test-key',EVERFORWARD_OPENAI_MODEL:'test-model',EVERFORWARD_OPENAI_BASE_URL:model});
  const cookie=await app.register('One'),closed=crypto.randomUUID();
  await app.save(cookie,{kind:'journal',title:'Open page',date:'2027-01-05'});
  const own=await app.save(cookie,{kind:'journal',title:'Private page',date:'2027-01-05',data:{private:true}});
  const kept=await app.save(cookie,{kind:'journal',title:'Closed page',date:'2027-01-05',data:{notebook:closed}});
  const letter=await app.save(cookie,{kind:'letter',title:'Sealed words',notes:'For later',date:'2027-01-05',data:{opens:'2099-01-01'}});
  const {profile}=await app.json('workspace',{cookie});
  await app.request('profile',{method:'PUT',cookie,body:{companion:{...profile.companion,topics:['journal','memories'],closedNotebooks:[closed]}}});
  const ask=(context=[],expected=200)=>app.json('companion',{method:'POST',cookie,expected,body:{allowProvider:true,allowSensitive:true,context,messages:[{role:'user',content:'What did I write?'}]}});
  await ask();
  assert.match(asked[0],/Open page/);
  assert.doesNotMatch(asked[0],/Private page|Closed page|Sealed words|For later/);
  for(const entry of [own,kept,letter])await ask([(entry.record||entry).id],400);
  assert.equal(asked.length,1,'nothing more was sent');
});

test('feeds are read, and a broken source does not hide the others',async t=>{
  const feed=await fake(t,({url})=>url==='/good'?{type:'application/rss+xml',content:'<rss version="2.0"><channel><title>Local paper</title><item><title>Bridge reopens</title><link>https://example.test/bridge</link><description>&lt;script&gt;alert(1)&lt;/script&gt;After a year</description></item></channel></rss>'}:{status:500,content:{}});
  const {readFeed}=await (async()=>{process.env.EVERFORWARD_ALLOW_PRIVATE_FETCH='1';try{return await import('../server/net.mjs?private');}finally{delete process.env.EVERFORWARD_ALLOW_PRIVATE_FETCH;}})();
  const result=await readFeed(feed+'/good');
  const [article]=result.articles||result;
  assert.equal(article.title,'Bridge reopens');
  assert.doesNotMatch(JSON.stringify(article),/<script|alert/);
  const broken=await readFeed(feed+'/bad');
  assert.ok(broken.error);
  assert.deepEqual(broken.articles,[]);
});
