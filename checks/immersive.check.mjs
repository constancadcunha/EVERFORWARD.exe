// The rooms around the pages, and the things on them: notebook, road, corkboard, night, faces, ledger, album and drawers.
import test,{ describe } from 'node:test';
import assert from 'node:assert/strict';
import { shift,today,visit } from './browser.mjs';

const year=Number(today().slice(0,4));
describe('immersive',{concurrency:2},()=>{
  test('a page stays in its room, leads back to it, and practical mode puts everything on plain pages',async t=>{
    const {person}=await visit(t,{list:false,look:'painted'});const {page,main,go,reload,view}=await person('Robin',{motion:false});
    await go('journal');await page.locator('main.in-room').waitFor();
    await go('journal/entries');await page.locator('main.in-world .world-view').waitFor();assert.equal(await page.locator('main').getAttribute('data-surface'),'notebook');
    await main.getByRole('button',{name:'Writing desk',exact:true}).click();await page.locator('main.in-room').waitFor();assert.match(page.url(),/#journal(\/room)?$/);
    await view('Practical');await go('wellness/sleep');assert.equal(await page.locator('.world-view').count(),0);assert.equal(await page.locator('main.plain-page').count(),1);
    await reload('budget/month');assert.equal(await page.locator('main.plain-page').count(),1,'practical mode is remembered');
    await view('Room');assert.equal(await page.locator('main.in-world').count(),1);
    // Every window can be made large and put back.
    const window=main.locator('.window').first();await window.getByRole('button',{name:/^Maximize/}).click();await main.getByRole('button',{name:/^Restore/}).first().click();
  });
  test('the notebook keeps a page by itself, with its paper, stickers, bookmark and quiet mode',async t=>{
    const {person}=await visit(t);const {page,main,records,reload,add,sees,dialog}=await person('Writer',{motion:false});
    await add('journal','An older page',{date:shift(-40),notes:'Snow.',data:{format:'Free writing'}});await reload('journal/entries');
    const leaf=main.locator('.note-page');await leaf.getByLabel('Title').fill('Harbour');await leaf.locator('[contenteditable=true]').click();await page.keyboard.type('Ropes and gulls.');
    await leaf.getByText(/^Saved \d/).waitFor();let kept=(await records('journal')).find(entry=>entry.title==='Harbour');assert.equal(kept.notes.trim(),'Ropes and gulls.');
    await page.keyboard.type(' And rain.');await leaf.getByRole('button',{name:'Page details'}).click();await dialog.getByLabel('Paper',{exact:true}).selectOption('dotted');await dialog.getByRole('button',{name:'Done'}).click();await leaf.getByRole('button',{name:'Bookmark this page'}).click();await leaf.getByRole('button',{name:'Add',exact:true}).click();await leaf.getByRole('button',{name:'Stickers'}).click();await leaf.getByRole('button',{name:'Stick Star'}).click();
    await page.waitForTimeout(2600);const all=await records('journal');assert.equal(all.length,2,'writing on makes no second page');kept=all.find(entry=>entry.title==='Harbour');
    assert.match(kept.notes,/And rain/);assert.equal(kept.data.paper,'dotted');assert.equal(kept.pinned,true);assert.equal(kept.data.stickers[0].sticker,'star');
    await leaf.getByRole('button',{name:'Only the page'}).click();assert.equal(await main.locator('.note-page.alone').count(),1);await page.keyboard.press('Escape');assert.equal(await main.locator('.note-page.alone').count(),0);
    await leaf.getByRole('button',{name:'Earlier page'}).click();await page.waitForTimeout(150);assert.equal(await main.locator('.note-page').getByLabel('Title').inputValue(),'An older page');
    await main.locator('.filter-drop > button').click();await main.getByRole('combobox',{name:/^Month/}).selectOption(shift(-40).slice(0,7));assert.equal(await main.locator('.journal-entry').count(),1);
    await reload('journal/entries');await main.locator('.journal-entry').filter({hasText:'Harbour'}).getByRole('button').first().click();await sees('Harbour');assert.equal(await main.locator('.note-page .page-stickers > *').count(),1);
    // Leaving straight after a word still keeps it, and a torn-out page needs a second yes.
    await main.locator('.note-page [contenteditable=true]').click();await page.keyboard.press('End');await page.keyboard.type(' Last word.');await page.evaluate(()=>{location.hash='home';});for(let wait=0;wait<40&&!/Last word/.test((await records('journal')).find(entry=>entry.title==='Harbour').notes);wait++)await page.waitForTimeout(200);
    assert.match((await records('journal')).find(entry=>entry.title==='Harbour').notes,/Last word/);
    await reload('journal/entries');await main.locator('.journal-entry').filter({hasText:'Harbour'}).getByRole('button').first().click();await main.getByRole('button',{name:'More for this page'}).click();await main.getByRole('button',{name:'Tear out this page'}).click();assert.equal((await records('journal')).length,2);await main.getByRole('button',{name:'Tear it out'}).click();await page.waitForTimeout(500);assert.equal((await records('journal')).length,1);
  });
  test('the road opens a chapter for each year, and the corkboard moves, dresses and exports its cards',async t=>{
    const {person}=await visit(t);const {page,main,add,records,reload,go,sees}=await person('Planner',{motion:false});
    const goal=await add('goal','Learn to bind books',{year:year+1,goalPeriod:'annual'});await add('milestone','First notebook',{parent:goal.id,date:(year+1)+'-05-02'});
    await reload('future/roadmap');await main.getByRole('button',{name:new RegExp('^'+(year+1))}).click();await sees('Learn to bind books','0 of 1 milestones');
    await main.locator('.year-statement textarea').fill('A year for the hands.');await main.locator('.chapter-number').click();await page.waitForTimeout(600);
    const [said]=await records('vision');assert.equal(said.notes,'A year for the hands.');assert.equal(said.year,year+1);
    await main.getByRole('checkbox',{name:'Reached First notebook'}).click();await sees('1 of 1 milestones');
    await add('vision','A window by the sea');await reload('future/board');assert.equal(await main.locator('.pinned').count(),1,'the year’s sentence stays on the road');
    const pin=main.getByRole('button',{name:/^Move A window by the sea/});await pin.focus();await page.keyboard.press('ArrowRight');await page.waitForTimeout(500);const card=async()=>(await records('vision')).find(entry=>entry.title==='A window by the sea');const first=await card();assert.ok(first.position.x>4);
    await pin.press('Enter');await main.getByRole('button',{name:'Enlarge A window by the sea'}).click();await page.waitForTimeout(400);assert.ok((await card()).position.width>first.position.width);await main.getByLabel('How it looks').selectOption('index');await page.waitForTimeout(400);assert.equal((await card()).data.look,'index');
    for(const [name,end] of [['PNG','.png'],['PDF','.pdf']]){const [file]=await Promise.all([page.waitForEvent('download'),main.getByRole('button',{name,exact:true}).click()]);assert.ok(file.suggestedFilename().endsWith(end));}
    await go('home');
  });
  test('sleep, moods, recipes and collected cards write the same records as their forms',async t=>{
    const {person}=await visit(t);const {page,main,add,records,reload,sees}=await person('Rested',{motion:false});
    await reload('wellness/sleep');await main.getByLabel('Lights out').fill('23:15');await main.getByLabel('Awake').fill('06:45');await main.getByRole('group',{name:'How it was'}).getByRole('button').nth(3).click();await main.getByRole('button',{name:'Keep last night'}).click();await sees('7.5 hours last night');
    const [night]=await records('sleep');assert.equal(night.amount,7.5);assert.equal(night.data.quality,4);assert.equal(night.data.morningEnergy,undefined,'an answer nobody gave is not invented');
    await reload('wellness/mood');await main.locator('.face-row').getByRole('button',{name:'Good'}).click();assert.equal((await records('checkin')).length,0);await main.getByRole('group',{name:'Your energy'}).getByRole('button',{name:'Some'}).click();await main.locator('.face-row').getByRole('button',{name:'Bright'}).click();await main.getByRole('button',{name:'Save',exact:true}).click();await sees('You said bright today');
    const moods=await records('checkin');assert.equal(moods.length,1,'changing your mind changes the same check-in');assert.equal(moods[0].rating,5);assert.equal(moods[0].energy,3);
    await add('recipe','Lentil soup',{data:{servings:2,ingredients:[{item:'lentils',quantity:150,unit:'g'}],steps:'Rinse\nSimmer'}});await reload('wellness/meals/recipes');await main.locator('.recipe-list').getByRole('button',{name:'Lentil soup',exact:true}).click();await main.getByRole('button',{name:'More servings'}).click();await main.getByRole('button',{name:'More servings'}).click();await sees('300 g','Simmer');
  });
  test('the ledger reads as paper or as a sheet whose cells can be written in',async t=>{
    const {person}=await visit(t);const {page,main,add,records,reload,sees}=await person('Counter',{currency:'EUR',motion:false});
    await add('transaction','Tea',{date:today(),amount:-4.5,currency:'EUR'});await reload('budget/transactions');await sees('€4.50');
    await main.getByRole('button',{name:'Spreadsheet'}).click();const cell=main.getByLabel('Amount, row 1');await cell.fill('-6,25');await cell.press('Enter');await page.waitForTimeout(500);assert.equal((await records('transaction'))[0].amount,-6.25);
    await cell.fill('plenty');await cell.press('Enter');await page.waitForTimeout(300);assert.equal((await records('transaction'))[0].amount,-6.25,'words are not an amount');
    await main.getByLabel('New row: description').fill('Paper');await main.getByLabel('New row: type').selectOption('Income');await main.getByLabel('New row: amount').fill('1,200');await page.keyboard.press('Enter');await page.waitForTimeout(500);assert.equal((await records('transaction')).find(entry=>entry.title==='Paper').amount,1200);
    await main.getByRole('button',{name:'Paper',exact:true}).click();await sees('€1,200.00');
  });
  test('albums turn, home has four views that leave the desktop alone, and the companion and context menu work anywhere',async t=>{
    const {person}=await visit(t);const {page,main,api,add,reload,sees}=await person('Keeper',{motion:false});
    for(let index=0;index<10;index++)await add('memory','Picture '+index,{date:shift(-index)});
    await reload('archive/memories');await sees('Picture 0');assert.equal(await main.getByText('Picture 9').count(),0);await main.getByRole('button',{name:'Turn the page'}).click();await sees('Picture 9','Pages 3 of 3');
    await reload('home');const before=(await api('workspace')).profile.desktopWidgets;const desktop=async name=>{await main.locator('.desk-tabs').getByRole('button',{name,exact:true}).click();};await desktop('Evening');await sees('tonight.notebook');assert.deepEqual((await api('workspace')).profile.desktopWidgets,before);
    await desktop('My Desktop');await main.locator('.quick-launch').getByRole('button',{name:'Vision Board'}).click();await page.waitForTimeout(300);assert.match(page.url(),/future\/board/);
    await page.getByRole('button',{name:/^Say hello to/}).click();const chat=page.getByRole('dialog',{name:/^A conversation with/});await chat.waitFor();await page.evaluate(()=>{location.hash='study';});await page.waitForTimeout(300);assert.equal(await chat.count(),1,'the conversation comes along');await page.keyboard.press('Escape');
  });
  test('on a phone nothing runs off the side, and the journal shows its pages or one page',async t=>{
    const {person}=await visit(t,{width:390,height:844,hasTouch:true,isMobile:true});const {page,main,add,go}=await person('Pocket',{motion:false});
    await add('goal','A goal with quite a long name to carry',{year});await add('vision','A place');await add('transaction','Tea',{date:today(),amount:-4.5});await add('memory','The pier',{date:today()});
    for(const path of ['home','journal/entries','future/roadmap','future/board','wellness/sleep','wellness/mood','wellness/challenges','budget/month','archive/memories','archive/files','admin/people','planner/day','planner/week','planner/projects','planner/focus','stats']){await go(path);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=1,path+' fits');}
    await go('journal/entries');await main.locator('.contents-leaf').waitFor();assert.equal(await main.locator('.note-page').count(),0);await main.getByRole('button',{name:'New entry'}).click();await main.locator('.note-page').waitFor();assert.equal(await main.locator('.contents-leaf').count(),0);assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth-innerWidth)<=1);await main.getByRole('button',{name:'Entries',exact:true}).last().click();await main.locator('.contents-leaf').waitFor();
  });
});
describe('looking back',{concurrency:2},()=>{
  test('a weekly review is written beside the records, kept as one reflection, and never counts silence as zero',async t=>{
    const {person}=await visit(t);const {page,main,records,reload,add}=await person('Reviewer',{motion:false});
    await add('focus','Drawing',{date:today(),amount:90});await reload('stats/review');
    const spread=main.locator('.review-spread');await spread.getByRole('row',{name:/Focus 1\.5 h No data/}).waitFor();
    assert.equal(await spread.getByRole('row',{name:/Sleep/}).count(),0,'a measure with nothing in either week is left out');
    await spread.getByLabel('What worked').fill('Mornings');await spread.getByLabel('What was difficult').fill('The rain');await spread.getByLabel('What was difficult').blur();
    await spread.getByRole('button',{name:'Open it as a journal page'}).waitFor();await page.waitForTimeout(400);
    let kept=await records('reflection');assert.equal(kept.length,1);assert.equal(kept[0].notes,'Mornings');assert.equal(kept[0].data.difficult,'The rain');assert.equal(kept[0].data.type,'Weekly review');
    await spread.getByRole('button',{name:'Month',exact:true}).click();assert.equal(await spread.getByLabel('What worked').inputValue(),'','each stretch has its own page');
    await reload('stats/review');assert.equal(await spread.getByLabel('What worked').inputValue(),'Mornings');
  });
  test('the companion can wear something, and it stays on',async t=>{
    const {person}=await visit(t);const {page,reload,dialog}=await person('Tailor',{motion:false});
    await page.locator('.sidebar').getByRole('button',{name:'Settings'}).click();await dialog.locator('.tabs').getByRole('button',{name:'Companion',exact:true}).click();
    await dialog.getByRole('button',{name:'Reading glasses'}).click();await dialog.getByRole('button',{name:'Save settings'}).click();await dialog.waitFor({state:'detached'});
    await reload('planner/tasks');assert.equal(await page.evaluate(async()=>(await (await fetch('/api/workspace')).json()).profile.mascotWears),'glasses');
  });
  test('a blank account shows blank objects, not thin messages',async t=>{
    const {person}=await visit(t);const {main,go}=await person('Newcomer',{motion:false});
    for(const [path,shape] of [['archive/memories','photos'],['archive/photobooth','strips'],['study/cards','cards'],['admin/people','index']]){await go(path);await main.locator('.waiting-'+shape).waitFor();}
    // The Planner says what a page is for and offers one thing to do instead.
    for(const [path,action] of [['budget/savings','Start the first jar'],['journal/letters','Write a letter'],['journal/intentions','Write the first one'],['planner/projects','Create your first project'],['planner/tasks','Get everything out of my head']]){await go(path);await main.locator('.first-step,.money-start').getByRole('button',{name:action}).waitFor();}
  });
  test('pictures can be dropped on the board and pasted into the album, and a reached milestone can be kept',async t=>{
    const {person}=await visit(t);const {page,main,records,reload,add,dialog}=await person('Gatherer',{motion:false});
    const give=(selector,type)=>page.evaluate(async([selector,type])=>{const canvas=document.createElement('canvas');canvas.width=60;canvas.height=40;canvas.getContext('2d').fillRect(5,5,20,20);const blob=await new Promise(done=>canvas.toBlob(done,'image/png')),data=new DataTransfer();data.items.add(new File([blob],'harbour.png',{type:'image/png'}));const event=type==='drop'?new DragEvent('drop',{dataTransfer:data,bubbles:true,cancelable:true}):new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true});if(type!=='drop'&&!event.clipboardData?.files.length)Object.defineProperty(event,'clipboardData',{value:data});document.querySelector(selector).dispatchEvent(event);},[selector,type]);
    await reload('future/board');await give('.picture-drop','drop');await main.getByRole('button',{name:/^Move harbour/}).waitFor();const [card]=await records('vision');assert.ok(card.asset);
    await reload('archive/memories');await give('body','paste');await main.getByText('harbour').first().waitFor();const [kept]=await records('memory');assert.equal(kept.assets.length,1);
    const goal=await add('goal','Learn to bind books',{year,goalPeriod:'annual'});await add('milestone','First notebook',{parent:goal.id,done:true,date:shift(-2)});
    await reload('future/roadmap');await main.getByRole('button',{name:'Keep as a memory'}).click();await dialog.getByRole('button',{name:/^Save/}).first().click();await page.waitForTimeout(500);assert.equal((await records('memory')).find(entry=>entry.title==='First notebook').links.length,1);
  });
  test('a page that cannot be loaded says so, and the rest of the desk stays',async t=>{
    const {person}=await visit(t,{serviceWorkers:'block'});const {page,go,main}=await person('Offline');
    await page.route(/assets\/study-.*\.js/,route=>route.abort());await go('study/desk');await main.getByText(/^This page couldn’t be opened/).waitFor();await main.getByRole('button',{name:'Try again'}).waitFor();
    await go('budget/month');await main.getByText('Start with one number.').waitFor();
    await page.unroute(/assets\/study-.*\.js/);await go('study/desk');await main.getByRole('button',{name:'Try again'}).click();await main.getByText('Courses and certificates').waitFor();
  });
});
