// The remaining pieces of Node the workspace asks for, each only as far as it is used.
export const promisify=run=>(...values)=>new Promise((done,fail)=>run(...values,(error,result)=>error?fail(error):done(result)));
const tidy=path=>{const parts=[];for(const part of path.split('/'))if(part==='..')parts.pop();else if(part&&part!=='.')parts.push(part);return '/'+parts.join('/');};
export const join=(...parts)=>{const path=parts.filter(Boolean).join('/');return path.startsWith('/')?tidy(path):tidy(path).slice(1);};
export const resolve=(...parts)=>tidy(parts.reduce((path,part)=>part?.startsWith('/')?part:path+'/'+(part||''),'/'));
export const dirname=path=>path.slice(0,path.lastIndexOf('/'))||'/';
export class Transform {constructor({transform}){this.change=transform;}}
export async function pipeline(source,middle,end) {
  end.start();
  for await(const part of source)await new Promise((done,fail)=>middle.change(part,'buffer',(error,result)=>{if(error)return fail(error);try{if(result)end.write(result);done();}catch(problem){fail(problem);}}));
}
export const createInterface=({input})=>({async *[Symbol.asyncIterator]() {
  const parts=[];for await(const part of input)parts.push(part);
  const all=Buffer.concat(parts);let from=0;
  while(from<all.length){let to=all.indexOf(10,from);if(to<0)to=all.length;yield all.subarray(from,to).toString('utf8').replace(/\r$/,'');from=to+1;}
}});
export const isIP=text=>/^\d{1,3}(\.\d{1,3}){3}$/.test(text)&&text.split('.').every(part=>Number(part)<256)?4:/^[0-9a-f:.]+$/i.test(text)&&text.includes(':')?6:0;
const bitsOf=address=>{
  if(isIP(address)===4)return address.split('.').map(part=>Number(part).toString(2).padStart(8,'0')).join('');
  const four=address.match(/(.*:)(\d+\.\d+\.\d+\.\d+)$/);
  if(four){const parts=four[2].split('.').map(Number);address=four[1]+(parts[0]*256+parts[1]).toString(16)+':'+(parts[2]*256+parts[3]).toString(16);}
  const [left,right]=address.split('%')[0].split('::').map(side=>side?side.split(':'):[]);
  const all=right?[...left,...Array(8-left.length-right.length).fill('0'),...right]:left;
  return all.map(part=>parseInt(part,16).toString(2).padStart(16,'0')).join('');
};
export class BlockList {
  #rules=[];
  addSubnet(address,bits,family){this.#rules.push([family,bitsOf(address).slice(0,bits)]);}
  check(address,family){const bits=bitsOf(address);return this.#rules.some(([kind,start])=>kind===family&&bits.startsWith(start));}
}
// Names are looked up first and checked, and only then is the page asked for.
export const lookup=(host,_options,done)=>isIP(host)?done(null,[{address:host,family:isIP(host)}]):native.resolveHost(host,found=>{const list=JSON.parse(found);list.length?done(null,list.map(address=>({address,family:isIP(address)}))):done(new Error('Host not found'));});
export function request(url,{method='GET',headers={},lookup:look,signal}={},answered) {
  const heard={},response={},on=(list,name,run)=>{(list[name]??=[]).push(run);};
  let failed=false;
  const fail=error=>{if(!failed){failed=true;for(const run of heard.error||[])run(error);}};
  const made={on(name,run){on(heard,name,run);return made;},destroy:fail,end(body){
    const go=()=>native.http(JSON.stringify({url:url.href,method,headers,timeout:signal?.ms||15000,limit:16*1024*1024}),body===undefined?null:new Uint8Array(Buffer.from(body)).buffer,(text,bytes)=>{
      const result=JSON.parse(text);if(result.error)return fail(new Error(result.error));
      // The address that really answered is checked as well, in case a name changed its mind.
      if(result.address&&look){let refused=null;look(result.address.replace(/%.*/,''),{all:true},error=>{refused=error;});if(refused)return fail(refused);}
      answered({statusCode:result.status,headers:result.headers,resume(){},on(name,run){on(response,name,run);}});
      if(failed)return;
      const part=Buffer.from(bytes||new ArrayBuffer(0));
      for(const run of response.data||[])run(part);
      if(!failed)for(const run of response.end||[])run();
    });
    look?look(url.hostname.replace(/^\[|\]$/g,''),{all:true},error=>error?fail(error):go()):go();
  }};
  return made;
}
export const get=(url,options,answered)=>{const made=request(url,options,answered);Promise.resolve().then(()=>made.end());return made;};
export default {request,get,createTransport:()=>null};
