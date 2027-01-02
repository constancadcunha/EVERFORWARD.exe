import assert from 'node:assert/strict';
import { existsSync,readdirSync } from 'node:fs';
import test from 'node:test';
import { demoWorkspace } from '../src/demo.js';
import { keptInJar } from '../src/engine.js';
import { readPdf } from '../src/documents.js';
import { paints,places,sizes } from '../src/scenes.js';
import { computerOnly,fake,start } from './helpers.mjs';

const picture=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==','base64');

test('every room and object the interface names has been painted',()=>{
  for(const name of [...Object.keys(places),...Object.keys(sizes)])assert.ok(existsSync(new URL('../public/rooms/'+name+'.png',import.meta.url)),name);
  for(const [room,colors] of Object.entries(paints)){assert.ok(colors.length>=5,room);for(const color of colors)assert.ok(existsSync(new URL('../public/rooms/walls/'+room+'-'+color+'.png',import.meta.url)),room+' in '+color);}
  for(const [name,spots] of Object.entries(places))for(const [spot,[x,y,w,h]] of Object.entries(spots))assert.ok(x>=0&&y>=0&&x+w<=(name.endsWith('Tall')?240:480)&&y+h<=(name.endsWith('Tall')?420:270),name+' '+spot+' stands inside the room');
  assert.ok(readdirSync(new URL('../public/rooms/',import.meta.url)).length>50);
});

test('a decorated room keeps its picture, and rejects someone else’s',async t=>{
  const app=await start(t);
  const one=await app.register('One'),two=await app.register('Two');
  const {id}=await app.json('files?name=print.png&photo=1',{method:'POST',cookie:one,body:new Uint8Array(picture),expected:201});
  const rooms={music:{light:'evening',items:[{id:'a',asset:id,x:20,y:20,w:12},{id:'b',sprite:'star',x:50,y:10,w:6}]}};
  await app.request('profile',{method:'PUT',cookie:two,body:{rooms},expected:400});
  await app.request('profile',{method:'PUT',cookie:one,body:{rooms:{attic:{}}},expected:400});
  await app.request('profile',{method:'PUT',cookie:one,body:{rooms}});
  await app.request('files/'+id,{method:'DELETE',cookie:one}).catch(()=>{});
  await app.request('assets/'+id,{cookie:one});
  assert.deepEqual((await app.json('workspace',{cookie:one})).profile.rooms,rooms);
  assert.deepEqual((await app.json('workspace',{cookie:two})).profile.rooms,{});
});

test('albums, films and books keep what their rooms need',async t=>{
  const app=await start(t);
  const cookie=await app.register('One');
  const album=await app.save(cookie,{kind:'album',title:'An album',data:{mood:['Rainy'],apple:12,tracks:[{title:'First',seconds:200}],listens:[{when:'2027-01-05'}]}});
  assert.equal(album.data.tracks[0].title,'First');
  assert.deepEqual(album.data.mood,['Rainy']);
  const film=await app.save(cookie,{kind:'movie',title:'A film',data:{year:1999,synopsis:'Two people meet.',trailer:'https://www.youtube.com/watch?v=abcdefghijk'}});
  assert.equal(film.data.synopsis,'Two people meet.');
  assert.match(film.data.trailer,/abcdefghijk/);
});

test('the fictional example is valid, says it is fictional, and carries no dates from the wrong day',async t=>{
  const app=await start(t);
  const cookie=await app.register('One');
  for(const today of ['2027-03-01','2028-02-29','2026-12-31']){
    const {profile,records,demo}=demoWorkspace(today,'Europe/Lisbon');
    assert.equal(demo,true);
    assert.equal(new Set(records.map(entry=>entry.id)).size,records.length);
    const ids=new Set(records.map(entry=>entry.id));
    for(const entry of records){assert.ok(!entry.parent||ids.has(entry.parent),entry.title);assert.ok(!/undefined|NaN/.test(JSON.stringify(entry)),entry.title);}
    assert.ok(!records.some(entry=>entry.kind==='transaction'&&(entry.date.slice(0,7)!==today.slice(0,7)||entry.date>today)));
    await app.request('profile',{method:'PUT',cookie,body:profile});
    // The server applies every rule a form would. The account exists only in this test.
    const {added}=await app.json('restore',{method:'POST',cookie,body:{schema:1,records,assets:[]}});
    assert.equal(added,records.length);
  }
});

test('trailer and album lookups need an account and sensible questions',async t=>{
  const app=await start(t);
  await app.request('trailer?title=x&kind=movie',{expected:401});
  await app.request('tracks?title=x',{expected:401});
  const cookie=await app.register('One');
  await app.request('trailer?title=x&kind=song',{cookie,expected:400});
  await app.request('tracks?title=',{cookie,expected:400});
});

test('the text reader is served from here, and only its own files are',{skip:computerOnly},async t=>{
  const app=await start(t);
  for(const path of ['/ocr/worker.min.js','/ocr/core/tesseract-core-simd-lstm.wasm.js','/ocr/lang/eng.traineddata.gz','/ocr/lang/por.traineddata.gz']){
    const response=await app.request(path,{root:''});
    assert.match(response.headers.get('content-security-policy'),/wasm-unsafe-eval/);
    await response.arrayBuffer();
  }
  for(const path of ['/ocr/core/package.json','/ocr/lang/..%2f..%2fpackage.json','/ocr/core/..%2f..%2fexpress%2findex.js','/ocr/README.md'])await app.request(path,{root:'',expected:404});
});

test('page pictures go to AI only after agreement, and nothing is stored',{skip:computerOnly},async t=>{
  const asked=[];
  let reply='Dear Ana,\n[unclear] on Sunday';
  const model=await fake(t,({body})=>{asked.push(JSON.parse(body));return {content:{output:[{type:'message',content:[{type:'output_text',text:reply}]}]}};});
  const off=await start(t);
  const page='data:image/png;base64,'+picture.toString('base64');
  const refusal=await off.json('read-picture',{method:'POST',cookie:await off.register('One'),body:{allowProvider:true,pages:[page]},expected:503});
  assert.match(refusal.error,/isn’t set up/);
  const app=await start(t,{EVERFORWARD_OPENAI_API_KEY:'test-key',EVERFORWARD_OPENAI_MODEL:'test-model',EVERFORWARD_OPENAI_BASE_URL:model});
  const cookie=await app.register('One');
  const read=(body,expected=200)=>app.json('read-picture',{method:'POST',cookie,body,expected});
  await read({pages:[page]},400);
  await read({allowProvider:true,pages:['https://example.test/a.png']},400);
  await read({allowProvider:true,pages:Array(5).fill(page)},400);
  await app.request('read-picture',{method:'POST',body:{allowProvider:true,pages:[page]},expected:401});
  assert.equal(asked.length,0);
  assert.equal((await read({allowProvider:true,pages:[page]})).text,reply);
  assert.equal(asked[0].store,false);
  assert.equal(asked[0].input[0].content[0].type,'input_image');
  reply='[none]';
  await read({allowProvider:true,pages:[page]},503);
  assert.deepEqual(await app.all(cookie),[]);
});

test('a scanned PDF says it has no text instead of inventing some',async()=>{
  const pdf=`%PDF-1.4
1 0 obj<</Type/Catalog/Pages 2 0 R>>endobj
2 0 obj<</Type/Pages/Kids[3 0 R]/Count 1>>endobj
3 0 obj<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]>>endobj
trailer<</Root 1 0 R>>`;
  await assert.rejects(readPdf(new TextEncoder().encode(pdf)),error=>error.scanned===true);
});

test('the memory jar holds the past, not plans or private records',()=>{
  const entry=(title,fields)=>({title,data:{},date:'',...fields});
  const kept=keptInJar([entry('Snow',{kind:'memory',date:'2026-01-05'}),entry('Undated',{kind:'memory'}),entry('Next month',{kind:'trip',date:'2027-02-01'}),entry('Someday',{kind:'trip'}),entry('Secret',{kind:'memory',data:{private:true}}),entry('Shopping',{kind:'task'})],'2027-01-01');
  assert.deepEqual(kept.map(item=>item.title),['Snow','Undated']);
});
