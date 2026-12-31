import { copyFileSync, constants, existsSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { DatabaseSync, backup } from 'node:sqlite';
import { join, resolve } from 'node:path';

const day=/^\d{4}-\d{2}-\d{2}$/;
// One copy of the database for each day, beside one shared copy of every private file those databases mention.
// Off unless EVERFORWARD_BACKUPS names a folder, which should be on another disk.
export function backupService({db,files}) {
  if(!process.env.EVERFORWARD_BACKUPS)return null;
  const root=resolve(process.env.EVERFORWARD_BACKUPS),kept=join(root,'files');
  const days=Math.min(365,Math.max(1,Math.floor(Number(process.env.EVERFORWARD_BACKUP_DAYS))||14));
  mkdirSync(kept,{recursive:true,mode:0o700});
  const dates=()=>readdirSync(root).filter(name=>day.test(name)&&existsSync(join(root,name,'everforward.sqlite'))).sort();
  function mentioned(date) {
    const copy=new DatabaseSync(join(root,date,'everforward.sqlite'),{readOnly:true});
    try{return copy.prepare('SELECT owner,path FROM assets WHERE path IS NOT NULL').all();}finally{copy.close();}
  }
  // A stored file never changes, so it is copied once.
  function keep({owner,path}) {
    const target=join(kept,owner,path);
    if(existsSync(target))return;
    mkdirSync(join(kept,owner),{recursive:true,mode:0o700});
    try{copyFileSync(files.place(owner,path),target+'.part',constants.COPYFILE_FICLONE);renameSync(target+'.part',target);}
    catch(error){rmSync(target+'.part',{force:true});if(error.code!=='ENOENT')throw error;}
  }
  function prune() {
    const all=dates();
    for(const date of all.slice(0,-days))rmSync(join(root,date),{recursive:true,force:true});
    const wanted=new Set(all.slice(-days).flatMap(mentioned).map(({owner,path})=>owner+'/'+path));
    for(const owner of readdirSync(kept))for(const path of readdirSync(join(kept,owner)))if(!wanted.has(owner+'/'+path))rmSync(join(kept,owner,path),{force:true});
  }
  let running=false;
  async function tick() {
    const today=new Date().toISOString().slice(0,10);
    if(running||dates().includes(today))return;
    running=true;
    try{
      const folder=join(root,today),part=join(folder,'everforward.part');
      mkdirSync(folder,{recursive:true,mode:0o700});
      rmSync(part,{force:true});
      await backup(db,part);
      // The day counts as kept only once its database is whole and its files are beside it.
      const copy=new DatabaseSync(part);
      try{
        copy.exec('PRAGMA journal_mode=DELETE');
        if(copy.prepare('PRAGMA quick_check').get().quick_check!=='ok')throw new Error('The backup copy did not pass its check.');
        for(const asset of copy.prepare('SELECT owner,path FROM assets WHERE path IS NOT NULL').all())keep(asset);
      }finally{copy.close();}
      renameSync(part,join(folder,'everforward.sqlite'));
      prune();
    }finally{running=false;}
  }
  return {tick};
}
