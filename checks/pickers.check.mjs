// Lists, calendars, clocks, colours and suggestions open in the app's own look, never the browser's, and fill the same fields.
import { describe,test } from 'node:test';
import assert from 'node:assert/strict';
import { fox,shift,today,visit } from './browser.mjs';

const inView=page=>page.locator('.picker').evaluate(item=>{const at=item.getBoundingClientRect();return at.left>=0&&at.top>=0&&at.right<=innerWidth+1&&at.bottom<=innerHeight+1&&item.scrollWidth<=item.clientWidth+1;});
describe('fields',{concurrency:2},()=>{
  test('a list opens in the app with a mouse or the keys, inside a menu and inside a dialog',async t=>{
    const {person}=await visit(t,{width:1366,height:768,open:false});const {page,main,go,add,reload,dialog}=await person('Lists',{motion:false});const picker=page.locator('.picker'),option=name=>picker.getByRole('option',{name,exact:true});
    await add('letter','One',{date:today(),data:{type:'Gratitude letter'}});await add('letter','Two',{date:shift(-1),data:{type:'Letter to future me',draft:true}});await reload('journal/letters');
    // Inside a menu: the menu stays while the list in it is used.
    await main.locator('.filter-drop > button').first().click();const show=page.locator('.drop-panel label').filter({hasText:/^Show/}).locator('select');await show.click();await picker.waitFor();assert.ok(await inView(page));
    assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('role')),'option','the chosen answer is ready for the keys');
    await page.keyboard.press('Escape');await picker.waitFor({state:'detached'});await show.waitFor();
    await show.click();await option('Drafts').or(picker.getByRole('option').nth(1)).first().click();await picker.waitFor({state:'detached'});assert.notEqual(await show.inputValue(),'');assert.ok(await show.isVisible());
    // Inside a dialog, and with the keys alone.
    await go('journal/entries/new');await main.getByRole('button',{name:'Page details'}).click();const paper=dialog.getByLabel('Paper');await paper.focus();
    await page.keyboard.press('ArrowDown');await picker.waitFor();await page.keyboard.press('ArrowDown');await page.keyboard.press('ArrowDown');await page.keyboard.press('Enter');await picker.waitFor({state:'detached'});assert.equal(await paper.inputValue(),'grid');
    await page.keyboard.press(' ');await picker.waitFor();await page.keyboard.press('k');await page.keyboard.press('Enter');assert.equal(await paper.inputValue(),'kraft','a letter finds its answer');
    assert.equal(await page.evaluate(()=>document.activeElement.getAttribute('aria-label')),'Paper','the field has the keys back');
    await page.keyboard.press(' ');await picker.waitFor();await dialog.getByRole('heading').first().click();await picker.waitFor({state:'detached'});
  });
  test('a date, a month far away, an exact time and a suggestion',async t=>{
    const {person}=await visit(t,{width:1280,height:640});const {page,main,go,add,reload,dialog,records}=await person('Dates',{motion:false});const picker=page.locator('.picker');
    await add('journal','Notes',{date:shift(-1),data:{notebook:'Studio'}});await reload('journal/entries/new');const day=main.getByLabel('Date of this page');
    await day.click();await picker.waitFor();assert.ok(await inView(page));await picker.getByRole('button',{name:'Earlier month'}).click();
    await picker.getByLabel('Year').fill('1998');await picker.getByRole('button',{name:/Choose a month$/}).click();await picker.getByRole('button',{name:'March'}).click();await picker.locator('[data-day="1998-03-14"]').click();assert.equal(await day.inputValue(),'1998-03-14');
    await day.click();await picker.getByRole('button',{name:'Today'}).click();assert.equal(await day.inputValue(),await page.evaluate(()=>{const now=new Date();return [now.getFullYear(),String(now.getMonth()+1).padStart(2,'0'),String(now.getDate()).padStart(2,'0')].join('-');}));
    // With the keys: a space opens it, arrows move by days and weeks.
    await day.focus();await page.keyboard.press(' ');await picker.waitFor();await page.keyboard.press('ArrowUp');await page.keyboard.press('ArrowLeft');const near=await page.evaluate(()=>document.activeElement.dataset.day);await page.keyboard.press('Enter');assert.equal(await day.inputValue(),near);
    await main.getByRole('button',{name:'Page details'}).click();const book=dialog.getByLabel('Notebook',{exact:true});await book.pressSequentially('stu');await picker.getByText('Studio').click();assert.equal(await book.inputValue(),'Studio');assert.equal(await picker.count(),0);
    await add('reminder','Water the fern',{date:shift(1),time:'08:15'});await reload('planner/today');await page.keyboard.press('ControlOrMeta+k');await dialog.getByLabel('Search your workspace').fill('fern');await dialog.locator('.search-result').first().click();
    const time=dialog.getByLabel('Local time').and(page.locator('input'));await time.waitFor();await time.click();await picker.waitFor();assert.ok(await inView(page));await picker.getByRole('group',{name:'Hour'}).getByRole('button',{name:'17'}).click();await picker.getByRole('group',{name:'Minutes'}).getByRole('button',{name:'42'}).click();assert.equal(await time.inputValue(),'17:42');
    await picker.getByRole('button',{name:'Done'}).click();await dialog.getByRole('button',{name:/^Save/}).first().click();await page.waitForTimeout(500);assert.equal((await records('reminder'))[0].time,'17:42');
  });
  test('a finger on a phone gets a window in the middle, and a scroll opens nothing',{skip:fox&&'Firefox has no touch here'},async t=>{
    const {person}=await visit(t,{width:390,height:844,hasTouch:true,isMobile:true});const {page,main,go,dialog}=await person('Finger',{motion:false});const picker=page.locator('.picker');
    await go('journal/entries/new');const day=main.getByLabel('Date of this page');await day.tap();await picker.waitFor();assert.ok(await inView(page));
    await page.waitForTimeout(350);const at=await picker.boundingBox();assert.ok(Math.abs(at.y+at.height/2-422)<4&&Math.abs(at.x+at.width/2-195)<2,'it stands in the middle');const two=await picker.locator('button[aria-current=date],button[aria-pressed=true]').first().evaluate(item=>{const range=document.createRange();range.selectNodeContents(item);const word=range.getBoundingClientRect(),box=item.getBoundingClientRect();return Math.abs(word.x+word.width/2-box.x-box.width/2);});assert.ok(two<2,'a day stands in the middle of its square');await picker.getByRole('button',{name:'Today'}).tap();await picker.waitFor({state:'detached'});
    await main.getByRole('button',{name:'Page details'}).tap();const paper=dialog.getByLabel('Paper');await paper.tap();await picker.waitFor();assert.ok(await inView(page));await picker.getByRole('option',{name:'Dotted'}).tap();assert.equal(await paper.inputValue(),'dotted');
    // Only Chrome lets a page make up a touch of its own.
    if(!await page.evaluate(()=>{try{return Boolean(new Touch({identifier:1,target:document.body}));}catch{return false;}}))return;
    await paper.evaluate(item=>{const box=item.getBoundingClientRect(),touch=y=>new Touch({identifier:1,target:item,clientX:box.x+20,clientY:y});item.dispatchEvent(new TouchEvent('touchstart',{bubbles:true,cancelable:true,touches:[touch(box.y+10)],changedTouches:[touch(box.y+10)]}));item.dispatchEvent(new TouchEvent('touchend',{bubbles:true,cancelable:true,touches:[],changedTouches:[touch(box.y-90)]}));});
    await page.waitForTimeout(100);assert.equal(await picker.count(),0);
  });
});
