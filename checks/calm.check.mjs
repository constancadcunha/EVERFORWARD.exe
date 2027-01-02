// How calm the app is when it opens: what fits on a small laptop, what waits its turn, and that nothing which waits is lost.
import test,{ describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { shift,today,visit } from './browser.mjs';

const axe=await readFile(new URL('../node_modules/axe-core/axe.min.js',import.meta.url),'utf8');
// Every page there is, read from the list the app itself uses.
const list=(await readFile(new URL('../src/worlds.js',import.meta.url),'utf8')).split('export const worlds={')[1].split('\n};')[0];
const every=['home',...list.split(/\n  (?=\w+:\{room:)/).slice(1).flatMap(part=>[...part.split(/(?:groups|main):\{/)[0].matchAll(/(\w+):\['/g)].map(([,page])=>part.match(/^\w+/)[0]+'/'+page))];
assert.ok(every.length>85,every.length+' pages');
const laptop={width:1366,height:768,open:false,list:false};
// The fictional example has something on every page.
async function example(t,options) {
  const {app,browser}=await visit(t,options),{width,height,hasTouch,isMobile}=options,problems=[];
  const page=await (await browser.newContext({viewport:{width,height},hasTouch,isMobile,reducedMotion:'reduce'})).newPage();page.setDefaultTimeout(6000);page.on('pageerror',error=>problems.push(page.url().split('#')[1]+': '+error.message));
  await page.goto(app.origin);await page.getByRole('button',{name:/fictional example/}).click();await page.locator('.example-bar').waitFor();
  const go=async path=>{await page.evaluate(path=>{location.hash=path;},path);await page.waitForTimeout(170);};
  return {page,main:page.locator('main'),go,problems};
}
const measure=page=>page.evaluate(()=>{const main=document.querySelector('main'),shown=[...document.querySelectorAll('.world-object .window,.world-object .scene,.world-object .beginning,.desktop-grid')].map(item=>item.getBoundingClientRect()).filter(box=>box.height)[0];return {tall:main.scrollHeight/main.clientHeight,top:shown?.top??0,outside:document.documentElement.scrollHeight-innerHeight,wide:Math.max(document.documentElement.scrollWidth-innerWidth,main.scrollWidth-main.clientWidth)};});

describe('calm',{concurrency:1},()=>{
  for(const [name,open] of [['full of things',true],['empty',false]])test('every page that is '+name+' starts near the top of a small laptop and stays short',async t=>{
    let page,go,problems=[];
    if(open)({page,go,problems}=await example(t,laptop));else{const made=await (await visit(t,laptop)).person('Newcomer',{motion:false});({page}=made);go=made.go;}
    const wrong=[],lengths=[];
    for(const path of every){
      await go(path);const {tall,top,outside,wide}=await measure(page);lengths.push(tall);
      if(top>262)wrong.push(path+' starts at '+Math.round(top));if(outside>0)wrong.push(path+' moves the whole window');if(wide>1)wrong.push(path+' is '+wide+' too wide');if(tall>3.2)wrong.push(path+' is '+tall.toFixed(1)+' screens long');
    }
    lengths.sort((a,b)=>a-b);assert.deepEqual(wrong,[]);assert.deepEqual(problems,[]);assert.ok(lengths[lengths.length>>1]<1.1,'most pages need no scrolling');
  });
  test('whatever waits opens in place, in every section',async t=>{
    const {page,main,go,problems}=await example(t,laptop);let opened=0;
    for(const path of every){
      await go(path);
      for(let index=0;index<12&&await main.locator('.fold-bar').count();index++){const bars=await main.locator('.fold-bar').count();await main.locator('.fold-bar').first().click();assert.ok(await main.locator('.fold-bar').count()<bars,path+' opens');opened++;}
      for(const line of await main.locator('.fold-line[aria-expanded=false]').elementHandles()){await line.click().catch(()=>{});opened++;}
      assert.ok((await measure(page)).wide<=1,path+' still fits');
    }
    // The Journal and Wellness keep little folded any more, so there are fewer than there were.
    assert.ok(opened>20,opened+' things were waiting');assert.deepEqual(problems,[]);
    await go('budget/accounts/debts');await main.locator('.debt-note').first().waitFor();
  });
  test('rooms, plain pages and focus show the same records, and focus gives the workspace back',async t=>{
    const {person}=await visit(t,laptop);const {page,main,add,go,reload,sees,view}=await person('Mover',{motion:false});await add('task','Post the parcel',{date:today(),priority:true});
    await reload('planner');await sees('Post the parcel');await go('planner/room');await page.locator('main.in-room').waitFor();await go('planner/tasks');await sees('Post the parcel');
    await view('Practical');await sees('Post the parcel');assert.equal(await page.locator('main.plain-page').count(),1);await go('planner');assert.equal(await main.locator('.scene').count(),0);await sees('Post the parcel');
    await view('Focus');await sees('Post the parcel');assert.equal(await page.locator('.toolbar,.sidebar,.statusbar').filter({visible:true}).count(),0,'only the page is left');
    await page.getByRole('button',{name:'Leave focus'}).click();await page.locator('main.plain-page').waitFor();await view('Room');await page.locator('main.in-world').waitFor();await sees('Post the parcel');
    // A section can open on the page used last instead of its room.
    await page.getByRole('button',{name:/\. View$/}).click();await page.getByRole('checkbox',{name:/^Open sections on the last page/}).check();await page.keyboard.press('Escape');await go('home');await page.locator('.folders').getByRole('link',{name:'Planner'}).click();await sees('Post the parcel');
  });
  test('everyday things take one or two steps, and a form asks for the essentials first',async t=>{
    const {person}=await visit(t,laptop);const {page,main,reload,records,dialog,go,sees}=await person('Quick',{currency:'EUR',motion:false});await reload('home');
    await main.locator('.quick-add').getByRole('button',{name:'Glass of water'}).click();await page.waitForTimeout(400);assert.equal((await records('water')).length,1);
    const asked=()=>dialog.locator('form').evaluate(form=>[...form.querySelectorAll('input,select,textarea')].filter(item=>item.checkVisibility()&&!item.closest('details:not([open])')).length);
    for(const name of ['Task','Expense','Event']){await main.locator('.quick-add').getByRole('button',{name}).click();await dialog.locator('form').waitFor();const first=await asked();assert.ok(first<=8,name+' asks '+first);await dialog.locator('summary,.fold-line').filter({hasText:'More details'}).first().click();assert.ok(await asked()>first,name+' has more to say');await page.keyboard.press('Escape');await page.waitForTimeout(80);}
    await page.locator('.toolbar').getByRole('button',{name:'New',exact:true}).click();await dialog.getByRole('button',{name:/^A glass of water/}).click();await page.waitForTimeout(400);assert.equal((await records('water')).length,2);
    await page.locator('.toolbar').getByRole('button',{name:'New',exact:true}).click();await dialog.getByLabel('Find a record type').fill('warran');await dialog.getByText(/^Nothing by that name/).or(dialog.locator('.quick-menu .button').first()).first().waitFor();await page.keyboard.press('Escape');
    await go('budget/month');await main.getByRole('button',{name:'Write down a transaction'}).click();await dialog.getByLabel('Amount',{exact:true}).fill('4.5');await dialog.getByLabel('What for').fill('Coffee');await dialog.getByRole('button',{name:'Save transaction'}).click();await dialog.waitFor({state:'detached'});
    const [spent]=await records('transaction');assert.equal(spent.amount,-4.5);assert.equal(spent.date,today());assert.equal(spent.title,'Coffee');await go('budget/transactions');await sees('Coffee');
    // An answer that was already given is never tucked away.
    await go('home');await main.locator('.quick-add').getByRole('button',{name:'Task'}).click();await dialog.getByLabel('Title').fill('Bind the notebook');await dialog.locator('summary',{hasText:'More details'}).click();await dialog.getByLabel('Estimated minutes').fill('40');await dialog.getByRole('button',{name:'Save task'}).click();await dialog.waitFor({state:'detached'});
    assert.equal((await records('task'))[0].estimate,40);
  });
  test('falling forward goes one step at a time and can stop early',async t=>{
    const {person}=await visit(t,laptop);const {page,add,records,reload,dialog}=await person('Again',{motion:false});for(let index=0;index<9;index++)await add('task','Left over '+index,{date:shift(-3-index)});
    await reload('home');await page.locator('.sidebar').getByRole('button',{name:'Falling Forward'}).click();await dialog.getByText('Step 1 of 5').waitFor();assert.equal(await dialog.getByText('Left over').count(),0,'nothing unfinished is on the first step');
    await dialog.getByRole('button',{name:'Next'}).click();assert.equal(await dialog.getByRole('checkbox').count(),7,'only a few at first');await dialog.getByRole('checkbox').first().check();
    await dialog.getByRole('button',{name:'That’s enough for today'}).click();await dialog.getByText(/^1 task change/).waitFor();await dialog.getByRole('button',{name:'Begin again'}).click();await dialog.waitFor({state:'detached'});
    assert.equal((await records('task')).filter(entry=>entry.date===today()).length,1);
  });
  test('the companion never keeps a control out of reach, and comes back when it is asked',async t=>{
    for(const size of [laptop,{width:390,height:844,hasTouch:true,isMobile:true,open:false,list:false}]){
      const {page,go}=await example(t,size);const covered=[];
      for(const path of ['home','planner/day','planner/tasks','wellness/habits','budget/transactions','library/books','library/ideas','archive/files','admin/links','stats/charts','gazette/news','identity/topics']){
        await go(path);covered.push(...await page.evaluate(path=>{const main=document.querySelector('main');main.scrollTop=main.scrollHeight;const friend=document.querySelector('.corner-friend').getBoundingClientRect();
          return [...main.querySelectorAll('button:not(.corner-friend),a,input,select,textarea')].filter(item=>{const box=item.getBoundingClientRect(),x=box.left+box.width/2,y=box.top+box.height/2;return box.width&&x>friend.left&&x<friend.right&&y>friend.top&&y<friend.bottom;}).map(item=>path+': '+(item.getAttribute('aria-label')||item.textContent).slice(0,40));},path));
      }
      assert.deepEqual(covered,[]);
    }
  });
  test('on a phone one page fills the screen, lists come up from the bottom, and nothing needs a small finger',async t=>{
    const {page,main,go,problems}=await example(t,{width:390,height:844,hasTouch:true,isMobile:true,open:false,list:false});const wrong=[];
    for(const path of every){
      await go(path);const {wide,outside}=await measure(page);if(wide>1)wrong.push(path+' is '+wide+' too wide');if(outside>0)wrong.push(path+' moves the whole window');
      wrong.push(...await page.evaluate(path=>[...document.querySelectorAll('.phone-bar button,.mobile-tabs :is(a,button),.section-add,.fold-bar,.fold-line')].filter(item=>{const box=item.getBoundingClientRect();return box.width&&Math.min(box.width,box.height)<34;}).map(item=>path+': small '+(item.getAttribute('aria-label')||item.textContent).slice(0,30)),path));
    }
    assert.deepEqual([...new Set(wrong)],[]);
    await go('wellness/water');await page.locator('.phone-bar .page-drop > button').click();const sheet=await page.locator('.page-drop .drop-panel').boundingBox();assert.ok(Math.abs(sheet.x-(390-sheet.x-sheet.width))<3&&Math.abs(sheet.y-(844-sheet.y-sheet.height))<3,'the list of pages opens in the middle');await page.locator('.page-drop .drop-panel').getByRole('link',{name:'Sleep',exact:true}).click();await page.waitForTimeout(200);assert.match(page.url(),/wellness\/sleep/);assert.deepEqual(problems,[]);
  });
  test('any page can be found by name, and someone with a workspace can sign in on a phone',async t=>{
    const {page,problems}=await example(t,{width:390,height:844,hasTouch:true,isMobile:true,open:false,list:false}),dialog=page.getByRole('dialog');
    const find=async words=>{await page.locator('.phone-bar .bar-more > button').or(page.locator('.phone-bar').getByRole('button',{name:/^Search/})).first().click();const line=page.locator('.bar-more .drop-panel').getByRole('button',{name:/^Search/});if(await line.count())await line.click();await dialog.getByLabel('Search your workspace').fill(words);};
    await find('transac');await dialog.getByRole('group',{name:'Pages'}).getByRole('button',{name:/^Open Transactions/}).click();await page.waitForURL(/#budget\/transactions$/);
    await find('Flashcards');await page.keyboard.press('Enter');await page.waitForURL(/#study\/cards$/);
    await page.getByRole('button',{name:'Leave',exact:true}).click();await page.locator('.home').getByRole('button',{name:'Sign in',exact:true}).click();await dialog.getByRole('button',{name:'Sign in',exact:true}).waitFor();
    assert.deepEqual(problems||[],[]);
  });
  for(const theme of ['dear','library'])test('the calm pages keep to the accessibility rules, '+theme,async t=>{
    const {page,go}=await example(t,laptop),found=[];await page.evaluate(axe);
    for(const path of every){await go(path);await page.evaluate(theme=>{document.querySelector('.shell').dataset.theme=theme;},theme);await page.waitForTimeout(40);
      found.push(...(await page.evaluate(async()=>(await window.axe.run(document,{runOnly:['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa'],resultTypes:['violations']})).violations.map(rule=>rule.id+': '+rule.nodes.slice(0,2).map(node=>node.html.slice(0,130)+' '+(node.any[0]?.message||'').slice(0,110)).join(' | ')))).filter(text=>!found.some(known=>known.endsWith(text))).map(text=>theme+' '+path+' '+text));}
    assert.deepEqual(found.slice(0,16),[]);
  });
});
