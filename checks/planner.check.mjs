// The Planner as a beginner meets it: one way in, one path from a full head to a finished task, and nothing asked twice.
import test,{ describe } from 'node:test';
import assert from 'node:assert/strict';
import { shift,visit } from './browser.mjs';

const weekday=index=>['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'][index];
const places=['Today','Calendar','Tasks','Projects','Focus','Review'];
describe('the planner',{concurrency:3},()=>{
  test('a beginner goes from a full head to a finished task without writing anything twice',async t=>{
    const {person}=await visit(t,{width:1366,height:768,open:false,list:false});const {page,main,dialog,records,add,sees,reload}=await person('Nell');
    const goal=await add('goal','Work as an illustrator',{goalPeriod:'five-year'});
    // 1. Opens on today. The offer to begin is only there while the planner is empty.
    await reload('planner');await sees('What matters today','Help me plan my day');assert.match(page.url(),/planner/);assert.equal(await main.getByRole('textbox',{name:'Priority 3'}).isVisible(),true);
    // 2 and 3. Everything out of the head, looked at once before it is kept.
    assert.equal(await page.locator('[role=dialog],dialog').count(),0,'nothing opens by itself');await main.getByRole('button',{name:/^More for this day/}).click();await main.getByRole('button',{name:/^Clear my head/}).click();await dialog.getByRole('button',{name:'Open the inbox'}).click();await main.getByLabel('What’s on your mind?').fill('- a portfolio of my own\n- buy better paper\n2. that blue from the ferry\n\n* buy better paper\nremind me to call Ana tomorrow at 10:00');await main.getByRole('button',{name:'Keep it'}).click();
    await sees('4 things out of your head','Nothing is saved yet');assert.equal((await records('task')).length,0);assert.equal(await main.getByLabel('What call Ana is').or(main.getByLabel('What Call Ana is')).inputValue(),'reminder');
    await main.getByRole('button',{name:'Keep all 4'}).click();await sees('3 things to sort');assert.equal((await records('reminder'))[0].date,shift(1));
    const turn=async(title,into)=>{await main.getByRole('button',{name:'Turn into. Turn '+title+' into'}).click();await main.locator('.drop-panel').getByRole('button',{name:into}).click();await page.waitForTimeout(400);};
    await turn('buy better paper','A task');await turn('that blue from the ferry','An idea for later');assert.equal((await records('idea'))[0].title,'that blue from the ferry');
    // 4 and 5. A project, in its own folder, joined to the long view.
    await turn('a portfolio of my own','A project');await sees('Part of something bigger');const [project]=await records('project');assert.ok(page.url().endsWith(project.id));
    await main.getByLabel('The goal this belongs to').selectOption(goal.id);await sees('Toward Work as an illustrator');
    await main.getByLabel('Add a step to a portfolio of my own').fill('Choose six drawings');await page.keyboard.press('Enter');await sees('Choose six drawings','Start on it');
    assert.equal((await records('task')).filter(entry=>entry.state==='archived').length,2,'the thoughts that became something else are kept, out of the way');
    // 6 and 7. Three priorities at most, and a plan that waits for a yes.
    await main.getByRole('button',{name:'Today',exact:true}).click();await main.getByRole('button',{name:'Help me plan my day'}).click();const next=()=>dialog.getByRole('button',{name:'Next'}).click(),ask=name=>dialog.getByRole('heading',{name}).waitFor();
    await ask('What’s on your mind?');await next();await ask('What’s already set?');await next();await ask('What is most important?');await dialog.getByRole('button',{name:'Star Choose six drawings'}).click();assert.equal(await dialog.getByRole('checkbox',{name:/Choose six drawings/}).isChecked(),true);await next();
    await ask(/time and energy/);await dialog.getByLabel('From').fill('00:00');await dialog.getByLabel('Until').fill('23:59');await next();await ask(/realistic day/);
    await dialog.getByText(/Nothing changes until you save/).waitFor();let task=(await records('task')).find(entry=>entry.title==='Choose six drawings');assert.equal(task.date,'');
    await dialog.getByLabel('Minutes for Choose six drawings').fill('20');await dialog.getByRole('button',{name:'Save this plan'}).click();await page.waitForTimeout(700);
    task=(await records('task')).find(entry=>entry.title==='Choose six drawings');assert.deepEqual([task.date,task.priority,task.estimate,Boolean(task.time),task.project],[shift(0),true,20,true,project.id]);
    // 8 and 9. The focus room already knows what it is for.
    await main.getByRole('button',{name:'Start focusing'}).click();await main.getByLabel('What to focus on').waitFor();assert.equal(await main.getByLabel('What to focus on').inputValue(),task.id);
    await main.getByRole('button',{name:'Start',exact:true}).click();await page.waitForTimeout(2200);assert.match(await main.getByRole('timer').innerText(),/^24:5/,'the clock in the room moves');await main.getByRole('button',{name:'Today',exact:true}).click();await page.locator('.focus-status').waitFor();await main.getByRole('button',{name:'Focus',exact:true}).first().click();
    await main.getByRole('button',{name:'Pause',exact:true}).click();assert.equal(await main.getByLabel('Focus session notes').count(),0,'a pause asks nothing');await main.getByRole('button',{name:'Finish',exact:true}).click();await main.getByLabel('I finished this task').check();await main.getByRole('button',{name:/^Save \d+ min session/}).click();await page.waitForTimeout(700);
    assert.equal((await records('task')).find(entry=>entry.id===task.id).done,true);const [session]=await records('focus');assert.deepEqual([session.data.task,session.project],[task.id,project.id]);
    // 10. The evening shows it, and so do the folder and the goal.
    await main.getByRole('button',{name:'Review',exact:true}).first().click();await sees(/1 task done/,'Choose six drawings');await main.getByLabel('How it went').fill('Light in the kitchen');await main.getByRole('button',{name:'Save and finish'}).click();await sees('What matters today');await page.waitForTimeout(500);assert.equal((await records('planNote'))[0].data.evening,'Light in the kitchen');
    await reload('planner/projects/'+project.id);assert.equal(await main.locator('.open-folder progress').getAttribute('value'),'1');
    assert.match(await main.locator('.goal-path').innerText(),/Work as an illustrator\s*1 of 1/,'finishing the task moved the goal');
  });
  test('the same six places are there on every page, with a way back to the desk, on a laptop and a phone',async t=>{
    for(const size of [{width:1280,height:720},{width:390,height:844}]){
      const {person}=await visit(t,size);const {page,main,go,reload}=await person('Nav'+size.width),nav=main.getByRole('navigation',{name:'Pages in this section'});await reload('planner');
      for(const tab of ['today','day','week','month','year','agenda','calendars','reminders','tasks','inbox','projects','focus','reviews','ideal','notes','resets','room']){await go('planner/'+tab);await page.waitForTimeout(150);
        if(size.width<760){ // On a phone the same places are behind the title of the page.
          const list=page.locator('.page-drop .drop-panel');await page.locator('.phone-bar .page-drop > button').click();assert.deepEqual((await list.locator('.page-keys a').allInnerTexts()).map(text=>text.trim()),places,tab);assert.ok(await list.locator('.room-door').isVisible(),tab);if(tab!=='room')assert.equal(await list.locator('.page-keys [aria-current]').count(),1,tab);await page.keyboard.press('Escape');
          assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.querySelector('main').scrollWidth<=document.querySelector('main').clientWidth+1),tab+' scrolls sideways');continue;}
        assert.deepEqual((await nav.locator('.place-group button').allInnerTexts()).map(text=>text.trim()),size.width>760?['The Desk',...places]:places,tab);
        assert.equal(await nav.locator('button[aria-pressed=true]').count(),1,tab);const desk=nav.getByRole('button',{name:'The Desk'});assert.ok(await desk.isVisible(),tab);
        assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1&&document.querySelector('main').scrollWidth<=document.querySelector('main').clientWidth+1),tab+' scrolls sideways');
        const boxes=await nav.getByRole('button').evaluateAll(all=>all.map(item=>item.getBoundingClientRect()).map(({left,top,right,bottom})=>({left,top,right,bottom})));
        boxes.forEach((a,i)=>boxes.slice(i+1).forEach(b=>assert.ok(a.right<=b.left+1||b.right<=a.left+1||a.bottom<=b.top+1||b.bottom<=a.top+1,tab+': two places overlap')));}
      // Anyone who would rather begin at the desk can, on this device.
      await go('planner/room');await main.getByLabel('Open the planner on the desk').check();await go('home');await go('planner');await page.locator('main.in-room').waitFor();
      await main.getByLabel('Open the planner on the desk').uncheck();await go('home');await go('planner');await main.getByRole('textbox',{name:'Priority 1'}).waitFor();
    }
  });
  test('a priority can be written or taken from a task, and never makes a second copy',async t=>{
    const {person}=await visit(t,{width:1366,height:768});const {page,main,add,records,reload,sees}=await person('Pia');
    await add('task','Send the invoice',{state:'planned',data:{due:shift(5)}});await add('task','Water the plants',{state:'inbox'});await add('task','Book a train',{state:'planned'});await reload('planner/today');
    await main.getByRole('textbox',{name:'Priority 2'}).fill('Something new');await page.keyboard.press('Enter');await sees('Something new');
    await main.getByRole('textbox',{name:'Priority 2'}).fill('send the');await main.getByRole('group',{name:'Already in your tasks'}).getByRole('button',{name:'Send the invoice'}).click();await page.waitForTimeout(400);
    await main.getByRole('button',{name:'Choose priority 3 from my tasks'}).click();await main.locator('.drop-panel').getByRole('button',{name:'Book a train'}).click();await page.waitForTimeout(400);
    let tasks=await records('task');assert.equal(tasks.length,4);assert.deepEqual(tasks.filter(task=>task.priority&&task.date===shift(0)).map(task=>task.title).sort(),['Book a train','Send the invoice','Something new']);assert.equal(tasks.find(task=>task.title==='Send the invoice').data.due,shift(5),'the deadline stays');
    await main.getByRole('button',{name:'Not one of the three: Book a train'}).click();await page.waitForTimeout(400);tasks=await records('task');assert.equal(tasks.find(task=>task.title==='Book a train').priority,false);assert.equal(tasks.find(task=>task.title==='Book a train').date,shift(0));
    await main.getByRole('textbox',{name:'Priority 3'}).fill('  WATER the plants ');await page.keyboard.press('Enter');await page.waitForTimeout(400);assert.equal((await records('task')).length,4,'the same words are the same task');
  });
  test('the plan goes around what is set, explains what does not fit, and changes nothing until it is saved',async t=>{
    const {person}=await visit(t,{width:1366,height:768});const {page,main,dialog,add,records,reload,go}=await person('Plan');
    await add('event','Dentist',{date:shift(1),time:'10:00',duration:60});await add('event','School run',{date:shift(1),time:'10:30',duration:30});await add('task','Long piece of work',{date:shift(1),estimate:440,state:'planned'});await add('task','Short call',{date:shift(1),estimate:15,priority:true,state:'planned'});await add('task','Not now',{date:shift(1),state:'planned'});await add('task','Old thing',{date:shift(-20),state:'planned'});
    await reload('planner/today');await main.getByRole('button',{name:'Next day'}).click();await main.getByRole('button',{name:'Help me plan this day'}).click();const before=JSON.stringify(await records());
    const next=()=>dialog.getByRole('button',{name:'Next'}).click();await next();await dialog.getByText('Dentist and School run are at the same time').waitFor();await next();
    assert.equal(await dialog.getByRole('checkbox',{name:/Old thing/}).isChecked(),false,'nothing old is pulled in');await dialog.getByRole('checkbox',{name:/Not now/}).uncheck();assert.equal(await dialog.getByRole('button',{name:'Star Short call'}).getAttribute('aria-pressed'),'true');await next();await dialog.getByRole('button',{name:'Low',exact:true}).click();await next();
    await dialog.getByText('It needs 440 minutes in one piece').waitFor();assert.match(await dialog.getByLabel('Start time for Short call').inputValue(),/^09:00$/);assert.ok(await dialog.locator('.plan-lines .pause').count()>0);assert.equal(JSON.stringify(await records()),before);
    await dialog.getByLabel('Start time for Short call').fill('10:15');await dialog.getByText(/Short call.*overlap|overlap around/).first().waitFor();await dialog.getByLabel('Start time for Short call').fill('11:30');await dialog.getByLabel(/Move “Not now”/).check();await dialog.getByRole('button',{name:'Save this plan'}).click();await page.waitForTimeout(800);
    const all=await records(),find=title=>all.find(entry=>entry.title===title);assert.equal(find('Short call').time,'11:30');assert.equal(find('Long piece of work').time,'');assert.equal(find('Not now').date,shift(2));assert.equal(find('Old thing').date,shift(-20));assert.deepEqual([find('Dentist').time,find('School run').time],['10:00','10:30']);
    await go('planner/today');
  });
  test('coming back after a while: a few at a time, and nothing is lost or counted against anyone',async t=>{
    const {person}=await visit(t,{width:1366,height:768});const {page,main,dialog,add,records,reload,sees}=await person('Back');
    for(let index=0;index<9;index++)await add('task','Left open '+index,{date:shift(-3-index),state:'planned'});await reload('planner/today');
    assert.doesNotMatch(await main.innerText(),/overdue|late|missed|behind/i);await main.getByRole('button',{name:/^More for this day/}).click();await main.getByRole('button',{name:/9 tasks from earlier/}).click();await dialog.locator('.earlier li').first().waitFor();assert.equal(await dialog.locator('.earlier li').count(),4);
    await dialog.getByRole('button',{name:'Left open 0: today'}).click();await dialog.getByText('Left open 0',{exact:true}).waitFor({state:'detached'});await dialog.getByRole('button',{name:'Left open 1: let go'}).click();await dialog.getByText('Left open 1',{exact:true}).waitFor({state:'detached'});await dialog.getByRole('button',{name:'Left open 2: no day yet'}).click();await dialog.getByText('Left open 2',{exact:true}).waitFor({state:'detached'});
    await dialog.getByLabel('Another day for Left open 3').fill(shift(6));await dialog.getByText('Left open 3',{exact:true}).waitFor({state:'detached'});await dialog.getByRole('button',{name:'Left open 4: leave it as it is'}).click();await dialog.getByRole('button',{name:'That’s enough for today'}).click();
    const all=await records('task'),find=index=>all.find(entry=>entry.title==='Left open '+index);assert.equal(all.length,9);assert.deepEqual([find(0).date,find(1).state,find(2).date,find(3).date,find(4).date],[shift(0),'archived','',shift(6),shift(-7)]);
    await reload('planner/tasks');await sees('Left open 0');
  });
  test('help on a heavy day is one small thing, with smaller steps, another day or a rest beside it',async t=>{
    const {person}=await visit(t,{width:390,height:844});const {page,main,dialog,add,records,reload}=await person('Soft');
    await add('task','Write the report',{date:shift(0),priority:true,state:'planned',estimate:120});await reload('planner/today');await add('task','Iron the curtains',{date:shift(0),state:'planned'});await add('task','Due today',{date:shift(0),state:'planned',data:{due:shift(0)}});await add('event','Doctor',{date:shift(0),time:'23:00'});await reload('planner/today');await main.getByRole('button',{name:/^More for this day/}).click();await main.getByRole('button',{name:/^I’m overwhelmed/}).click();
    await dialog.getByRole('button',{name:'5 min',exact:true}).click();await dialog.getByRole('button',{name:'Low',exact:true}).click();await dialog.getByRole('button',{name:'Show me one thing'}).click();await dialog.getByRole('heading',{name:'Due today'}).waitFor();await dialog.getByLabel('Choose another').selectOption({label:'Write the report'});await dialog.getByRole('heading',{name:'Write the report'}).waitFor();
    await dialog.getByRole('button',{name:'Break it into smaller steps'}).click();await dialog.getByLabel('Small steps, one to a line').fill('Open the file\nWrite one line');await dialog.getByRole('button',{name:'Make these steps'}).click();await dialog.getByRole('heading',{name:/Open the file|Write one line/}).waitFor();
    const all=await records('task'),parent=all.find(entry=>entry.title==='Write the report');assert.equal(all.filter(entry=>entry.parent===parent.id).length,2);
    await dialog.getByRole('button',{name:/^Make today lighter/}).click();assert.equal((await records('task')).find(entry=>entry.title==='Iron the curtains').date,shift(0));await dialog.getByRole('button',{name:'Yes, they can wait'}).click();await page.waitForTimeout(600);
    await dialog.getByRole('button',{name:'Another day'}).click();await dialog.getByRole('button',{name:'Tomorrow'}).click();await page.waitForTimeout(400);assert.equal((await records('task')).filter(entry=>entry.parent&&entry.date===shift(1)).length,1);
    await dialog.getByRole('button',{name:'Start 5 minutes'}).click();await page.locator('.focus-status').waitFor();assert.match(await page.locator('.focus-status').innerText(),/0[45]:/);
    const day=(await records()).filter(entry=>entry.date===shift(0)).map(entry=>entry.title);assert.ok(day.includes('Due today')&&day.includes('Doctor'),'deadlines and appointments stay');assert.ok(!day.includes('Iron the curtains'));
  });
  test('the hours can be a list, a whole day or larger, and the choice stays',async t=>{
    const {person}=await visit(t,{width:1366,height:768});const {page,main,add,api,reload,sees}=await person('Hours');await add('event','Choir',{date:shift(0),time:'21:00',duration:60});await reload('planner/today');
    await main.locator('.day-list').getByText('Choir').waitFor();await main.getByRole('button',{name:'Hours',exact:true}).click();await main.locator('.time-block').filter({hasText:'Choir'}).waitFor();const labels=()=>main.locator('.hour-label').count();const few=await labels();assert.ok(few<=14,'only the hours that matter: '+few);
    await main.getByRole('button',{name:/^View/}).click();await main.getByRole('button',{name:'Whole day'}).click();assert.equal(await labels(),24);await main.getByLabel('My hours start').fill('08:00');await page.waitForTimeout(400);assert.equal((await api('workspace')).profile.workHours.from,'08:00');
    await page.keyboard.press('Escape');await main.getByRole('group',{name:'Show the day as'}).getByRole('button',{name:'List'}).click();await main.locator('.day-list').getByText('Choir').waitFor();await reload('planner/today');await main.locator('.day-list').getByText('Choir').waitFor();await sees('Choir');
  });
  test('the filled-in example is labelled, never touches the account, and gives it back',async t=>{
    const {person}=await visit(t,{width:1366,height:768,open:false,list:false});const {page,main,records,reload,go}=await person('Look');await reload('planner');
    await main.getByRole('button',{name:/^More for this day/}).click();await main.getByRole('button',{name:/^See a filled-in example/}).click();await page.locator('.example-bar').getByText('Your own workspace is untouched').waitFor();await main.getByText('Order cotton paper').first().waitFor();
    await main.getByRole('textbox',{name:'Priority 3'}).fill('Only pretend');await page.keyboard.press('Enter');await main.getByText('Only pretend').first().waitFor();await go('planner/tasks');assert.equal((await records()).length,0);
    await page.locator('.example-bar').getByRole('button',{name:'Back to my own'}).click();await page.locator('.example-bar').waitFor({state:'detached'});await page.waitForTimeout(500);assert.equal(await main.getByText('Order cotton paper').count(),0);await go('planner');await main.getByText('What matters today').waitFor();
    await main.getByRole('textbox',{name:'Priority 1'}).fill('Really mine');await page.keyboard.press('Enter');await page.waitForTimeout(500);assert.deepEqual((await records()).map(entry=>entry.title),['Really mine']);
  });
  test('every page fits one screen, with its buttons in sight, empty or full of months',async t=>{
    const {person}=await visit(t,{width:1366,height:768,open:false,list:false});const {page,main,add,go,reload}=await person('Fits');
    const pages=['room','today','day','week','month','year','agenda','calendars','reminders','tasks','tasks/matrix','tasks/board','inbox','projects','focus','reviews','reviews/week','reviews/routines','reviews/insights','ideal','notes','resets'];
    const look=async who=>{for(const size of [{width:1366,height:768},{width:1366,height:640},{width:1440,height:900},{width:1180,height:820},{width:820,height:1180}]){await page.setViewportSize(size);for(const path of pages){await go('planner/'+path);const measure=()=>page.evaluate(()=>{const main=document.querySelector('main'),edge=main.getBoundingClientRect(),seen=item=>{const box=item.getBoundingClientRect();return box.width>0&&box.bottom<=edge.bottom+1&&box.right<=edge.right+1&&box.left>=edge.left-1;},friend=document.querySelector('.corner-friend')?.getBoundingClientRect(),under=item=>{const box=item.getBoundingClientRect();return friend&&box.left+box.width/2>friend.left&&box.left+box.width/2<friend.right&&box.top+box.height/2>friend.top&&box.top+box.height/2<friend.bottom;};
      return {scrolls:main.scrollHeight>main.clientHeight+2,wide:main.scrollWidth>main.clientWidth+1,hidden:[...main.querySelectorAll('.page-bar button,.page-bar select,.day-foot button,.next-up button,.hall-keys button,.places button')].filter(item=>item.checkVisibility()&&!seen(item)).map(item=>item.innerText||item.getAttribute('aria-label')),covered:[...main.querySelectorAll('.page-bar button,.day-foot button,.next-up button,.hall-keys button')].filter(under).length};});
      let found=await measure();for(let again=0;again<6&&(found.scrolls||found.wide||found.hidden.length||found.covered);again++){await page.waitForTimeout(250);found=await measure();}
      assert.deepEqual(found,{scrolls:false,wide:false,hidden:[],covered:0},[who,size.width+'x'+size.height,path].join(' '));}}};
    await look('empty');
    const calls=[];for(let i=0;i<60;i++)calls.push(['task','Small thing number '+i,{date:i%4?shift(i%30-9):'',state:i%8?'planned':'inbox',priority:i%9===0,estimate:30}],['event','Something set '+i,{date:shift(i%40-12),time:String(8+i%12).padStart(2,'0')+':00',duration:60}]);
    for(let i=0;i<9;i++)calls.push(['project','Folder '+i,{}],['habit','Small habit '+i,{data:{frequency:'Every day',routine:i%2?'Morning':'Evening'}}],['planNote','Note '+i,{category:'Note',date:shift(-i)}],['idealBlock','Block '+i,{data:{day:weekday(i%7),start:'0'+(1+i%9)+':00',minutes:60}}]);
    while(calls.length)await Promise.all(calls.splice(0,10).map(([kind,title,rest])=>add(kind,title,rest)));await reload('planner/today');await look('full');
  });
  test('details open in the middle of the page, and everything that moved is one button away',async t=>{
    const {person}=await visit(t,{width:1366,height:768,open:false,list:false});const {page,main,dialog,add,records,go,reload,sees}=await person('Side');
    await add('event','Dentist',{date:shift(0),time:'10:00',duration:60});await add('event','Same hour',{date:shift(0),time:'10:15',duration:30});await add('task','Parcel',{date:shift(0),state:'planned'});await reload('planner/today');
    const more=async name=>{await main.getByRole('button',{name:/^More for this day/}).click();await main.locator('.drop-panel').getByRole('button',{name}).click();await dialog.waitFor();};
    for(const [name,inside] of [[/^What today is for/,'Today is for'],[/^Clear my head/,'What’s on your mind?'],[/^Look back on the day/,'How it went']]){await more(name);await dialog.getByLabel(inside).first().waitFor();assert.ok(await page.locator('dialog.pop-up').evaluate(box=>{const {left,right}=box.getBoundingClientRect();return Math.abs(left-(innerWidth-right))<3;}));await page.keyboard.press('Escape');}
    await more(/^How’s my energy/);await dialog.getByRole('heading',{name:/check-in/i}).waitFor();await page.keyboard.press('Escape');
    await main.getByRole('button',{name:'Have a look'}).click();await dialog.getByText(/Dentist and Same hour/).waitFor();await page.keyboard.press('Escape');
    await go('planner/month');await main.getByRole('button',{name:/^Open .*/}).filter({hasText:new RegExp('^'+Number(shift(0).slice(8))+'$')}).first().click();await dialog.getByText('Parcel').first().waitFor();await dialog.getByRole('button',{name:'Add an event'}).click();await dialog.getByLabel('Title').fill('Added from the month');await dialog.getByRole('button',{name:/^Save/}).click();await page.waitForTimeout(500);assert.equal((await records('event')).find(entry=>entry.title==='Added from the month').date,shift(0));await page.keyboard.press('Escape');
    for(const [view,path] of [['Day','day'],['Week','week'],['Year','year'],['Agenda','agenda'],['Month','month']]){await main.getByRole('group',{name:'Calendar view'}).getByRole('button',{name:view,exact:true}).click();await page.waitForURL(new RegExp('planner/'+path+'$'));await main.getByRole('group',{name:'Calendar view'}).locator('[aria-pressed=true]').filter({hasText:view}).waitFor();}
    await main.getByRole('button',{name:/Calendar options/}).click();await main.getByRole('button',{name:'Reminders'}).click();await sees('No reminders are waiting');
    await go('planner/tasks');await main.getByRole('button',{name:'Parcel',exact:true}).click();await page.locator('dialog.pop-up').getByRole('button',{name:'Save task'}).waitFor();
  });
  test('thoughts are sorted one at a time, and only what is pressed happens',async t=>{
    const {person}=await visit(t,{width:390,height:844,open:false,list:false});const {page,main,add,records,reload,sees}=await person('Sort');
    for(const title of ['Lemons','A print of the sea','Dentist tomorrow at 11:00','Someday'])await add('task',title,{state:'inbox'});await reload('planner/inbox');await main.getByRole('button',{name:'Sort one at a time'}).click();
    for(let left=4;left;left--){const title=await main.locator('.one-by-one h3').innerText(),press=name=>main.locator('.one-by-one').getByRole('button',{name,exact:true}).click();
      if(title==='Lemons')await press('Do it today');else if(title==='A print of the sea')await press('An idea for later');else if(title==='Someday')await press('I don’t know yet');else{await sees(/It sounds like/);await main.locator('.ways .likely').click();await main.locator('.when-line button.primary').click();}await page.waitForFunction(title=>document.querySelector('.one-by-one h3')?.innerText!==title,title);await page.waitForTimeout(200);}
    await sees('That’s all of them, for now.');const all=await records(),find=(kind,title)=>all.find(entry=>entry.kind===kind&&entry.title.startsWith(title));
    assert.equal(find('task','Lemons').date,shift(0));assert.ok(find('idea','A print of the sea'));assert.equal(find('task','Someday').state,'inbox');const set=all.find(entry=>['event','reminder'].includes(entry.kind));assert.deepEqual([set.date,set.time],[shift(1),'11:00']);
  });
  test('routines can be begun, put in another order, renamed and taken into the calendar',async t=>{
    const {person}=await visit(t,{width:1366,height:768,open:false,list:false});const {page,main,dialog,records,reload,sees}=await person('Rout');await reload('planner/reviews/routines');await sees('Your first routine.');
    await main.getByRole('button',{name:/^Slow morning/}).click();await dialog.getByLabel('Make the bed').uncheck();await dialog.getByRole('button',{name:'Add 3 steps'}).click();await sees('Morning routine','A glass of water');
    const order=()=>main.locator('.routine-step').evaluateAll(all=>all.map(item=>item.innerText.split('\n')[0].trim()));assert.deepEqual(await order(),['Open the window','A glass of water','Look at today']);
    await main.getByRole('button',{name:'Move Look at today up'}).click();await page.waitForTimeout(700);assert.deepEqual(await order(),['Open the window','Look at today','A glass of water']);await reload('planner/reviews/routines');assert.deepEqual(await order(),['Open the window','Look at today','A glass of water']);
    await main.getByLabel('Add a step to Morning routine').fill('Feed the cat');await page.keyboard.press('Enter');await sees('Feed the cat');
    const menu=async name=>{await main.getByRole('button',{name:/^Change /}).click();await main.getByRole('button',{name}).click();};await menu('Rename');await main.getByLabel('Name of this routine').fill('Before work');await main.getByRole('button',{name:'Keep',exact:true}).click();await main.getByRole('heading',{name:'Before work'}).waitFor();assert.equal((await records('habit')).filter(habit=>habit.data.routine==='Before work').length,4);
    await menu('Put it in my calendar');await dialog.getByRole('button',{name:/^Save/}).click();await page.waitForTimeout(500);assert.equal((await records('event'))[0].recurrence,'daily');
  });
  test('an ideal week only reaches the calendar when asked, and never lands on something',async t=>{
    const {person}=await visit(t,{width:1366,height:768,open:false,list:false});const {page,main,dialog,add,records,reload}=await person('Ideal'),day=new Date(shift(7)+'T12:00:00Z').getUTCDay(),name=weekday((day+6)%7),other=weekday((day+6)%7===0?1:0);
    await add('idealBlock','Studio',{data:{day:name,start:'09:00',minutes:120,area:'Work'}});await add('idealBlock','Walk',{data:{day:other,start:'17:00',minutes:60,area:'Health'}});await add('event','Exam',{date:shift(7),time:'10:00',duration:60});
    await reload('planner/ideal');assert.equal((await records('event')).length,1);await main.getByRole('button',{name:'Put it in a real week'}).click();await dialog.getByRole('button',{name:'Next week'}).click();await dialog.getByText(/Over Exam/).waitFor();assert.equal(await dialog.getByRole('checkbox',{name:/Studio/}).isDisabled(),true);
    await dialog.getByRole('button',{name:'Add 1 block'}).click();await page.waitForTimeout(600);let events=await records('event');assert.deepEqual(events.map(event=>event.title).sort(),['Exam','Walk']);assert.equal((await records('idealBlock')).length,2);
    await page.locator('.toast .undo').click();await page.waitForTimeout(600);events=await records('event');assert.deepEqual(events.map(event=>event.title),['Exam']);
  });
});
