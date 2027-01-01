import assert from 'node:assert/strict';
import { test } from 'node:test';
import { visit } from './browser.mjs';

// Sends what a tablet sends when a pen, a finger or a palm moves over the page. `path` holds shares of the sheet's width.
const write=(page,path,{kind='pen',buttons=1,sheet='.page-sheet',button=0}={})=>page.evaluate(async([path,kind,buttons,sheet,button])=>{
  const place=document.querySelector(sheet),box=place.getBoundingClientRect();
  const fire=(type,[x,y],press)=>{const clientX=box.left+x*box.width,clientY=box.top+y*box.width,over=document.elementFromPoint(clientX,clientY);(place.contains(over)?over:place).dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:kind==='pen'?7:8,pointerType:kind,isPrimary:true,button:type==='pointermove'?-1:button,buttons:type==='pointerup'?0:buttons,pressure:press,clientX,clientY}));};
  fire('pointerdown',path[0],.3);
  for(let index=1;index<path.length;index++){const [ax,ay]=path[index-1],[bx,by]=path[index];for(let step=1;step<=8;step++)fire('pointermove',[ax+(bx-ax)*step/8,ay+(by-ay)*step/8],.3+step/16);}
  fire('pointerup',path.at(-1),0);
  await new Promise(done=>setTimeout(done,60));
},[path,kind,buttons,sheet,button]);
// A busy computer can take a moment to draw what was written.
const strokes=async(page,wanted)=>{const found=()=>page.locator('.page-sheet .ink-all path').count();for(let tries=0;tries<40&&await found()!==wanted;tries++)await page.waitForTimeout(50);await page.waitForTimeout(60);return found();};
const line=(x,y,to=.3)=>[[x,y],[x+to/2,y+.02],[x+to,y]];

test('a page can be written with a pen, corrected and kept',{timeout:90000},async t=>{
  const {person}=await visit(t,{width:1180,height:820,hasTouch:!process.env.CHECK_BROWSER?.includes('firefox')});
  const {page,go,records,reload,main}=await person();
  await go('journal/entries');
  await main.locator('.page-sheet').waitFor();
  await page.waitForTimeout(500); // The page turns into place first.
  // Touching the page with a pen takes the pen out by itself.
  await write(page,line(.2,.35));
  assert.equal(await strokes(page,1),1);
  await main.getByRole('toolbar',{name:'Pen'}).waitFor();
  await write(page,line(.2,.42));
  assert.equal(await strokes(page,2),2);
  // Once a pen has been used, a palm on the page leaves nothing.
  await write(page,line(.5,.5),{kind:'touch'});
  assert.equal(await strokes(page,2),2);
  // The eraser takes whole strokes, and so does the button on a pen.
  await main.getByRole('button',{name:'Eraser'}).click();
  await write(page,[[.35,.3],[.35,.38]]);
  assert.equal(await strokes(page,1),1);
  await main.getByRole('button',{name:'Undo the last stroke'}).click();
  assert.equal(await strokes(page,2),2);
  await main.getByRole('button',{name:'Redo'}).click();
  assert.equal(await strokes(page,1),1);
  await main.getByRole('button',{name:'Highlighter'}).click();
  await main.getByRole('button',{name:'Pink'}).click();
  await write(page,line(.2,.6,.5));
  assert.equal(await page.locator('.ink-all .ink-marker.ink-pink').count(),1);
  await main.getByText(/^Kept/).waitFor();
  const [saved]=await records('journal');
  assert.equal(saved.data.ink.strokes.length,2);assert.equal(saved.notes,'');
  await reload('journal/entries');
  await main.getByRole('img',{name:'Handwriting, 2 strokes'}).first().waitFor();
  assert.equal(await strokes(page,2),2);
  assert.ok(await main.locator('.contents-leaf .ink-scrap').count());
  // Words typed on the same page stay beside the handwriting.
  await main.getByRole('textbox',{name:'Entry'}).fill('And a typed line.');
  await page.waitForTimeout(2300);
  const [both]=await records('journal');
  assert.equal(both.notes,'And a typed line.');assert.equal(both.data.ink.strokes.length,2);
});

test('a mouse writes once the pen is out, and a long page grows',{timeout:90000},async t=>{
  const {person}=await visit(t,{width:1366,height:768});
  const {page,go,main}=await person();
  await go('journal/entries');
  const sheet=main.locator('.page-sheet');await sheet.waitFor();
  await page.waitForTimeout(500); // The page turns into place first.
  const before=(await sheet.boundingBox()).height;
  await main.getByRole('button',{name:'Write by hand'}).click();
  await sheet.scrollIntoViewIfNeeded();await sheet.click({trial:true}); // Waits until the page stands still.
  const box=await sheet.boundingBox(),y=Math.min(740,box.y+box.height-20);
  await page.mouse.move(box.x+100,y);await page.mouse.down();await page.mouse.move(box.x+200,y-30,{steps:6});await page.mouse.move(box.x+300,y,{steps:6});await page.mouse.up();
  assert.equal(await strokes(page,1),1);
  await page.waitForTimeout(100);
  assert.ok((await sheet.boundingBox()).height>before+60,'the page leaves room below the writing');
  await page.keyboard.press(process.platform==='darwin'?'Meta+z':'Control+z');
  assert.equal(await strokes(page,0),0);
  await main.getByRole('button',{name:'Put the pen away'}).click();
  await main.getByRole('textbox',{name:'Entry'}).click();
  await page.keyboard.type('Typing still works');
  await sheet.getByText('Typing still works').waitFor();
});

test('letters and notes have a sheet to write on, and phones show it all',{timeout:90000},async t=>{
  const {person}=await visit(t,{width:390,height:844,open:false,...(process.env.CHECK_BROWSER==='firefox'?{}:{hasTouch:true})});
  const {page,go,main,add,records,dialog}=await person();
  await add('idea','A thought',{date:'2026-01-02'});
  await page.evaluate(()=>{location.hash='journal/entries';});await page.waitForTimeout(300);
  // A finger writes on a phone until a pen turns up.
  await main.getByRole('button',{name:'Write by hand'}).click();
  await write(page,line(.2,.4),{kind:'touch'});
  assert.equal(await strokes(page,1),1);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
  await go('journal/letters');
  await add('letter','To me',{date:'2026-01-02',data:{opens:'2026-01-03',ink:(await records('journal'))[0]?.data.ink||{v:1,strokes:['p ink 14 gfgfQ-H-HA']}}});
  await page.reload();await page.waitForTimeout(500);
  await main.getByRole('button',{name:/To me/}).click();
  await main.getByRole('img',{name:/^Handwriting/}).waitFor();
  await main.getByRole('button',{name:'Edit or delete'}).click();
  await dialog.locator('.ink-sheet .ink-all path').first().waitFor({state:'attached'});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
});
