// Puts the whole server into one script that an iPhone can run by itself, and the pages beside it.
import {execFileSync} from 'node:child_process';
import {cpSync,mkdirSync,rmSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {rolldown} from 'rolldown';

const root=resolve(import.meta.dirname,'../..'),own=name=>join(import.meta.dirname,'node',name+'.mjs');
const stand={'node:sqlite':'sqlite','node:crypto':'crypto','node:fs':'fs','node:fs/promises':'fs',express:'express'};
for(const name of ['util','path','readline','stream','stream/promises','net','dns','http','https'])stand['node:'+name]='small';
stand.nodemailer='small';

export async function buildEngine(file) {
  const made=await rolldown({
    input:join(import.meta.dirname,'start.mjs'),platform:'browser',logLevel:'warn',
    plugins:[{
      name:'phone',
      resolveId(id,from){
        if(stand[id])return own(stand[id]);
        if(id.endsWith('/push.mjs')&&!from?.includes('engine'))return own('push');
        if(id.startsWith('node:'))throw new Error(`${id} has no stand-in on the phone. It is used in ${from}.`);
      },
      transform(code,id){
        if(id!==join(root,'server.mjs'))return;
        const plain=code.replace(/await import\('vite'\)/,'{}').replace(/await createServer\(/,'createServer(').replaceAll('import.meta.dirname',"'/'");
        if(/^\s*(const \{?\w+\}? = )?await /m.test(plain.split('\n').filter(line=>!/^ {4}|^\t/.test(line)).join('\n').match(/if \(process\.argv[\s\S]*$/)?.[0]||''))throw new Error('server.mjs waits for something while starting, which the phone cannot do.');
        return plain;
      },
    }],
  });
  await made.write({file,format:'iife',name:'everforward',minify:true});
  await made.close();
}

// What the app carries besides the engine: the pages, and the reader for scans.
export function gatherPages(folder) {
  const parts=join(root,'node_modules');
  // Made apart from `dist`, so the workspace running on this computer isn't touched.
  rmSync(folder,{recursive:true,force:true});
  execFileSync(process.execPath,[join(parts,'vite/bin/vite.js'),'build','--outDir',folder,'--emptyOutDir','--logLevel','error'],{cwd:root,stdio:'inherit'});
  mkdirSync(join(folder,'ocr','core'),{recursive:true});mkdirSync(join(folder,'ocr','lang'));
  cpSync(join(parts,'tesseract.js/dist/worker.min.js'),join(folder,'ocr/worker.min.js'));
  for(const kind of ['','-simd','-relaxedsimd'])cpSync(join(parts,`tesseract.js-core/tesseract-core${kind}-lstm.wasm.js`),join(folder,`ocr/core/tesseract-core${kind}-lstm.wasm.js`));
  for(const language of ['eng','por'])cpSync(join(parts,`@tesseract.js-data/${language}/4.0.0_best_int/${language}.traineddata.gz`),join(folder,`ocr/lang/${language}.traineddata.gz`));
}
export async function build() {
  const app=resolve(import.meta.dirname,'../App/offline');
  mkdirSync(app,{recursive:true});
  await buildEngine(join(app,'engine.js'));
  gatherPages(join(app,'pages'));
}
if(process.argv[1]===import.meta.filename)await build();
