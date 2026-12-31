// A calendar kept in step, readings from a phone, and links that fill themselves in.
import test,{ describe } from 'node:test';
import assert from 'node:assert/strict';
import { fake } from '../test/helpers.mjs';
import { calendarFile,calendarServer } from '../test/caldav.mjs';
import { shift,visit } from './browser.mjs';

const shots=process.env.CHECK_SHOTS;
describe('connecting',{concurrency:2},()=>{
  test('a calendar is connected, synced, asked about and disconnected from the planner',async t=>{
    const day=shift(9),other=await calendarServer(t,{tea:calendarFile('tea',['SUMMARY:Tea with Ana',`DTSTART;VALUE=DATE:${day.replaceAll('-','')}`]),board:calendarFile('board',['SUMMARY:Board','DTSTART:20270211T140000Z','ATTENDEE:mailto:b@example.test'])});
    const {person}=await visit(t,{env:{EVERFORWARD_ALLOW_PRIVATE_FETCH:'1'}});const {page,add,records,reload,main,sees}=await person();
    await add('event','Yoga',{date:day,time:'18:00',duration:60});await reload('planner/calendars');
    await main.getByRole('button',{name:'Connect a calendar'}).click();await main.getByLabel('Service').selectOption('other');
    await main.getByLabel('Calendar address').fill(other.origin+'/');await main.getByLabel('Name or email').fill('ana');await main.getByLabel('App password').fill('wrong');
    await main.getByRole('button',{name:'Find my calendars'}).click();await sees('didn’t accept');
    await main.getByLabel('App password').fill('app-pass');await main.getByRole('button',{name:'Find my calendars'}).click();await main.getByLabel('Which calendar').waitFor();
    if(shots)await page.screenshot({path:shots+'/connect.png'});
    await main.getByRole('button',{name:'Connect',exact:true}).click();await sees('2 events in step','1 event stays');
    assert.deepEqual((await records('event')).map(entry=>entry.title).sort(),['Tea with Ana','Yoga']);assert.match([...other.events.values()].map(item=>item.text).join(),/SUMMARY:Yoga/);
    const tea=(await records('event')).find(entry=>entry.title.startsWith('Tea'));await add('event','Green tea',{...tea,title:'Green tea'});
    other.change('tea','SUMMARY:Tea with Ana','SUMMARY:Coffee');await main.getByRole('button',{name:'Sync now'}).click();await sees('Changed in both places','Coffee');
    if(shots)await page.screenshot({path:shots+'/choice.png'});
    await main.getByRole('button',{name:/^Keep theirs/}).click();await main.locator('.sync-choice').waitFor({state:'detached'});
    assert.ok((await records('event')).some(entry=>entry.title==='Coffee'));
    await main.getByRole('button',{name:'Disconnect'}).click();await main.getByRole('button',{name:'Connect a calendar'}).waitFor();assert.equal((await records('event')).length,2);
  });
  test('a link fills in its own title, and a phone can be given an address for readings',async t=>{
    const site=await fake(t,()=>({type:'text/html',content:'<title>Tides and moons</title><meta name="description" content="Why the sea moves.">'}));
    const {person}=await visit(t,{env:{EVERFORWARD_ALLOW_PRIVATE_FETCH:'1'}});const {page,records,reload,main,dialog,sees}=await person();
    await reload('admin/links');await main.getByRole('button',{name:/bookmark|add/i}).first().click();
    await dialog.locator('input[type=url]').first().fill(site+'/tides');await dialog.getByRole('button',{name:'Fill in from the page'}).click();await dialog.getByText(/The description is the page/).waitFor();
    assert.equal(await dialog.getByRole('textbox',{name:/^Title/}).inputValue(),'Tides and moons');
    await dialog.locator('button.primary').click();await dialog.waitFor({state:'detached'});assert.equal((await records('bookmark'))[0].notes,'Why the sea moves.');
    await reload('planner/calendars');await main.getByRole('button',{name:'Create a private address'}).click();
    await dialog.getByRole('button',{name:'Create a readings address'}).click();const address=await dialog.getByLabel('Private readings address').inputValue();
    if(shots){await dialog.getByLabel('Private readings address').scrollIntoViewIfNeeded();await page.screenshot({path:shots+'/readings.png'});}
    const answer=await fetch(address,{method:'POST',body:JSON.stringify({sleepHours:7.5,waterMl:500})});assert.deepEqual(await answer.json(),{added:2,updated:0,kept:0});
    assert.equal((await records('sleep'))[0].amount,7.5);
  });
});
