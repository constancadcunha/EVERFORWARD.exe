// The desktop itself: first steps, widgets, layouts, themes and settings.
import test,{ describe } from 'node:test';
import assert from 'node:assert/strict';
import { shift,today,visit } from './browser.mjs';
import { picture } from './files.mjs';

describe('desktop',{concurrency:3},()=>{
  test('someone new can sign up, answer a few questions and find them again as records',async t=>{
    const {person}=await visit(t);
    const {page,dialog,records,context,api}=await person('Before');
    await context.clearCookies();await page.reload();
    await page.getByRole('button',{name:/Make it yours/}).click();
    const form=dialog.locator('form').first();await form.waitFor();
    const create=dialog.getByRole('button',{name:/create|new here|sign up/i}).first();
    if(!await form.getByLabel(/name/i).count())await create.click();
    await form.getByLabel(/name/i).first().fill('Robin');await form.getByLabel(/email/i).fill('robin@example.test');
    await form.locator('input[type=password]').first().fill('a-long-test-passphrase');
    if(await form.locator('input[type=password]').count()>1)await form.locator('input[type=password]').nth(1).fill('a-long-test-passphrase');
    await form.locator('button.primary').click();
    await dialog.getByText('Step 1 of 5').waitFor();
    const next=()=>dialog.getByRole('button',{name:/^Next/}).click();
    await dialog.getByLabel('Your current chapter').fill('A year by the sea');await dialog.getByLabel('Birthday').fill('1994-05-17');await dialog.getByLabel('Interests').fill('tide pools');await next();
    await dialog.getByLabel('A dream for five years from now').fill('Run a small press');await dialog.getByLabel('A career ambition').fill('Become an editor');await dialog.getByLabel('One goal for this year').fill('Finish the novel');
    for(const [label,value] of [['Values that matter to you','curiosity'],['Habits you’d like to begin','Read before bed']]){const input=dialog.getByLabel(label);await input.fill(value);await input.press('Enter');}
    await dialog.getByLabel('A favorite book').fill('Middlemarch');await dialog.getByLabel('A favorite film').fill('Paterson');await dialog.getByLabel('An aesthetic you love').fill('Rainy library');await next();
    await dialog.getByRole('button',{name:'Midnight Library'}).click();await next();
    await dialog.locator('.mascot-choices button').nth(2).click();await dialog.getByRole('textbox',{name:'Name'}).fill('Pip');await dialog.getByRole('combobox',{name:/^Personality/}).selectOption('scholarly');
    await dialog.getByLabel('Goals, career and skills').check();await next();
    await dialog.getByRole('button',{name:'+ Quick inbox'}).click();
    // Going back loses nothing.
    await dialog.getByRole('button',{name:'Back'}).click();assert.equal(await dialog.getByRole('textbox',{name:'Name'}).inputValue(),'Pip');await next();
    await dialog.getByRole('button',{name:'Open my desktop'}).click();await dialog.waitFor({state:'detached'});await page.getByRole('heading',{name:/, Robin\.$/}).waitFor();
    const made=(await records()).map(entry=>[entry.kind,entry.goalPeriod||'',entry.title].join('|')).sort();
    assert.deepEqual(made,['favorite||Middlemarch','favorite||Paterson','favorite||Rainy library','goal|annual|Finish the novel','goal|five-year|Become an editor','goal|five-year|Run a small press','habit||Read before bed','identity||curiosity']);
    const {profile}=await api('workspace');
    assert.equal(profile.theme,'library');assert.equal(profile.mascot,'Pip');assert.equal(profile.personality,'scholarly');assert.equal(profile.about.birthday,'1994-05-17');assert.deepEqual(profile.companion.topics,['goals']);assert.ok(profile.desktopWidgets.includes('inbox'));
    await page.setViewportSize({width:1700,height:900});await page.locator('main').getByText('A year by the sea').waitFor();
  });
  test('a new account holds nothing that the person did not write, and questions can be skipped',async t=>{
    const {person}=await visit(t);
    const {records,go,main}=await person();
    assert.deepEqual(await records(),[]);
    for(const space of ['planner','future','journal','identity','library','study','wellness','budget','archive','admin','stats']){await go(space);await main.locator('.opening').waitFor({state:'detached'});const text=await main.innerText();assert.doesNotMatch(text,/undefined|NaN|\[object|Invalid Date|null/,space);assert.ok(text.length>40,space+' says something when it is empty');}
  });
  test('widgets can be added, hidden, resized, moved by button and by hand, and laid out in saved desktops',async t=>{
    const {person}=await visit(t);
    const {page,main,api,reload,dialog,go}=await person();
    const settings=async()=>(await api('workspace')).profile;
    const open=async name=>{await main.locator('.desktop-menu > button').click();await main.locator('.desktop-menu .drop-panel').getByRole('button',{name,exact:true}).click();};
    await reload('home');await open('Widget library');const list=dialog.locator('.library-list'),start=(await settings()).desktopWidgets,all=await list.getByRole('button').count();assert.ok(all>=35,'there are many widgets to choose from');
    for(let index=0;index<all;index++){await list.getByRole('button').nth(index).click();const add=dialog.locator('.library-preview > .button-group').getByRole('button',{name:/^Add /});if(await add.count())await add.click();await page.waitForTimeout(60);}
    await page.waitForTimeout(400);assert.equal((await settings()).desktopWidgets.length,all+1,'every widget can be added beside the quick add strip, from '+start.length);
    await list.getByRole('button',{name:/^JournalOn this desktop|^Journal /}).click();await dialog.getByRole('button',{name:'Remove Journal'}).click();await page.waitForTimeout(300);assert.ok(!(await settings()).desktopWidgets.includes('journal'));
    await list.getByRole('button',{name:/^Quick inbox/}).click();await dialog.getByRole('button',{name:'Expanded',exact:true}).click();await page.waitForTimeout(300);assert.equal((await settings()).desk.mine.inbox.size,'expanded');
    const before=(await settings()).desktopWidgets.indexOf('inbox');await dialog.getByRole('button',{name:'Move Quick inbox earlier'}).click();await page.waitForTimeout(400);assert.equal((await settings()).desktopWidgets.indexOf('inbox'),before-1);
    await dialog.getByRole('button',{name:'Desktops',exact:true}).click();await dialog.getByRole('button',{name:'More options'}).click();await dialog.getByLabel('Name this desktop').fill('Exam week');await dialog.getByRole('button',{name:'Keep this layout'}).click();
    await dialog.getByRole('button',{name:'Save settings'}).click();await page.waitForTimeout(500);const mine=(await settings()).desktopWidgets;
    await go('home');await open('Desktops and names');const desktops=dialog.getByLabel('Switch desktop');
    for(const [name,expected] of [['Study','reading'],['Work','countdown'],['Weekend','jar'],['Relaxation','quote']]){await desktops.selectOption(name);await page.waitForTimeout(350);assert.ok((await settings()).desktopWidgets.includes(expected),name);}
    await desktops.selectOption('Exam week');await page.waitForTimeout(400);assert.deepEqual((await settings()).desktopWidgets,mine);
    await reload('home');const waiting=main.locator('.desk-drawer > button');const more=await waiting.count()?parseInt(await waiting.innerText()):0;assert.equal(await main.locator('.widget').count()+more,mine.length-1,'the rest are in the drawer');
  });
  test('home widgets do what they say',async t=>{
    const {person}=await visit(t);
    const {page,main,api,add,records,reload,dialog,sees}=await person('Homebody',{desktopWidgets:['today','plan','inbox','mood','wellness','reading','memory','countdown','quick','money','goalsteps','quote','favorites','grocery','pinned','habits','future'],waterTarget:8});
    const goal=await add('goal','Open a studio',{goalPeriod:'five-year',year:Number(today().slice(0,4))+4});
    await add('milestone','Find a room',{parent:goal.id});
    await add('book','Middlemarch',{creator:'George Eliot',state:'Reading',data:{pages:800,page:200}});
    await add('trip','Porto',{date:shift(9)});
    await add('transaction','Pay',{date:today(),amount:1000,currency:'EUR'});await add('transaction','Rent',{date:today(),amount:-400,currency:'EUR'});
    await add('favorite','Rainy windows',{date:today(),data:{topic:'Aesthetic'}});await add('grocery','Lemons');await add('passage','A line to keep');
    await add('memory','The lighthouse',{date:(Number(today().slice(0,4))-1)+today().slice(4).replace('02-29','02-28')});
    await add('habit','Stretch',{data:{frequency:'Every day',measure:'Done or not'}});await add('idea','A pinned idea',{pinned:true});
    await add('task','Write the letter',{date:today(),priority:true,estimate:30});
    // Practical screens rarely hold seventeen windows, so this one is large.
    await page.setViewportSize({width:2400,height:1700});await reload('home');
    await sees('Middlemarch','Porto','9 days','€1,000.00','Find a room','A line to keep','Rainy windows','Lemons','A pinned idea','Open a studio','Stretch');
    if(!today().endsWith('02-28'))await sees('The lighthouse');
    await main.getByLabel('Quick capture').fill('Call the framer');await main.getByRole('button',{name:'Keep',exact:true}).click();await sees('1 thing to sort');
    await main.getByRole('button',{name:'Good',exact:true}).click();await main.getByRole('button',{name:'Some',exact:true}).click();await sees('Mood 4 of 5 · Energy 3 of 5');
    await main.getByRole('button',{name:'Log a glass'}).click();await sees(/^1 (glass )?\/ 8|1 glass/);
    await main.getByLabel('Kind of day').selectOption({index:1});await page.waitForTimeout(300);assert.equal((await api('workspace')).profile.dayMode.date,today());
    await main.getByRole('button',{name:'Expense'}).click();await dialog.getByText(/Transaction/i).first().waitFor();await page.keyboard.press('Escape');
    await main.locator('.priority-list').getByRole('button',{name:/Write the letter/}).first().waitFor();
    await main.getByRole('checkbox',{name:/Write the letter/}).or(main.getByRole('button',{name:/(Complete|Finish|Mark).*Write the letter/})).first().click();await page.waitForTimeout(500);
    assert.equal((await records('task')).find(entry=>entry.title==='Write the letter').done,true);
    assert.equal((await records('checkin')).length,1);assert.equal((await records('water')).length,1);
  });
  test('seven themes, an accent, a wallpaper, icons and folder names change what is on the screen and stay',async t=>{
    const {person}=await visit(t);
    const {page,main,api,reload,dialog}=await person();
    const open=async tab=>{await page.locator('.sidebar').getByRole('button',{name:'Settings'}).click();await dialog.locator('.tabs').getByRole('button',{name:tab,exact:true}).click();};
    const save=async()=>{await dialog.getByRole('button',{name:'Save settings'}).click();await dialog.waitFor({state:'detached'});await page.waitForTimeout(300);};
    await reload('home');const looks=new Set();
    for(const name of ['Dear Internet','The Greenhouse','Midnight Library','Terminal 2000','The Archive','Dream Desktop','The Observatory']){
      await open('Look');await dialog.getByRole('button',{name,exact:true}).click();await save();
      looks.add(await page.evaluate(()=>{const style=getComputedStyle(document.querySelector('.home .window')),root=getComputedStyle(document.body);return [style.backgroundColor,style.color,root.backgroundColor,style.fontFamily,getComputedStyle(document.querySelector('.titlebar,.window-title,header')||document.body).backgroundColor].join();}));
      const faint=await page.evaluate(()=>{const element=document.querySelector('.home .nameplate h1'),read=value=>value.match(/[\d.]+/g).map(Number);const light=([r,g,b])=>[r,g,b].map(v=>{v/=255;return v<=.04045?v/12.92:((v+.055)/1.055)**2.4;}).reduce((sum,v,i)=>sum+v*[.2126,.7152,.0722][i],0);let host=element;while(host&&(read(getComputedStyle(host).backgroundColor)[3]??1)<1)host=host.parentElement;const a=light(read(getComputedStyle(element).color)),b=light(read(getComputedStyle(host||document.body).backgroundColor));return (Math.max(a,b)+.05)/(Math.min(a,b)+.05);});
      assert.ok(faint>=4.5,name+' heading contrast '+faint);
    }
    assert.equal(looks.size,7,'every theme looks different');
    await open('Look');await dialog.locator('input[type=color]').fill('#7a2f4b');await dialog.getByLabel('Choose a wallpaper').setInputFiles(picture('wallpaper.png'));await dialog.locator('.photo-setting img').first().waitFor();
    await dialog.locator('.sticker-shelf button').nth(3).click();await dialog.getByRole('checkbox',{name:'Animations'}).uncheck();await dialog.getByRole('checkbox',{name:/^Little sounds/}).check();await save();
    await reload('home');assert.match(await main.evaluate(element=>element.style.backgroundImage),/assets/);
    const {profile}=await api('workspace');assert.equal(profile.accent,'#7a2f4b');assert.equal(profile.motion,false);assert.equal(profile.sounds,true);assert.ok(profile.icon);
    assert.equal(await page.evaluate(()=>[...document.getAnimations()].filter(animation=>animation.playState==='running'&&animation.effect.getComputedTiming().iterations===Infinity).length),0,'nothing keeps moving when animations are off');
    await open('Desktop');await dialog.getByLabel('Library',{exact:true}).fill('Stacks');
    await dialog.locator('.folder-setting',{has:page.getByLabel('Budget',{exact:true})}).getByRole('checkbox').first().uncheck();
    await dialog.locator('.folder-setting',{has:page.getByLabel('Study',{exact:true})}).getByRole('checkbox').last().check();await save();
    for(const shelf of await page.locator('.side-shelf-name[aria-expanded=false]').elementHandles())await shelf.click();
    const folders=await page.locator('.folders a').allInnerTexts();assert.ok(folders.includes('Stacks'));assert.ok(!folders.includes('Budget'));assert.match(folders[1],/Study/);
  });
  test('region, units and time zone change how things are written, everywhere',async t=>{
    const {person}=await visit(t);
    const {page,main,api,add,reload,go,dialog}=await person();
    await add('transaction','Lamp',{date:today(),amount:-1234.5,currency:'EUR'});await add('task','Post the parcel',{date:today()});await add('water','Water',{date:today(),amount:2});
    await reload('budget');const british=await main.innerText();assert.match(british,/€1,234\.50/);
    await page.locator('.sidebar').getByRole('button',{name:'Settings'}).click();
    await dialog.getByRole('combobox',{name:/^Write dates/}).selectOption('de-DE');await dialog.getByRole('combobox',{name:/^Show water/}).selectOption('ml');await dialog.getByLabel('Glass size in ml').fill('300');
    await dialog.getByLabel('Time zone').fill('Pacific/Kiritimati');await dialog.getByRole('button',{name:'Save settings'}).click();await dialog.waitFor({state:'detached'});
    // It can already be next month there, and then the budget opens on that month.
    const there=new Intl.DateTimeFormat('en-CA',{timeZone:'Pacific/Kiritimati'}).format(new Date());
    if(there.slice(0,7)!==today().slice(0,7)){await add('transaction','Lamp',{date:there,amount:-1234.5,currency:'EUR'});await reload('budget');}
    await go('home');await go('budget');assert.match(await main.innerText(),/1\.234,50\s€/);
    await go('home');
    assert.match(await main.locator('.date-stamp').innerText(),new RegExp(String(Number(there.slice(8)))));
    await go('wellness');await page.waitForTimeout(200);
    const {profile}=await api('workspace');assert.equal(profile.waterServing,300);assert.equal(profile.region,'de-DE');
    // A mistake in a setting is refused with words, and nothing changes.
    await page.locator('.sidebar').getByRole('button',{name:'Settings'}).click();await dialog.getByLabel('Time zone').fill('Atlantis/Center');await dialog.getByRole('button',{name:'Save settings'}).click();
    await dialog.getByRole('alert').first().waitFor();assert.equal((await api('workspace')).profile.timeZone,'Pacific/Kiritimati');
  });
  test('notices follow what was chosen, pause when asked and can be put away',async t=>{
    const {person}=await visit(t);
    const {page,add,reload,dialog,api}=await person();
    await add('reminder','Take the bread out',{date:shift(-1),time:'09:00'});await add('contact','Ana');
    await reload('home');const bell=page.locator('.reminder-button');assert.match(await bell.getAttribute('aria-label'),/1 waiting/);
    await bell.click();await dialog.getByText('Take the bread out').first().waitFor();
    await page.keyboard.press('Escape');await page.locator('.sidebar').getByRole('button',{name:'Settings'}).click();await dialog.locator('.tabs').getByRole('button',{name:'Notices'}).click();
    await dialog.getByRole('checkbox',{name:'Reminders',exact:true}).uncheck();await dialog.getByRole('checkbox',{name:'Drink some water'}).check();await dialog.getByLabel('Time for: Drink some water').fill('00:01');
    await dialog.getByRole('combobox',{name:/^A summary/}).selectOption('weekly');await dialog.getByLabel('No notices from').fill('23:58');await dialog.getByLabel('No notices until').fill('23:59');await dialog.getByRole('button',{name:'Save settings'}).click();await dialog.waitFor({state:'detached'});
    const {profile}=await api('workspace');assert.deepEqual(profile.notices.off,['reminders']);assert.equal(profile.notices.nudges.water,'00:01');assert.equal(profile.notices.digest,'weekly');
    await bell.click();const text=await dialog.innerText();assert.doesNotMatch(text,/Take the bread out/);assert.match(text,/water/i);
    await dialog.getByRole('button',{name:/dismiss|put away|hide|done|ok/i}).first().click();await page.waitForTimeout(200);await reload();assert.doesNotMatch(await bell.getAttribute('aria-label'),/[2-9] waiting/);
    await page.locator('.sidebar').getByRole('button',{name:'Settings'}).click();await dialog.locator('.tabs').getByRole('button',{name:'Notices'}).click();await dialog.getByLabel('Pause everything until').fill(shift(3));await dialog.getByRole('button',{name:'Save settings'}).click();await dialog.waitFor({state:'detached'});
    assert.equal(await bell.getAttribute('aria-label'),'Notices');
  });
  test('every question about you keeps its answer, every shortcut opens its own form, and a day can be of six kinds',async t=>{
    const {person}=await visit(t);const {page,main,api,reload,dialog,records,go}=await person();
    const settings=async()=>(await api('workspace')).profile;const open=async tab=>{await page.locator('.sidebar').getByRole('button',{name:'Settings'}).click();if(tab)await dialog.locator('.tabs').getByRole('button',{name:tab,exact:true}).click();};const keep=async()=>{await dialog.getByRole('button',{name:'Save settings'}).click();await dialog.waitFor({state:'detached'});};
    const answers={'What you do':['occupation','Bookbinder'],'What keeps you going?':['motivation','Good light'],'Interests':['interests','tide pools'],'What makes days harder?':['difficulties','Noise'],'Routines you like':['routines','Tea at six']};
    await open();for(const [label,[,value]] of Object.entries(answers))await dialog.getByLabel(label).fill(value);await dialog.getByLabel('My day usually starts').fill('07:15');await dialog.getByLabel('and winds down').fill('21:45');await keep();
    await open('Companion');await dialog.getByRole('combobox',{name:/^When you put/}).selectOption('direct');await keep();await reload();
    const profile=await settings();for(const [label,[key,value]] of Object.entries(answers))assert.equal(profile.about[key],value,label);assert.deepEqual([profile.workHours.from,profile.workHours.to,profile.about.accountability],['07:15','21:45','direct']);
    // Each choice of shortcut leads to a form of its own.
    await open('Desktop');const box=dialog.locator('fieldset').filter({hasText:'Quick actions'});const labels=await box.locator('label').allInnerTexts();
    for(const input of await box.getByRole('checkbox').all())await input.uncheck();for(const input of (await box.getByRole('checkbox').all()).slice(0,12))await input.check();await keep();await api('profile','PUT',{desktopWidgets:['quick','today']});
    const seen=new Set();const buttons=()=>main.locator('.quick-add button');await reload('home');await buttons().first().waitFor();const count=await buttons().count();assert.equal(count,Math.min(12,labels.length));
    for(let index=0;index<count;index++){const name=(await buttons().nth(index).getAttribute('aria-label')).trim();if(/water|glass/i.test(name)){await buttons().nth(index).click();await page.waitForTimeout(300);assert.equal((await records('water')).length,1);continue;}await buttons().nth(index).click();const sheet=dialog.locator('.note-page');await dialog.locator('h2').or(sheet).first().waitFor();const title=await sheet.count()?'A journal page':await dialog.locator('h2').first().innerText();assert.ok(!seen.has(title),name+' opens '+title);seen.add(title);await go('home');}
    t.diagnostic('shortcuts: '+[...seen].join(', '));
    // The kind of day changes how full the plan may be.
    const kinds=await (async()=>{await api('profile','PUT',{desktopWidgets:['plan','today']});await reload('home');return main.getByLabel('Kind of day').locator('option').evaluateAll(options=>options.map(option=>option.value));})();assert.deepEqual(kinds,['standard','deep','busy','low','rest','reset']);
    for(const kind of kinds){await main.getByLabel('Kind of day').selectOption(kind);await page.waitForTimeout(250);assert.equal((await settings()).dayMode.mode,kind);}
    const fold=main.getByRole('button',{name:/^Minimize /}).first();await fold.click();await main.getByRole('button',{name:/^Restore /}).first().click();
  });
});
