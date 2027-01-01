// The period calendar: one tap for today, any earlier day by hand, a careful guess, and nobody else reading it.
import test,{ describe } from 'node:test';
import assert from 'node:assert/strict';
import { shift,visit } from './browser.mjs';

const started=(back,phase='Period started')=>['cycleLog','Cycle note',{date:shift(-back),data:{phase}}];
describe('the period calendar',{concurrency:2},()=>{
  test('a start today, how it felt, an earlier day and a cleared one are kept once each',async t=>{
    const {person}=await visit(t,{width:1366,height:768,open:false,list:false});const {page,main,records,reload,sees,add}=await person('Mar');
    await reload('wellness/cycle');await sees('Mark the day your last period started, or wait for the next one.');await main.getByRole('button',{name:'It started today'}).click();await sees('Day 1 of your period.');
    await main.getByRole('button',{name:'Write about today'}).click();const day=main.getByRole('form',{name:'The day you chose'});await day.getByRole('button',{name:'Heavy'}).click();await day.getByRole('button',{name:'Cramps'}).click();await day.getByRole('button',{name:'Keep this day'}).click();await day.waitFor({state:'detached'});
    let logs=await records('cycleLog');assert.equal(logs.length,1,'the same day is the same note');assert.deepEqual([logs[0].data.phase,logs[0].data.flow,logs[0].data.symptoms],['Period started','Heavy',['Cramps']]);
    await add(...started(29));await add(...started(25,'Period ended'));await reload('wellness/cycle');await sees('Usual cycle','29 days','5 days',/may start around/);
    // Tomorrow can't be written yet, and clearing a day asks nothing else of the calendar.
    const cells=main.locator('.cycle-month button');assert.equal(await cells.evaluateAll(all=>all.filter(cell=>cell.classList.contains('today')&&cell.disabled).length),0);await main.getByRole('button',{name:'Write about today'}).click();await day.getByRole('button',{name:'Clear this day'}).click();await day.waitFor({state:'detached'});logs=await records('cycleLog');assert.equal(logs.length,2);
    await page.getByRole('button',{name:'Undo'}).click();await sees('Day 1 of your period.');
  });
  test('the guess says when it has passed, the page can be covered, and it fits a phone',async t=>{
    const {person}=await visit(t,{width:390,height:844,open:false,list:false,hasTouch:true});const {page,main,reload,sees,add,go}=await person('Ivy');
    for(const back of [100,72,44])await add(...started(back));await reload('wellness/cycle');await sees(/The days I guessed have passed/,/Day 45 since your last period started/);assert.doesNotMatch(await main.innerText(),/\blate\b|overdue|pregnant/i);
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.querySelector('main').scrollWidth<=document.querySelector('main').clientWidth+1));
    await main.getByRole('button',{name:'Cover this page'}).click();await sees('This page is covered on this device.');assert.doesNotMatch(await main.innerText(),/Day 45/);await go('home');await reload('wellness/cycle');await main.getByRole('button',{name:'Show it'}).click();await sees(/Day 45/);
  });
  test('the wardrobe is gone from every way in, and a piece saved earlier is still there',async t=>{
    const {person}=await visit(t,{width:1366,height:768});const {page,main,dialog,records,reload,add}=await person('Old');await add('garment','Blue coat');
    await reload('admin/room');assert.doesNotMatch(await main.innerText(),/wardrobe/i);await reload('admin/wardrobe');await main.waitFor();assert.doesNotMatch(await main.innerText(),/wardrobe|undefined/i);
    await page.getByRole('button',{name:/^New/}).first().click();await dialog.getByLabel('Find a record type').fill('garment');await dialog.getByText(/Nothing by that name/).waitFor();await page.keyboard.press('Escape');
    await page.locator('.toolbar').getByRole('button',{name:/^Search/}).click();await dialog.getByLabel('Search your workspace').fill('Blue coat');await dialog.getByText('Blue coat').first().waitFor();assert.equal((await records('garment')).length,1);
  });
});
