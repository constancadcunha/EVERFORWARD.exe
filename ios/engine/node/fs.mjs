const missing=path=>Object.assign(new Error('No such file: '+path),{code:'ENOENT'});
const check=(ok,path)=>{if(!ok)throw missing(path);};
const whole=value=>{const copy=new Uint8Array(Buffer.from(value));return copy.slice().buffer;};
export const mkdirSync=path=>check(native.makeFolder(path),path);
export const existsSync=path=>native.exists(path);
export function readFileSync(path,encoding){const found=native.readFile(path);check(found,path);const value=Buffer.from(found);return encoding?value.toString(encoding):value;}
export const writeFileSync=(path,value)=>check(native.writeFile(path,whole(value),false),path);
export const renameSync=(from,to)=>check(native.move(from,to),from);
export const rmSync=path=>{native.remove(path);};
export const createWriteStream=path=>({start(){writeFileSync(path,new Uint8Array());},write(part){check(native.writeFile(path,whole(part),true),path);}});
export const open=async path=>{const head=native.readHead(path,64);check(head,path);return {read:async(into,offset,length,position)=>{Buffer.from(head).copy(into,offset,position,position+length);},close:async()=>{}};};
const none=()=>{throw new Error('Not on the phone.');};
export const copyFileSync=none,readdirSync=none,constants={};
