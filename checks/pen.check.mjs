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
  await main.getByRole('button',{name:'Pink',exact:true}).click();
  await write(page,line(.2,.6,.5));
  assert.equal(await page.locator('.ink-all .ink-marker.ink-pink').count(),1);
  await main.getByText(/^Saved \d/).first().waitFor();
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
  await main.getByRole('button',{name:'Pen',exact:true}).click();
  await sheet.scrollIntoViewIfNeeded();await sheet.click({trial:true}); // Waits until the page stands still.
  const box=await sheet.boundingBox(),y=Math.min(740,box.y+box.height-20);
  await page.mouse.move(box.x+100,y);await page.mouse.down();await page.mouse.move(box.x+200,y-30,{steps:6});await page.mouse.move(box.x+300,y,{steps:6});await page.mouse.up();
  assert.equal(await strokes(page,1),1);
  await page.waitForTimeout(100);
  assert.ok((await sheet.boundingBox()).height>before+60,'the page leaves room below the writing');
  await page.keyboard.press(process.platform==='darwin'?'Meta+z':'Control+z');
  assert.equal(await strokes(page,0),0);
  await main.getByRole('button',{name:'Type',exact:true}).click();
  await main.getByRole('textbox',{name:'Entry'}).click();
  await page.keyboard.type('Typing still works');
  await sheet.getByText('Typing still works').waitFor();
});

test('letters and notes have a sheet to write on, and phones show it all',{timeout:90000},async t=>{
  const {person}=await visit(t,{width:390,height:844,open:false,...(process.env.CHECK_BROWSER==='firefox'?{}:{hasTouch:true})});
  const {page,go,main,add,records,dialog}=await person();
  await add('idea','A thought',{date:'2026-01-02'});
  await page.evaluate(()=>{location.hash='journal/entries/new';});await page.waitForTimeout(300);
  // A finger writes on a phone until a pen turns up.
  await main.getByRole('button',{name:'Pen',exact:true}).click();
  await write(page,line(.2,.4),{kind:'touch'});
  assert.equal(await strokes(page,1),1);
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
  await go('journal/letters');
  await add('letter','To me',{date:'2026-01-02',data:{opens:'2026-01-03',ink:(await records('journal'))[0]?.data.ink||{v:1,strokes:['p ink 14 gfgfQ-H-HA']}}});
  await page.reload();await page.waitForTimeout(500);
  await main.getByRole('button',{name:/To me/}).click();
  await dialog.getByRole('img',{name:/^Handwriting/}).waitFor();
  await dialog.getByRole('button',{name:'Change it'}).click();
  await dialog.locator('.ink-page path').first().waitFor({state:'attached'});
  assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth),0);
});

test('typing and the pen share one page: colours, fonts, highlights, and words under a drawing',{timeout:90000},async t=>{
  const {person}=await visit(t,{width:1366,height:768});
  const {page,go,main,records,reload,api,add,dialog}=await person('Both',{motion:false});
  await go('journal/entries/new');const leaf=main.locator('.note-page'),words=leaf.getByRole('textbox',{name:'Entry'}),tool=name=>leaf.getByTitle(name,{exact:true}),pick=name=>page.locator('.palette').getByRole('button',{name,exact:true});
  assert.equal(await leaf.getByRole('button',{name:'Type',exact:true}).getAttribute('aria-pressed'),'true','a computer begins with typing');
  await words.click();await page.keyboard.type('Plain ');
  await tool('Text colour').click();await pick('Blue').click();await page.keyboard.type('blue ');
  // A colour nobody offered: made here, used at once, and kept for the next time, for words and for the pen.
  await tool('Text colour').click();await page.getByRole('button',{name:'New colour'}).click();await page.getByLabel('Code').fill('#c2410c');assert.equal(await page.locator('.color-now').evaluate(item=>getComputedStyle(item).backgroundColor),'rgb(194, 65, 12)');
  await page.getByRole('button',{name:'Keep and use it'}).click();await page.keyboard.type('mine');await page.waitForTimeout(300);assert.deepEqual((await api('workspace')).profile.inks,['#c2410c']);
  await page.keyboard.press('ControlOrMeta+a');await page.waitForTimeout(80);await tool('Highlight').click();await pick('Yellow').click();
  await tool('Style, font and size').click();await page.getByRole('group',{name:'Font'}).getByRole('button',{name:'Typewriter'}).click();await page.getByRole('group',{name:'Size'}).getByRole('button',{name:'Large'}).click();await page.keyboard.press('Escape');
  await page.waitForTimeout(2400);let html=(await records('journal'))[0].data.html;
  for(const part of [/data-ink="blue"/,/data-ink="#c2410c"/,/data-mark="yellow"/,/data-font="typed"/,/data-size="large"/])assert.match(html,part);
  await reload();assert.equal(await words.evaluate(item=>[...item.querySelectorAll('span')].some(part=>part.textContent.includes('mine')&&getComputedStyle(part).color==='rgb(194, 65, 12)')),true);
  await words.click();await page.keyboard.press('ControlOrMeta+a');await page.waitForTimeout(80);await tool('Highlight').click();await page.getByRole('button',{name:'No highlight'}).click();
  // What is pasted from elsewhere doesn't bring its own colours.
  await words.evaluate(item=>{getSelection().collapse(item,item.childNodes.length);const data=new DataTransfer();data.setData('text/html','<span style="color:rgb(179, 32, 44);font-size:xx-large">pasted</span>');item.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}));});
  await page.waitForTimeout(2400);html=(await records('journal'))[0].data.html;assert.ok(!/data-mark|"red"|huge/.test(html)&&/data-ink="blue"/.test(html),html);
  // A drawing first, then typing: the words begin below it, in the same place on the same page.
  await main.getByRole('button',{name:'New entry',exact:true}).click();await page.waitForTimeout(300);await leaf.getByRole('button',{name:'Pen',exact:true}).click();
  await pick('#c2410c').or(leaf.locator('.ink-tools').getByRole('button',{name:'#c2410c'})).first().click();await write(page,[[.3,.2],[.5,.3]]);assert.equal(await strokes(page,1),1);
  await leaf.getByRole('button',{name:'Type',exact:true}).click();await page.keyboard.type('Under the drawing');
  const [ink,text]=await Promise.all([leaf.locator('.ink-all').evaluate(item=>item.getBoundingClientRect().bottom),words.getByText('Under the drawing').evaluate(item=>item.getBoundingClientRect().top)]);assert.ok(text>=ink-2,`${text} is under ${ink}`);
  await page.waitForTimeout(2400);const both=(await records('journal')).find(entry=>entry.notes==='Under the drawing');assert.match(both.data.ink.strokes[0],/^p #c2410c /);
  // A letter with both is read on the sheet it was written on.
  await add('letter','Both hands',{date:'2026-01-02',notes:'Typed words',data:{html:'<p>Typed words</p>',opened:'2026-01-03',opens:'2026-01-03',ink:both.data.ink}});await reload('journal/letters');await main.getByRole('button',{name:/Both hands/}).click();
  await dialog.locator('.laid-out .ink-page path.ink-own').waitFor({state:'attached'});await page.waitForTimeout(600);
  const at=()=>dialog.locator('.ink-all').evaluate(item=>{const sheet=item.closest('.page-sheet').getBoundingClientRect(),box=item.getBoundingClientRect(),line=document.querySelector('dialog .rich-area').getBoundingClientRect();return [box.x-sheet.x,box.y-sheet.y,line.x-sheet.x,line.y-sheet.y].map(Math.round);});
  const read=await at();await dialog.getByRole('button',{name:'Change it'}).click();await dialog.getByRole('textbox',{name:'Your letter'}).waitFor();const written=await at();assert.ok(written.every((value,index)=>Math.abs(value-read[index])<=2),read+' and '+written);
});

test('two fingers move a page that one finger writes on',{skip:process.env.CHECK_BROWSER==='firefox'&&'Firefox has no touch here',timeout:90000},async t=>{
  const {person}=await visit(t,{width:1180,height:820,hasTouch:true});const {page,go,main}=await person('Fingers',{motion:false});
  await go('journal/entries/new');await main.getByRole('button',{name:'Type',exact:true}).click();for(let count=0;count<25;count++)await page.keyboard.press('Enter');await page.keyboard.type('End');await main.getByRole('button',{name:'Pen',exact:true}).click();
  await main.locator('.page-scroll').evaluate(item=>{item.scrollTop=0;});
  await page.evaluate(()=>{const sheet=document.querySelector('.page-sheet'),box=sheet.getBoundingClientRect(),fire=(type,id,y)=>sheet.dispatchEvent(new PointerEvent(type,{bubbles:true,cancelable:true,pointerId:id,pointerType:'touch',button:type==='pointermove'?-1:0,buttons:1,clientX:box.x+200+id*40,clientY:y}));
    fire('pointerdown',1,600);fire('pointerdown',2,600);for(let y=580;y>=400;y-=20){fire('pointermove',1,y);fire('pointermove',2,y);}fire('pointerup',1,400);fire('pointerup',2,400);});
  assert.ok(await main.locator('.page-scroll').evaluate(item=>item.scrollTop)>100);assert.equal(await strokes(page,0),0);
});
