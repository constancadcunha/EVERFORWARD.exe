// The phone with a workspace of its own, beside the computer it is kept in step with: the first sign-in, the panel, and choosing between two versions.
import test,{ describe } from 'node:test';
import assert from 'node:assert/strict';
import { start } from '../test/helpers.mjs';
import { visit } from './browser.mjs';

// What the app gives the program on a real phone, and what it tells its pages.
const given=encodeURIComponent(`globalThis.askComputer=async(method,path,{headers={},body}={})=>{const answer=await fetch(process.env.WAY+path,{method,headers:{...headers,origin:process.env.WAY},body:body??undefined});return {status:answer.status,headers:Object.fromEntries(answer.headers),body:Buffer.from(await answer.arrayBuffer())};};globalThis.tellPages=()=>{};`);
const password='test-account-passphrase';
describe('a phone of its own',{concurrency:1},()=>{
  test('everything comes over at the first sign-in, and two versions are never mixed up in silence',async t=>{
    const computer=await start(t),there=await computer.register('Ada');
    const letter=await computer.save(there,{kind:'task',title:'Post the letter',notes:'first'});
    const {app,browser}=await visit(t,{env:{EVERFORWARD_PHONE:'1',WAY:computer.origin,NODE_OPTIONS:'--import data:text/javascript,'+given}});
    const context=await browser.newContext({viewport:{width:390,height:760}}),page=await context.newPage();page.setDefaultTimeout(8000);
    const problems=[];page.on('pageerror',error=>problems.push(error.message));
    await page.addInitScript(()=>{window.everforwardPhone={computer:'https://computer.local:5443',play(){}};});
    await page.goto(app.origin);
    await page.getByRole('button',{name:/Make it yours|Sign in|Open my workspace/}).first().click();
    const dialog=page.locator('[role=dialog],dialog').last();
    if(await dialog.getByText('I already have an account').count())await dialog.getByText('I already have an account').click();
    await dialog.getByText('your computer has to be on').waitFor();
    await dialog.getByLabel('Email').fill('ada@example.test');await dialog.getByLabel('Password').fill(password);
    await dialog.getByRole('button',{name:'Sign in'}).click();await dialog.waitFor({state:'detached'});
    const ask=(path,method='GET',body)=>page.evaluate(async([path,method,body])=>(await fetch('/api/'+path,{method,headers:{'Content-Type':'application/json'},body:body&&JSON.stringify(body)})).json(),[path,method,body]);
    const mine=(await ask('workspace')).records.find(record=>record.title==='Post the letter');assert.equal(mine.notes,'first');
    // The same words changed on both, the computer last.
    await Promise.all([ask('records','POST',{...mine,notes:'from the phone'}),computer.save(there,{...letter,notes:'from the computer'})]);
    await ask('phone/sync','POST',{});await page.evaluate(()=>dispatchEvent(new Event('everforward-synced')));
    await page.getByText('Something changed in two places').click();
    await dialog.getByText('Post the letter').waitFor();await dialog.getByText('Last in step today').waitFor();
    assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'nothing runs off the side');
    if(process.env.CHECK_SHOTS)await page.screenshot({path:process.env.CHECK_SHOTS+'/twin.png'});
    const before=(await ask('workspace')).records.find(record=>record.id===mine.id).notes;
    await dialog.getByRole('button',{name:'Use the other version of Post the letter'}).click();await dialog.getByText('Changed in two places').waitFor({state:'detached'});
    const after=(await ask('workspace')).records.find(record=>record.id===mine.id).notes;assert.deepEqual([before,after].sort(),['from the computer','from the phone']);
    await dialog.getByRole('button',{name:'Sync now'}).click();await dialog.getByText('Last in step today').waitFor();
    assert.equal((await computer.all(there)).find(record=>record.id===mine.id).notes,after);
    await dialog.getByRole('button',{name:'Disconnect'}).click();await dialog.getByRole('button',{name:'Yes, disconnect'}).click();await dialog.getByText('isn’t connected').waitFor();
    assert.deepEqual(await computer.json('twins',{cookie:there}),[]);assert.equal((await ask('workspace')).records.length,1,'both keep what they have');
    await dialog.getByLabel('Your password').fill(password);await dialog.getByRole('button',{name:'Connect to my computer'}).click();await dialog.getByText('Last in step today').waitFor();
    assert.equal((await computer.all(there)).length,1,'connecting again makes no doubles');
    assert.deepEqual(problems,[]);
  });
  test('the computer lists the phones that carry a copy, and can let one go',async t=>{
    const {person}=await visit(t);const {page,api,dialog}=await person('Ada');
    await api('twin/link','POST',{email:'ada@example.test',password,name:'iPhone'});
    await page.getByRole('button',{name:/Settings/}).first().click();await dialog.getByRole('button',{name:'Privacy and data'}).click();
    const fold=dialog.getByRole('button',{name:/Phones with a copy/});if(await fold.getAttribute('aria-expanded')!=='true')await fold.click();
    await dialog.getByText(/Last here today/).waitFor();await dialog.getByRole('button',{name:'Disconnect iPhone'}).click();await dialog.getByText('No phone is connected.').waitFor();
  });
});
