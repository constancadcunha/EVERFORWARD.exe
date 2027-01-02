import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { once } from 'node:events';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// PHONE_ENGINE=<file> asks the same questions of the copy that runs inside the iPhone app.
export const phoneHost=process.env.PHONE_HOST||'ios/engine/host.mjs';
// Some things only a computer that stays on can do. The phone passes them on, which test/twin.test.mjs covers.
export const computerOnly=process.env.PHONE_ENGINE?'only on a computer':false;
const usual=process.env.PHONE_ENGINE?phoneHost:'server.mjs';

// A stand-in for an outside service, on this machine only.
export async function fake(t,answer) {
  const server=createServer(async(req,res)=>{
    let body='';for await(const part of req)body+=part;
    const {status=200,type='application/json',headers={},content}=await answer({method:req.method,url:req.url,body,headers:req.headers});
    res.writeHead(status,{'Content-Type':type,...headers}).end(typeof content==='string'?content:JSON.stringify(content));
  }).listen(0,'127.0.0.1');
  await once(server,'listening');
  t.after(()=>new Promise(resolve=>{server.closeAllConnections();server.close(resolve);}));
  return 'http://127.0.0.1:'+server.address().port;
}
// Runs the real server with a database that is deleted afterwards.
export async function start(t,env={},prepare,program=usual) {
  const temp=await mkdtemp(join(tmpdir(),'everforward-test-'));
  const probe=createServer().listen(0,'127.0.0.1');
  await once(probe,'listening');
  const {port}=probe.address();
  await new Promise(resolve=>probe.close(resolve));
  const origin='http://127.0.0.1:'+port;
  const file=join(temp,'test.sqlite');
  await prepare?.(file);
  const server=spawn(process.execPath,[program],{stdio:['ignore','pipe','inherit'],env:{...process.env,PORT:String(port),HOST:'127.0.0.1',NODE_ENV:'test',EVERFORWARD_HTTPS:'0',EVERFORWARD_ORIGIN:origin,EVERFORWARD_DB:file,EVERFORWARD_FILES:'',EVERFORWARD_SMTP_URL:'',EVERFORWARD_OPENAI_API_KEY:'',EVERFORWARD_OPENAI_MODEL:'',...env}});
  t.after(async()=>{
    if(server.exitCode===null&&server.signalCode===null){server.kill();await once(server,'exit');}
    await rm(temp,{recursive:true,force:true});
  });
  await Promise.race([new Promise(done=>server.stdout.on('data',text=>{if(program==='server.mjs'||String(text).includes('ready'))done();})),once(server,'exit').then(([code])=>{throw new Error('Test server exited with code '+code);})]);
  const request=async(path,{method='GET',body,cookie,expected=200,root='/api/'}={})=>{
    const headers={origin};
    if(cookie)headers.cookie=cookie;
    const raw=body instanceof Uint8Array||typeof body==='string';
    if(body!==undefined)headers['content-type']=raw?'application/octet-stream':'application/json';
    const response=await fetch(origin+root+path,{method,headers,body:body===undefined||raw?body:JSON.stringify(body)});
    assert.equal(response.status,expected,method+' '+path+' '+(response.status!==expected?await response.clone().text():''));
    return response;
  };
  const json=(path,options)=>request(path,options).then(response=>response.json());
  const register=async name=>(await request('register',{method:'POST',body:{name,email:name.toLowerCase()+'@example.test',password:'test-account-passphrase'},expected:201})).headers.get('set-cookie').split(';')[0];
  const save=(cookie,body,expected=201)=>json('records',{method:'POST',cookie,body,expected});
  const all=cookie=>json('workspace',{cookie}).then(state=>state.records);
  return {origin,file,request,json,register,save,all};
}
