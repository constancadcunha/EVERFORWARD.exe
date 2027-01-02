// The things this app leaves out on purpose, looked for in its own source.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync,readFileSync } from 'node:fs';

const folder=new URL('../src/',import.meta.url),files=readdirSync(folder).filter(name=>/\.(jsx?|css)$/.test(name)).map(name=>[name,readFileSync(new URL(name,folder),'utf8')]);
const scripts=files.filter(([name])=>!name.endsWith('.css')),styles=files.filter(([name])=>name.endsWith('.css'));
const hits=(list,pattern)=>list.flatMap(([name,text])=>[...text.matchAll(pattern)].map(found=>name+': '+text.slice(Math.max(0,found.index-30),found.index+50).replaceAll('\n',' ')));

test('no sparkles, no emoji as icons, no frosted glass',()=>{
  assert.deepEqual(hits(scripts,/\bSparkles?\b|[✨✦✧⭐🌟]/gu),[]);
  assert.deepEqual(hits(scripts.filter(([name])=>name!=='importer.jsx'),/\p{Emoji_Presentation}/gu),[]);
  assert.deepEqual(hits(styles,/backdrop-filter\s*:\s*(?!none)/g),[]);
});
test('no em dashes in what people read',()=>{
  // The importer knows the dash because other people's lists begin with it.
  assert.deepEqual(hits(scripts.filter(([name])=>!['importer.jsx','documents.js','capture.js'].includes(name)),/—/g),[]);
});
test('the word is not used to describe the app',()=>{
  assert.deepEqual(hits(scripts,/(['"`>])Quiet(er|ly)?\b[^'"`<]*(['"`<])/g),[]);
  assert.deepEqual(hits(scripts,/no clutter|no noise|clutter[- ]free/gi),[]);
});
test('every part is made with the same measures',()=>{
  const free=styles.filter(([name])=>!['tokens.css','system.css'].includes(name));
  // Reading sizes all come from tokens.css. A number of its own is only for something large: a date, a clock, a cover.
  const own=free.flatMap(([name,text])=>[...text.matchAll(/font(?:-size)?:[^;{}]*?(?<![\w.(*\/])(\d+(?:\.\d+)?)px/g)].filter(found=>Number(found[1])<32).map(found=>name+': '+found[0]));assert.deepEqual(own,[]);
  const main=readFileSync(new URL('main.jsx',folder),'utf8');assert.deepEqual([...main.matchAll(/import '\.\/(\w+\.css)'/g)].map(found=>found[1]),['styles.css']);
});
test('handwriting is only for pages someone chose to keep in handwriting',()=>{
  const used=styles.filter(([name])=>name!=='tokens.css').flatMap(([name,text])=>[...text.matchAll(/([^{}]*)\{[^{}]*var\(--hand\)/g)].map(found=>name+': '+found[1].trim().slice(-80)));
  assert.deepEqual(used.filter(rule=>!/hand/.test(rule.split(': ').slice(1).join())),[]);
});
