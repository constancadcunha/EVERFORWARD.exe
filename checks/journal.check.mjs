// The journal from end to end: pages, drafts, letters, moods, reflections and who can see them. Everything in it is made up.
import { describe,test } from 'node:test';
import assert from 'node:assert/strict';
import { picture } from './files.mjs';
import { fox,shift,today,visit } from './browser.mjs';

const mod=process.platform==='darwin'&&!fox?'Meta':'ControlOrMeta';
const long=day=>new Date(day+'T12:00:00').toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',year:'numeric'});
const box=locator=>locator.evaluate(item=>{const at=item.getBoundingClientRect();return [at.x,at.y,at.width,at.height].map(value=>Math.round(value)).join();});
const saved=leaf=>leaf.getByText(/^Saved \d\d:\d\d/).waitFor({timeout:12000});
// Firefox and WebKit can't hold a request while a service worker is in front of it.
const calm={serviceWorkers:'block'};

describe('pages',{concurrency:2},()=>{
  test('the desk leads into the journal and back, and the places never move',async t=>{
    const {person}=await visit(t,{list:false,look:'painted'});const {page,main,go}=await person('Desk',{motion:false});
    await go('journal');await page.locator('main.in-room').waitFor();
    for(const name of ['Open my journal','Start writing','Earlier pages','Memories','Letters','Sit and reflect','Calendar & Pixels','Intentions','Turn the lamp','Time capsules','Earlier reflections'])await main.getByRole('button',{name:new RegExp('^'+name)}).first().waitFor();
    const nav=main.locator('.section-heading .places'),strip=()=>nav.getByRole('button').evaluateAll(list=>list.map(item=>{const at=item.getBoundingClientRect();return item.innerText+Math.round(at.x)+','+Math.round(at.y)+','+Math.round(at.width)+','+Math.round(at.height);}).join());
    const first=await strip(),frames=new Set();
    for(const name of ['Entries','Calendar & Pixels','Letters','Reflections','Intentions']){
      const button=nav.getByRole('button',{name,exact:true});await button.click();await main.locator('.page').waitFor();await page.waitForTimeout(150);
      assert.equal(await button.getAttribute('aria-pressed'),'true');assert.equal(await strip(),first,name+' keeps the places where they were');
      frames.add(await box(main.locator('.page').first()));
      const where=page.url();await button.click();await button.click();assert.equal(page.url(),where,'pressing the open place changes nothing');
    }
    assert.equal(frames.size,1,'every page has the same window: '+[...frames].join(' | '));
    await nav.getByRole('button',{name:'Writing desk'}).click();await page.locator('main.in-room').waitFor();
    await main.getByRole('button',{name:/^Turn the lamp/}).first().click();await page.waitForTimeout(400);
    await main.getByRole('button',{name:/^Open my journal/}).first().click();await main.locator('.note-page').waitFor();
  });
  test('the open folder in the sidebar does not reset the page, and the last page is there again',async t=>{
    const {person}=await visit(t);const {page,main,add,reload,go}=await person('Steady',{motion:false});
    await add('journal','One',{date:shift(-3),notes:'First'});await add('journal','Two',{date:shift(-2),notes:'Second'});await reload('journal/entries');
    await main.locator('.journal-entry').filter({hasText:'One'}).getByRole('button').first().click();await page.waitForFunction(()=>document.querySelector('.leaf-title')?.value==='One');const at=page.url();
    const folder=page.locator('.sidebar .folders a').filter({hasText:/^Journal/}).first();await folder.click();await folder.click();assert.equal(page.url(),at);
    await go('journal/letters');await go('journal/entries');await page.waitForTimeout(200);assert.equal(await main.getByLabel('Title').inputValue(),'One');
  });
  test('several pages on one day, a page for an earlier day, changing one and tearing one out',async t=>{
    const {person}=await visit(t);const {page,main,go,records}=await person('Pages',{motion:false});
    const leaf=main.locator('.note-page'),words=leaf.getByRole('textbox',{name:'Entry'});
    for(const text of ['Morning light.','Evening rain.']){await go('journal/entries');await main.getByRole('button',{name:'New entry',exact:true}).click();await words.click();await page.keyboard.type(text);await leaf.getByRole('button',{name:'Save',exact:true}).click();await saved(leaf);}
    await go('journal/entries/new-'+shift(-9));assert.equal(await leaf.getByLabel('Date of this page').inputValue(),shift(-9));
    await words.click();await page.keyboard.type('Written later.');await saved(leaf);
    let all=await records('journal');assert.deepEqual(all.map(entry=>entry.date).sort(),[shift(-9),today(),today()].sort());
    const row=text=>main.locator('.journal-entry').filter({hasText:text});
    await row('Morning light').getByRole('button').first().click();await leaf.getByText('Morning light.').first().waitFor();await leaf.getByLabel('Title').fill('The light');await leaf.getByLabel('Title').press('Enter');await page.keyboard.press(mod+'+s');await saved(leaf);
    assert.equal((await records('journal')).find(entry=>/Morning/.test(entry.notes)).title,'The light');
    await leaf.getByRole('button',{name:'More for this page'}).click();await leaf.getByRole('button',{name:'Tear out this page'}).click();await leaf.getByRole('button',{name:'Tear it out'}).click();await row('The light').waitFor({state:'detached'});
    all=await records('journal');assert.equal(all.length,2);assert.ok(all.every(entry=>!/Morning/.test(entry.notes)));
  });
  test('a long page scrolls inside itself, and its tools stay where they are',async t=>{
    const {person}=await visit(t,{height:720});const {page,main,go}=await person('Long',{motion:false});
    await go('journal/entries/new');const leaf=main.locator('.note-page'),parts=['.page-top','.leaf-tools','.leaf-foot'].map(name=>leaf.locator(name)),where=async()=>(await Promise.all([leaf,...parts].map(box))).join(' ');
    const before=await where();await leaf.getByRole('textbox',{name:'Entry'}).click();
    for(let line=0;line<34;line++){await page.keyboard.type('Line '+line);await page.keyboard.press('Enter');}
    assert.equal(await where(),before);const scroll=await leaf.locator('.page-scroll').evaluate(item=>[item.scrollHeight,item.clientHeight,item.scrollTop]);assert.ok(scroll[0]>scroll[1]+200&&scroll[2]>0,'the writing is followed');
    assert.ok(await page.locator('main').evaluate(item=>item.scrollHeight<=item.clientHeight+1),'the window itself doesn’t scroll');
    await leaf.getByRole('button',{name:'Only the page'}).click();assert.equal(await main.locator('.contents-leaf').evaluate(item=>{const at=item.getBoundingClientRect();return item.contains(document.elementFromPoint(at.x+20,at.y+80));}),false);await leaf.getByRole('button',{name:'Save',exact:true}).waitFor();await page.keyboard.press('Escape');
  });
  test('every kind of formatting is kept, and comes back the same',async t=>{
    const {person}=await visit(t);const {page,main,go,records,reload}=await person('Writer',{motion:false});
    await go('journal/entries/new');const leaf=main.locator('.note-page'),words=leaf.getByRole('textbox',{name:'Entry'}),tools=leaf.getByRole('toolbar',{name:'Text formatting'}),tool=name=>tools.getByRole('button',{name,exact:true});
    const chosen=async name=>{await tool(name).click();await page.waitForFunction(name=>document.querySelector(`.rich-tools [aria-label="${name}"]`)?.getAttribute('aria-pressed')==='true',name);};
    const style=async name=>{await leaf.getByTitle('Style, font and size').click();const pick=page.getByRole('group',{name:'Style',exact:true}).getByRole('button',{name,exact:true});await pick.click();assert.equal(await pick.getAttribute('aria-pressed'),'true');await page.keyboard.press('Escape');};
    await words.click();await style('Heading');await page.keyboard.type('A heading');await page.keyboard.press('Enter');if(await words.locator('h2').count()>1)await style('Normal');
    await page.keyboard.type('Plain ');await chosen('Bold');await page.keyboard.type('bold');await tool('Bold').click();await page.keyboard.press('Enter');await chosen('Checklist');await page.keyboard.type('Buy stamps');await page.keyboard.press(mod+'+Enter');await page.keyboard.press('Enter');await page.keyboard.type('Post it');
    await saved(leaf);let [page1]=await records('journal');const html=page1.data.html;assert.match(html,/<h2>A heading/);assert.match(html,/<(b|strong)>bold/);assert.match(html,/data-list="check"/);assert.match(html,/<li data-done="1">Buy stamps/);assert.match(html,/<li>Post it/);
    await reload();assert.equal(await words.locator('li[data-done]').count(),1);assert.equal(await words.locator('h2').innerText(),'A heading');
    await words.click();await page.keyboard.press('End');await page.keyboard.type('!!');await tool('Undo').click();assert.ok(!/!!/.test(await words.innerText()));
    // What is pasted can't bring anything that runs.
    await words.evaluate(item=>{const data=new DataTransfer();data.setData('text/html','<p onclick="alert(1)">Pasted<script>window.bad=1</script><a href="javascript:window.bad=1">x</a></p>');item.dispatchEvent(new ClipboardEvent('paste',{clipboardData:data,bubbles:true,cancelable:true}));});
    assert.ok(!/onclick|<script|javascript:/.test(await words.innerHTML()));
  });
  test('words survive a lost connection, a closed tab and leaving the page, and are sent later',async t=>{
    const {person}=await visit(t,calm);const {page,main,go,records,context}=await person('Offline',{motion:false});
    await go('journal/entries/new');const leaf=main.locator('.note-page'),words=leaf.getByRole('textbox',{name:'Entry'});
    await page.route('**/api/records**',route=>route.abort());await words.click();await page.keyboard.type('The train went into the tunnel.');
    await leaf.getByText('This couldn’t be sent just now.').waitFor({timeout:9000});await leaf.getByText('Not saved yet').waitFor();
    await go('journal/letters');await go('journal/entries');await page.reload();await main.getByText('The train went into the tunnel.').first().waitFor();
    await page.unroute('**/api/records**');await page.evaluate(()=>dispatchEvent(new Event('online')));
    await page.waitForFunction(async()=>(await (await fetch('/api/workspace')).json()).records.filter(entry=>entry.kind==='journal').length===1,null,{timeout:25000,polling:500});
    const all=await records('journal');assert.equal(all.length,1,'sent once');assert.match(all[0].notes,/tunnel/);assert.ok(context);
  });
  test('the same page changed in two places loses neither version',async t=>{
    const {person}=await visit(t);const {page,main,add,reload,api,records}=await person('Twice',{motion:false});
    const first=await add('journal','Shared',{date:shift(-1),notes:'One.',data:{html:'<p>One.</p>'}});await reload('journal/entries/'+first.id);const leaf=main.locator('.note-page'),words=leaf.getByRole('textbox',{name:'Entry'});await words.getByText('One.').waitFor();
    await page.evaluate(()=>{window.EventSource=undefined;});await api('records','POST',{...first,notes:'One from the phone.',data:{html:'<p>One from the phone.</p>'}});
    await words.click();await page.keyboard.press('End');await page.keyboard.type(' Two from here.');
    const both=leaf.getByRole('button',{name:'Keep both'});await both.waitFor({timeout:12000});await both.click();await page.waitForTimeout(1200);
    const all=(await records('journal')).map(entry=>entry.notes).join(' | ');assert.match(all,/from the phone/);assert.match(all,/Two from here/);
  });
});
describe('what is kept with a page, and how it is found',{concurrency:2},()=>{
  test('pictures have words and a date, the scrapbook shows them, and the Archive lends its own',async t=>{
    const {person}=await visit(t);const {page,main,go,records,dialog,api,add}=await person('Scraps',{motion:false});
    await go('journal/entries/new');const leaf=main.locator('.note-page');await leaf.getByLabel('Title').fill('The ferry');
    await leaf.getByLabel('Choose photos, sound or files').setInputFiles([picture('ticket.png'),{name:'list.txt',mimeType:'text/plain',buffer:Buffer.from('Rope, bread')}]);
    await leaf.locator('.piece[data-look]').waitFor();await leaf.locator('.loose-file').waitFor();await leaf.locator('.piece[data-look] button').click();
    await dialog.getByLabel('A few words').fill('Kept in my coat');await dialog.getByLabel('Date',{exact:true}).fill(shift(-2));await dialog.getByLabel('What it is').selectOption('Ticket');await dialog.getByRole('button',{name:'Done'}).click();await saved(leaf);await page.waitForTimeout(2200);
    let [entry]=await records('journal');assert.equal(entry.assets.length,2);assert.deepEqual(entry.data.media.filter(row=>row.caption).map(row=>[row.caption,row.look,row.date]),[['Kept in my coat','Ticket',shift(-2)]]);
    await go('journal/entries/scrapbook');await main.locator('.scrap-page').getByText('Kept in my coat').waitFor();
    const memory=await add('memory','The island',{date:shift(-1),assets:[entry.assets.find(id=>entry.data.media.some(row=>row.asset===id&&row.caption))]});assert.ok(memory.id);
    await page.reload();await go('journal/entries/new');await leaf.getByRole('button',{name:'Add',exact:true}).click();await leaf.getByRole('button',{name:'A picture from the Archive'}).click();await dialog.locator('.archive-pick button').first().click();await page.keyboard.press('Escape');await leaf.locator('.piece[data-look]').waitFor();await saved(leaf);
    // Tearing out the second page leaves the picture where the others use it.
    await leaf.getByRole('button',{name:'More for this page'}).click();await leaf.getByRole('button',{name:'Tear out this page'}).click();await leaf.getByRole('button',{name:'Tear it out'}).click();await page.waitForTimeout(600);
    assert.equal(await page.evaluate(async id=>(await fetch('/api/assets/'+id)).status,memory.assets[0]),200);assert.ok(api);
  });
  test('notebooks, tags, dates, favorites and pages that were put away can be found again',async t=>{
    const {person}=await visit(t);const {page,main,reload,add,records,dialog}=await person('Finder',{motion:false});
    await add('journal','Studio notes',{date:shift(-1),notes:'Ink and orange peel',tags:['work'],data:{notebook:'Studio'}});await add('journal','Family lunch',{date:shift(-5),notes:'Too much cake',favorite:true,data:{notebook:'Family'}});await add('journal','Old page',{date:shift(-60),notes:'Long ago',data:{archived:true}});await reload('journal/entries');
    const rows=main.locator('.journal-entry'),open=main.locator('.filter-drop > button'),count=async(number,why)=>{await page.waitForTimeout(120);assert.equal(await rows.count(),number,why);};
    await count(2,'put away pages are not in the list');await open.click();const panel=main.locator('.filter-drop .drop-panel');
    await panel.getByRole('combobox',{name:/^Notebook/}).selectOption('Studio');await count(1);await panel.getByRole('combobox',{name:/^Notebook/}).selectOption('');
    await panel.getByLabel('From').fill(shift(-6));await panel.getByLabel('To').fill(shift(-4));await count(1);await panel.getByLabel('From').fill('');await panel.getByLabel('To').fill('');
    await panel.getByLabel('Put away').check();await count(1);await rows.getByText('Old page').waitFor();await panel.getByLabel('Put away').uncheck();
    const edges=await panel.evaluate(item=>{const at=item.getBoundingClientRect();return [at.left>=0,at.right<=innerWidth,at.top>=0,at.bottom<=innerHeight,item.scrollWidth<=item.clientWidth+1];});assert.deepEqual(edges,[true,true,true,true,true],'the panel fits the window');
    await page.keyboard.press('Escape');await main.getByLabel('Search your journal').fill('orange');await count(1);await main.getByLabel('Search your journal').fill('');
    await main.getByRole('button',{name:'More for my journal'}).click();await main.getByRole('button',{name:'Notebooks',exact:true}).click();await dialog.getByText('Studio',{exact:true}).waitFor();
    await dialog.getByLabel('New notebook').fill('Dreams');await dialog.getByRole('button',{name:'Add',exact:true}).click();await dialog.getByText('Dreams',{exact:true}).waitFor();assert.equal((await records('journal')).length,3);
  });
  test('the journal leaves as Markdown and a printed diary, and the Markdown can come back',async t=>{
    const {person}=await visit(t);const {page,main,reload,add,dialog}=await person('Copies',{motion:false});
    await add('journal','The ferry',{date:shift(-2),notes:'We nearly missed it.',tags:['sea'],data:{notebook:'Trips',html:'<p>We <b>nearly</b> missed it.</p>'}});await add('journal','A door',{date:shift(-1),notes:'Yellow.'});await reload('journal/entries');
    await main.getByRole('button',{name:'More for my journal'}).click();await main.getByRole('button',{name:/^Export/}).click();
    const [file]=await Promise.all([page.waitForEvent('download'),dialog.getByRole('button',{name:'Save the file'}).click()]);const {readFile}=await import('node:fs/promises'),text=await readFile(await file.path(),'utf8');
    assert.match(text,/# The ferry\n\n\d{4}-\d\d-\d\d · Notebook: Trips · #sea\n\nWe \*\*nearly\*\* missed it\./);assert.equal(text.split('\n---\n').length,2);
    const {journalFromText}=await import('../src/documents.js');assert.deepEqual(journalFromText(text,today()).map(row=>[row.title,row.date]),[['The ferry',shift(-2)],['A door',shift(-1)]]);
    await dialog.getByRole('button',{name:'Open it'}).click();await main.locator('.printed-page').nth(1).waitFor();assert.equal(await main.locator('.printed-page b').innerText(),'nearly');
    await page.emulateMedia({media:'print'});assert.equal(await page.locator('.sidebar').isVisible(),false);assert.ok(await main.locator('.printed-page').first().isVisible());await page.emulateMedia({media:'screen'});
  });
});
describe('days and moods',{concurrency:2},()=>{
  for(const timezoneId of ['Pacific/Auckland','America/Los_Angeles'])test('one day is behind the calendar, the panel and the new page, also in '+timezoneId,async t=>{
    const {person}=await visit(t,{timezoneId});const {page,main,add,go,reload,api}=await person('Days',{motion:false});await api('profile','PUT',{timeZone:timezoneId}).catch(()=>{});
    const now=await page.evaluate(async()=>(await (await fetch('/api/workspace')).json()).profile.timeZone),here=new Intl.DateTimeFormat('en-CA',{timeZone:now||timezoneId}).format(new Date());
    await add('journal','Last day of a month',{date:'2026-02-28',notes:'Short month.'});await reload('journal/calendar');const panel=main.locator('.day-panel'),agree=async day=>{assert.equal(await panel.getAttribute('data-day'),day);assert.equal(await panel.getByRole('heading').first().innerText(),long(day));assert.equal(await main.locator('.days-main [aria-pressed=true]').getAttribute('data-key'),day);};
    await agree(here);
    await main.locator(`[data-key="${here.slice(0,8)}01"]`).click();await agree(here.slice(0,8)+'01');
    while(await panel.getAttribute('data-day')>'2026-03-31')await main.getByRole('button',{name:'Previous month'}).click();
    await main.locator('[data-key="2026-03-31"]').click();await agree('2026-03-31');await main.getByRole('button',{name:'Previous month'}).click();await agree('2026-02-28');await panel.getByText('Short month.').waitFor();
    await main.getByRole('button',{name:'Year in Pixels'}).click();await main.locator('.month-turn h3').getByText('2026',{exact:true}).waitFor();await agree('2026-02-28');
    await main.locator('[data-key="2026-02-28"]').focus();await page.keyboard.press('ArrowRight');await agree('2026-03-01');
    await panel.getByRole('button',{name:'Write for this day'}).click();assert.equal(await main.getByLabel('Date of this page').inputValue(),'2026-03-01');assert.ok(go);
  });
  test('moods are the wellness check-ins: several in a day, an honest average, each one still there to change',async t=>{
    const {person}=await visit(t);const {page,main,add,reload,records,go}=await person('Moods',{motion:false}),day=shift(-1);
    await add('checkin','Mood check-in',{date:day,rating:5,energy:4});await add('checkin','Mood check-in',{date:day,rating:2,energy:2});await reload('journal/calendar/pixels');
    if(day.slice(0,4)!==today().slice(0,4))await main.getByRole('button',{name:'Previous year'}).click();
    const pixel=main.locator(`[data-key="${day}"]`);assert.equal(await pixel.getAttribute('data-mood'),'4');assert.match(await pixel.getAttribute('aria-label'),/Good, the average of 2 check-ins/);await pixel.click();
    const panel=main.locator('.day-panel');assert.equal(await panel.locator('.day-mood').count(),2);await panel.locator('.face-pick').first().getByRole('button',{name:'Low'}).click();await page.waitForFunction(day=>document.querySelector(`[data-key="${day}"]`).dataset.mood==='2',day);
    assert.deepEqual((await records('checkin')).map(entry=>entry.rating),[2,2]);
    // A day without a check-in says so and nothing more, and a day that hasn't come can't have one.
    const empty=main.locator(`[data-key="${shift(-1).slice(0,4)}-01-01"]`);if(await empty.getAttribute('data-mood')===null&&day.slice(5)!=='01-01')assert.match(await empty.getAttribute('aria-label'),/no check-in/);
    const cells=await main.locator('.year-pixels button').evaluateAll(list=>list.map(item=>{const at=item.getBoundingClientRect();return Math.round(at.width)+'x'+Math.round(at.height);}));assert.ok(new Set(cells).size<=2,'the squares are even');
    await go('journal/entries/new');const leaf=main.locator('.note-page');await leaf.getByRole('textbox',{name:'Entry'}).click();await page.keyboard.type('Fine, really.');await leaf.locator('.mood-button > button').click();await leaf.getByRole('button',{name:'Bright',exact:true}).click();await leaf.getByRole('button',{name:'Good',exact:true}).last().click();await page.waitForTimeout(900);
    const mine=(await records('checkin')).find(entry=>entry.date===today()),[entry]=await records('journal');assert.equal(mine.rating,5);assert.deepEqual(mine.links,[entry.id]);
  });
});
describe('letters',{concurrency:2},()=>{
  test('a letter is written, sealed with a yes, opened early on purpose, and read on its day',async t=>{
    const {person}=await visit(t);const {page,main,go,dialog,records,reload}=await person('Letters',{motion:false});
    await go('journal/letters');await main.getByRole('button',{name:'Write a letter'}).first().click();assert.equal(await dialog.getByRole('button',{name:'Finish',exact:true}).isDisabled(),true);
    await dialog.getByRole('textbox',{name:'Your letter'}).click();await page.keyboard.type('The spare key is under the blue pot.');await dialog.getByLabel('Title').fill('About the key');await page.waitForTimeout(2200);assert.equal((await records('letter'))[0].data.draft,true,'it is kept as a draft');
    await page.keyboard.press('Escape');await main.getByText('Still writing').first().waitFor();await main.getByRole('button',{name:/About the key/}).click();await dialog.getByText('blue pot').waitFor();
    await dialog.getByRole('button',{name:'Finish',exact:true}).click();await dialog.getByRole('button',{name:'In a month',exact:true}).click();await dialog.getByText(/It’s a promise to yourself, not encryption/).waitFor();await dialog.getByRole('button',{name:/^Seal it until/}).click();
    await main.locator('.envelope[data-state=sealed]').waitFor();
    // Nothing on the screen, in search or in the calendar says what is in it.
    const hides=async place=>assert.ok(!/blue pot|About the key/.test(await page.locator('body').innerText()),place);
    await hides('the shelf');await page.keyboard.press('ControlOrMeta+k');await dialog.getByLabel('Search your workspace').fill('blue pot');await page.waitForTimeout(400);assert.equal(await dialog.locator('.search-result').count(),0);await dialog.getByLabel('Search your workspace').fill('About the key');await page.waitForTimeout(400);assert.equal(await dialog.locator('.search-result').count(),0);await page.keyboard.press('Escape');
    for(const place of ['home','journal/calendar','archive/jar','archive/yearbook','journal/entries']){await go(place);await hides(place);}
    await go('journal/letters');await main.locator('.envelope[data-state=sealed]').click();await hides('the closed letter');await dialog.getByRole('button',{name:'Open it early'}).click();await hides('the question');await dialog.getByRole('button',{name:'Open it now'}).click();await dialog.getByText('blue pot').waitFor();
    const [opened]=await records('letter');assert.equal(opened.data.early,true);assert.equal(opened.data.opened,today());await reload();assert.equal(await main.locator('.envelope[data-state=opened]').count(),1);
  });
  test('deleting a sealed letter and bringing it back keeps what was written in it',async t=>{
    const {person}=await visit(t);const {page,main,reload,add,records,dialog}=await person('Undo',{motion:false});
    await add('letter','For May',{date:shift(-3),notes:'Hidden words',data:{opens:shift(40),type:'Letter to future me'}});await reload('journal/letters');await main.locator('.envelope[data-state=sealed]').click();await dialog.getByRole('button',{name:'Delete'}).click();
    const hold=dialog.getByRole('button',{name:'Hold to delete'}),at=await hold.boundingBox();await page.mouse.move(at.x+20,at.y+10);await page.mouse.down();await page.waitForTimeout(1500);await page.mouse.up();await main.locator('.envelope').waitFor({state:'detached'});
    await page.getByRole('button',{name:'Undo'}).last().click();await main.locator('.envelope[data-state=sealed]').waitFor();const [back]=await records('letter');assert.equal(back.notes,'Hidden words');assert.equal(back.title,'For May');
  });
  test('a time capsule starts from the same headings each year, and only once',async t=>{
    const {person}=await visit(t);const {page,main,go,dialog,records}=await person('Capsule',{motion:false});
    await go('journal/letters');await main.getByRole('button',{name:'Begin a time capsule'}).click();for(const title of ['What this year was','What I loved','What I hope for','What I want to remember'])await dialog.getByRole('heading',{name:title}).waitFor();
    await dialog.getByRole('textbox',{name:'Your letter'}).click();await page.keyboard.type('A year of beginnings. ');await dialog.getByRole('button',{name:'Finish',exact:true}).click();await dialog.getByRole('button',{name:/^Seal it until/}).click();await main.locator('.envelope[data-state=sealed]').waitFor();
    assert.equal((await records('letter'))[0].data.type,'Annual time capsule');assert.equal(await main.getByRole('button',{name:/^Begin the one for/}).count(),0);
  });
});
describe('reflections, intentions and who can look',{concurrency:2},()=>{
  test('a weekly review is one record in the journal, the planner and the stats, and opens where you are',async t=>{
    const {person}=await visit(t);const {page,main,go,records}=await person('Week',{motion:false});
    await go('journal/reflections');await main.getByRole('button',{name:/Look back on/}).first().click();await main.getByRole('button',{name:'This week'}).click();assert.match(page.url(),/#journal\/reflections\/week/);
    await main.getByLabel('What worked').fill('Mornings without the phone');await main.getByLabel('What was difficult').fill('Saying no');await main.getByLabel('What was difficult').blur();await page.waitForTimeout(900);
    for(const place of ['planner/reviews','stats/review']){await go(place);await page.waitForTimeout(300);const field=main.getByLabel('What worked').first();if(!await field.count())await main.getByRole('button',{name:/week/i}).first().click();assert.equal(await field.inputValue(),'Mornings without the phone',place);}
    await go('journal/reflections');await main.locator('.earlier').getByRole('button').filter({hasText:'Mornings'}).click();assert.equal(await page.locator('dialog').getByLabel('What was difficult').inputValue(),'Saying no');assert.equal((await records('reflection')).length,1,'nothing is asked or kept twice');
  });
  test('everything an older page, letter or reflection was asked is still shown, and survives a change',async t=>{
    const {person}=await visit(t);const {page,main,dialog,add,records,reload}=await person('Older',{motion:false});const pause=()=>page.waitForTimeout(1600);
    const goal=await add('goal','Learn to bind books'),old=await add('journal','A full page',{date:shift(-9),notes:'Words.',tags:['home'],data:{format:'Gratitude',stress:2,motivation:4,emotions:['calm','restless']}});
    await reload('journal/entries/'+old.id);const title=main.getByLabel('Title');await title.waitFor();await main.getByRole('button',{name:'Page details'}).click();await dialog.getByText('How it felt').first().click();
    assert.equal(await dialog.getByLabel('Kind').inputValue(),'Gratitude');assert.equal(await dialog.getByLabel('Stress').inputValue(),'2');assert.equal(await dialog.getByLabel('Motivation').inputValue(),'4');for(const word of ['calm','restless','home'])assert.ok(await dialog.getByText(word,{exact:true}).count(),word);
    await dialog.getByLabel('Stress').selectOption('3');await dialog.getByRole('button',{name:'Done'}).click();await pause();
    const {data,tags}=(await records('journal'))[0];assert.deepEqual([data.format,data.stress,data.motivation,data.emotions,tags],['Gratitude',3,4,['calm','restless'],['home']]);
    const full={proud:'Asked for help',difficult:'Mondays',learned:'Glue dries slowly',attention:'Sleep',about:goal.id};
    for(const type of ['Weekly review','Goal completion']){const made=await add('reflection','Older '+type,{date:shift(-20),notes:'In short',data:{type,...full}});await reload('journal/reflections');
      await main.locator('.earlier li').filter({hasText:'Older '+type}).getByRole('button').click();const sheet=dialog.locator('.reflection-page');await sheet.waitFor();const shown=await sheet.locator('textarea').evaluateAll(items=>items.map(item=>item.value));
      for(const words of [full.proud,full.difficult,full.learned,full.attention,'In short'])assert.ok(shown.includes(words),type+' shows: '+words);
      await sheet.getByLabel('What are you proud of?').fill('Asked twice');await pause();const kept=(await records('reflection')).find(item=>item.id===made.id);assert.deepEqual([kept.data.proud,kept.data.difficult,kept.data.learned,kept.data.attention,kept.data.about,kept.notes],['Asked twice','Mondays','Glue dries slowly','Sleep',goal.id,'In short']);}
  });
  test('one question at a time, another one, skipping it or writing freely',async t=>{
    const {person}=await visit(t);const {page,main,go,records,dialog}=await person('Question',{motion:false});
    await go('journal/reflections');const asked=main.locator('.the-question'),first=await asked.innerText();await main.getByRole('button',{name:'Another question'}).click();assert.notEqual(await asked.innerText(),first);
    const question=await asked.innerText();await main.getByRole('button',{name:'Begin with this'}).click();await dialog.getByLabel(question).fill('The walk.');await dialog.getByRole('button',{name:'One more question'}).click();await dialog.getByRole('button',{name:'Skip it'}).click();await dialog.getByRole('button',{name:'Write freely'}).click();await dialog.getByLabel('Anything else').fill('And the bread.');await dialog.getByRole('button',{name:'Done'}).click();await page.waitForTimeout(400);
    const [kept]=await records('reflection');assert.deepEqual(kept.data.answers,[{q:question,a:'The walk.'}]);assert.equal(kept.notes,'And the bread.');await main.locator('.earlier').getByText('The walk.').first().waitFor();
  });
  test('the notebook of intentions has one way in, and a note can lead to a goal or a small task',async t=>{
    const {person}=await visit(t);const {page,main,go,records,dialog,add,reload}=await person('Notes',{motion:false});const goal=await add('goal','Speak in public');await reload('journal/intentions');
    const write=()=>main.getByRole('button',{name:'Write something'}).click();
    await write();await dialog.getByLabel('What do you want to keep in mind?').fill('Listen first');await dialog.getByRole('button',{name:'Keep it'}).click();await main.getByText('Listen first').waitFor();
    await write();await dialog.getByLabel('What is it?').selectOption('Gratitude');await dialog.getByLabel('What is already good?').fill('The bakery');await dialog.getByRole('button',{name:'Keep it'}).click();await main.getByText('The bakery').waitFor();
    await write();await dialog.getByLabel('What is it?').selectOption('evidence');await dialog.getByLabel('Something that happened').fill('I asked a question');await dialog.getByText('Connect it to something').click();await dialog.getByLabel('A goal').selectOption(goal.id);await dialog.getByRole('button',{name:'Keep it'}).click();await main.getByText('I asked a question').waitFor();await main.getByRole('button',{name:'Speak in public'}).waitFor();
    assert.equal((await records('evidence'))[0].data.goal,goal.id);assert.ok(go&&page);
  });
  test('the companion reads nothing until it is asked, and never what was closed to it',async t=>{
    const {person}=await visit(t);const {page,main,reload,add,dialog,records}=await person('Friend',{motion:false,notebooks:['Family']});
    const closed=await add('journal','Private page',{date:shift(-1),notes:'I want to call the doctor.',data:{private:true}}),open=await add('journal','Open page',{date:today(),notes:'I want to call the framer. The sun was out.'});
    const sent=[];page.on('request',request=>{if(!['GET','HEAD'].includes(request.method()))sent.push(request.url());});
    await reload('journal/entries/'+closed.id);const ask=()=>main.getByRole('button',{name:/^Ask .* for help$/}).click();await ask();await dialog.getByRole('button',{name:'Organize my thoughts'}).click();await dialog.getByText(/This page is kept away from/).waitFor();await page.keyboard.press('Escape');
    await reload('journal/entries/'+open.id);await ask();await dialog.getByRole('button',{name:'Organize my thoughts'}).click();await dialog.getByText('These are your own sentences').waitFor();await dialog.getByRole('button',{name:'Other ways to help'}).click();await dialog.getByRole('button',{name:'Look for patterns'}).click();assert.equal(await dialog.getByRole('checkbox',{checked:true}).count(),0,'nothing is ticked beforehand');
    await dialog.getByRole('button',{name:'Other ways to help'}).click();await dialog.getByRole('button',{name:'Turn this into a next step'}).click();assert.equal((await records('task')).length,0,'nothing becomes a task by itself');
    assert.deepEqual(sent.filter(url=>/companion|records/.test(url)),[],'nothing was sent');
  });
  test('one person’s journal is closed to another, and a lock closes it on this screen',async t=>{
    const {person}=await visit(t);const one=await person('Ana',{motion:false}),two=await person('Rui',{motion:false});
    const diary=await one.add('journal','Only mine',{date:today(),notes:'Nobody else',data:{}}),letter=await one.add('letter','Mine too',{date:today(),notes:'Nobody',data:{}});
    await two.reload('journal/entries/'+diary.id);await two.main.getByText('This page isn’t in your journal any more.').waitFor();assert.ok(!/Only mine|Nobody else/.test(await two.page.locator('body').innerText()));
    for(const entry of [diary,letter]){
      assert.equal(await two.page.evaluate(async entry=>(await fetch('/api/records',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...entry,title:'Taken'})})).status,entry),404,'it can’t be written over');
      assert.ok(await two.page.evaluate(async entry=>(await fetch('/api/records/'+entry.id+'?version='+entry.version,{method:'DELETE'})).status,entry)>=400,'it can’t be deleted');
    }
    assert.deepEqual((await two.records()).filter(entry=>[diary.id,letter.id].includes(entry.id)),[]);assert.deepEqual((await one.records()).filter(entry=>['journal','letter'].includes(entry.kind)).map(entry=>entry.title).sort(),['Mine too','Only mine']);
    assert.equal(await one.page.evaluate(async()=>{const response=await fetch('/api/workspace',{credentials:'omit'});return (await response.json()).records?.length||0;}),0);
    await one.reload('journal/entries');await one.main.getByRole('button',{name:'More for my journal'}).click();await one.main.getByRole('button',{name:/^Privacy/}).click();await one.dialog.getByLabel('Ask for my password before the journal opens').click();await one.dialog.getByRole('button',{name:'Close it now'}).click();
    await one.main.locator('.journal-gate').waitFor();await one.go('home');assert.ok(!/Only mine/.test(await one.page.locator('body').innerText()),'home says nothing');await one.go('journal/entries');
    const gate=one.main.locator('.journal-gate');await gate.getByLabel(/password/i).fill('not the password');await one.page.keyboard.press('Enter');await gate.getByRole('alert').waitFor();await gate.getByLabel(/password/i).fill('test-account-passphrase');await one.page.keyboard.press('Enter');await one.main.getByText('Only mine').first().waitFor();
  });
});
describe('on every size of screen',{concurrency:3},()=>{
  const sizes={phone:{width:390,height:844,hasTouch:true,...(fox?{}:{isMobile:true})},'small phone':{width:360,height:640,hasTouch:true,...(fox?{}:{isMobile:true})},'iPad upright':{width:820,height:1180,hasTouch:true},'iPad on its side':{width:1180,height:820,hasTouch:true},laptop:{width:1280,height:640}};
  for(const [name,size] of Object.entries(sizes))test('nothing is cut, covered or out of reach on a '+name,async t=>{
    const {person}=await visit(t,size);const {page,main,go,add,reload,dialog}=await person('Sizes',{motion:false});
    await add('journal','A page with a rather long title that goes on for a while',{date:shift(-1),notes:'Words. '.repeat(200)});await add('letter','For May',{date:shift(-3),notes:'x',data:{opens:shift(40)}});await reload('journal/entries');
    const fits=async where=>{const wrong=await page.evaluate(()=>{const out=[];if(document.documentElement.scrollWidth>innerWidth+1)out.push('the page is '+document.documentElement.scrollWidth+' wide');const top=document.querySelector('dialog[open]')||document.querySelector('main');for(const item of top.querySelectorAll('button,input,select,textarea')){const at=item.getBoundingClientRect();if(!at.width||!at.height||item.closest('[hidden],.visually-hidden,.scene-room,.sticker-shelf,.stamp-pick'))continue;if(at.right>innerWidth+1||at.left<-1)out.push((item.getAttribute('aria-label')||item.innerText||item.className)+' is off the side');}return out;});assert.deepEqual(wrong,[],where);};
    const reach=async(locator,where)=>{await locator.waitFor();assert.ok(await locator.evaluate(item=>{const at=item.getBoundingClientRect();return at.top>=0&&at.bottom<=innerHeight+1&&item.contains(document.elementFromPoint(at.x+at.width/2,at.y+at.height/2));}),where+' can be pressed');};
    for(const place of ['entries','entries/new','calendar','calendar/pixels','letters','reflections','reflections/week','intentions','intentions/becoming','entries/scrapbook']){await go('journal/'+place);await fits(place);}
    await go('journal/entries/new');const leaf=main.locator('.note-page'),type=leaf.getByRole('button',{name:'Type',exact:true}),pen=leaf.getByRole('button',{name:'Pen',exact:true});const touch=await page.evaluate(()=>navigator.maxTouchPoints>0);assert.equal(await (name.startsWith('iPad')&&touch?pen:type).getAttribute('aria-pressed'),'true','a tablet begins with the pen and the rest with typing');await type.click();await leaf.getByRole('textbox',{name:'Entry'}).click();await page.keyboard.type('Hello.');for(const label of ['Save','Page details'])await reach(leaf.getByRole('button',{name:label,exact:true}),label);
    for(const label of ['Add to this page','More for this page','More formatting','Style, font and size','Text colour','Highlight']){await leaf.getByTitle(label,{exact:true}).click();const panel=page.locator('.drop-panel').last();await panel.waitFor();const inside=await panel.evaluate(item=>{const at=item.getBoundingClientRect();return at.left>=-1&&at.right<=innerWidth+1&&at.top>=-1&&at.bottom<=innerHeight+1&&item.scrollWidth<=item.clientWidth+1;});assert.ok(inside,label+' opens inside the window');await page.keyboard.press('Escape');}
    const row=async()=>leaf.locator('.leaf-tools').evaluate(item=>{const at=item.getBoundingClientRect();return [Math.round(at.height),[...item.querySelectorAll('button')].filter(one=>one.getBoundingClientRect().right>at.right).length].join();}),typing=await row();
    await pen.click();await fits('the pen');assert.equal(await row(),typing,'one row, whichever way');assert.equal(typing,'47,0');await type.click();
    await leaf.getByRole('button',{name:'Page details'}).click();await fits('details');await reach(dialog.getByLabel('Notebook'),'Notebook');await page.keyboard.press('Escape');
    await go('journal/letters');await main.getByRole('button',{name:'Write a letter'}).first().click();await fits('a letter');await reach(dialog.getByRole('button',{name:'Save',exact:true}),'Save');await dialog.getByRole('button',{name:'Type',exact:true}).click();await page.keyboard.type('Dear me.');await dialog.getByRole('button',{name:'Finish',exact:true}).click();await fits('finishing');
  });
});
