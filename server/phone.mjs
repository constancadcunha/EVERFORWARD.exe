import { randomBytes, randomUUID } from 'node:crypto';
import { z } from 'zod';
import { protocol } from './twin.mjs';

const canonical=value=>Array.isArray(value)?'['+value.map(canonical).join()+']':value&&typeof value==='object'?'{'+Object.keys(value).filter(key=>value[key]!==undefined).sort().map(key=>JSON.stringify(key)+':'+canonical(value[key])).join()+'}':JSON.stringify(value)??'null';
export const same=(a,b)=>canonical(a)===canonical(b);
const plain=value=>value&&typeof value==='object'&&!Array.isArray(value);

// Joins two versions of one thing. A part changed on one side only is taken from that side. When both changed the same part,
// the preferred side is used and the other one is handed back, so that it can be offered to the person.
export function join(base,mine,theirs,preferMine) {
  const lost={};
  const level=(old,a,b,path)=>{
    const result={};
    for(const key of new Set([...Object.keys(a),...Object.keys(b)])){
      let value;
      if(same(a[key],b[key]))value=a[key];
      else if(old&&same(a[key],old[key]))value=b[key];
      else if(old&&same(b[key],old[key]))value=a[key];
      else if(!path&&key==='data'&&plain(a[key])&&plain(b[key]))value=level(old&&(plain(old[key])?old[key]:{}),a[key],b[key],'data.');
      else{value=preferMine?a[key]:b[key];lost[path+key]=(preferMine?b[key]:a[key])??null;}
      if(value!==undefined)result[key]=value;
    }
    return result;
  };
  return {result:level(base,mine,theirs,''),lost};
}
// Two check-ins for the same habit and day, or two budgets for the same month, are one thing that was written down twice.
function twinKey(record) {
  if(['habitLog','taskLog'].includes(record.kind))return [record.kind,record.parent,record.date].join('|');
  if(record.kind==='budgetLimit')return [record.kind,record.date.slice(0,7),record.category.toLowerCase(),record.currency,record.data?.plan||'Spending'].join('|');
  return '';
}

// Runs only inside the iPhone app. Everything is kept on the phone, and is brought into step with the computer whenever it answers.
export function phoneService({app,db,query,transaction,problem,files,twins,hash,profile,recordSchema,cleanDetails,assetIds,profilePhotos,needAccount,checkLogin,setPassword,addAccount,ask,changed}) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS twin_links (owner TEXT PRIMARY KEY REFERENCES accounts(id) ON DELETE CASCADE, token TEXT NOT NULL, synced INTEGER NOT NULL DEFAULT 0, features TEXT NOT NULL DEFAULT '{}', profile TEXT, refused TEXT NOT NULL DEFAULT '[]', hold INTEGER NOT NULL DEFAULT 0, error TEXT NOT NULL DEFAULT '');
    CREATE TABLE IF NOT EXISTS twin_base (owner TEXT NOT NULL REFERENCES twin_links(owner) ON DELETE CASCADE, id TEXT NOT NULL, payload TEXT NOT NULL, there INTEGER NOT NULL, here INTEGER NOT NULL, PRIMARY KEY(owner,id));
    CREATE TABLE IF NOT EXISTS twin_kept (id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, record TEXT NOT NULL, side TEXT NOT NULL, parts TEXT NOT NULL, created INTEGER NOT NULL);
  `);
  const linkOf=owner=>query('SELECT * FROM twin_links WHERE owner=?').get(owner);
  const away=()=>problem(503,'Your computer isn’t answering. It has to be on, on the same Wi-Fi, with EVERFORWARD.exe running.');
  let reachable=null;
  async function call(link,method,path,{json,body,type,timeout}={}) {
    const headers={};
    if(link)headers.authorization='Bearer '+link.token;
    if(json!==undefined||type)headers['content-type']=type||'application/json';
    let answer;
    try{answer=await ask(method,path,{headers,body:json!==undefined?JSON.stringify(json):body??null,timeout});reachable=answer.status!==502;}
    catch{reachable=false;}
    if(!reachable)throw Object.assign(away(),{away:true});
    return answer;
  }
  async function need(link,method,path,options) {
    const answer=await call(link,method,path,options);
    if(answer.status>=400){
      if(answer.status===404&&path.startsWith('/api/twin'))throw Object.assign(problem(409,'Your computer is still running an older version. Restart EVERFORWARD.exe there, then try again.'),{there:404});
      let message='';try{message=JSON.parse(answer.body.toString('utf8')).error;}catch{/* Not one of ours. */}
      throw Object.assign(problem(answer.status,message||'Your computer could not answer.'),{there:answer.status});
    }
    return answer;
  }
  const read=async(...request)=>JSON.parse((await need(...request)).body.toString('utf8'));

  const fits=record=>{try{if(!recordSchema.safeParse(record).success)return false;cleanDetails(record.kind,record.data||{});return true;}catch{return false;}};
  function merge(base,mine,theirs) {
    const preferMine=mine.updated>=theirs.updated,a=JSON.parse(mine.payload),b=JSON.parse(theirs.payload);
    let {result,lost}=join(base&&JSON.parse(base.payload),a,b,preferMine);
    // Parts that make no sense together are never mixed: then the newer one counts as a whole.
    if(!fits(result)){result=preferMine?a:b;({lost}=join(null,a,b,preferMine));}
    return {payload:JSON.stringify(result),updated:preferMine?mine.updated:theirs.updated,lost,side:preferMine?'computer':'phone'};
  }

  // One comparison of both sides. Returns whether anything moved, because removing one thing can change another.
  async function compare(owner,removals) {
    const link=linkOf(owner);
    const there=await read(link,'GET','/api/twin');
    if(there.schema!==protocol)throw problem(409,there.schema>protocol?'Your computer has a newer version. Install the app again from your computer.':'Your computer has an older version. Update and restart EVERFORWARD.exe there.');
    const base=new Map(query('SELECT id,payload,there,here FROM twin_base WHERE owner=?').all(owner).map(row=>[row.id,row]));
    const here=new Map(query('SELECT id,version FROM records WHERE owner=?').all(owner).map(row=>[row.id,row.version]));
    const theirs=new Map(there.records);
    const settingsHere=profile(owner),settingsStamp=JSON.stringify(settingsHere);

    const gone=[...base.keys()].filter(id=>here.has(id)!==theirs.has(id));
    if(gone.length>20&&gone.length>base.size/3&&!removals){query('UPDATE twin_links SET hold=? WHERE owner=?').run(gone.length,owner);if(!link.hold)changed();return false;}
    if(removals==='keep')for(const id of gone)base.delete(id);

    const fetchIds=there.records.filter(([id,version])=>base.get(id)?.there!==version).map(([id])=>id),remote=new Map();
    for(let from=0;from<fetchIds.length;from+=100)for(const row of await read(link,'POST','/api/twin/read',{json:{ids:fetchIds.slice(from,from+100)}}))remote.set(row.id,row);
    const local=new Map();
    for(const [id,version] of here)if(base.get(id)?.here!==version)local.set(id,twins.read(owner,[id])[0]);

    const push=[],pull=[],removeThere=[],removeHere=[],agreed=[],kept=[],forget=[],replaced=new Map();
    const fresh=new Map([...local.values()].filter(row=>!base.has(row.id)&&!theirs.has(row.id)).map(row=>[twinKey(JSON.parse(row.payload)),row]));
    fresh.delete('');
    for(const row of remote.values())if(!base.has(row.id)&&!here.has(row.id)){
      const double=fresh.get(twinKey(JSON.parse(row.payload)));
      if(double&&!replaced.has(double.id))replaced.set(double.id,row.id);
    }
    const doubles=new Map([...replaced].map(([mine,their])=>[their,mine]));
    for(const id of new Set([...base.keys(),...here.keys(),...theirs.keys()])){
      if(replaced.has(id))continue;
      const old=base.get(id),mine=local.get(id),their=remote.get(id),isHere=here.has(id),isThere=theirs.has(id);
      if(!isHere&&!isThere){forget.push(id);continue;}
      if(!isThere){if(old&&!mine)removeHere.push({id,expected:here.get(id)});else push.push({...mine,expected:0});continue;}
      const double=doubles.get(id)&&local.get(doubles.get(id));
      if(!isHere&&!double){if(old&&!their)removeThere.push({id,expected:old.there});else if(their)pull.push({...their,expected:0});continue;}
      const own=mine||double;
      if(!own&&!their)continue;
      if(!their){push.push({...own,expected:old.there});continue;}
      if(!own){pull.push({...their,expected:here.get(id)});continue;}
      const {payload,updated,lost,side}=merge(old,own,their);
      const joined={id,payload,updated,created:their.created};
      if(Object.keys(lost).length)kept.push({record:id,side,parts:lost});
      const likeMine=!double&&same(JSON.parse(payload),JSON.parse(own.payload)),likeTheirs=same(JSON.parse(payload),JSON.parse(their.payload));
      if(!likeTheirs)push.push({...joined,expected:their.version});
      if(!likeMine)pull.push({...joined,expected:double?0:own.version,there:likeTheirs?their.version:0,joined:true});
      if(likeMine&&likeTheirs)agreed.push({id,payload,there:their.version,here:own.version});
    }

    // Settings: whichever side changed one of them. The phone is the one in someone's hand, so it decides a tie.
    const before=link.profile&&JSON.parse(link.profile);
    const settings=before?join(before,settingsHere,there.profile,true).result:there.profile;
    const settingsThere=!same(settings,there.profile),settingsChange=!same(settings,settingsHere);

    // Photos and files travel before anything that shows them.
    const held=new Map(there.assets),wantHere=new Set(pull.flatMap(row=>assetIds(JSON.parse(row.payload)))),wantThere=new Set(push.flatMap(row=>assetIds(JSON.parse(row.payload))));
    if(settingsChange)for(const id of profilePhotos(settings))wantHere.add(id);
    if(settingsThere)for(const id of profilePhotos(settings))wantThere.add(id);
    for(const id of wantHere)if(held.has(id)&&!files.find(owner,id)){
      const answer=await need(link,'GET','/api/assets/'+id,{timeout:300000});
      if(!files.find(owner,id))files.keepBytes(owner,answer.body,held.get(id),id);
    }
    for(const id of wantThere){
      const file=!held.has(id)&&files.find(owner,id);
      if(file)await need(link,'PUT','/api/twin/files/'+id+'?name='+encodeURIComponent(file.name),{body:files.read(owner,file),type:'application/octet-stream',timeout:300000});
    }

    let versions={},refused=[];
    if(push.length||removeThere.length||settingsThere)({versions,refused}=await read(link,'POST','/api/twin/write',{timeout:120000,json:{
      upserts:push.map(({id,expected,payload,created,updated,revisions})=>({id,expected,payload,created,updated,...(expected?{}:{revisions})})),removals:removeThere,
      settings:settingsThere?{stamp:there.stamp,profile:settings}:null}}));

    const now=id=>query('SELECT version FROM records WHERE owner=? AND id=?').get(owner,id)?.version||0;
    const remember=(id,payload,thereVersion,hereVersion)=>query('INSERT INTO twin_base VALUES (?,?,?,?,?) ON CONFLICT(owner,id) DO UPDATE SET payload=excluded.payload,there=excluded.there,here=excluded.here').run(owner,id,payload,thereVersion,hereVersion);
    const refusedHere=new Set(refused),titles=push.filter(row=>refusedHere.has(row.id)).map(row=>JSON.parse(row.payload).title);
    // Someone may have gone on writing in the meantime. What they touched is left alone and compared again.
    const still=row=>now(row.id)===row.expected;
    const arriving=pull.filter(still).filter(row=>!refusedHere.has(row.id));
    const doubled=arriving.filter(row=>doubles.has(row.id)).map(row=>doubles.get(row.id));
    transaction(()=>{for(const id of doubled)query('DELETE FROM records WHERE owner=? AND id=?').run(owner,id);});
    const result=twins.apply(owner,{upserts:arriving,removals:removeHere.filter(still),settings:settingsChange&&JSON.stringify(profile(owner))===settingsStamp?{stamp:hash(settingsStamp),profile:settings}:null},true);
    transaction(()=>{
      for(const row of push)if(versions[row.id]&&!(pull.some(item=>item.id===row.id)))remember(row.id,row.payload,versions[row.id],row.version??here.get(row.id));
      for(const row of arriving)remember(row.id,row.payload,versions[row.id]||row.there||row.version||theirs.get(row.id),result.versions[row.id]);
      for(const row of agreed)remember(row.id,row.payload,row.there,row.here);
      for(const id of [...forget,...removeThere.map(row=>row.id),...removeHere.filter(row=>!now(row.id)).map(row=>row.id)])query('DELETE FROM twin_base WHERE owner=? AND id=?').run(owner,id);
      for(const item of kept)query('INSERT INTO twin_kept VALUES (?,?,?,?,?,?)').run(randomUUID(),owner,item.record,item.side,JSON.stringify(item.parts),Date.now());
      query("UPDATE twin_links SET synced=?,features=?,profile=?,refused=?,hold=0,error='' WHERE owner=?").run(Date.now(),JSON.stringify(there.features),JSON.stringify(settings),JSON.stringify(titles),owner);
    });
    if(arriving.length||removeHere.length||settingsChange||kept.length)changed();
    return push.length>refused.length||pull.length>0||removeHere.length>0||removeThere.length>0;
  }

  const running=new Map();
  function sync(owner,removals) {
    if(!linkOf(owner))return Promise.resolve();
    const before=running.get(owner)||Promise.resolve();
    const work=before.catch(()=>{}).then(async()=>{
      try{
        for(let round=0;round<6;round++){
          try{if(!await compare(owner,removals))return;}
          catch(error){if(error.there!==409||round===5)throw error;}
        }
      }catch(error){
        if(error.there===401){query("UPDATE twin_links SET error='password' WHERE owner=?").run(owner);changed();}
        else if(!error.away)query('UPDATE twin_links SET error=? WHERE owner=?').run(error.known?error.message:'The last sync stopped before the end. Nothing was lost, and it will be tried again.',owner);
        if(!error.known)console.error(error);
        throw error;
      }finally{if(running.get(owner)===work)running.delete(owner);}
    });
    running.set(owner,work);
    work.catch(()=>{});
    return work;
  }
  const all=()=>{for(const {owner} of query("SELECT owner FROM twin_links WHERE error<>'password'").all())if(!running.has(owner))sync(owner).catch(()=>{});};
  let soon=null;
  const shortly=()=>{clearTimeout(soon);soon=setTimeout(all,2500);};
  setInterval(all,60000).unref();

  const device='iPhone';
  function keepLink(owner,token) {
    query("INSERT INTO twin_links (owner,token) VALUES (?,?) ON CONFLICT(owner) DO UPDATE SET token=excluded.token,error=''").run(owner,token);
  }
  async function signInThere({email,password}) {
    try{return await read(null,'POST','/api/twin/link',{json:{email,password,name:device}});}
    catch(error){if(error.there===401)return null;throw error;}
  }
  // The first sign-in brings the account over. After that this phone knows the password by itself.
  app.post('/api/login',async(req,res,next)=>{
    const known=query('SELECT id FROM accounts WHERE email=?').get(String(req.body?.email||'').toLowerCase());
    let account=known&&await checkLogin(req.body);
    if(!account){
      let found;
      try{found=await signInThere(req.body||{});}catch(error){if(known&&error.away)return next();throw error;}
      if(!found)return next();
      if(found.schema!==protocol)throw problem(409,'Your computer and this app have different versions. Install the app again from your computer.');
      if(known){await setPassword(known.id,req.body.password);account=known;}
      else account={id:await addAccount(req.body,found.profile)};
      keepLink(account.id,found.token);
    }
    const link=linkOf(account.id);
    if(link&&!link.synced)await sync(account.id);
    next();
  });
  app.post('/api/register',async(req,_res,next)=>{
    let found=null;try{found=await signInThere(req.body||{});}catch{/* Starting without a computer is fine. */}
    if(!found)return next();
    await call(found,'DELETE','/api/twin/link').catch(()=>{});
    throw problem(409,'This account is already on your computer. Choose Sign in to bring it here.');
  });
  const state=owner=>{
    const link=linkOf(owner);
    const title=id=>{const row=query('SELECT payload FROM records WHERE owner=? AND id=?').get(owner,id);return row&&JSON.parse(row.payload).title;};
    return {linked:Boolean(link),synced:link?.synced||0,reachable,working:running.has(owner),error:link?.error||'',hold:link?.hold||0,refused:JSON.parse(link?.refused||'[]'),
      kept:query('SELECT id,record,side,parts,created FROM twin_kept WHERE owner=? ORDER BY created DESC').all(owner).map(row=>({id:row.id,side:row.side,created:row.created,title:title(row.record),parts:Object.keys(JSON.parse(row.parts))})).filter(row=>row.title)};
  };
  app.get('/api/phone',needAccount,(req,res)=>res.json(state(req.owner)));
  app.post('/api/phone/sync',needAccount,async(req,res)=>{
    const {removals}=z.object({removals:z.enum(['keep','delete']).optional()}).parse(req.body||{});
    await sync(req.owner,removals);
    res.json(state(req.owner));
  });
  app.post('/api/phone/connect',needAccount,async(req,res)=>{
    const {password}=z.object({password:z.string().min(12).max(128)}).parse(req.body);
    const {email}=query('SELECT email FROM accounts WHERE id=?').get(req.owner);
    let found=await signInThere({email,password});
    if(!found){
      const own=await checkLogin({email,password});
      const made=own&&await call(null,'POST','/api/register',{json:{email,password,name:profile(req.owner).name}});
      if(made?.status!==201)throw problem(403,'Check the password for this account on your computer.');
      found=await signInThere({email,password});
    }
    await setPassword(req.owner,password);
    keepLink(req.owner,found.token);
    await sync(req.owner);
    res.json(state(req.owner));
  });
  async function release(link) {if(link)await call(link,'DELETE','/api/twin/link',{timeout:4000}).catch(()=>{});}
  app.delete('/api/phone/connect',needAccount,async(req,res)=>{
    const link=linkOf(req.owner);
    query('DELETE FROM twin_links WHERE owner=?').run(req.owner);
    await release(link);
    res.json(state(req.owner));
  });
  app.post('/api/phone/kept/:id',needAccount,(req,res)=>{
    const {use}=z.object({use:z.boolean()}).parse(req.body);
    const row=query('SELECT * FROM twin_kept WHERE owner=? AND id=?').get(req.owner,req.params.id);
    if(!row)throw problem(404,'This choice was already made.');
    const current=use&&twins.read(req.owner,[row.record])[0];
    if(use&&!current)throw problem(404,'That record isn’t available.');
    if(use){
      const next=JSON.parse(current.payload),swapped={};
      for(const [path,value] of Object.entries(JSON.parse(row.parts))){
        const [holder,key]=path.startsWith('data.')?[next.data??={},path.slice(5)]:[next,path];
        swapped[path]=holder[key]??null;
        if(value===null)delete holder[key];else holder[key]=value;
      }
      if(!fits(next))throw problem(400,'These two versions can’t be swapped any more, because the record changed since.');
      twins.apply(req.owner,{upserts:[{id:row.record,expected:current.version,payload:JSON.stringify(next),updated:new Date().toISOString()}]},true);
      shortly();
    }
    query('DELETE FROM twin_kept WHERE id=?').run(row.id);
    res.json(state(req.owner));
  });

  // Things only a computer that stays on can do. They are passed to it, after it has the latest from here.
  const passed=['/shares','/calendar-link','/calendar-account','/reading-link','/extract','/read-picture','/transcribe'];
  app.use('/api',async(req,res,next)=>{
    const write=!['GET','HEAD'].includes(req.method);
    if(req.owner&&(passed.some(path=>req.path===path||req.path.startsWith(path+'/'))||req.path==='/companion'&&write)){
      const link=linkOf(req.owner);
      if(!link)throw problem(503,'This needs your computer. Connect it in Settings, under Privacy and data.');
      if(write)await sync(req.owner);
      const answer=await call(link,req.method,req.originalUrl,{...(write&&req.body!==undefined?{json:req.body}:{}),timeout:120000});
      if(write)await sync(req.owner).catch(()=>{});
      if(answer.status===401)throw problem(503,'Connect this phone to your computer again in Settings, under Privacy and data.');
      return res.status(answer.status).type(answer.headers['content-type']||'application/json').send(answer.body);
    }
    if(req.owner&&write&&!req.path.startsWith('/phone'))shortly();
    next();
  });
  const can=owner=>({ai:false,transcription:false,...JSON.parse(linkOf(owner)?.features||'{}'),push:false});
  return {can,sync,wake:all,release,linkOf};
}
