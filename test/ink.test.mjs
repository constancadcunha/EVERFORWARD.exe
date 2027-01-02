import assert from 'node:assert/strict';
import { test } from 'node:test';
import { depth,inkRoom,inkSize,outline,pack,strokeShape,thin,touches,unpack } from '../src/strokes.js';
import { cleanDetails } from '../src/catalogue.js';

const wave=Array.from({length:200},(_,index)=>[200+index*6,900+Math.sin(index/9)*140,.3+index/400]);
test('a stroke comes back the way it was written',()=>{
  const line=pack({tool:'marker',color:'pink',size:90,points:wave}),back=unpack(line);
  assert.match(line,strokeShape);
  assert.deepEqual([back.tool,back.color,back.size,back.points.length],['marker','pink',90,200]);
  back.points.forEach(([x,y,press],index)=>{assert.ok(Math.abs(x-wave[index][0])<=.5&&Math.abs(y-wave[index][1])<=.5&&Math.abs(press-wave[index][2])<=.034);});
  const far=[[0,0,1],[4000,120000,0],[3,2,.5]];
  assert.deepEqual(unpack(pack({points:far})).points.map(point=>point.slice(0,2)),far.map(point=>point.slice(0,2)));
});
test('thinning leaves the shape and drops the rest',()=>{
  const less=thin(wave);
  assert.ok(less.length<wave.length/3);
  assert.deepEqual([less[0],less.at(-1)],[wave[0],wave.at(-1)]);
  assert.equal(thin([[0,0,.5],[5,5,.5],[10,10,.5]]).length,2);
});
test('damaged strokes are left out instead of breaking the page',()=>{
  for(const line of ['','p ink','p ink 10 ***','<svg onload=1>',null,{},'x ink 10 AAAA'])assert.equal(unpack(line),null);
  assert.doesNotThrow(()=>unpack('p ink 10 ggggg'));
});
test('outlines are drawable, with a dot for a tap and full corners',()=>{
  for(const points of [[[10,10,.5]],[[10,10,.5],[10,10,.5]],[[0,0,.5],[50,0,.5]],[[0,0,.5],[100,0,.5],[0,2,.5]],wave]){
    const path=outline({tool:'pen',size:14,points});
    assert.match(path,/^M/);assert.doesNotMatch(path,/NaN|Infinity|undefined/);
  }
});
test('the eraser finds what it crosses and nothing else',()=>{
  const stroke={size:10,points:[[0,0,.5],[1000,0,.5]]};
  assert.equal(touches(stroke,[500,-400],[500,400],20),true);
  assert.equal(touches(stroke,[500,20],[500,20],20),true);
  assert.equal(touches(stroke,[500,200],[900,200],20),false);
  assert.equal(depth([stroke]),10);
});
test('records keep handwriting, and refuse anything that isn’t',()=>{
  const line=pack({points:wave}),ink={v:1,strokes:[line]};
  assert.deepEqual(cleanDetails('journal',{format:'Free writing',ink}).ink,ink);
  assert.deepEqual(cleanDetails('studyNote',{ink}).ink,ink);
  assert.equal(cleanDetails('journal',{ink:null}).ink,undefined);
  assert.throws(()=>cleanDetails('journal',{ink:{v:1,strokes:['<script>']}}));
  const full=Array(Math.ceil(inkRoom/line.length)+1).fill(line);
  assert.ok(inkSize(full)>inkRoom);assert.throws(()=>cleanDetails('journal',{ink:{v:1,strokes:full}}),/full/);
});
test('a stroke can have a colour someone made, and nothing else in its place',()=>{
  const line=pack({tool:'pen',color:'#c2410c',size:10,points:[[10,10,.5],[60,40,.5]]});
  assert.match(line,strokeShape);assert.equal(unpack(line).color,'#c2410c');assert.deepEqual(cleanDetails('journal',{ink:{v:1,strokes:[line]}}).ink.strokes,[line]);
  for(const color of ['#C2410C','#c24','url(x)','#c2410c;'])assert.throws(()=>cleanDetails('journal',{ink:{v:1,strokes:[line.replace('#c2410c',color)]}}));
});
