// Nothing on the page moves unless someone moves it: the same bar, the same window and the same controls on every page.
import { describe,test } from 'node:test';
import assert from 'node:assert/strict';
import { shift,today,visit } from './browser.mjs';

const size={width:1366,height:768,open:false,list:false};
const box=page=>page.locator('.main .page').first().evaluate(item=>{const {x,y,width,height}=item.getBoundingClientRect();return [x,y,width,height].map(Math.round).join(' ');});
const strip=page=>page.evaluate(()=>{const bar=document.querySelector('.section-heading'),of=item=>{const {x,y,width,height}=item.getBoundingClientRect();return [x,y,width,height].map(Math.round).join(' ');};return {bar:of(bar),places:[...bar.querySelectorAll('.place-group button,.go-back')].map(item=>item.innerText.trim()+' '+of(item))};});
const planner={Calendar:['day','week','month','year','agenda'],Tasks:['tasks','inbox','tasks/today','tasks/upcoming','tasks/done','tasks/matrix','tasks/board','tasks/tree','tasks/batch','tasks/audit','tasks/archive'],Projects:['projects'],Review:['reviews','reviews/week','reviews/month','reviews/year','reviews/routines','ideal','reviews/insights','notes'],Today:['today']};
const many=async add=>{for(const [index,title] of ['Choose paper','Buy ink','Call Ana','Sweep the studio','Answer the letters','Water the lemon tree'].entries())await add('task',title,{date:index<4?today():'',priority:index<2});for(let index=0;index<8;index++)await add('event','Framer '+index,{date:shift(index%4),time:'1'+index%8+':00'});await add('project','Spring series');await add('habit','Stretch',{data:{frequency:'Every day',measure:'Done or not'}});await add('planNote','Weekly plan',{category:'Weekly',date:today(),notes:'Less.'});};

describe('a page that stays where it is',{concurrency:3},()=>{
  test('every planner page is the same window under the same bar, empty or full',async t=>{
    const {person}=await visit(t,size),{page,go,reload,add}=await person('Still',{onboarded:true}),look=async()=>{const boxes={};let bar;for(const path of Object.values(planner).flat()){await go('planner/'+path);await page.locator('.main .page .page-body,.main .page .spread').first().waitFor();const now=await strip(page);bar??=JSON.stringify(now);assert.equal(JSON.stringify(now),bar,'the bar on '+path);boxes[path]=await box(page);}return boxes;};
    await reload('planner/today');const empty=await look();assert.equal(new Set(Object.values(empty)).size,1,JSON.stringify(empty));
    await many(add);await reload('planner/today');assert.deepEqual(await look(),empty,'what is on a page doesn’t change its size');
    for(const path of ['room','focus']){await go('planner/'+path);const {places}=await strip(page);await go('planner/today');assert.deepEqual(places,(await strip(page)).places,'the bar in the '+path);}
  });
  test('pressing where you are changes nothing',async t=>{
    const {person}=await visit(t,size),{page,main,add,reload}=await person('Again',{onboarded:true});await many(add);
    for(const path of ['planner/month','planner/tasks/board','planner/reviews/routines','planner/projects']){
      await reload(path);const before=[await box(page),JSON.stringify(await strip(page)),await page.evaluate(()=>history.length)];
      await page.evaluate(()=>{window.seen=0;document.querySelector('.main').dataset.same='yes';new MutationObserver(list=>{window.seen+=list.filter(change=>[...change.addedNodes,...change.removedNodes].some(node=>node.nodeType===1)).length;}).observe(document.querySelector('.main'),{childList:true,subtree:true});});
      for(let turn=0;turn<6;turn++)await page.locator('.folders a',{hasText:'Planner'}).first().click();await page.waitForTimeout(200);
      assert.deepEqual([await box(page),JSON.stringify(await strip(page)),await page.evaluate(()=>history.length)],before,path);assert.equal(new URL(page.url()).hash,'#'+path);assert.equal(await page.evaluate(()=>window.seen),0,'nothing is built again on '+path);
    }
    await reload('planner/inbox');const field=main.locator('textarea').first();await field.fill('A half written thought');await page.locator('.folders a',{hasText:'Planner'}).first().click();await page.waitForTimeout(150);assert.equal(await field.inputValue(),'A half written thought');
    await reload('planner/tasks');await main.getByPlaceholder('Something to do').fill('Half a task');await page.locator('.section-heading').getByRole('button',{name:'Tasks',exact:true}).click();await page.waitForTimeout(150);assert.equal(await main.getByPlaceholder('Something to do').inputValue(),'Half a task');
  });
  test('the room behind a section holds still, and a fast hand ends on the last page it pressed',async t=>{
    const {person}=await visit(t,size),{page,reload}=await person('Fast',{onboarded:true});await reload('planner/month');
    const back=()=>page.locator('.world-picture').evaluate(item=>{const {x,y,width,height}=item.getBoundingClientRect();return [x,y,width,height].join(' ')+getComputedStyle(item).backgroundImage+getComputedStyle(item).animationName;}),first=await back(),places=page.locator('.section-heading');
    for(const name of ['Tasks','Projects','Review','Calendar','Today'])for(const again of [1,2]){await places.getByRole('button',{name,exact:true}).click({delay:again});assert.equal(await back(),first);}
    assert.match(page.url(),/planner\/today$/);assert.equal(await places.locator('[aria-pressed=true]').count(),1);
    await page.goBack();await page.waitForTimeout(200);assert.match(page.url(),/planner\/month$/);await page.goBack();await page.waitForTimeout(200);assert.match(page.url(),/planner\/reviews$/);await page.goForward();await page.waitForTimeout(200);assert.match(page.url(),/planner\/month$/);
    await page.reload();await page.locator('.month-grid').waitFor();assert.match(page.url(),/planner\/month$/);
    await places.getByRole('button',{name:'The Desk'}).click();await page.locator('.scene-room').waitFor();assert.equal(await places.locator('[aria-pressed=true]').innerText(),'The Desk');
  });
  test('controls in a row are level, and being chosen changes only the color',async t=>{
    const {person}=await visit(t,size),{page,main,go,reload,add}=await person('Level',{onboarded:true});await many(add);await reload('planner/today');
    for(const path of Object.values(planner).flat().filter(path=>path!=='today')){await go('planner/'+path);const tall=await main.locator('.page-bar').evaluate(bar=>[...bar.querySelectorAll(':is(.button,.primary,.square,select,input,.segmented)')].filter(item=>item.checkVisibility()&&!item.parentElement.closest('.segmented')).map(item=>Math.round(item.getBoundingClientRect().height)));assert.deepEqual([...new Set(tall)],[36],path+' '+tall);}
    for(const path of ['planner/tasks','planner/month','planner/reviews','planner/projects']){await go(path);const seen=await page.evaluate(()=>[...document.querySelectorAll('.page .segmented')].map(row=>{const look=item=>{const style=getComputedStyle(item);return [Math.round(item.getBoundingClientRect().height),style.fontWeight,style.fontSize,style.borderTopWidth,style.borderBottomWidth,style.boxShadow,style.textDecorationLine].join();};const on=row.querySelector('[aria-pressed=true]'),off=row.querySelector('[aria-pressed=false]');return !on||!off||look(on)===look(off);}));assert.ok(seen.every(Boolean),path);}
    const widths=()=>main.locator('.bar-views button').evaluateAll(list=>list.map(item=>Math.round(item.getBoundingClientRect().left)).join());await go('planner/day');const at=await widths();for(const path of ['week','month','year','agenda']){await go('planner/'+path);assert.equal(await widths(),at,'the views on '+path);}
    for(let turn=0;turn<3;turn++)await main.getByRole('button',{name:/^Next/}).first().click({timeout:800}).catch(()=>{});assert.equal(await widths(),at);
  });
  for(const [name,width,height] of [['a small laptop',1280,720],['a laptop',1440,900],['a large screen',1920,1080],['a tablet',1180,820],['an upright tablet',820,1180],['a phone',390,844]])test('nothing is wider than '+name+', and its menus stay on the screen',async t=>{
    const phone=width<700,{person}=await visit(t,{...size,width,height,...(width<1200?{hasTouch:true}:{}),...(phone?{isMobile:true}:{})}),{page,main,go,reload,add}=await person('Fits',{onboarded:true});await many(add);await reload('planner/today');
    for(const path of ['room','focus',...Object.values(planner).flat()]){await go('planner/'+path);assert.deepEqual(await page.evaluate(()=>{const main=document.querySelector('main');return [main.scrollWidth<=main.clientWidth+1,document.documentElement.scrollWidth<=innerWidth+1];}),[true,true],path);}
    for(const [path,button] of [['month','Calendar options'],['tasks','Filter and sort'],['tasks','Other ways to look at tasks'],['today','Notes, habits and looking back']]){if(phone&&button==='Calendar options')await page.waitForTimeout(50);await go('planner/'+path);await main.getByRole('button',{name:button}).click();const panel=page.locator('.drop-panel').last();await panel.waitFor();await page.waitForTimeout(250);const {x,y,width:wide,height:tall}=await panel.boundingBox();assert.ok(x>=0&&y>=0&&x+wide<=width+1&&y+tall<=height+1,button+' '+[x,y,wide,tall]);await page.keyboard.press('Escape');}
  });
  test('the bar with the places never runs into its own button, at any width',async t=>{
    const {person}=await visit(t,{width:1366,height:800,list:false}),{page,go}=await person('Widths',{motion:false}),wrong=[];
    for(const place of ['planner/room','planner/today','journal/entries','wellness/today','budget/month','future/board','study/desk','admin/lists','library/books','archive/memories','identity/topics','gazette/news','stats/overview']){
      await go(place);
      for(const width of [761,800,820,880,911,960,1024,1061,1093,1180,1280]){
        await page.setViewportSize({width,height:800});let over=1;
        for(let wait=0;wait<12&&over>0;wait++){await page.waitForTimeout(50);over=await page.evaluate(()=>{const bar=document.querySelector('.section-heading');if(!bar)return 0;const boxes=[...bar.querySelectorAll('button,.nameplate')].filter(item=>item.checkVisibility()).map(item=>item.getBoundingClientRect()).sort((a,b)=>a.left-b.left);return Math.round(Math.max(boxes.at(-1).right-bar.getBoundingClientRect().right,...boxes.slice(1).map((box,at)=>boxes[at].right-box.left)));});}
        if(over>0)wrong.push(place+' '+width+': '+over);
      }
    }
    assert.deepEqual(wrong,[]);
  });
  test('a focus session outlives a reload, another page and a pause, and reviews keep their words',async t=>{
    const {person}=await visit(t,{width:1366,height:768,list:false,open:false}),{page,main,go,records}=await person('Keeps',{motion:false});page.on('dialog',dialog=>dialog.accept().catch(()=>{}));
    const clock=()=>main.locator('[role=timer]').first().innerText(),press=name=>main.getByRole('button',{name}).first().click();
    await go('planner/focus');const begun=await clock();await press(/^Start$/);await page.waitForFunction(before=>document.querySelector('main [role=timer]').innerText!==before,begun);
    await page.reload();await main.getByRole('button',{name:/^Pause$/}).waitFor();assert.notEqual(await clock(),begun,'still running after a reload');
    await go('planner/tasks');await go('planner/focus');await press(/^Pause$/);const held=await clock();await page.reload();await main.locator('[role=timer]').first().waitFor();await page.waitForTimeout(1300);assert.equal(await clock(),held,'a pause holds');
    await press(/^(Resume|Continue|Go on|Carry on)/);await page.waitForTimeout(300);await press(/^Finish/);await press(/^(Save|Keep)/);for(let i=0;i<30&&!(await records('focus')).length;i++)await page.waitForTimeout(100);assert.equal((await records('focus')).length,1);
    const turn=async span=>{await go('planner/reviews');await press(new RegExp('^'+span+'$'));await main.getByRole('button',{name:new RegExp('^'+span+'$'),pressed:true}).waitFor();await page.waitForTimeout(200);};
    for(const span of ['Day','Week','Month','Year']){
      await turn(span);const first=main.locator('textarea').first();await first.fill('About this '+span);await page.keyboard.press('Tab');await page.waitForTimeout(700);const save=main.getByRole('button',{name:/^Save/});if(await save.count())await save.first().click();await page.waitForTimeout(700);
      await go('planner/tasks');await page.reload();await turn(span);await page.waitForFunction(words=>document.querySelector('main textarea')?.value===words,'About this '+span);
    }
  });
});
