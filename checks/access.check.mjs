// Automatic accessibility rules on every page and theme, and the keyboard in dialogs. It does not replace someone using a screen reader.
import test,{ describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { shift,today,visit } from './browser.mjs';

const axe=await readFile(new URL('../node_modules/axe-core/axe.min.js',import.meta.url),'utf8');
const pages=['home','planner/day','planner/calendar','planner/week','planner/tasks','planner/year','future','future/board','future/career','journal/entries','journal/letters','identity','identity/insights','library/books','library/music','archive/memories','archive/travel','study','wellness/habits','wellness/sleep','wellness/trackers','budget','admin','stats','gazette'];
const fill=async add=>{const goal=await add('goal','Open a studio',{goalPeriod:'five-year',year:Number(today().slice(0,4))+4});await add('milestone','Find a room',{parent:goal.id});await add('task','Post the parcel',{date:today(),priority:true});await add('task','Ring the bank',{date:shift(-2)});await add('event','Dentist',{date:today(),time:'10:00',duration:60});await add('habit','Stretch',{data:{frequency:'Every day',measure:'Done or not'}});await add('journal','A page',{date:today(),notes:'Rain'});await add('book','Middlemarch',{state:'Reading',data:{pages:800,page:120}});await add('album','Harbor Lights');await add('sleep','Sleep',{date:today(),amount:7});await add('checkin','Mood check-in',{date:today(),rating:4,energy:3});await add('transaction','Tea',{date:today(),amount:-5,currency:'EUR',category:'Food'});await add('trip','Porto',{date:shift(-30),data:{country:'Portugal'}});await add('contact','Ana');await add('course','Botany');};
const rules=(page,scope)=>page.evaluate(async scope=>(await window.axe.run(scope?document.querySelector(scope):document,{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'],resultTypes:['violations']})).violations.map(rule=>rule.id+': '+rule.nodes.slice(0,3).map(node=>node.html.slice(0,140)+' '+(node.any[0]?.message||'').slice(0,120)).join(' | ')),scope);
describe('access',{concurrency:3},()=>{
  for(const [part,themes] of [['light',['dear','greenhouse']],['paper',['archive','dream']],['dark',['library','terminal','observatory']]])test('no page breaks an automatic accessibility rule, '+part+' themes',async t=>{
    const {person}=await visit(t);const {page,add,api,reload,go}=await person('Reader',{motion:false});await fill(add);const found=[];
    for(const theme of themes){await api('profile','PUT',{...(await api('workspace')).profile,theme});await reload('home');await page.evaluate(axe);for(const path of pages){await go(path);await page.waitForTimeout(150);found.push(...(await rules(page)).filter(text=>!found.some(known=>known.endsWith(text))).map(text=>theme+' '+path+' '+text));}}
    assert.deepEqual(found.slice(0,12),[]);
  });
  test('rooms and dialogs keep to the same rules, hold the focus and give it back',async t=>{
    const {person}=await visit(t,{list:false});const {page,add,reload,dialog}=await person('Keys',{motion:false});await fill(add);const found=[];
    for(const room of ['planner','journal','library/books','library/music','library/movies','wellness','budget','archive/travel','study']){await reload(room);await page.evaluate(axe);found.push(...(await rules(page,'main')).map(text=>room+' '+text));}
    await reload('home');await page.evaluate(axe);
    for(const label of ['New','Import','Search','Notices']){
      const opener=page.locator('.toolbar').getByRole('button',{name:/^(Notices|Search)$/.test(label)?new RegExp('^'+label):label,exact:!/^(Notices|Search)$/.test(label)});await opener.focus();await page.keyboard.press('Enter');await dialog.waitFor();await page.waitForTimeout(250);found.push(...(await rules(page,'dialog')).map(text=>label+' '+text));
      for(let i=0;i<30;i++){await page.keyboard.press('Tab');assert.ok(await page.evaluate(()=>document.activeElement===document.body||Boolean(document.activeElement.closest('dialog,[role=dialog]'))),label+' holds the focus');}
      await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});await page.waitForTimeout(60);assert.ok(await opener.evaluate(element=>element===document.activeElement),label+' gets the focus back');
    }
    assert.deepEqual(found.slice(0,12),[]);
  });
  // The fictional example has something on every small page, so it shows each paper object in each kind of theme.
  const small=['admin/people','admin/home','admin/wardrobe','admin/papers','admin/decisions','admin/bucket','admin/links','study/desk','study/notes','study/subjects','identity/topics','identity/timeline','library/ideas','planner/ideal','planner/notes','planner/reminders','planner/inbox','planner/resets','planner/calendars','budget/accounts','budget/bills','budget/savings','gazette/saved','journal/reflections','future/career','future/intentions','wellness/movement','wellness/trackers'];
  for(const themes of [['dear','terminal'],['archive','library','observatory']])test('the smaller pages keep to the same rules with things on them, '+themes.join(' and '),async t=>{
    const {app,browser}=await visit(t);const page=await browser.newPage({viewport:{width:1360,height:900},reducedMotion:'reduce'}),found=[];page.setDefaultTimeout(6000);
    await page.goto(app.origin);await page.getByRole('button',{name:/fictional example/}).click();await page.locator('.folders').first().waitFor({state:'attached'});await page.evaluate(axe);
    for(const theme of themes)for(const path of small){await page.evaluate(path=>{location.hash=path;},path);await page.waitForTimeout(220);await page.evaluate(theme=>{document.querySelector('.shell').dataset.theme=theme;},theme);await page.waitForTimeout(60);found.push(...(await rules(page,'main')).map(text=>theme+' '+path+' '+text));}
    assert.deepEqual(found.slice(0,14),[]);
  });
});
