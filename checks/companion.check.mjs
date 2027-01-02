// The focus room, the companion, patterns and statistics.
import test,{ describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { shift,today,visit } from './browser.mjs';

const everything=['goals','tasks','schedule','routines','learning','library','memories','journal','wellness','money'];
const command=async(page,dialog,words)=>{await page.keyboard.press('ControlOrMeta+k');await dialog.getByLabel('Search your workspace').fill(words);await dialog.getByRole('group',{name:'Commands'}).getByRole('button').first().click();};
describe('companion',{concurrency:3},()=>{
  test('the focus room: intervals, pause, distractions, notes, a finished task, the stopwatch, sounds and rest',async t=>{
    const {person}=await visit(t);
    const {page,add,records,reload,dialog}=await person('Focused',{sounds:false,breakAfter:25});
    const project=await add('project','Magazine');const task=await add('task','Edit the essay',{date:today(),project:project.id,estimate:40});const subject=await add('subject','Ecology');const skill=await add('skill','Editing',{level:2,target:6});
    await reload('home');await command(page,dialog,'focus session');
    for(const minutes of [5,15,25,45,60,90]){await dialog.getByRole('button',{name:minutes+' min',exact:true}).click();assert.equal(await dialog.getByRole('timer').innerText(),minutes<60?String(minutes).padStart(2,'0')+':00':minutes===60?'1:00:00':'1:30:00');}
    const custom=dialog.getByRole('spinbutton',{name:/^Custom interval/});await custom.fill('7');await custom.blur();assert.equal(await dialog.getByRole('timer').innerText(),'07:00');
    await dialog.getByLabel('Focus task').selectOption(task.id);assert.equal(await dialog.getByLabel('Focus project').inputValue(),project.id,'the task brings its project');
    await dialog.getByLabel('Focus subject').selectOption(subject.id);await dialog.getByLabel('Focus skill').selectOption(skill.id);
    const sound=dialog.getByRole('combobox',{name:/^Background sound/});const sounds=await sound.locator('option').evaluateAll(options=>options.map(option=>option.value));assert.ok(sounds.length>=4);for(const id of sounds)await sound.selectOption(id);
    await sound.selectOption('rain');await dialog.locator('.focus-rain').waitFor({state:'attached'});await sound.selectOption('');
    await dialog.getByRole('button',{name:'Start',exact:true}).click();await page.waitForTimeout(2300);
    const running=await dialog.getByRole('timer').innerText();assert.match(running,/^06:5\d$/);
    await dialog.getByLabel('Distraction').fill('Look up ferries');await dialog.getByRole('button',{name:'Set aside'}).click();
    await dialog.getByRole('button',{name:'Pause'}).click();const paused=await dialog.getByRole('timer').innerText();await page.waitForTimeout(1300);assert.equal(await dialog.getByRole('timer').innerText(),paused,'a paused timer stands still');
    // The session is still there after the page is closed and opened again.
    await page.reload();await page.locator('.folders').first().waitFor({state:'attached'});await command(page,dialog,'focus session');assert.equal(await dialog.getByRole('timer').innerText(),paused);
    await dialog.getByRole('button',{name:'Add to inbox'}).click();await dialog.getByLabel('Focus session notes').fill('Cut the opening');await dialog.getByRole('combobox',{name:/^How focused/}).selectOption('4');await dialog.getByRole('checkbox',{name:'I finished this task'}).check();
    await dialog.getByRole('button',{name:/^Save \d+ min session/}).click();await dialog.getByText(/^That was/).waitFor();
    const [session]=await records('focus');assert.equal(session.project,project.id);assert.equal(session.data.task,task.id);assert.equal(session.data.subject,subject.id);assert.equal(session.data.skill,skill.id);assert.equal(session.data.rating,4);assert.equal(session.notes,'Cut the opening');assert.deepEqual(session.data.distractions,[{text:'Look up ferries'}]);assert.ok(session.amount<1,'only the time that passed is recorded');
    const tasks=await records('task');assert.equal(tasks.find(entry=>entry.id===task.id).done,true);assert.equal(tasks.find(entry=>entry.title==='Look up ferries').state,'inbox');
    await dialog.getByRole('button',{name:/^Take \d+ minutes/}).click();await dialog.getByText('A little rest').waitFor();await dialog.getByRole('button',{name:'Pause'}).click();await dialog.getByRole('button',{name:'Back to focus'}).click();assert.equal((await records('focus')).length,1,'rest is not logged as focus');
    await dialog.getByRole('button',{name:'Stopwatch'}).click();await dialog.getByRole('button',{name:'Start',exact:true}).click();await page.waitForTimeout(1500);await dialog.getByRole('button',{name:'Pause'}).click();await dialog.getByRole('spinbutton',{name:/^Minutes to save/}).fill('32');await dialog.getByRole('button',{name:'Save 32 min session'}).click();await dialog.getByText(/^That was 32/).waitFor();
    assert.equal((await records('focus')).find(entry=>entry.amount===32).data.planned,undefined);
  });
  test('a countdown that ends says so and can be saved in full',async t=>{
    const {person}=await visit(t);
    const {page,reload,dialog,records}=await person();
    await page.clock.install();await reload('home');for(let i=0;i<6;i++){await page.clock.runFor(300);await page.waitForTimeout(60);}await command(page,dialog,'focus session');await dialog.getByRole('button',{name:'5 min',exact:true}).click();
    await dialog.getByRole('button',{name:'Start',exact:true}).click();await page.clock.fastForward(301000);await page.clock.runFor(1500);
    await page.getByText(/Time’s up/).first().waitFor();assert.equal(await dialog.getByRole('timer').innerText(),'00:00');await dialog.getByRole('button',{name:'Save 5 min session'}).click();await page.clock.runFor(500);
    for(let i=0;i<20&&!(await records('focus')).length;i++)await page.clock.runFor(100);assert.equal((await records('focus'))[0].amount,5);
  });
  test('Help me get started offers one thing for every obstacle, and begins it',async t=>{
    const {person}=await visit(t);
    const {page,add,reload,dialog,records}=await person();
    await add('task','Sort the receipts',{date:today(),estimate:10,energy:1});await add('task','Write chapter two',{date:today(),priority:true,estimate:120,energy:3,nextAction:'Open the draft'});
    await reload('home');await command(page,dialog,'Help me get started');
    const begin=()=>dialog.getByRole('button',{name:'Show me one thing'}).click(),way=dialog.locator('.fold-inside .tag-list button');await way.first().waitFor();const reasons=await way.allInnerTexts();assert.equal(reasons.length,6);const advice=new Set();
    for(const reason of reasons){await way.filter({hasText:reason}).click();await begin();advice.add(await dialog.locator('form p').first().innerText());await dialog.locator('.one-thing h3').waitFor();await dialog.getByRole('button',{name:'Back'}).click();}
    assert.equal(advice.size,6);
    await begin();const one=await dialog.locator('.one-thing h3').innerText();await dialog.getByRole('button',{name:'Something else'}).click();assert.notEqual(await dialog.locator('.one-thing h3').innerText(),one);
    const title=await dialog.locator('.one-thing h3').innerText();await dialog.getByLabel('The first tiny step').fill('Read the last line');await dialog.getByRole('button',{name:'Back'}).click();await dialog.getByRole('button',{name:'5 min',exact:true}).click();await begin();await dialog.getByRole('button',{name:/^Start 5 minutes/}).click();
    await dialog.getByRole('timer').waitFor();assert.match(await dialog.getByRole('timer').innerText(),/^0[45]:/);await dialog.getByRole('button',{name:'Pause'}).waitFor();
    const task=(await records('task')).find(entry=>entry.title===title);assert.equal(task.state,'in progress');assert.equal(task.nextAction,'Read the last line');
  });
  test('the companion writes things down from plain words, only after a yes, and undo removes them',async t=>{
    const {person}=await visit(t);
    const {page,reload,dialog,records}=await person('Talker',{companion:{topics:[],history:false,memory:true,retentionDays:0}});
    await reload('home');await command(page,dialog,'Talk to');const input=dialog.getByLabel('Message companion');
    const say=async words=>{await input.fill(words);await dialog.getByRole('button',{name:'Send'}).click();await page.waitForTimeout(150);};
    for(const [words,kind,fits] of [['I spent €12 on lunch','transaction',entry=>entry.amount===-12&&/lunch/i.test(entry.title)],['Schedule 1 hour for reading on Saturday at 10:00','event',entry=>entry.time==='10:00'&&entry.duration===60&&new Date(entry.date+'T12:00Z').getUTCDay()===6],['Remind me to call Ana tomorrow at 18:00','reminder',entry=>entry.date===shift(1)&&entry.time==='18:00'],['I slept 7.5 hours','sleep',entry=>entry.amount===7.5],['Remember that I write best in the morning','companionMemory',entry=>/write best in the morning/.test(entry.title)]]){
      await say(words);const card=dialog.locator('.proposals').last();await card.waitFor().catch(()=>{throw new Error('Not understood: '+words);});assert.equal((await records(kind)).length,0,words+': nothing is saved before a yes');
      await card.getByRole('button',{name:/^Save 1/}).click();await page.waitForTimeout(400);const found=await records(kind);assert.equal(found.length,1,words);assert.ok(fits(found[0]),words+' '+JSON.stringify(found[0]));
    }
    await page.getByRole('button',{name:'Undo'}).last().click();await page.waitForTimeout(500);assert.equal((await records('companionMemory')).length,0);
    await say('I spent €5 on tea');await dialog.locator('.proposals').last().getByRole('button',{name:'No, thanks'}).click();await dialog.getByText('Left as it was.').waitFor();assert.equal((await records('transaction')).length,1);
    // What it cannot read, it says it cannot read.
    await dialog.getByRole('button',{name:'Plan my day'}).click();await dialog.getByText(/I can’t see your/).last().waitFor();
    assert.equal((await records('companionChat')).length,0,'conversations are not kept unless that is chosen');
  });
  test('with permission, every question gets an answer from real records, in the chosen manner, and can be kept or deleted',async t=>{
    const {person}=await visit(t);
    const {page,add,reload,dialog,records,api}=await person('Reader',{personality:'witty',companion:{topics:everything,history:true,memory:true,retentionDays:30}});
    const goal=await add('goal','Publish a zine',{goalPeriod:'annual',year:Number(today().slice(0,4))});await add('milestone','Choose the paper',{parent:goal.id});
    const project=await add('project','Repaint the hall');await add('task','Buy primer',{project:project.id,date:today(),estimate:20});await add('task','Ring the bank',{date:shift(-9),data:{postponed:3}});await add('book','Middlemarch',{state:'Reading',data:{pages:800,page:120}});await add('habit','Stretch',{data:{frequency:'Every day',measure:'Done or not'}});await add('transaction','Tea',{date:today(),amount:-5,currency:'EUR'});await add('companionMemory','I like quiet mornings');
    await reload('home');await command(page,dialog,'Talk to');
    const said=()=>dialog.locator('.companion-chat > div').last().innerText();const prompts=dialog.locator('.form > .tag-list, .companion > .tag-list').last().getByRole('button');await prompts.first().waitFor();const labels=await prompts.allInnerTexts();assert.equal(labels.length,14);
    for(const label of labels){await prompts.getByText(label,{exact:true}).click();await page.waitForTimeout(200);const reply=await said();assert.doesNotMatch(reply,/undefined|NaN|can’t see/,label);assert.ok(reply.length>label.length+25,label+': '+reply);
      if(label==='What have I been putting off?')assert.match(reply,/Ring the bank.*3 times/s);if(label==='What should I do next?')assert.match(reply,/kettle|tea|list/i);}
    await prompts.getByText('Break down a project',{exact:true}).click();await dialog.getByLabel('Choose something to break down').last().selectOption({label:'Repaint the hall'});const card=dialog.locator('.proposals').last();await card.waitFor();
    await card.getByRole('checkbox').nth(1).uncheck();await card.getByLabel('Name of this task').first().fill('Pick a color');await card.getByRole('button',{name:/^Save 4/}).click();await page.waitForTimeout(700);
    const steps=(await records('task')).filter(entry=>entry.project===project.id);assert.equal(steps.length,5);assert.ok(steps.some(entry=>entry.title==='Pick a color'));
    assert.ok((await records('companionChat')).length>=14);
    await dialog.getByLabel('Don’t save this conversation').check();const kept=(await records('companionChat')).length;await prompts.getByText('I’m overwhelmed',{exact:true}).click();await page.waitForTimeout(300);assert.equal((await records('companionChat')).length,kept);
    const tab=name=>dialog.locator('.tabs').getByText(name,{exact:true}).click();await tab('Memory');await dialog.getByText('Kept for 30 days.').waitFor();
    await dialog.getByRole('button',{name:'Forget I like quiet mornings'}).click();await page.waitForTimeout(300);assert.equal((await records('companionMemory')).length,0);
    await dialog.getByRole('button',{name:'Delete all conversations'}).click();await dialog.getByRole('button',{name:'Hold to delete them'}).click({delay:750});await page.waitForTimeout(400);assert.equal((await records('companionChat')).length,0);
    await dialog.getByLabel('Use these memories in AI conversations').click();await page.waitForTimeout(300);assert.equal((await api('workspace')).profile.companion.memory,false);
  });
  test('patterns stay off until chosen, show their evidence, and can be corrected, dismissed and brought back',async t=>{
    const {person}=await visit(t);
    const {page,main,add,reload,records,sees}=await person();
    for(let i=1;i<=10;i++){await add('sleep','Sleep',{date:shift(-i),amount:i%2?8:5});await add('checkin','Mood check-in',{date:shift(-i),rating:3,energy:i%2?5:2,data:{activities:[i%2?'walk':'errands']}});}
    await reload('identity/insights');await sees('Choose an area above to begin.');await main.getByRole('checkbox',{name:'Sleep',exact:true}).click();await sees('Longer nights go with higher energy for you');
    const card=main.locator('.insight').first();assert.match(await card.innerText(),/possible pattern/i);assert.match(await card.innerText(),/5 of 5.*5 days.*and 2 after less/s);await card.locator('summary').click();assert.equal(await card.locator('.search-result').count(),10);
    await card.getByRole('button',{name:'That’s not quite right'}).click();await card.locator('textarea').fill('Those were travel days');await card.getByRole('button',{name:'Keep my note'}).click();await sees('Those were travel days');
    await card.getByRole('button',{name:'Don’t show this again'}).click();await page.waitForTimeout(400);assert.equal(await main.locator('.insight').count(),0);
    await main.getByText('Dismissed (1)').click();await main.getByRole('button',{name:'Show again'}).click();await page.waitForTimeout(400);assert.equal(await main.locator('.insight').count(),1);
    assert.equal((await records('checkin')).length,10,'a correction never touches the records');
    await reload('identity/insights');await sees('Longer nights go with higher energy for you');await main.getByRole('checkbox',{name:'Mood and energy'}).click();await sees(/on days that include “walk”/);
  });
  test('statistics add up for every period, leave gaps where nothing was recorded, and download the same numbers',async t=>{
    const {person}=await visit(t);
    const {page,main,add,reload}=await person();
    await add('task','One',{date:today(),done:true,estimate:30,data:{actual:45}});await add('task','Two',{date:today(),done:true});await add('focus','Session',{date:today(),amount:90,done:true});await add('water','Water',{date:today(),amount:3});await add('water','Water',{date:today(),amount:2});await add('sleep','Sleep',{date:today(),amount:7});
    await add('transaction','Pay',{date:today(),amount:500,currency:'EUR'});await add('transaction','Food',{date:today(),amount:-120.25,currency:'EUR',category:'Groceries'});await add('focus','Old session',{date:shift(-800),amount:60,done:true});await add('trip','Porto',{date:shift(-801),data:{ends:shift(-800),country:'Portugal'}});
    await reload('stats');const period=main.getByLabel('Statistics period');const read=async()=>Object.fromEntries(await main.locator('.almanac dl > div').evaluateAll(rows=>rows.map(row=>[row.querySelector('dt').textContent,row.querySelector('dd').textContent])));
    for(const id of await period.locator('option').evaluateAll(options=>options.map(option=>option.value))){await period.selectOption(id);await page.waitForTimeout(150);const values=await read();assert.equal(values['Tasks finished'],'2',id);assert.equal(values['Focus hours'],id==='all'?'2.5':'1.5',id);assert.doesNotMatch(await main.innerText(),/NaN|undefined|Infinity/);}
    await period.selectOption('month');const text=await main.innerText();assert.match(text,/Nothing recorded for/);
    const [file]=await Promise.all([page.waitForEvent('download'),main.getByRole('button',{name:'Download as CSV'}).click()]);const csv=await readFile(await file.path(),'utf8');assert.match(csv,/120\.25/);assert.match(csv,/500/);
  });
});
