import { randomBytes } from 'node:crypto';
import { z } from 'zod';

// Both sides must keep their records the same way before anything is compared.
export const protocol=9;
const payloadKind=text=>{try{return JSON.parse(text).kind;}catch{return '';}};

// The same account on two devices. This side answers; the phone decides what to ask, in `phone.mjs`.
export function twinService({app,express,query,transaction,hash,problem,files,profile,profileSchema,recordSchema,cleanDetails,removeRecord,dropUnused,assetIds,profilePhotos,needAccount,limitAuth,checkLogin,features}) {
  const owner=token=>{
    const digest=hash(token),row=query('SELECT owner FROM twins WHERE digest=?').get(digest);
    if(row)query('UPDATE twins SET seen=? WHERE digest=?').run(Date.now(),digest);
    return row?.owner;
  };
  const index=who=>{
    const settings=JSON.stringify(profile(who));
    return {schema:protocol,features:features(),profile:JSON.parse(settings),stamp:hash(settings),
      records:query('SELECT id,version FROM records WHERE owner=?').all(who).map(row=>[row.id,row.version]),
      assets:query('SELECT id,name FROM assets WHERE owner=?').all(who).map(row=>[row.id,row.name])};
  };
  const read=(who,ids)=>ids.map(id=>{
    const row=query('SELECT id,version,payload,created,updated FROM records WHERE owner=? AND id=?').get(who,id);
    return row&&{...row,revisions:query('SELECT version,payload,edited FROM record_revisions WHERE owner=? AND record_id=?').all(who,id)};
  }).filter(Boolean);
  // What arrives from another device passes the same checks as anything typed here.
  function checked(payload) {
    const raw=JSON.parse(payload),result=recordSchema.safeParse(raw);
    if(!result.success)return null;
    try{return JSON.stringify({...raw,data:cleanDetails(raw.kind,raw.data||{})});}catch{return null;}
  }
  // Everything is compared with the versions the other device saw. If one record has moved on, nothing at all is written.
  function apply(who,{upserts=[],removals=[],settings=null},trusted=false) {
    return transaction(()=>{
      const version=id=>query('SELECT version FROM records WHERE owner=? AND id=?').get(who,id)?.version||0;
      if([...upserts,...removals].some(item=>version(item.id)!==item.expected))throw problem(409,'Something changed in the meantime.');
      if(settings&&settings.stamp!==hash(JSON.stringify(profile(who))))throw problem(409,'Something changed in the meantime.');
      const versions={},refused=[],loose=[];
      for(const item of upserts){
        const payload=trusted?item.payload:checked(item.payload);
        const old=query('SELECT payload FROM records WHERE owner=? AND id=?').get(who,item.id);
        if(!payload||old&&payloadKind(old.payload)!==payloadKind(payload)){refused.push(item.id);continue;}
        if(old){
          query('UPDATE records SET payload=?,updated=?,version=version+1 WHERE owner=? AND id=?').run(payload,item.updated,who,item.id);
          loose.push(...assetIds(JSON.parse(old.payload)));
        }else{
          query('INSERT INTO records VALUES (?,?,?,?,?,?)').run(who,item.id,payload,Math.max(1,...(item.revisions||[]).map(row=>row.version+1)),item.created,item.updated);
          for(const row of item.revisions||[])query('INSERT OR IGNORE INTO record_revisions VALUES (?,?,?,?,?)').run(who,item.id,row.version,row.payload,row.edited);
        }
        versions[item.id]=version(item.id);
      }
      if(settings){
        const next=profileSchema.parse(settings.profile);
        query('UPDATE accounts SET profile=? WHERE id=?').run(JSON.stringify(next),who);
      }
      for(const {id} of removals)removeRecord(who,id);
      dropUnused(who,[...new Set(loose)]);
      return {versions,refused};
    });
  }

  app.post('/api/twin/link',limitAuth,async(req,res)=>{
    const {name}=z.object({name:z.string().trim().min(1).max(60)}).parse({name:req.body?.name});
    const account=await checkLogin(req.body);
    if(!account)throw problem(401,'Check your email and password.');
    const token=randomBytes(32).toString('hex');
    query('INSERT INTO twins (digest,id,owner,name,created,seen) VALUES (?,?,?,?,?,?)').run(hash(token),randomBytes(8).toString('hex'),account.id,name,Date.now(),Date.now());
    res.status(201).json({token,schema:protocol,profile:profile(account.id)});
  });
  app.get('/api/twins',needAccount,(req,res)=>res.json(query('SELECT id,name,created,seen FROM twins WHERE owner=? ORDER BY created').all(req.owner)));
  app.delete('/api/twins/:id',needAccount,(req,res)=>{query('DELETE FROM twins WHERE owner=? AND id=?').run(req.owner,req.params.id);res.json({});});
  const needTwin=(req,_res,next)=>{if(!req.twin)throw problem(401,'Connect this device first.');next();};
  app.delete('/api/twin/link',needTwin,(req,res)=>{query('DELETE FROM twins WHERE digest=?').run(req.twin);res.json({});});
  app.get('/api/twin',needTwin,(req,res)=>res.json(index(req.owner)));
  app.post('/api/twin/read',needTwin,(req,res)=>res.json(read(req.owner,z.object({ids:z.array(z.uuid()).max(200)}).parse(req.body).ids)));
  const row=z.object({version:z.number().int().positive(),payload:z.string().max(1000000),edited:z.iso.datetime()});
  const writing=z.object({
    upserts:z.array(z.object({id:z.uuid(),expected:z.number().int().min(0),payload:z.string().max(1000000),created:z.iso.datetime(),updated:z.iso.datetime(),revisions:z.array(row).max(5000).optional()})).max(100000),
    removals:z.array(z.object({id:z.uuid(),expected:z.number().int().positive()})).max(100000),
    settings:z.object({stamp:z.string().max(80),profile:z.record(z.string(),z.unknown())}).nullable(),
  });
  app.post('/api/twin/write',needTwin,express.json({limit:'200mb'}),(req,res)=>{
    const change=writing.parse(req.body);
    if(change.settings)for(const id of profilePhotos(profileSchema.parse(change.settings.profile)))if(!files.find(req.owner,id))throw problem(400,'That image is unavailable.');
    res.json(apply(req.owner,change));
  });
  app.put('/api/twin/files/:id',needTwin,async(req,res)=>{
    const id=z.uuid().parse(req.params.id),{name}=z.object({name:z.string().min(1).max(200)}).parse(req.query);
    const received=await files.receive(req,req.owner);
    if(files.find(req.owner,id))files.discard(received.path);else files.keep(req.owner,received,name,id);
    res.json({});
  });
  return {owner,index,read,apply};
}
