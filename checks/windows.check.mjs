// The windows that open in front of a page: always in the middle, with a way out, and never losing what was written without asking.
import test,{ describe } from 'node:test';
import assert from 'node:assert/strict';
import { visit } from './browser.mjs';

const openers=[
  ['planner/tasks','task'],['planner/day','event'],['planner/projects','project'],['planner/reminders','reminder'],['planner/calendars','calendarFeed'],['future/hierarchy','goal'],['future/career','careerItem'],['budget/accounts','account'],['budget/bills','recurring'],['budget/savings','saving'],
  ['library/screen','movie'],['library/hobbies','hobby'],['archive/trips','trip'],['study/desk','assignment'],['study/cards','flashcard'],['admin/people','contact'],['admin/home','chore'],['admin/papers','document'],['admin/links','bookmark'],['gazette/sources','feedSource'],['identity/wheel','lifeArea'],
  ['wellness/habits','habit'],['wellness/challenges','challenge'],['wellness/screens','screenTime'],['wellness/meals','meal'],['wellness/water','options'],['wellness/insights','choice'],
];
const middle=(page,name)=>page.locator('dialog[open]').last().evaluate((item,name)=>{const box=item.getBoundingClientRect(),left=box.left,right=innerWidth-box.right,top=box.top,bottom=innerHeight-box.bottom;return {name,off:Math.abs(left-right)>2||Math.abs(top-bottom)>2,out:left<-1||right<-1||top<-1||bottom<-1,sideways:item.scrollWidth>item.clientWidth+1,bar:Boolean(item.querySelector('.window-title .pixel-icon')),cancel:Boolean(item.querySelector('.form-cancel'))};},name);
const press=(main,path)=>main.locator(path==='wellness/water'?'.page-bar .bar-end .button':'.section-add:visible,.page-bar .primary:visible,.page-body .primary:visible,.bar-end .button:visible,.primary:visible').first();
async function walk(person,size,part){
  const {page,main,reload}=await person(size[0]>700?'Wide':'Little',{width:size[0],height:size[1],motion:false});await page.setViewportSize({width:size[0],height:size[1]});let seen=0;const missed=[];
  for(const [path] of openers.filter((item,index)=>index%3===part)){
    await reload(path);let button=press(main,path);await button.or(page.locator('.tab-new > button')).first().waitFor().catch(()=>{});if(!await button.count()){await page.locator('.tab-new > button').click();button=page.locator('.add-here');}if(!await button.count()){missed.push(path+' has no button');continue;}await button.click();
    if(!await page.locator('dialog[open]').count()){missed.push(path+' opens no window');continue;}
    const at=await middle(page,path);seen++;assert.ok(!at.off,path+' opens in the middle '+JSON.stringify(at));assert.ok(!at.out,path+' fits on the screen');assert.ok(!at.sideways,path+' never scrolls sideways');assert.ok(at.bar,path+' has a picture in its title');
    await page.keyboard.press('Escape');await page.locator('dialog[open]').waitFor({state:'detached'});assert.ok(page.url().endsWith('#'+path),path+' is still open behind it');
  }
  return {seen,missed};
}
describe('windows',{concurrency:3},()=>{
  for(const part of [0,1,2])test('every window to add something opens in the middle, on a laptop and on a phone, part '+(part+1),async t=>{const {person}=await visit(t);for(const size of [[1366,768],[390,844]]){const {seen,missed}=await walk(person,size,part);assert.ok(seen>=5,size.join('x')+': '+missed.join(', '));assert.ok(!missed.some(line=>line.endsWith('no button')),size.join('x')+': '+missed.join(', '));}});
  test('a window asks before it loses what was written, and closes at once when nothing was',async t=>{
    const {person}=await visit(t),{page,main,reload,records,dialog}=await person('Careful',{motion:false});
    await reload('wellness/habits');const open=main.getByRole('button',{name:'Create your first habit'});
    await open.click();await dialog.getByRole('button',{name:'Cancel'}).click();await dialog.waitFor({state:'detached'});assert.ok(await open.evaluate(item=>item===document.activeElement),'the keyboard goes back to where it was');
    for(const leave of [()=>page.keyboard.press('Escape'),()=>dialog.getByRole('button',{name:'Close dialog'}).click(),()=>dialog.getByRole('button',{name:'Cancel'}).click()]){
      if(!await dialog.count())await open.click();await dialog.getByLabel('What is it?').fill('Stretch');await leave();await page.getByRole('alertdialog').getByRole('button',{name:'Keep editing'}).click();assert.equal(await dialog.getByLabel('What is it?').inputValue(),'Stretch');
    }
    await page.keyboard.press('Escape');await page.getByRole('button',{name:'Close without saving'}).click();await dialog.waitFor({state:'detached'});assert.equal((await records()).filter(entry=>entry.kind==='habit').length,0);
    await open.click();await dialog.getByLabel('What is it?').fill('Stretch');await dialog.getByRole('button',{name:'Add this habit'}).click();await dialog.waitFor({state:'detached'});await main.getByText('Stretch',{exact:true}).first().waitFor();
  });
  test('the folder of trackers leads everywhere, and a tracker leads to the others',async t=>{
    const {person}=await visit(t),{page,main,reload,add}=await person('Folder',{motion:false});await add('collection','Cups of tea',{fields:[{id:'11111111-1111-4111-8111-111111111111',name:'Cups',type:'number',choices:[]}]});
    await reload('wellness/all');const names=await main.locator('.app-icons a').evaluateAll(list=>list.map(item=>item.textContent.trim()));
    for(const name of ['Water','Sleep','Mood','Habits','Movement','Workout plans','Challenges','Meals','Recipes','Groceries','Period','Health notebook','Calm Corner','Screen time','My trackers','Cups of tea'])assert.ok(names.includes(name),name+' is in the folder');
    assert.ok(await main.evaluate(item=>item.scrollHeight-item.clientHeight)<=1,'and the folder is seen whole');
    await main.getByRole('link',{name:'Sleep',exact:true}).click();await main.locator('.tracker-switch > button').getByText('Sleep').waitFor();await main.locator('.tracker-switch > button').click();await main.locator('.app-list').getByRole('link',{name:'Groceries'}).click();await main.locator('.tracker-switch > button').getByText('Groceries').waitFor();
    assert.ok(page.url().endsWith('#wellness/meals/groceries'));await main.getByRole('button',{name:'Trackers',exact:true}).click();await main.locator('.app-icons').first().waitFor();
    await reload('wellness/insights');await main.getByRole('link',{name:'Water history'}).click();await page.waitForURL(/water\/history$/);
  });
  test('an empty page is centred in its window, and a menu over the night is never see-through',async t=>{
    const {person}=await visit(t),{page,main,reload}=await person('Middle',{motion:false});await page.setViewportSize({width:1366,height:768});
    for(const path of ['wellness/movement/plans','wellness/habits','wellness/challenges','wellness/trackers','wellness/meals/recipes','planner/projects','planner/tasks','journal/letters']){await reload(path);const off=await main.locator('.first-step').first().evaluate(item=>{const window=item.closest('.page').getBoundingClientRect(),body=item.closest('.page-body').getBoundingClientRect(),[picture,title]=[...item.querySelectorAll('.first-picture > *,h3')].map(part=>part.getBoundingClientRect()),end=item.lastElementChild.getBoundingClientRect().bottom,others=[...item.parentElement.children].filter(other=>other!==item&&other.offsetHeight).map(other=>other.getBoundingClientRect());
      const above=Math.max(body.top,...others.map(box=>box.bottom).filter(edge=>edge<=picture.top)),below=Math.min(body.bottom,...others.map(box=>box.top).filter(edge=>edge>=end));
      return {side:Math.max(...[picture,title].map(box=>Math.abs(box.left+box.right-window.left-window.right)/2)),height:Math.abs(picture.top-above-(below-end))};});assert.ok(off.side<2,path+' is '+off.side+' pixels from the middle');assert.ok(off.height<5,path+' has '+off.height+' pixels more on one side, above or below');
      // And the picture is there: an address that answers with an image.
      const sheet=await main.locator('.first-picture').first().evaluate(async item=>{const url=getComputedStyle(item.querySelector('.pixel-icon')||document.querySelector('.pixel-icon')).backgroundImage.slice(5,-2),answer=await fetch(url);return answer.headers.get('content-type');});assert.match(sheet,/image\/png/);}
    assert.equal(await page.evaluate(()=>fetch('/rooms/nothing-here.png').then(answer=>answer.status)),404,'a missing picture is never answered with a page');
    await reload('wellness/sleep');await main.locator('.tracker-switch > button').click();const paper=await page.locator('.drop-panel').evaluate(panel=>getComputedStyle(panel).backgroundColor);assert.doesNotMatch(paper,/rgba|\/ 0|transparent/);assert.equal(await page.locator('.drop-panel .sheet-close').isVisible(),false);
  });
});
