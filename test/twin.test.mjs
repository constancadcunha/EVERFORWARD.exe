import assert from 'node:assert/strict';
import test from 'node:test';
import {existsSync,mkdtempSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join as path} from 'node:path';
import {phoneHost,start} from './helpers.mjs';
import {join} from '../server/phone.mjs';
import {buildEngine} from '../ios/engine/build.mjs';

const password='test-account-passphrase';
// A computer, and a phone that runs the app's own engine. The way between them can be closed.
async function pair(t,{signIn=true}={}) {
  const folder=mkdtempSync(path(tmpdir(),'everforward-engine-'));t.after(()=>rmSync(folder,{recursive:true,force:true}));
  const engine=process.env.PHONE_ENGINE||path(folder,'engine.js');
  if(!existsSync(engine))await buildEngine(engine);
  const computer=await start(t,{},undefined,'server.mjs');
  const gate=await way(t,computer.origin);
  const phone=await start(t,{PHONE_ENGINE:engine,EVERFORWARD_PHONE:'1',EVERFORWARD_COMPUTER:gate.address},undefined,phoneHost);
  const there=await computer.register('Ada');
  const enter=async()=>(await phone.request('login',{method:'POST',body:{email:'ada@example.test',password}})).headers.get('set-cookie').split(';')[0];
  const here=signIn?await enter():'';
  const sync=(body={})=>phone.json('phone/sync',{method:'POST',cookie:here,body});
  return {computer,phone,there,here,sync,gate,enter,
    onPhone:()=>phone.all(here),onComputer:()=>computer.all(there)};
}
async function way(t,target) {
  const {createServer,request}=await import('node:http');
  const gate={open:true};
  const server=createServer((asked,answer)=>{
    if(!gate.open)return asked.socket.destroy();
    const onward=request(target+asked.url,{method:asked.method,headers:{...asked.headers,host:new URL(target).host,...(asked.headers.origin===gate.address?{origin:target}:{})}},back=>{answer.writeHead(back.statusCode,back.headers);back.pipe(answer);});
    asked.pipe(onward);
  });
  await new Promise(done=>server.listen(0,'127.0.0.1',done));
  gate.address='http://127.0.0.1:'+server.address().port;
  t.after(()=>{server.closeAllConnections();server.close();});
  return gate;
}
const named=(list,title)=>list.find(record=>record.title===title);

test('two versions are joined part by part, and what loses is handed back',()=>{
  const base={title:'A',notes:'one',data:{steps:1,mood:'x'}};
  assert.deepEqual(join(base,{...base,title:'B'},{...base,data:{steps:2,mood:'x'}},true),{result:{title:'B',notes:'one',data:{steps:2,mood:'x'}},lost:{}});
  assert.deepEqual(join(base,{...base,notes:'mine'},{...base,notes:'theirs'},false),{result:{...base,notes:'theirs'},lost:{notes:'mine'}});
  assert.deepEqual(join(base,{...base,data:{mood:'x'}},base,true).result.data,{mood:'x'},'something taken away stays away');
});
test('the first sign-in brings the whole workspace over, and it stays usable with the computer off',async t=>{
  const {computer,phone,there,enter,gate}=await pair(t,{signIn:false});
  const habit=await computer.save(there,{kind:'habit',title:'Read'});
  await computer.save(there,{kind:'habitLog',title:'Read',parent:habit.id,date:'2026-05-01'});
  const photo=await computer.json('files?name=sea.png&photo=1',{method:'POST',cookie:there,body:Uint8Array.from(Buffer.from('89504e470d0a1a0a00112233','hex')),expected:201});
  await computer.save(there,{kind:'memory',title:'The sea',assets:[photo.id],date:'2026-05-02'});
  await computer.json('profile',{method:'PUT',cookie:there,body:{chapter:'By the sea',avatar:photo.id}});
  gate.open=false;
  await phone.request('login',{method:'POST',body:{email:'ada@example.test',password},expected:503});
  gate.open=true;
  await phone.request('login',{method:'POST',body:{email:'ada@example.test',password:'not-the-right-passphrase'},expected:401});
  const here=await enter();
  gate.open=false;
  const state=await phone.json('workspace',{cookie:here});
  assert.deepEqual(state.records.map(record=>record.title).sort(),['Read','Read','The sea']);assert.equal(state.profile.chapter,'By the sea');
  const picture=await phone.request('assets/'+photo.id+'?preview=1',{cookie:here});
  assert.equal(picture.headers.get('content-type'),'image/png');assert.equal(Buffer.from(await picture.arrayBuffer()).toString('hex'),'89504e470d0a1a0a00112233');
  await phone.save(here,{kind:'task',title:'Written on the train'});
  assert.ok(await enter(),'the phone knows the password by itself');
  await phone.request('phone/sync',{method:'POST',cookie:here,body:{},expected:503});
  assert.equal((await phone.json('phone',{cookie:here})).reachable,false);
  gate.open=true;
  await phone.json('phone/sync',{method:'POST',cookie:here,body:{}});
  assert.ok(named(await computer.all(there),'Written on the train'));
  const [link]=await computer.json('twins',{cookie:there});assert.equal(link.name,'iPhone');
  await computer.json('twins/'+link.id,{method:'DELETE',cookie:there});
  await phone.request('phone/sync',{method:'POST',cookie:here,body:{},expected:401});
  assert.equal((await phone.json('phone',{cookie:here})).error,'password');assert.equal((await phone.all(here)).length,4,'a closed connection takes nothing away');
});
test('changes, removals and files go both ways, and nothing is replaced without a word',async t=>{
  const {computer,phone,there,here,sync,onPhone,onComputer}=await pair(t);
  const made=await computer.save(there,{kind:'journal',title:'Monday',notes:'first',date:'2026-05-01'}),task=await computer.save(there,{kind:'task',title:'Post a letter'}),goal=await computer.save(there,{kind:'goal',title:'Swim'});
  await computer.save(there,{kind:'milestone',title:'Buy goggles',parent:goal.id});
  await sync();
  const mine=named(await onPhone(),'Monday');
  // Different parts changed on each side.
  await phone.save(here,{...mine,notes:'from the phone'});await computer.save(there,{...made,tags:['calm']});
  await sync();
  for(const list of [await onPhone(),await onComputer()]){const entry=named(list,'Monday');assert.equal(entry.notes,'from the phone');assert.deepEqual(entry.tags,['calm']);}
  // The same part changed on both.
  const a=named(await onPhone(),'Monday'),b=named(await onComputer(),'Monday');
  await phone.save(here,{...a,notes:'older words'});await new Promise(done=>setTimeout(done,20));await computer.save(there,{...b,notes:'newer words'});
  const state=await sync();
  assert.equal(named(await onPhone(),'Monday').notes,'newer words');assert.deepEqual(state.kept.map(item=>[item.title,item.side,item.parts]),[['Monday','phone',['notes']]]);
  await phone.json('phone/kept/'+state.kept[0].id,{method:'POST',cookie:here,body:{use:true}});await sync();
  assert.equal(named(await onComputer(),'Monday').notes,'older words','the other version can be taken instead');
  // An edit wins over a removal, and a plain removal is passed on.
  const t1=named(await onPhone(),'Post a letter'),g1=named(await onPhone(),'Swim');
  await computer.request('records/'+task.id+'?version='+named(await onComputer(),'Post a letter').version,{method:'DELETE',cookie:there});
  await phone.save(here,{...t1,notes:'with stamps'});
  await phone.request('records/'+g1.id+'?version='+g1.version,{method:'DELETE',cookie:here});
  const file=await phone.json('files?name=note.png&photo=1',{method:'POST',cookie:here,body:Uint8Array.from(Buffer.from('89504e470d0a1a0a99','hex')),expected:201});
  await phone.save(here,{kind:'memory',title:'From the phone',assets:[file.id],date:'2026-05-03'});
  await sync();
  const all=await onComputer();
  assert.equal(named(all,'Post a letter').notes,'with stamps');assert.equal(named(all,'Swim'),undefined);assert.ok(named(all,'Buy goggles'));
  assert.equal((await (await computer.request('assets/'+file.id,{cookie:there})).arrayBuffer()).byteLength,9);
  const plain=list=>list.map(({version,created,updated,...rest})=>rest).sort((x,y)=>x.id<y.id?-1:1);
  assert.deepEqual(plain(await onPhone()),plain(await onComputer()));
  const calm=await onComputer();await sync();assert.deepEqual(await onComputer(),calm,'a second sync changes nothing');
});
test('the same habit ticked on both sides is one check-in, and settings are joined',async t=>{
  const {computer,phone,there,here,sync,onPhone,onComputer}=await pair(t);
  const habit=await computer.save(there,{kind:'habit',title:'Stretch'});await sync();
  await computer.save(there,{kind:'habitLog',title:'Stretch',parent:habit.id,date:'2026-05-04'});await phone.save(here,{kind:'habitLog',title:'Stretch',parent:habit.id,date:'2026-05-04'});
  await computer.json('profile',{method:'PUT',cookie:there,body:{chapter:'Spring'}});await phone.json('profile',{method:'PUT',cookie:here,body:{mascot:'Pip'}});
  await sync();
  for(const list of [await onPhone(),await onComputer()])assert.equal(list.filter(record=>record.kind==='habitLog').length,1);
  for(const app of [[computer,there],[phone,here]]){const {profile}=await app[0].json('workspace',{cookie:app[1]});assert.deepEqual([profile.chapter,profile.mascot],['Spring','Pip']);}
});
test('many removals at once wait for an answer',async t=>{
  const {computer,there,sync,onPhone,onComputer}=await pair(t);
  for(let index=0;index<30;index++)await computer.save(there,{kind:'task',title:'Task '+index});
  await sync();
  for(const record of await onComputer())await computer.request('records/'+record.id+'?version='+record.version,{method:'DELETE',cookie:there});
  assert.equal((await sync()).hold,30);assert.equal((await onPhone()).length,30);
  assert.equal((await sync({removals:'keep'})).hold,0);assert.equal((await onComputer()).length,30,'they come back');
});
test('an account started on the phone can be connected later, and things only a computer can do are passed on',async t=>{
  const {computer,phone}=await pair(t,{signIn:false});
  const here=await phone.register('Grace');
  await phone.save(here,{kind:'task',title:'On my own'});
  await phone.request('calendar-link',{method:'POST',cookie:here,body:{},expected:503});
  await phone.json('phone/connect',{method:'POST',cookie:here,body:{password}});
  const there=(await computer.request('login',{method:'POST',body:{email:'grace@example.test',password}})).headers.get('set-cookie').split(';')[0];
  assert.ok(named(await computer.all(there),'On my own'));
  const {path:address}=await phone.json('calendar-link',{method:'POST',cookie:here,body:{},expected:201});
  assert.equal((await computer.request(address.slice(1),{root:'/'})).status,200);
  await phone.request('register',{method:'POST',body:{name:'Ada',email:'ada@example.test',password},expected:409});
});
test('another account’s key, or none, opens nothing',async t=>{
  const {computer}=await pair(t,{signIn:false});
  await computer.request('twin',{expected:401});
  const answer=await fetch(computer.origin+'/api/workspace',{headers:{authorization:'Bearer '+'0'.repeat(64)}});assert.equal(answer.status,401);
  const other=await computer.register('Eve');
  await computer.request('twin',{cookie:other,expected:401});
});
