// The ten small movements: each one answers a hand, leaves the page as it was, and stops when animations are off.
import { describe,test } from 'node:test';
import assert from 'node:assert/strict';
import { visit } from './browser.mjs';

const today=()=>new Date().toISOString().slice(0,10);
const size={width:1366,height:768,open:false,list:false};
// Counts what is animated from a script, and the sliding tab, from now on.
const watch=page=>page.evaluate(()=>{window.ran=[];window.pills=0;const own=Element.prototype.animate;Element.prototype.animate=function(...rest){window.ran.push(this.className);return own.apply(this,rest);};new MutationObserver(list=>{for(const change of list)for(const item of change.addedNodes)if(item.className==='tab-pill')window.pills++;}).observe(document,{subtree:true,childList:true});});
const center=async item=>{const box=await item.boundingBox();return [box.x+box.width/2,box.y+box.height/2,box];};

describe('movement',{concurrency:3},()=>{
  test('a tick squashes, a tab glides, the search stays, and a menu grows from its button',async t=>{
    const {person}=await visit(t,size),{page,main,add,reload,records}=await person('Small');
    for(const title of ['Buy ink','Choose paper'])await add('task',title,{date:today()});await reload('planner/tasks');await watch(page);
    await main.getByRole('button',{name:'Complete Buy ink'}).first().click();await page.waitForTimeout(500);
    assert.ok((await page.evaluate(()=>window.ran)).includes('checkbox'),'the tick squashed');assert.equal((await records('task')).find(task=>task.title==='Buy ink').done,true);
    await main.getByRole('button',{name:'Upcoming',exact:true}).click();await page.waitForTimeout(600);
    assert.equal(await page.evaluate(()=>window.pills),1,'the color of the tab slid over');assert.equal(await page.locator('.tab-pill,.landing,.gliding').count(),0,'and nothing of it is left');
    await main.getByRole('button',{name:'All',exact:true}).click();await page.waitForTimeout(400);
    const find=main.locator('.page-bar .find input'),before=(await find.boundingBox()).width;await find.click();await page.waitForTimeout(450);assert.equal((await find.boundingBox()).width,before,'the search keeps its size');
    await find.fill('paper');await main.getByText('Choose paper').first().waitFor();await find.fill('');
    const button=main.getByRole('button',{name:/Other views/});await button.click();const panel=page.locator('.drop-panel');await panel.waitFor();
    const grown=await panel.evaluate(panel=>[getComputedStyle(panel).animationName,parseFloat(panel.style.getPropertyValue('--from')),panel.getBoundingClientRect().left]),[middle]=await center(button);
    assert.equal(grown[0],'menu-grow');assert.ok(Math.abs(grown[2]+grown[1]-middle)<30,'it grows from the button');await page.keyboard.press('Escape');
  });
  test('what can’t be taken back is held, and one press is enough from the keyboard',async t=>{
    const {person}=await visit(t,size),{page,main,add,reload,records,dialog}=await person('Held');
    for(const title of ['First','Second'])await add('task',title,{date:today()});await reload('planner/tasks');
    const ask=async title=>{await main.locator('.page-body').getByText(title,{exact:true}).first().click();await dialog.getByRole('button',{name:/^Delete/}).click();const hold=dialog.locator('.hold');await hold.waitFor();return hold;};
    const hold=await ask('First');await hold.click();await page.waitForTimeout(900);assert.equal(await hold.innerText(),'Keep holding');assert.equal((await records('task')).length,2,'a short press deletes nothing');
    const [x,y]=await center(hold);await page.mouse.move(x,y);await page.mouse.down();await page.waitForTimeout(200);await page.mouse.move(x,y-120);await page.waitForTimeout(800);await page.mouse.up();assert.equal((await records('task')).length,2,'nor does sliding off it');
    await hold.click({delay:800});await dialog.waitFor({state:'detached'});assert.deepEqual((await records('task')).map(task=>task.title),['Second']);
    const again=await ask('Second');await again.focus();await page.keyboard.press('Enter');await dialog.waitFor({state:'detached'});assert.equal((await records('task')).length,0);
  });
  test('the button of an empty page leans, a carried window tilts, a heart fills, and a busy button keeps its size',async t=>{
    const {person}=await visit(t,size),{page,main,add,reload,go}=await person('Larger',{onboarded:true});await add('book','Middlemarch',{creator:'George Eliot'});await reload('home');
    const plus=page.locator('.toolbar-new'),[,,box]=await center(plus);await page.mouse.move(box.x+box.width-4,box.y+4);await page.waitForTimeout(80);assert.equal(await plus.evaluate(item=>item.style.translate),'','a button in a bar stays where it is');
    await go('planner/notes');const first=main.locator('.first-step .button').first(),[,,at]=await center(first);await page.mouse.move(at.x+at.width-4,at.y+4);await page.waitForTimeout(80);assert.ok(parseFloat(await first.evaluate(item=>item.style.translate))>1,'the one on an empty page leans');
    await page.mouse.move(300,500);await page.waitForTimeout(80);assert.equal(await first.evaluate(item=>item.style.translate),'');await go('home');
    const title=page.locator('[data-widget] .window-title').first(),[,,from]=await center(title);await page.mouse.move(from.x+90,from.y+10);await page.mouse.down();let most=0;const angle=()=>page.evaluate(()=>Math.max(0,...[...document.querySelectorAll('[data-widget]')].map(item=>Math.abs(parseFloat(item.style.rotate)||0))));
    for(let step=1;step<14;step++){await page.mouse.move(from.x+90+step*18,from.y+10+step*2);most=Math.max(most,await angle());}
    await page.mouse.up();await page.waitForTimeout(300);assert.ok(most>.05&&most<=4,'tilted '+most);assert.equal(await angle(),0,'and it is straight again');
    await go('library/books');await main.getByRole('button',{name:/Middlemarch/}).first().click();await page.getByRole('button',{name:'Add to favorites'}).click();await page.locator('.liquid.full').first().waitFor();assert.equal(await page.locator('.liquid.full > span').first().evaluate(item=>getComputedStyle(item).animationName),'pour-in');
    await page.route('**/api/profile',async route=>{await new Promise(done=>setTimeout(done,1200));await route.continue();});await go('journal');await page.getByRole('button',{name:/^Decorate/}).click();await page.locator('.swatches button').nth(2).click();await page.getByRole('button',{name:'Keep it like this'}).click();
    const busy=page.locator('button[data-busy]');await page.waitForFunction(()=>{const item=document.querySelector('button[data-busy]');return item&&getComputedStyle(item,'::after').animationName==='bar-run';});await busy.waitFor({state:'detached'});
  });
  test('a page that is still loading shows its shape',async t=>{
    const {person}=await visit(t,{...size,serviceWorkers:'block'}),{page,origin,main}=await person('Waiting');let go;const held=new Promise(done=>{go=done;});await page.route(/assets\/(?!index).*\.js/,async route=>{await held;await route.continue();});
    await page.goto('about:blank');await page.goto(origin+'/#planner/tasks');const shape=page.locator('.skeleton').first();await shape.waitFor();assert.equal(await shape.getAttribute('role'),'status');go();await main.locator('.page-body').waitFor({timeout:15000});assert.equal(await page.locator('.skeleton').count(),0);
  });
  test('none of it moves for someone who turned animations off',async t=>{
    const {person}=await visit(t,{...size,reducedMotion:'reduce'}),{page,main,add,reload}=await person('Still');await add('task','Buy ink',{date:today()});await reload('planner/tasks');await watch(page);
    await main.getByRole('button',{name:'Complete Buy ink'}).first().click();await main.getByRole('button',{name:'Upcoming',exact:true}).click();await page.waitForTimeout(400);assert.deepEqual(await page.evaluate(()=>[window.pills,window.ran.filter(name=>name==='checkbox').length]),[0,0]);
    const plus=page.locator('.toolbar-new'),[,,box]=await center(plus);await page.mouse.move(box.x+box.width-4,box.y+4);await page.waitForTimeout(80);assert.equal(await plus.evaluate(item=>item.style.translate),'');
    await main.getByRole('button',{name:/Other views/}).click();assert.equal(await page.locator('.drop-panel').evaluate(panel=>getComputedStyle(panel).animationName==='none'||parseFloat(getComputedStyle(panel).animationDuration)<.02),true);
  });
});
