// Runs the phone's own copy of the server with Node standing in for the iPhone, so the same tests can question both.
// Nothing of Node is visible to the engine: like on the phone, it only gets what `native` hands it.
import {argon2,createHash,randomBytes} from 'node:crypto';
import {lookup} from 'node:dns';
import * as fs from 'node:fs';
import http from 'node:http';
import {DatabaseSync} from 'node:sqlite';
import vm from 'node:vm';

const context=vm.createContext({});
vm.runInContext('delete globalThis.SharedArrayBuffer',context);
const shelf=vm.runInContext('size=>new ArrayBuffer(size)',context);
const give=bytes=>{const made=shelf(bytes.length);new Uint8Array(made).set(bytes);return made;};
const bytesOf=value=>Buffer.from(new Uint8Array(value));
const attempt=run=>{try{run();return true;}catch{return false;}};
const databases=[],timers=new Map(),waiting=new Map();
const settings=Object.fromEntries(Object.entries(process.env).filter(([name])=>name.startsWith('EVERFORWARD_')));
let count=0,engine;
const safely=run=>{try{run();}catch(error){console.error(error);}};
context.native={
  changed(){},
  settings:vm.runInContext('('+JSON.stringify(settings)+')',context),
  log:(level,text)=>level==='error'?console.error(text):console.log(text),
  timer:(id,ms,repeat)=>timers.set(id,(repeat?setInterval:setTimeout)(()=>safely(()=>engine.fire(id)),ms)),
  stopTimer:id=>{clearTimeout(timers.get(id));timers.delete(id);},
  encode:text=>give(Buffer.from(text)),decode:(bytes,name)=>new TextDecoder(name,{ignoreBOM:true}).decode(bytesOf(bytes)),
  knows:name=>attempt(()=>new TextDecoder(name)),base64:bytes=>bytesOf(bytes).toString('base64'),fromBase64:text=>give(Buffer.from(text,'base64')),
  randomBytes:size=>give(randomBytes(size)),sha256:bytes=>give(createHash('sha256').update(bytesOf(bytes)).digest()),
  argon2:(message,nonce,memory,passes,tagLength,done)=>argon2('argon2id',{message:bytesOf(message),nonce:bytesOf(nonce),memory,passes,parallelism:1,tagLength},(error,key)=>done(error?null:give(key))),
  openDatabase:path=>databases.push(new DatabaseSync(path))-1,
  runSql:(handle,sql)=>{try{databases[handle].exec(sql);return '';}catch(error){return error.message;}},
  sql(handle,sql,values,all){
    try{
      const ready=databases[handle].prepare(sql),given=JSON.parse(values).map(value=>value?.bytes!==undefined?Buffer.from(value.bytes,'base64'):value);
      const plain=row=>Object.fromEntries(Object.entries(row).map(([name,value])=>[name,value instanceof Uint8Array?{bytes:Buffer.from(value).toString('base64')}:value]));
      if(!ready.columns().length){const {changes,lastInsertRowid}=ready.run(...given);return JSON.stringify({rows:[],changes:Number(changes),last:Number(lastInsertRowid)});}
      const rows=all?ready.all(...given):[ready.get(...given)].filter(Boolean);
      return JSON.stringify({rows:rows.map(plain),changes:0,last:0});
    }catch(error){return JSON.stringify({error:error.message});}
  },
  makeFolder:path=>attempt(()=>fs.mkdirSync(path,{recursive:true})),exists:path=>fs.existsSync(path),
  readFile:path=>{try{return give(fs.readFileSync(path));}catch{return null;}},
  readHead:(path,size)=>{try{return give(fs.readFileSync(path).subarray(0,size));}catch{return null;}},
  writeFile:(path,bytes,append)=>attempt(()=>(append?fs.appendFileSync:fs.writeFileSync)(path,bytesOf(bytes))),
  move:(from,to)=>attempt(()=>fs.renameSync(from,to)),remove:path=>attempt(()=>fs.rmSync(path,{recursive:true,force:true})),
  resolveHost:(host,done)=>lookup(host,{all:true},(error,found)=>done(JSON.stringify(error?[]:found.map(item=>item.address)))),
  http(text,body,done){
    const {computer,url,method,headers,timeout,limit}=JSON.parse(text);
    const address=computer?process.env.EVERFORWARD_COMPUTER&&process.env.EVERFORWARD_COMPUTER+url:url;
    if(!address)return setImmediate(()=>done(JSON.stringify({error:'Unreachable'}),null));
    fetch(address,{method,headers:computer?{...headers,origin:process.env.EVERFORWARD_COMPUTER}:headers,body:body?bytesOf(body):undefined,redirect:'manual',signal:AbortSignal.timeout(timeout)}).then(async answer=>{
      const bytes=Buffer.from(await answer.arrayBuffer());
      if(bytes.length>limit)throw new Error('Too large');
      done(JSON.stringify({status:answer.status,headers:Object.fromEntries(answer.headers)}),give(bytes));
    }).catch(error=>done(JSON.stringify({error:error.message}),null));
  },
  answer(id,status,headers){waiting.get(id)?.writeHead(status,JSON.parse(headers));},
  answerPart(id,part){waiting.get(id)?.write(typeof part==='string'?part:bytesOf(part));},
  answerEnd(id){waiting.get(id)?.end();waiting.delete(id);},
  answerFile(id,status,headers,path){const answer=waiting.get(id);waiting.delete(id);try{const bytes=fs.readFileSync(path);answer.writeHead(status,JSON.parse(headers)).end(bytes);}catch{answer.writeHead(404).end();}},
};
vm.runInContext(fs.readFileSync(process.env.PHONE_ENGINE,'utf8').replace(/^(var|const|let) everforward=/,'globalThis.everforward='),context,{filename:'engine.js'});
engine=context.everforward;
http.createServer(async(request,answer)=>{
  const parts=[];for await(const part of request)parts.push(part);
  const id=++count,body=Buffer.concat(parts);waiting.set(id,answer);
  engine.handle(id,request.method,request.url,JSON.stringify(request.headers),body.length?give(body):null);
}).listen(Number(process.env.PORT),'127.0.0.1',()=>console.log('ready'));
