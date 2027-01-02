import { openDB } from 'idb';
import { api } from './model';

const STORE='state';
const ACTIVE='active';
const CACHE_TTL=30*24*60*60*1000;
let database;
export const supportsOffline=()=>Boolean(globalThis.indexedDB&&navigator.locks&&globalThis.crypto?.randomUUID);

function db() {
  database ||= openDB('everforward-offline',1,{
    upgrade(database){database.createObjectStore(STORE);},
  }).catch(error=>{database=undefined;throw error;});
  return database;
}
function serialize(action) {
  return navigator.locks.request('everforward-offline-writes',action);
}
function upsert(records,record) {
  return [record,...records.filter(item=>item.id!==record.id)];
}
function overlay(cache) {
  const records=cache.pending.reduce((rows,operation)=>upsert(rows,operation.preview),cache.workspace.records);
  return {...cache.workspace,records,offlineEnabled:true,pending:cache.pending,conflict:cache.conflict||null};
}
async function storeCache(storage,scope,cache,activate=false) {
  const tx=storage.transaction(STORE,'readwrite');
  await tx.store.put(cache,scope);
  if(activate)await tx.store.put(scope,ACTIVE);
  await tx.done;
}
export async function savedWorkspace() {
  if(!supportsOffline())return null;
  const storage=await db();
  const scope=await storage.get(STORE,ACTIVE);
  const cache=scope&&await storage.get(STORE,scope);
  return cache&&Date.now()-cache.syncedAt<CACHE_TTL?overlay(cache):null;
}
export async function enableOffline(scope) {
  if(!supportsOffline())throw new Error('This browser does not support offline editing.');
  return serialize(async()=>{
    const workspace=await api('workspace');
    if(workspace.draftScope!==scope)throw new Error('Sign in before enabling offline editing.');
    const storage=await db();
    const cache=await storage.get(STORE,scope)||{pending:[]};
    Object.assign(cache,{workspace,syncedAt:Date.now()});
    await storeCache(storage,scope,cache,true);
    return overlay(cache);
  });
}
export async function deactivateOffline(scope,{clear=false}={}) {
  if(!supportsOffline())return;
  return serialize(async()=>{
    const storage=await db();
    const tx=storage.transaction(STORE,'readwrite');
    if(await tx.store.get(ACTIVE)===scope)await tx.store.delete(ACTIVE);
    if(clear&&scope)await tx.store.delete(scope);
    await tx.done;
  });
}
export async function refreshWorkspace() {
  if(!supportsOffline())return api('workspace');
  return serialize(async()=>{
    const workspace=await api('workspace');
    const storage=await db();
    const scope=workspace.draftScope;
    const cache=scope&&await storage.get(STORE,scope);
    if(!cache){
      // A signed-out response or a different account must never re-open the previous cache.
      await storage.delete(STORE,ACTIVE);
      return workspace;
    }
    cache.workspace=workspace;
    cache.syncedAt=Date.now();
    await storeCache(storage,scope,cache,true);
    let consumed=false;
    while(cache.pending.length){
      const next=cache.pending[0];
      try{
        const saved=await api('sync','POST',{scope,operation:next.operation,record:next.record,createId:next.createId});
        cache.workspace.records=upsert(cache.workspace.records,saved);
        cache.pending.shift();
        cache.conflict=null;
        consumed=true;
        await storeCache(storage,scope,cache);
      }catch(error){
        if(!error.status||error.status>=500)break;
        cache.conflict={operation:next.operation,message:error.message};
        await storeCache(storage,scope,cache);
        break;
      }
    }
    if(consumed&&!cache.pending.length){
      try{
        const refreshed=await api('workspace');
        if(refreshed.draftScope===scope){
          cache.workspace=refreshed;
          await storeCache(storage,scope,cache);
        }
      }catch{/* The confirmed edits are already stored locally. */}
    }
    return overlay(cache);
  });
}
export async function queueRecord(scope,entry) {
  return serialize(async()=>{
    const storage=await db();
    const cache=await storage.get(STORE,scope);
    if(!cache||await storage.get(STORE,ACTIVE)!==scope)throw new Error('Enable offline editing for this workspace first.');
    const saved=overlay(cache);
    const previous=entry.id&&saved.records.find(record=>record.id===entry.id);
    if(entry.id&&(!previous||previous.version!==entry.version))throw Object.assign(new Error('This record changed in another tab. Reopen it before editing.'),{status:409});
    const createId=entry.id?undefined:crypto.randomUUID();
    const timestamp=new Date().toISOString();
    const preview={...entry,id:entry.id||createId,version:(entry.version||0)+1,created:previous?.created||timestamp,updated:timestamp};
    cache.pending.push({record:entry,createId,operation:crypto.randomUUID(),preview});
    await storeCache(storage,scope,cache);
    return overlay(cache);
  });
}
export async function cancelQueued(scope,operation) {
  await serialize(async()=>{
    const storage=await db();
    const cache=await storage.get(STORE,scope);
    if(!cache||cache.pending[0]?.operation!==operation)throw new Error('This offline change has already been handled.');
    const first=cache.pending[0];
    const recordId=first.preview.id;
    cache.pending=cache.pending.filter(item=>item.preview.id!==recordId);
    cache.conflict=null;
    await storeCache(storage,scope,cache);
  });
  return refreshWorkspace();
}
