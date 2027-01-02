// What a bare JavaScript engine lacks. Loaded before anything else, because the libraries expect these to be there.
import './text.mjs';
import { Buffer } from 'buffer/';
import { URL,URLSearchParams } from 'whatwg-url';

const timers=new Map();let count=0;
const clock=repeat=>(run,ms=0,...rest)=>{const id=++count;timers.set(id,{run:()=>run(...rest),repeat});native.timer(id,Math.max(0,Number(ms)||0),repeat);return {id,unref(){return this;},ref(){return this;},[Symbol.toPrimitive]:()=>id};};
const stop=timer=>{const id=timer?.id??timer;if(timers.delete(id))native.stopTimer(id);};
export const fire=id=>{const timer=timers.get(id);if(!timer)return;if(!timer.repeat)timers.delete(id);timer.run();};

class Signal {
  aborted=false;reason=undefined;#heard=[];
  addEventListener(_type,run){this.#heard.push(run);}
  removeEventListener(_type,run){this.#heard=this.#heard.filter(item=>item!==run);}
  throwIfAborted(){if(this.aborted)throw this.reason;}
  stop(reason){if(this.aborted)return;this.aborted=true;this.reason=reason;for(const run of this.#heard)run();}
  static timeout(ms){const signal=new Signal();signal.ms=ms;return signal;}
}
const log=level=>(...parts)=>native.log(level,parts.map(part=>part instanceof Error?part.stack||part.message:typeof part==='string'?part:JSON.stringify(part)).join(' '));

// Long texts are turned into bytes and back by the phone itself, which is many times faster.
const slowText=Buffer.prototype.toString,slowFrom=Buffer.from;
Buffer.prototype.toString=function(encoding,start,end){const part=start===undefined&&end===undefined?this:this.subarray(start,end);return encoding==='base64'&&part.length>512?native.base64(new Uint8Array(part).buffer):(!encoding||encoding==='utf8'||encoding==='utf-8')&&part.length>512?native.decode(new Uint8Array(part).buffer,'utf-8'):slowText.call(part,encoding);};
Buffer.from=(value,encoding,length)=>typeof value==='string'&&value.length>512&&(encoding==='base64'||!encoding||encoding==='utf8')?slowFrom(encoding==='base64'?native.fromBase64(value):native.encode(value)):slowFrom(value,encoding,length);

// Asks the computer this app was installed from. Only the app itself knows the way there.
const askComputer=(method,path,{headers={},body=null,timeout=20000}={})=>new Promise((done,fail)=>native.http(JSON.stringify({computer:true,url:path,method,headers,timeout,limit:400*1024*1024}),body===null?null:new Uint8Array(Buffer.from(body)).buffer,(text,bytes)=>{const answer=JSON.parse(text);if(answer.error)fail(new Error(answer.error));else done({status:answer.status,headers:answer.headers,body:Buffer.from(bytes||new ArrayBuffer(0))});}));

Object.assign(globalThis,{
  askComputer,tellPages:()=>native.changed(),
  Buffer,URL,URLSearchParams,setTimeout:clock(false),setInterval:clock(true),clearTimeout:stop,clearInterval:stop,
  queueMicrotask:globalThis.queueMicrotask||(run=>Promise.resolve().then(run)),
  AbortSignal:Signal,AbortController:class{signal=new Signal();abort(reason){this.signal.stop(reason);}},
  console:{log:log('log'),info:log('log'),warn:log('warn'),error:log('error')},
  process:{env:{...native.settings,NODE_ENV:'phone'},argv:['node','server.mjs'],umask(){},platform:'ios',version:'v25.0.0',versions:{},nextTick:(run,...rest)=>Promise.resolve().then(()=>run(...rest))},
  structuredClone:globalThis.structuredClone||(value=>JSON.parse(JSON.stringify(value))),
});
