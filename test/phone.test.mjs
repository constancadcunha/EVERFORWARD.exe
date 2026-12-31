import assert from 'node:assert/strict';
import {spawn} from 'node:child_process';
import {createServer} from 'node:http';
import {existsSync,mkdtempSync,readFileSync,readdirSync,rmSync} from 'node:fs';
import https from 'node:https';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync} from 'node:child_process';
import test from 'node:test';

const openssl='/usr/bin/openssl';

test('the way in for a phone opens only for that phone, and keeps other sites out',{skip:!existsSync(openssl)&&'needs '+openssl},async t=>{
  const seen=[];
  const workspace=createServer((request,response)=>{seen.push(request.headers);response.setHeader('Set-Cookie','everforward=x; HttpOnly');response.end('hello');});
  await new Promise(done=>workspace.listen(0,'127.0.0.1',done));t.after(()=>workspace.close());
  const keys=mkdtempSync(join(tmpdir(),'everforward-phone-'));t.after(()=>rmSync(keys,{recursive:true,force:true}));
  const free=createServer();await new Promise(done=>free.listen(0,done));const port=free.address().port;await new Promise(done=>free.close(done));
  const way=spawn(process.execPath,[join(import.meta.dirname,'..','ios','connect.mjs')],{env:{...process.env,PHONE_KEYS:keys,PHONE_PORT:port,PORT:workspace.address().port},stdio:['ignore','pipe','inherit']});t.after(()=>way.kill());
  const address=/https:\S+/.exec(await new Promise(done=>way.stdout.once('data',data=>done(String(data)))))[0];

  const password=/<key>password<\/key><string>(\w+)/.exec(readFileSync(join(keys,'App','private','connection.plist'),'utf8'))[1];
  const pem=String(execFileSync(openssl,['pkcs12','-in',join(keys,'App','private','phone.p12'),'-passin','pass:'+password,'-nodes'],{stdio:['ignore','pipe','ignore']}));
  const ca=readFileSync(join(keys,'private','computer.crt'));
  const ask=(options={},headers={})=>new Promise((done,fail)=>https.request({host:'127.0.0.1',servername:new URL(address).hostname,port,ca,agent:false,headers,...options},response=>{response.resume();response.on('end',()=>done(response));}).on('error',fail).end());

  await assert.rejects(ask(),'a device without the phone’s certificate gets nothing');assert.equal(seen.length,0);
  const answer=await ask({key:pem,cert:pem},{origin:address});assert.equal(answer.statusCode,200);assert.match(answer.headers['set-cookie'][0],/; Secure$/);
  assert.equal(seen[0].origin,'http://'+seen[0].host,'the phone’s own page counts as the workspace');
  await ask({key:pem,cert:pem},{origin:'https://elsewhere.example'});assert.equal(seen[1].origin,'https://elsewhere.example','another site is still another site');
  assert.ok(!readdirSync(join(keys,'private')).some(name=>['phone.key','password'].includes(name)),'the phone’s key stays only in the app');
});
