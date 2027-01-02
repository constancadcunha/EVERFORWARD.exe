// The yearbook, the vision board, letting tasks go, putting notices off, private notes, and changing one's mind.
import test,{ describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fake } from '../test/helpers.mjs';
import { shift,today,visit } from './browser.mjs';
import { picture } from './files.mjs';

const year=today().slice(0,4);
describe('keeping',{concurrency:2},()=>{
  test('the yearbook gathers the year’s own records, keeps every edit, and exports as pages',async t=>{
    const {person}=await visit(t);const {page,add,records,reload,main,sees}=await person('Robin',{motion:false});
    const day=year+'-01-02';await add('book','Middlemarch',{date:day,done:true,state:'Read',creator:'George Eliot'});await add('movie','Paterson',{date:day,done:true,state:'Watched'});await add('memory','The lighthouse',{date:day,notes:'Wind everywhere'});await add('trip','Porto',{date:day,done:true,data:{ends:day}});await add('goal','Finish the novel',{done:true,date:day});await add('memory','Another year',{date:(year-1)+'-03-03'});
    await reload('archive/yearbook');await sees('Middlemarch','Paterson','The lighthouse','Porto');assert.equal(await main.getByText('Another year').count(),0);
    await main.locator('.toolbar-fields').getByRole('textbox',{name:/^Title/}).fill('The year of wind');const sections=main.locator('.yearbook-section');const count=await sections.count();assert.ok(count>=4);
    await sections.first().locator('textarea').fill('A slow start');await main.locator('.yearbook-letter textarea').fill('Dear next year');await sections.nth(1).getByRole('button',{name:/Leave out|Hide/}).first().click();
    await main.getByRole('button',{name:'Keep this yearbook'}).click();await page.waitForTimeout(500);const [book]=await records('yearbook');assert.equal(book.title,'The year of wind');assert.equal(book.data.letter,'Dear next year');assert.ok(book.data.pages.some(part=>part.text==='A slow start'));
    await reload('archive/yearbook');assert.equal(await main.locator('.yearbook-section').first().locator('textarea').inputValue(),'A slow start');
    const [file]=await Promise.all([page.waitForEvent('download',{timeout:20000}),main.locator('.toolbar-fields').getByRole('button',{name:/PDF/}).click()]);const pdf=await readFile(await file.path());assert.equal(pdf.subarray(0,5).toString(),'%PDF-');assert.ok((pdf.toString('latin1').match(/\/MediaBox/g)||[]).length>=2);
    await main.getByRole('combobox',{name:/^Year/}).selectOption(String(year-1));await sees('Another year');assert.equal((await records('book')).length,1);
  });
  test('the vision board takes notes, pictures and links, moves them by hand and keeps its boards apart',async t=>{
    const {person}=await visit(t);const {page,add,records,reload,main,dialog,sees}=await person();
    await add('vision','A desk by a window',{category:'Home'});await reload('future/board');await main.getByLabel('Board',{exact:true}).selectOption('Home');await sees('A desk by a window');
    await main.getByRole('button',{name:'Add image'}).click();await dialog.locator('input[type=file]').setInputFiles(picture('coast.png'));await dialog.locator('button.primary').click();await dialog.waitFor({state:'detached'});await page.waitForTimeout(400);
    const photo=(await records('vision')).find(entry=>entry.asset);assert.equal(photo.category,'Home');
    await main.getByRole('button',{name:'Add note'}).click();await dialog.getByRole('textbox',{name:/^Caption/}).first().fill('Pinned from the web');await dialog.locator('input[type=url]').first().fill('https://example.com/room');await dialog.getByRole('button',{name:/^Save/}).click();await page.waitForTimeout(400);
    assert.equal((await records('vision')).find(entry=>entry.title==='Pinned from the web').url,'https://example.com/room');
    await main.getByLabel('Board',{exact:true}).selectOption('Travel');assert.equal(await main.getByText('A desk by a window').count(),0);
  });
  test('a task can be moved, handed over or let go, and nothing is lost by it',async t=>{
    const {person}=await visit(t);const {page,add,records,reload,main,dialog}=await person();
    await add('task','Paint the hall',{date:today()});await add('task','Alphabetize the spices',{date:today()});await reload('planner/tasks');
    const change=async(title,act)=>{await main.getByRole('button',{name:title,exact:true}).first().click();await dialog.locator('form').first().evaluate(form=>{for(const item of form.querySelectorAll('details'))item.open=true;});await act();await dialog.getByRole('button',{name:/^Save/}).first().click();await page.waitForTimeout(400);};
    await change('Paint the hall',async()=>{await dialog.getByRole('combobox',{name:/^If it won/}).selectOption('Delegated');await dialog.getByRole('textbox',{name:/who|handed|delegat/i}).first().fill('Ana');});
    await change('Alphabetize the spices',()=>dialog.getByRole('combobox',{name:/^If it won/}).selectOption('Canceled'));
    const tasks=await records('task');assert.equal(tasks.length,2);assert.equal(tasks.find(entry=>entry.title==='Paint the hall').data.delegate,'Ana');assert.equal(tasks.find(entry=>entry.title.startsWith('Alpha')).data.outcome,'Canceled');assert.ok(tasks.every(entry=>!entry.done),'neither is counted as done');
    await reload('home');assert.equal(await main.locator('.today-panel').getByText('Alphabetize the spices').count(),0,'it no longer asks for attention');
  });
  test('a reminder can wait ten minutes, an hour or until tomorrow, and be finished',async t=>{
    const {person}=await visit(t);const {page,add,records,reload,dialog,api}=await person();const bell=page.locator('.reminder-button');
    const clock=()=>new Intl.DateTimeFormat('en-GB',{timeZone:'Europe/Lisbon',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date());const minutes=text=>Number(text.slice(0,2))*60+Number(text.slice(3));
    await add('reminder','Take the bread out',{date:shift(-1),time:'09:00'});await reload('home');
    for(const [label,wait] of [['10 min',10],['1 hour',60],['Tomorrow',1440]]){
      const [before]=await records('reminder');await api('records','POST',{...before,date:shift(-1),time:'09:00'});await reload('home');
      await bell.click();await dialog.getByRole('button',{name:'Remind me in '+label}).click();await page.waitForTimeout(400);const [after]=await records('reminder');
      const waited=(Date.parse(after.date)-Date.parse(today()))/60000+minutes(after.time)-minutes(clock());assert.ok(Math.abs(waited-wait)<=1,label+' waits '+waited);assert.equal(await bell.getAttribute('aria-label'),'Notices');await page.keyboard.press('Escape');
    }
    const [entry]=await records('reminder');await api('records','POST',{...entry,date:shift(-1)});await reload('home');await bell.click();await dialog.getByRole('button',{name:'Done'}).click();await page.waitForTimeout(400);assert.equal((await records('reminder'))[0].done,true);
  });
  test('cycle and health notes stay covered until asked for, and screen time uses what was entered',async t=>{
    const {person}=await visit(t);const {add,reload,main,sees}=await person();
    for(const back of [58,30,1])await add('cycleLog','Cycle note',{date:shift(-back),data:{phase:'Period started'}});await add('healthNote','Sore knee',{date:today()});await add('screenTime','Screen time',{date:today(),data:{minutes:95}});
    await reload('wellness/body');await main.getByRole('img',{name:/Minutes logged/}).or(main.getByText('Minutes logged')).first().waitFor();assert.ok(/95/.test(await main.innerText())||/95/.test(await main.locator('.window').filter({hasText:'Minutes logged'}).first().innerHTML()),'the logged minutes are shown');assert.equal(await main.getByText('Sore knee').count(),0);await main.getByRole('button',{name:'Show my notes (1)'}).click();await sees('Sore knee');await main.getByRole('button',{name:'Hide notes'}).click();assert.equal(await main.getByText('Sore knee').count(),0);
    await reload('wellness/cycle');await sees('Day 2 of your period.','29 days','28 days');
  });
  test('a receipt stays with its expense, and deleting asks first, says when it is final, and can otherwise be undone',async t=>{
    const {person}=await visit(t);const {page,add,records,reload,main,dialog,api}=await person();
    await add('transaction','Lamp',{date:today(),amount:-40,currency:'EUR'});await reload('budget');await main.getByRole('button',{name:/Lamp/}).first().click();for(const summary of await dialog.locator('details:not([open]) > summary').all())await summary.click();
    await dialog.locator('input[type=file]').first().setInputFiles(picture('receipt.png'));await dialog.locator('.attachments figure').first().waitFor();await dialog.getByRole('button',{name:/^Save/}).first().click();await page.waitForTimeout(500);const [before]=await records('transaction');assert.equal(before.assets.length,1);
    await main.getByRole('button',{name:/Lamp/}).first().click();await dialog.getByRole('button',{name:/^Delete/}).first().click();assert.equal((await records('transaction')).length,1,'one press is not enough');await dialog.getByText(/Files kept only here can’t be brought back/).waitFor();await dialog.getByRole('button',{name:/^Hold to delete/}).click({delay:750});await page.waitForTimeout(500);assert.equal((await records('transaction')).length,0);
    assert.equal(await page.getByRole('button',{name:'Undo'}).count(),0,'no undo is offered for something that cannot be undone');
    await add('task','Emma',{notes:'Again'});await reload('planner/tasks');await main.getByRole('button',{name:'Emma',exact:true}).first().click();const erase=async()=>{await dialog.getByRole('button',{name:/^Delete/}).first().click();await dialog.getByRole('button',{name:/^Hold to delete/}).click({delay:750});await dialog.waitFor({state:'detached'});};
    await erase();assert.equal((await records('task')).length,0);await page.getByRole('button',{name:'Undo'}).click();await page.waitForTimeout(700);const [after]=await records('task');assert.equal(after.title,'Emma');assert.equal(after.notes,'Again');
    // Every earlier version of a record is kept.
    await api('records','POST',{...after,title:'Emma, again'});assert.ok(JSON.stringify(await api('revisions/'+after.id)).includes('Emma'));
  });
  test('a recipe link and an opinion page are read for what they are',async t=>{
    const recipe={'@context':'https://schema.org','@type':'Recipe',name:'Lentil soup',recipeYield:'4 servings',prepTime:'PT15M',cookTime:'PT30M',recipeIngredient:['200 g red lentils','1 onion'],recipeInstructions:[{'@type':'HowToStep',text:'Fry the onion.'},{'@type':'HowToStep',text:'Add the lentils.'}]};
    const origin=await fake(t,({url})=>url==='/soup'?{type:'text/html',content:'<html><head><title>x</title><script type="application/ld+json">'+JSON.stringify(recipe)+'</script></head></html>'}:url==='/plain'?{type:'text/html',content:'<html><title>No recipe</title></html>'}:{type:'application/rss+xml',content:'<rss version="2.0"><channel><title>Feed</title><item><title>Why ferries matter</title><link>https://example.com/f</link><description>A view.</description><pubDate>'+new Date().toUTCString()+'</pubDate></item></channel></rss>'});
    const {person}=await visit(t,{env:{EVERFORWARD_ALLOW_PRIVATE_FETCH:'1'}});const {page,add,records,reload,main,dialog,api,sees}=await person();
    await reload('wellness/meals');const box=main.getByRole('textbox',{name:'Recipe address'});await box.fill(origin+'/plain');await main.getByRole('button',{name:'Read recipe'}).click();await main.getByRole('alert').first().waitFor();
    await box.fill(origin+'/soup');await main.getByRole('button',{name:'Read recipe'}).click();await dialog.getByRole('button',{name:/^Save/}).click();await dialog.waitFor({state:'detached'});
    const [saved]=await records('recipe');assert.equal(saved.title,'Lentil soup');assert.equal(saved.data.ingredients.length,2);assert.ok(JSON.stringify(saved).includes('Add the lentils'));assert.equal(saved.url,origin+'/soup');
    const {news}=(await api('workspace')).profile;await api('profile','PUT',{news:{...news,sources:[]}});await add('feedSource','The Harbor Column',{url:origin+'/column',data:{topic:'Culture',opinion:true}});await reload('gazette/news');await sees('Why ferries matter',/· Opinion/);assert.equal(await page.getByRole('alert').count(),0);
  });
  test('eight companions each have nine things to do, and the chosen one is the one that appears',async t=>{
    const {person}=await visit(t);const {page,api,reload}=await person();
    for(const kind of ['cat','owl','fox','ghost','moth','turtle','computer','plant']){
      const kinds=await page.evaluate(async kind=>{const image=new Image();image.src='/rooms/friend-'+kind+'.png';await image.decode();const canvas=document.createElement('canvas');canvas.width=image.width;canvas.height=image.height;const context=canvas.getContext('2d');context.drawImage(image,0,0);const wide=image.width/9,high=image.height/2;const cells=[];for(let pose=0;pose<9;pose++)for(let frame=0;frame<2;frame++)cells.push([...context.getImageData(pose*wide,frame*high,wide,high).data].join());return {poses:new Set(cells.filter((_,index)=>index%2===0)).size,moving:cells.filter((cell,index)=>index%2===0&&cell!==cells[index+1]).length};},kind);
      assert.equal(kinds.poses,9,kind+' has nine poses');assert.equal(kinds.moving,9,kind+' moves in every pose');
      await api('profile','PUT',{mascotKind:kind});await reload('home');assert.ok((await page.locator('.friend').first().getAttribute('style')).includes('friend-'+kind),kind+' appears');
    }
  });
  test('every chapter of the year appears once it has something in it, and private records stay out',async t=>{
    const {person}=await visit(t);const {page,add,records,reload,main,dialog,sees}=await person();const day=year+'-01-01';
    await add('memory','Photograph day',{date:day});await reload('archive/memories');await main.getByRole('button',{name:/Photograph day/}).first().click();await dialog.locator('form').first().evaluate(form=>{for(const item of form.querySelectorAll('details'))item.open=true;});await dialog.locator('input[type=file]').first().setInputFiles(picture('sea.png'));await page.waitForTimeout(500);await dialog.getByRole('button',{name:/^Save/}).first().click();await dialog.waitFor({state:'detached'});
    assert.ok((await records('memory'))[0].assets.length||(await records('memory'))[0].asset);
    for(const [title,type] of [['Won the ribbon','Achievement'],['Found a map shop','Discovery'],['Moved by the sea','Meaningful change'],['A secret','Happy moment']])await add('memory',title,{date:day,data:{type,...(title==='A secret'?{private:true}:{})}});
    await add('goal','Finish the draft',{date:day,done:true});await add('project','Paint the boat',{date:day,done:true});await add('trip','Porto',{date:day,done:true});await add('book','Middlemarch',{date:day,done:true});await add('series','Twin Peaks',{date:day,done:true});await add('concert','A small concert',{date:day});await add('hobbyEntry','First bowl',{date:day,data:{hobby:(await add('hobby','Ceramics')).id}});await add('course','Letterpress',{date:day,done:true});const recipe=await add('recipe','Lentil soup',{favorite:true});await add('meal','Lentil soup',{date:day,data:{recipe:recipe.id}});
    await reload('archive/yearbook');const titles=await main.locator('.yearbook-section .page-title').evaluateAll(inputs=>inputs.map(input=>input.value));
    assert.deepEqual(titles,['Best memories','The year in photographs','Achievements','Goals and projects','Trips','Books finished','Films and series','Music and concerts','Hobbies','Courses and new skills','Favorite meals','Discoveries and changes']);
    await sees('Won the ribbon','Found a map shop','Moved by the sea','First bowl','Letterpress','A small concert');assert.equal(await main.getByText('A secret').count(),0);
  });
  test('every kind of record can be searched for by name',async t=>{
    const {person}=await visit(t);const {page,add,reload,dialog}=await person();
    const kinds={task:{},event:{date:today()},goal:{},project:{},journal:{date:today()},planNote:{date:today()},book:{},movie:{},transaction:{date:today(),amount:-3,currency:'EUR'},recipe:{},trip:{},memory:{date:today()},article:{url:'https://example.com/a'},attachment:{},idea:{},contact:{}};
    const refused=[];for(const [kind,rest] of Object.entries(kinds))await add(kind,'Zebra '+kind,rest).catch(error=>refused.push(kind+' '+error.message));assert.deepEqual(refused.filter(line=>!line.startsWith('attachment')),[]);
    await reload('home');await page.keyboard.press('ControlOrMeta+k');for(const kind of Object.keys(kinds).filter(kind=>!refused.some(line=>line.startsWith(kind)))){await dialog.getByLabel('Search your workspace').fill('Zebra '+kind);await dialog.locator('.record-list .search-result').filter({hasText:'Zebra '+kind}).first().waitFor();}
  });
  test('the bell knows about birthdays, letters, trips, deadlines, appointments and bills',async t=>{
    const {person}=await visit(t);const {page,add,reload,dialog,api}=await person();const {notices}=(await api('workspace')).profile;await api('profile','PUT',{notices:{...notices,off:[],morning:'00:00'}});
    await add('contact','Ana',{data:{birthday:'1990'+today().slice(4)}});await add('letter','Hello, later',{data:{opens:shift(-1)}});await add('trip','Porto',{date:shift(2)});await add('task','Send the form',{data:{due:shift(1)}});await add('recurring','Rent',{date:shift(1),amount:-400,currency:'EUR',recurrence:'monthly',data:{type:'Bill'}});
    await reload('home');await page.locator('.reminder-button').click();for(const words of [/Ana/,/A letter is ready to open/,/Porto/,/Send the form/,/Rent/])await dialog.locator('.notice-list').getByText(words).first().waitFor();
  });
  test('a profile picture can be chosen and appears on the desktop',async t=>{
    const {person}=await visit(t);const {page,reload,dialog,api}=await person();await page.locator('.sidebar').getByRole('button',{name:'Settings'}).click();const form=dialog.locator('label').filter({hasText:'Choose a profile picture'}).locator('input[type=file]').or(dialog.locator('input[type=file]')).first();
    await form.setInputFiles(picture('me.png',200,200));await page.waitForTimeout(700);await dialog.getByRole('button',{name:'Save settings'}).click();await dialog.waitFor({state:'detached'});const {profile}=await api('workspace');assert.ok(profile.avatar);await reload('home');assert.ok(await page.locator('img[src*="'+profile.avatar+'"]').count());
  });
});
