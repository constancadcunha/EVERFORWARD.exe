import { createWriteStream, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import { open } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { join, resolve } from 'node:path';
import { Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';

const megabytes=(name,fallback,max)=>Math.min(max,Math.max(1,Number(process.env[name])||fallback))*1024*1024;
// Node cannot hold a string longer than about 512 MB, so a single file stays small enough to survive a backup.
export const limits={file:megabytes('EVERFORWARD_FILE_LIMIT_MB',100,300),workspace:megabytes('EVERFORWARD_STORAGE_LIMIT_MB',5120,10*1024*1024)};
export const viewable=['image/png','image/jpeg','image/webp','image/gif','audio/mpeg','audio/mp4','audio/ogg','audio/wav','audio/webm','video/mp4','video/webm','video/quicktime'];

export function sniff(bytes) {
  const ascii=(start,end)=>bytes.subarray(start,end).toString('latin1');
  if(bytes.subarray(0,8).equals(Buffer.from('89504e470d0a1a0a','hex')))return 'image/png';
  if(bytes.subarray(0,3).equals(Buffer.from('ffd8ff','hex')))return 'image/jpeg';
  if(ascii(0,4)==='RIFF')return {WEBP:'image/webp','WAVE':'audio/wav'}[ascii(8,12)]||'application/octet-stream';
  if(/^GIF8[79]a/.test(ascii(0,6)))return 'image/gif';
  if(ascii(0,4)==='OggS')return 'audio/ogg';
  if(ascii(0,3)==='ID3'||bytes[0]===0xff&&(bytes[1]&0xe6)===0xe2)return 'audio/mpeg';
  if(bytes.subarray(0,4).equals(Buffer.from('1a45dfa3','hex')))return 'video/webm';
  if(ascii(4,8)==='ftyp'){
    const brand=ascii(8,12);
    if(/^M4[AB]/.test(brand))return 'audio/mp4';
    if(brand==='qt  ')return 'video/quicktime';
    if(/^(hei|hev|mif|avi)/.test(brand))return 'application/octet-stream';
    return 'video/mp4';
  }
  return 'application/octet-stream';
}

// New files live beside the database. Files saved by earlier versions stay inside it and keep working.
export function fileStore({database,query,problem}) {
  const root=resolve(process.env.EVERFORWARD_FILES||database+'-files');
  mkdirSync(join(root,'incoming'),{recursive:true,mode:0o700});
  const place=(owner,id)=>join(root,owner,id);
  const used=owner=>query("SELECT COALESCE(SUM(CASE WHEN path IS NULL THEN length(data) ELSE size END),0) AS bytes FROM assets WHERE owner=?").get(owner).bytes;
  function checkRoom(owner,size) {
    if(size>limits.file)throw problem(413,`This file is larger than the ${limits.file/1048576} MB limit.`);
    if(used(owner)+size>limits.workspace)throw problem(413,`Your workspace has reached its ${Math.round(limits.workspace/1048576)} MB storage limit.`);
  }
  async function receive(req,owner) {
    checkRoom(owner,Number(req.get('content-length'))||0);
    const path=join(root,'incoming',randomUUID());
    let size=0;
    const meter=new Transform({transform(chunk,_encoding,done){size+=chunk.length;done(size>limits.file?problem(413,`This file is larger than the ${limits.file/1048576} MB limit.`):null,chunk);}});
    try{
      await pipeline(req,meter,createWriteStream(path,{mode:0o600}));
      if(!size)throw problem(400,'Choose a nonempty file.');
      checkRoom(owner,size);
      const handle=await open(path);
      const head=Buffer.alloc(32);
      try{await handle.read(head,0,32,0);}finally{await handle.close();}
      return {path,size,type:sniff(head)};
    }catch(error){rmSync(path,{force:true});throw error;}
  }
  function keep(owner,{path,size,type},name,id=randomUUID()) {
    mkdirSync(join(root,owner),{recursive:true,mode:0o700});
    renameSync(path,place(owner,id));
    try{query('INSERT INTO assets (owner,id,name,type,data,path,size,created) VALUES (?,?,?,?,?,?,?,?)').run(owner,id,name,type,Buffer.alloc(0),id,size,Date.now());}
    catch(error){rmSync(place(owner,id),{force:true});throw error;}
    return {id,name,type,size};
  }
  function keepBytes(owner,bytes,name,id) {
    checkRoom(owner,bytes.length);
    const path=stage(bytes);
    return keep(owner,{path,size:bytes.length,type:sniff(bytes)},name,id);
  }
  function stage(bytes) {
    const path=join(root,'incoming',randomUUID());
    writeFileSync(path,bytes,{mode:0o600});
    return path;
  }
  const find=(owner,id)=>query('SELECT id,name,type,path,size,length(data) AS inside FROM assets WHERE owner=? AND id=?').get(owner,id);
  function read(owner,asset) {
    return asset.path?readFileSync(place(owner,asset.path)):Buffer.from(query('SELECT data FROM assets WHERE owner=? AND id=?').get(owner,asset.id).data);
  }
  function send(owner,asset,req,res,inline) {
    if(!inline||!viewable.includes(asset.type))res.attachment(asset.name);
    res.type(viewable.includes(asset.type)?asset.type:'application/octet-stream');
    res.set('Cache-Control','private, no-cache');
    if(asset.path)return res.sendFile(place(owner,asset.path),{dotfiles:'allow',cacheControl:false,headers:{'Content-Type':res.get('Content-Type')}});
    res.send(read(owner,asset));
  }
  function drop(owner,id) {
    const asset=find(owner,id);
    if(!asset)return;
    query('DELETE FROM assets WHERE owner=? AND id=?').run(owner,id);
    if(asset.path)rmSync(place(owner,asset.path),{force:true});
  }
  const removeOwner=owner=>rmSync(join(root,owner),{recursive:true,force:true});
  const unlink=(owner,id)=>rmSync(place(owner,id),{force:true});
  const discard=path=>rmSync(path,{force:true});
  // Uploads that were never attached to anything are abandoned drafts. Leave a month for offline edits to arrive.
  function sweep(inUse) {
    for(const {owner,id} of query('SELECT owner,id FROM assets WHERE created IS NOT NULL AND created<?').all(Date.now()-30*86400000))if(!inUse(owner,id))drop(owner,id);
  }
  return {limits,place,used,receive,keep,keepBytes,stage,find,read,send,drop,removeOwner,unlink,discard,sweep,checkRoom};
}
