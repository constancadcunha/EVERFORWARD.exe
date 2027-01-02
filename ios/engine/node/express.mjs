// Just enough of Express for server.mjs to run unchanged. Requests come from the app’s own pages and answers go back to them.
const kinds={html:'text/html',json:'application/json'};
const withCharset=type=>/^(text\/|application\/(json|x-ndjson))/.test(type)&&!/charset/.test(type)?type+'; charset=utf-8':type;
function matcher(path,prefix) {
  if(path===undefined)return ()=>({});
  if(path instanceof RegExp)return address=>path.test(address)?{}:null;
  const names=[];
  const source=path.split('/').map(part=>part[0]===':'?(names.push([part.slice(1)]),'([^/]+)'):part[0]==='*'?(names.push([part.slice(1),true]),'(.+)'):part.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('/');
  const test=new RegExp('^'+source+(prefix?'(?=/|$)':'/?$'));
  return address=>{const found=address.match(test);return found&&Object.fromEntries(names.map(([name,many],index)=>[name,many?found[index+1].split('/').map(decodeURIComponent):decodeURIComponent(found[index+1])]));};
}
const sizeOf=text=>typeof text==='number'?text:parseFloat(text)*({kb:1024,mb:1048576}[text.replace(/[\d.]/g,'')]||1);
class Answer {
  statusCode=200;headers={};sent=false;destroyed=false;
  constructor(id,req){this.id=id;this.req=req;}
  status(code){this.statusCode=code;return this;}
  set(name,value){if(typeof name==='object')for(const key in name)this.set(key,name[key]);else this.headers[name.toLowerCase()]=String(value);return this;}
  get(name){return this.headers[name.toLowerCase()];}
  type(name){return this.set('content-type',withCharset(kinds[name]||name));}
  attachment(name){if(name)this.set('content-disposition',`attachment; filename="${name.replace(/[^\x20-\x7e]|["\\]/g,'_')}"; filename*=UTF-8''${encodeURIComponent(name)}`);else this.set('content-disposition','attachment');return this;}
  cookie(name,value){return this.set('set-cookie',`${name}=${value}; Path=/; HttpOnly`);}
  clearCookie(name){return this.set('set-cookie',name+'=; Path=/; Max-Age=0');}
  start(){if(!this.sent){this.sent=true;native.answer(this.id,this.statusCode,JSON.stringify(this.headers));}}
  write(part){if(part!==undefined&&part!==null&&part!==''){this.start();native.answerPart(this.id,typeof part==='string'?part:new Uint8Array(part).slice().buffer);}return true;}
  once(){return this;}
  end(part){if(part!==undefined)this.write(part);this.start();native.answerEnd(this.id);return this;}
  json(value){if(!this.get('content-type'))this.type('json');return this.end(JSON.stringify(value));}
  send(value){if(!this.get('content-type'))this.type(typeof value==='string'?'html':'application/octet-stream');return this.end(value);}
  sendStatus(code){return this.status(code).type('text/plain').send(String(code));}
  sendFile(path,{headers={}}={}){this.set(headers);this.sent=true;native.answerFile(this.id,this.statusCode,JSON.stringify(this.headers),path);return this;}
}
export let current;
export default function express() {
  const layers=[];
  const add=(method,prefix)=>(path,...handlers)=>{if(typeof path==='function'){handlers.unshift(path);path=undefined;}layers.push({method,prefix,path,mount:prefix&&path||'',match:matcher(path,prefix),handlers:handlers.flat()});return app;};
  const app=current={disable(){},set(){},use:add('',true),get:add('GET'),post:add('POST'),put:add('PUT'),delete:add('DELETE'),
    listen(_port,_host,ready){app.ready=true;ready?.();},
    async handle(id,method,address,headers,body) {
      const url=new URL(address,'http://phone');
      const req={method,url:url.pathname+url.search,originalUrl:url.pathname+url.search,headers,ip:'phone',params:{},query:Object.fromEntries(url.searchParams),get:name=>headers[name.toLowerCase()],async *[Symbol.asyncIterator](){if(body?.byteLength)yield Buffer.from(body);},raw:body};
      const res=new Answer(id,req);
      let problem=null;
      for(const layer of layers){
        if(res.sent)return;
        if(layer.method&&layer.method!==(method==='HEAD'?'GET':method))continue;
        const found=layer.match(url.pathname);if(!found)continue;
        for(const handler of layer.handlers){
          if(Boolean(problem)!==(handler.length===4))continue;
          req.params=layer.method?found:req.params;req.path=layer.mount?url.pathname.slice(layer.mount.length)||'/':url.pathname;
          // A step either calls `next`, or answers and is finished.
          const onward=await new Promise(move=>{
            const next=error=>move({error});
            try{Promise.resolve(problem?handler(problem,req,res,next):handler(req,res,next)).then(()=>{if(res.sent)move(null);},error=>move({error}));}catch(error){move({error});}
          });
          if(!onward)return;
          problem=onward.error||null;
        }
      }
      if(!res.sent)res.status(problem?500:404).type('text/plain').send(problem?'Error':'Not found');
    }};
  return app;
}
express.static=()=>(_req,_res,next)=>next();
express.json=({limit='100kb',type}={})=>(req,_res,next)=>{
  if(req.body!==undefined||!req.raw?.byteLength||!type&&!/^application\/json/.test(req.get('content-type')||''))return next();
  if(req.raw.byteLength>sizeOf(limit))return next(Object.assign(new Error('request entity too large'),{status:413,type:'entity.too.large'}));
  try{req.body=JSON.parse(Buffer.from(req.raw).toString('utf8'));}catch(error){return next(Object.assign(error,{status:400,type:'entity.parse.failed'}));}
  next();
};
