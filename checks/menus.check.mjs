// Everything that opens over a page: it is whole, it is on top, it fits the screen, and it gives the keyboard back.
import { describe,test } from 'node:test';
import assert from 'node:assert/strict';
import { visit } from './browser.mjs';

const planner=['room','today','day','week','month','year','agenda','calendars','reminders','tasks','tasks/matrix','inbox','projects','focus','reviews','reviews/week','reviews/routines','reviews/insights','ideal','notes','resets'].map(page=>'planner/'+page);
const elsewhere=['home','journal/entries','journal/calendar','journal/letters','wellness/today','wellness/habits','budget/month','budget/transactions','future/roadmap','future/board','library/books','library/favorites','archive/memories','study/desk','admin/people','gazette/morning','identity/room','stats/room'];
const shift=days=>new Date(Date.now()+days*864e5).toISOString().slice(0,10);
// What an open menu looks like from the outside. `cut` names the points of it that something else covers or cuts away.
const look=page=>page.evaluate(()=>{
  const panel=document.querySelector('.drop-panel');if(!panel)return null;
  const box=panel.getBoundingClientRect(),cut=[];
  for(const [name,x,y] of [['top left',box.left+7,box.top+7],['top right',box.right-7,box.top+7],['bottom left',box.left+7,box.bottom-7],['bottom right',box.right-7,box.bottom-7],['middle',box.left+box.width/2,box.top+box.height/2]])if(!panel.contains(document.elementFromPoint(x,y)))cut.push(name);
  return {cut,inside:box.left>=0&&box.top>=0&&box.right<=innerWidth+.5&&box.bottom<=innerHeight+.5,scrolls:panel.scrollHeight<=panel.clientHeight+1||getComputedStyle(panel).overflowY==='auto',sideways:panel.scrollWidth>panel.clientWidth+1,page:document.querySelector('main').scrollHeight};
});
// The short movement with which a menu opens is over.
const settled=async page=>{const panel=page.locator('.drop-panel');await panel.waitFor();await panel.evaluate(panel=>new Promise(requestAnimationFrame).then(()=>Promise.all(panel.getAnimations().map(movement=>movement.finished))));};
async function everyMenu(page,main,path,size) {
  const found=[],buttons=page.locator('.drop > button:visible'),count=await buttons.count();
  for(let at=0;at<count;at++){
    const button=buttons.nth(at);if(!await button.isVisible().catch(()=>false)||await button.isDisabled())continue;
    const name=await button.getAttribute('aria-label')||await button.innerText();
    await button.scrollIntoViewIfNeeded();await button.click();await settled(page);
    const seen=await look(page);found.push(name);
    if(size==='a phone'){const {x,width}=await page.locator('.drop-panel').boundingBox();assert.ok(width>=360&&Math.abs(x-(390-x-width))<2,path+' · '+name+' is wide and in the middle of a phone');}
    await page.keyboard.press('Escape');await page.locator('.drop-panel').waitFor({state:'detached'});
    // The page is as long with the menu open as without it. Compared with afterwards, because news can arrive in between.
    const after=await main.evaluate(main=>main.scrollHeight);
    assert.deepEqual({cut:seen.cut,inside:seen.inside,scrolls:seen.scrolls,sideways:seen.sideways,page:Math.max(0,seen.page-after)},{cut:[],inside:true,scrolls:true,sideways:false,page:0},[size,path,name].join(' · '));
    // A menu of the writing tools gives the keyboard back to the page being written, so the next letter lands there.
    assert.equal(await button.evaluate(button=>document.activeElement===button||!!button.closest('.style-drop,.color-drop')&&document.activeElement.isContentEditable),true,name+' gives the keyboard back');
  }
  return found;
}
const fill=async add=>{const calls=[];for(let at=0;at<16;at++)calls.push(['task','Something to do that has quite a long name, number '+at,{date:shift(at%3),priority:at<2}],['event','Set '+at,{date:shift(at%9),time:String(8+at%10).padStart(2,'0')+':00',duration:60}]);for(let at=0;at<7;at++)calls.push(['project','Folder '+at,{}],['planNote','Note '+at,{category:'Note',date:shift(-at)}],['habit','Habit '+at,{data:{frequency:'Every day',routine:'Morning'}}],['task','Loose '+at,{state:'inbox'}]);while(calls.length)await Promise.all(calls.splice(0,10).map(([kind,title,rest])=>add(kind,title,rest)));};

describe('menus',{concurrency:3},()=>{
  for(const [name,size,paths] of [['a laptop',{width:1366,height:700},planner],['a small window',{width:900,height:540},planner],['a phone',{width:390,height:844,hasTouch:true,isMobile:true},planner],['the other rooms',{width:1366,height:700},elsewhere]])
    test('every menu is whole and on top: '+name,async t=>{
      const {isMobile,...rest}=size,{person}=await visit(t,{...rest,...process.env.CHECK_BROWSER==='firefox'?{}:{isMobile},open:false,list:false}),{page,main,add,go,reload}=await person('Menus');await fill(add);await reload('planner/today');
      let many=0;for(const path of paths){await go(path);await page.waitForTimeout(250);many+=(await everyMenu(page,main,path,name)).length;}
      assert.ok(many>=paths.length/2,many+' menus were opened');
    });
  test('a menu turns to the side that has room, in every corner of a window',async t=>{
    const {person}=await visit(t,{width:1000,height:560,open:false,list:false}),{page,main,add,reload}=await person('Corners');await fill(add);await reload('planner/tasks');
    const button=main.locator('.filter-drop > button');await page.addStyleTag({content:'.corner { display:none; }'});
    for(const spot of ['left:0;top:0','right:0;top:0','left:0;bottom:0','right:0;bottom:0','left:45%;top:48%']){
      await button.evaluate((button,spot)=>{button.parentElement.style.cssText='position:fixed;z-index:50;'+spot;},spot);await button.click();await settled(page);const seen=await look(page);assert.deepEqual([seen.cut,seen.inside],[[],true],spot);
      // It stays against its button when the window changes under it.
      await page.setViewportSize({width:760+40,height:430});await page.waitForTimeout(150);const small=await look(page);assert.deepEqual([small.cut,small.inside],[[],true],spot+' in a smaller window');
      await page.setViewportSize({width:1000,height:560});await page.keyboard.press('Escape');
    }
  });
  test('the keyboard moves through a menu, and a press anywhere else closes it',async t=>{
    const {person}=await visit(t,{width:1366,height:700,open:false,list:false}),{page,main,reload,dialog}=await person('Keys');await reload('planner/today');
    const button=main.getByRole('button',{name:/^More for this day/}),words=()=>page.evaluate(()=>document.activeElement.innerText.split('\n')[0]);
    await button.focus();await page.keyboard.press('ArrowDown');await page.waitForTimeout(100);assert.equal(await words(),'What today is for');await page.keyboard.press('ArrowDown');assert.equal(await words(),'Clear my head');await page.keyboard.press('End');const last=await words();await page.keyboard.press('ArrowDown');assert.equal(await words(),'What today is for');assert.notEqual(last,'What today is for');
    await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');await dialog.getByRole('heading',{name:'Clear my head'}).waitFor();assert.equal(await page.locator('.drop-panel').count(),0);await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});assert.equal(await button.evaluate(button=>document.activeElement===button),true,'the button that led there has the keyboard again');
    await button.click();await page.locator('.drop-panel').waitFor();await main.locator('.date-plate').click({position:{x:200,y:12}});await page.locator('.drop-panel').waitFor({state:'detached'});
  });
  for(const style of ['painted','os'])test('the arrow of every list keeps its distance from the edge: '+style,async t=>{
      const {person}=await visit(t,{width:1366,height:800,look:style}),{page,main,add,go,reload,dialog}=await person('Arrows');await fill(add);await reload('planner/today');let many=0;
      const measure=async where=>{const bad=await page.evaluate(()=>[...document.querySelectorAll('select')].filter(item=>item.checkVisibility()).map(item=>{const style=getComputedStyle(item),right=parseFloat(style.backgroundPositionX.split('calc(100% - ')[1]||style.backgroundPositionX.match(/right (\d+)/)?.[1]||0);return {name:item.getAttribute('aria-label')||item.closest('label')?.innerText.split('\n')[0]||'',plain:style.appearance,right,room:parseFloat(style.paddingRight),image:style.backgroundImage.includes('svg')};}));many+=bad.length;assert.deepEqual(bad.filter(item=>item.plain!=='none'||item.right<8||item.room<20||!item.image),[],style+' '+where);
        const arrows=await page.evaluate(()=>[...document.querySelectorAll('.drop-arrow')].filter(item=>item.checkVisibility()).map(item=>({name:item.parentElement.innerText,right:item.closest('button').getBoundingClientRect().right-item.getBoundingClientRect().right})).filter(item=>item.right<7));assert.deepEqual(arrows,[],style+' '+where);};
      for(const path of [...planner,...elsewhere,'wellness/meals','budget/bills','library/screen','library/music','archive/scrapbook','study/cards','admin/papers','travel','music','gazette/evening'])if(await go(path)===undefined)await measure(path);
      for(const kind of ['Task','Event','Journal entry','Habit']){await page.getByRole('button',{name:'New',exact:true}).first().click();await dialog.getByRole('button',{name:new RegExp('^'+kind)}).first().click();await page.waitForTimeout(200);await measure('new '+kind);await page.keyboard.press('Escape');await page.waitForTimeout(150);}
      assert.ok(many>25,many+' lists were measured');
  });
});
