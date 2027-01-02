// A phone is its own layout: every page is as wide as the screen, on any phone, and nothing has to be moved sideways or is cut off.
import test,{ describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { demoWorkspace } from '../src/demo.js';
import { fox,today,visit } from './browser.mjs';

const list=(await readFile(new URL('../src/worlds.js',import.meta.url),'utf8')).split('export const worlds={')[1].split('\n};')[0];
const every=['home',...list.split(/\n  (?=\w+:\{room:)/).slice(1).flatMap(part=>[...part.split('groups:{')[0].matchAll(/(\w+):\['/g)].map(([,page])=>part.match(/^\w+/)[0]+'/'+page))];
// Firefox has no phone to pretend to be, so there it is only a narrow window.
const phone=(width,height)=>({width,height,open:false,list:false,...(fox?{}:{hasTouch:true,isMobile:true})});

// What a person would have to move sideways, could not read, or would be zoomed in on by an iPhone.
const faults=()=>{
  const found=new Set(),pen=document.createElement('canvas').getContext('2d');
  const name=item=>item.tagName.toLowerCase()+'.'+[...item.classList].join('.');
  const drawn='.scene,.calm-room,.marquee,.pile-rail,.pile-shelf,.board-window,svg,[aria-hidden=true],.visually-hidden,.skip-link';
  for(const item of document.querySelectorAll('.shell *,dialog *')){
    if(!item.checkVisibility())continue;
    const style=getComputedStyle(item),box=item.getBoundingClientRect();if(!box.width)continue;
    const field=item.matches('input:not([type=checkbox],[type=radio],[type=range],[type=color],[type=file]),select,textarea');
    if(field&&parseFloat(style.fontSize)<16)found.add('small writing in '+name(item.closest('[class]')||item));
    if(item.matches('select')&&item.selectedOptions[0]){pen.font=style.font;const text=item.selectedOptions[0].text,need=pen.measureText(text).width,space=item.clientWidth-parseFloat(style.paddingLeft)-Math.max(20,parseFloat(style.paddingRight));if(need>space+2&&text.length<30)found.add('cut choice: '+text);}
    if(item.closest(drawn))continue;
    if(/auto|scroll/.test(style.overflowX)&&item.scrollWidth>item.clientWidth+2&&!field)found.add('moves sideways: '+name(item)+' '+item.scrollWidth+'/'+item.clientWidth);
    if(/hidden|clip/.test(style.overflowX)&&item.scrollWidth>item.clientWidth+3&&style.textOverflow!=='ellipsis'&&!field&&item.type!=='file'&&item.clientWidth>40)found.add('cut off: '+name(item)+' '+item.scrollWidth+'/'+item.clientWidth);
    if((box.right>innerWidth+1||box.left<-1)&&(item.matches('button,a')||field||[...item.childNodes].some(node=>node.nodeType===3&&node.data.trim())))found.add('off the screen: '+name(item)+' '+item.textContent.trim().slice(0,30));
  }
  if(document.documentElement.scrollWidth>innerWidth+1)found.add('the page is '+document.documentElement.scrollWidth+' wide');
  return [...found];
};
async function look(page,go,pages=every) {
  const wrong=[];
  for(const path of pages){await go(path);await page.locator('.opening').waitFor({state:'detached'});await page.waitForTimeout(120);wrong.push(...(await page.evaluate(faults)).map(fault=>path+': '+fault));}
  return wrong;
}
async function example(t,size,before) {
  const {app,browser}=await visit(t,size),{width,height,hasTouch,isMobile}=size;
  const page=await (await browser.newContext({viewport:{width,height},hasTouch,isMobile,reducedMotion:'reduce'})).newPage();page.setDefaultTimeout(6000);
  if(before)await page.addInitScript(before);
  await page.goto(app.origin);await page.getByRole('button',{name:/fictional example/}).click();await page.locator('.example-bar').waitFor();
  return {page,go:async path=>{await page.evaluate(path=>{location.hash=path;},path);await page.waitForTimeout(130);}};
}

const longer=['collection','habit','task','transaction','book','media','goal','project','trip','note','journal','event','recipe','debt','account','idea','link'];

describe('phone',{concurrency:1},()=>{
  for(const [width,height] of [[320,568],[375,667],[430,932],[844,390]])test('every page fits a phone of '+width+' by '+height,async t=>{
    if(fox&&width>760)return t.skip('Firefox cannot pretend to be a phone on its side');
    const {page,go}=await example(t,phone(width,height));assert.deepEqual(await look(page,go),[]);
  });
  test('every page still fits when everything on it is open',async t=>{
    const {page,go}=await example(t,phone(390,844),()=>localStorage.setItem('everforward-panels','open'));assert.deepEqual(await look(page,go),[]);
  });
  for(const mode of ['Practical','Focus'])test('every page fits in the '+mode+' way of working',async t=>{
    const {page,go}=await example(t,phone(390,844));await page.locator('.bar-more > button').click();await page.locator('.mode-keys').getByRole('button',{name:mode}).click();await page.keyboard.press('Escape');
    assert.deepEqual(await look(page,go),[]);
  });
  for(const full of [false,true])test(full?'long titles and large amounts fit':'an empty workspace fits',async t=>{
    const {person}=await visit(t,phone(375,667)),long=' and a very long name that keeps going, with Donaudampfschifffahrtsgesellschaftskapitän in it';
    const {page,go,api}=await person('Someonewithaverylongname',{motion:false});
    if(!full)return assert.deepEqual(await look(page,go),[]);
    let kept=0,waiting=demoWorkspace(today(),'Europe/Lisbon').records;const refused=new Set(),ids=new Map(),own=new Set(waiting.map(record=>record.id));
    // Records point at each other, so each one waits until what it points at has been saved under its new name.
    for(let round=0;waiting.length&&round<6;round++){const later=[];refused.clear();
      for(const record of waiting){
        const {id,version:_version,created:_created,updated:_updated,...rest}=record;let text=JSON.stringify({...rest,title:record.title+(longer.includes(record.kind)?long:''),amount:record.amount*1000});
        for(const [old,now] of ids)text=text.replaceAll(old,now);
        if([...own].some(other=>!ids.has(other)&&text.includes(other))){later.push(record);continue;}
        try{ids.set(id,(await api('records','POST',JSON.parse(text))).id);kept++;}catch(error){own.delete(id);refused.add(record.kind+' '+error.message.slice(-60));}
      }
      waiting=later;
    }
    assert.ok(kept>80,kept+' kept. '+[...refused].slice(0,5).join(' | '));
    await page.reload();await page.locator('.mobile-tabs').waitFor();
    assert.deepEqual(await look(page,go),[]);
  });
  test('the windows that open over a page fit',async t=>{
    const {page,go}=await example(t,phone(375,667)),wrong=[],dialog=page.getByRole('dialog').last();
    for(const words of ['New task','New event','New transaction','New recipe','New workout plan','New journal entry','Plan my day','the photobooth','Help me get started','Back up my workspace']){
      await go('home');await page.locator('.phone-bar').getByRole('button',{name:/^Search/}).first().click();await dialog.getByLabel('Search your workspace').fill(words);await dialog.locator('.search-result').first().click();await page.waitForTimeout(500);
      wrong.push(...(await page.evaluate(faults)).map(fault=>words+': '+fault));for(let index=0;index<3&&await page.locator('dialog').count();index++){await page.keyboard.press('Escape');await page.waitForTimeout(100);}
    }
    assert.deepEqual(wrong,[]);
  });
  test('a phone stands the year in pixels on its side and shows a book from its top',async t=>{
    const {page,go}=await example(t,phone(390,844)),main=page.locator('main');
    await go('journal/calendar');await main.getByRole('button',{name:'Year in Pixels'}).click();
    const pixels=main.locator('.year-pixels button');await pixels.first().waitFor();assert.ok([365,366].includes(await pixels.count()));assert.equal(await main.locator('.year-pixels tbody tr').count(),31,'a row for each day of the month');
    const sizes=await pixels.evaluateAll(list=>list.map(item=>{const box=item.getBoundingClientRect();return [box.width,box.height,box.right];}));assert.ok(sizes.every(([w,h,right])=>w>=24&&h>=24&&right<=391),'each one can be pressed');
    const heading=main.locator('.month-turn h3'),before=await heading.innerText();await main.getByRole('button',{name:'Previous year'}).click();assert.equal(Number(await heading.innerText()),Number(before)-1);
    await go('library/books');await main.locator('.cover-shelf button').first().click();const close=main.getByRole('button',{name:'Put it back'});await close.waitFor();await page.waitForTimeout(400);
    assert.ok(await close.evaluate(item=>{const box=item.getBoundingClientRect();return item.contains(document.elementFromPoint(box.left+box.width/2,box.top+3));}),'nothing covers the way back');
  });
  test('the bar and the keys reach everything, the same way back works, and a sheet closes three ways',async t=>{
    const {page,go}=await example(t,phone(390,844)),main=page.locator('main'),tabs=page.locator('.mobile-tabs'),sheet=page.locator('.drop-panel').last();
    assert.deepEqual((await tabs.locator(':scope > a,:scope > .drop > button').allInnerTexts()).map(text=>text.trim()),['Home','Planner','New','Journal','Rooms']);
    await tabs.getByRole('button',{name:'New'}).click();assert.equal(await sheet.locator('.quick-keys button').count(),8);await sheet.getByRole('button',{name:'Close'}).click();await sheet.waitFor({state:'detached'});
    await tabs.getByRole('button',{name:'Rooms'}).click();assert.equal(await sheet.locator('.room-cards a').count(),12,'every section but Home has a door');await page.mouse.click(190,20);await sheet.waitFor({state:'detached'});
    await tabs.getByRole('button',{name:'Rooms'}).click();await sheet.locator('.room-cards a',{hasText:'Wellness'}).click();await main.locator('.scene-size[data-tall]').waitFor();assert.equal(await page.locator('.drop-panel').count(),0);
    await main.locator('.spot').filter({hasText:'Water'}).first().click();await page.waitForURL(/wellness\/water/);await page.locator('.phone-bar .page-drop > button').click();await sheet.getByRole('link',{name:'Sleep',exact:true}).click();await page.waitForURL(/wellness\/sleep/);
    await page.goBack();await page.waitForURL(/wellness\/water/);
    await go('wellness/room');await main.getByRole('button',{name:'As a list'}).click();assert.ok(await main.locator('.scene-list li').count()>=12,'the room can be read as a list');
    await go('home');const before=await main.evaluate(item=>item.getBoundingClientRect().width);await tabs.getByRole('button',{name:'New'}).click();assert.equal(await main.evaluate(item=>item.getBoundingClientRect().width),before,'a sheet does not move the page');
  });
  test('the keys never cover the end of a page, and a calm session has the screen to itself',async t=>{
    const {page,go}=await example(t,phone(375,667)),main=page.locator('main'),wrong=[];
    for(const path of ['home','planner/today','planner/tasks','journal/entries','wellness/today','wellness/habits','budget/month']){await go(path);const under=await page.evaluate(()=>{const main=document.querySelector('main');main.scrollTop=1e6;return main.getBoundingClientRect().bottom-document.querySelector('.mobile-tabs').getBoundingClientRect().top;});if(under>1)wrong.push(path+' '+under);}
    assert.deepEqual(wrong,[]);
    await go('wellness/calm');await main.getByRole('button',{name:'Begin'}).click();await main.getByText('Breathe in').waitFor();assert.equal(await page.locator('.mobile-tabs').isVisible(),false);await main.getByRole('button',{name:'Finish here'}).click();await page.locator('.mobile-tabs').waitFor();
  });
});
