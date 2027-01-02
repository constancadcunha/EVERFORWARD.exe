import test from 'node:test';
import assert from 'node:assert/strict';
import { copyFile,cp,mkdir,mkdtemp,readFile,readdir,rm,stat } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { computerOnly,start } from './helpers.mjs';
import { backupService } from '../server/backups.mjs';

test('a daily backup can be restored on another server, with its files, and old days are cleared',async t=>{
  const app=await start(t),cookie=await app.register('Keeper');
  const picture=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==','base64');
  const asset=await app.json('files?name=garden.png&photo=1',{method:'POST',cookie,body:new Uint8Array(picture),expected:201});
  await app.save(cookie,{kind:'memory',title:'The garden in June',assets:[asset.id]});

  const folder=await mkdtemp(join(tmpdir(),'everforward-backup-'));
  t.after(()=>rm(folder,{recursive:true,force:true}));
  const db=new DatabaseSync(app.file);
  t.after(()=>db.close());
  const files={place:(owner,path)=>join(app.file+'-files',owner,path)};
  assert.equal(backupService({db,files}),null,'nothing is copied unless a folder is chosen');
  process.env.EVERFORWARD_BACKUPS=folder;process.env.EVERFORWARD_BACKUP_DAYS='2';
  t.after(()=>{delete process.env.EVERFORWARD_BACKUPS;delete process.env.EVERFORWARD_BACKUP_DAYS;});
  const service=backupService({db,files});
  await service.tick();
  const today=new Date().toISOString().slice(0,10),copy=join(folder,today,'everforward.sqlite');
  const made=(await stat(copy)).mtimeMs;
  await service.tick();
  assert.equal((await stat(copy)).mtimeMs,made,'one copy a day');

  // Two older days, a file no kept day mentions, and a folder that isn't a backup.
  for(const date of ['2020-01-01','2020-01-02']){await mkdir(join(folder,date));await copyFile(copy,join(folder,date,'everforward.sqlite'));}
  await mkdir(join(folder,'files','someone'));await copyFile(copy,join(folder,'files','someone','stray'));
  await mkdir(join(folder,'my own notes'));
  await rm(join(folder,today),{recursive:true});
  await service.tick();
  assert.deepEqual((await readdir(folder)).sort(),['2020-01-02',today,'files','my own notes'].sort());
  assert.deepEqual(await readdir(join(folder,'files','someone')),[]);

  const restored=await start(t,{},async file=>{await copyFile(copy,file);await cp(join(folder,'files'),file+'-files',{recursive:true});});
  const login=await restored.request('login',{method:'POST',body:{email:'keeper@example.test',password:'test-account-passphrase'}});
  const back=login.headers.get('set-cookie').split(';')[0];
  assert.deepEqual((await restored.all(back)).map(record=>record.title),['The garden in June']);
  const bytes=Buffer.from(await (await restored.request('assets/'+asset.id,{cookie:back})).arrayBuffer());
  assert.deepEqual(bytes,picture);
  assert.deepEqual(await readFile(copy).then(data=>data.subarray(0,15).toString()),'SQLite format 3');
});

test('the server makes a backup when it starts',{skip:computerOnly},async t=>{
  const folder=await mkdtemp(join(tmpdir(),'everforward-backup-'));
  t.after(()=>rm(folder,{recursive:true,force:true}));
  await start(t,{EVERFORWARD_BACKUPS:folder});
  const copy=join(folder,new Date().toISOString().slice(0,10),'everforward.sqlite');
  for(let tries=0;tries<40&&!await stat(copy).catch(()=>null);tries++)await new Promise(resolve=>setTimeout(resolve,50));
  assert.ok((await stat(copy)).size>0);
});
