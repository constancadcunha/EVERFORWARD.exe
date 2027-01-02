// Journal, wellness and money, with totals worked out by hand.
import test,{ describe } from 'node:test';
import assert from 'node:assert/strict';
import { shift,today,visit } from './browser.mjs';

const weekdayName=date=>new Date(date+'T12:00:00Z').toLocaleDateString('en',{weekday:'long',timeZone:'UTC'});
const flat=text=>text.replace(/\s+/g,' ');
describe('living',{concurrency:3},()=>{
  test('an empty page holds its own button, and each page shows its own picture',async t=>{
    const {person}=await visit(t);const {page,main,reload,add}=await person('Beginning',{motion:false});
    const drawn=()=>main.locator('.first-picture .pixel-icon,.empty .pixel-icon').first().evaluate(item=>getComputedStyle(item).backgroundPositionX),folder=await page.locator('.folders a.active .pixel-icon,.folders a[href="#wellness"] .pixel-icon').first().evaluate(item=>getComputedStyle(item).backgroundPositionX);
    const seen=new Map();
    for(const path of ['habits','challenges','trackers','screens','water/history','movement/plans','meals/recipes','calm/earlier','body']){await reload('wellness/'+path);const at=await drawn();assert.ok(!seen.has(at)&&at!==folder,path+' has a picture of its own, not the one of '+(seen.get(at)||'the folder'));seen.set(at,path);}
    for(const path of ['habits','challenges','trackers','screens']){await reload('wellness/'+path);assert.equal(await main.locator('.page-bar .primary').count(),0,path+': no button above an empty page');assert.equal(await main.locator('.page-body .primary').count(),1,path+': one inside it');}
    await add('habit','Stretch',{});await reload('wellness/habits');assert.equal(await main.locator('.page-bar .primary').count(),1,'with a habit the button is above');
  });
  test('journal: formatting, autosave, kinds, tags, favorites, search and calendar',async t=>{
    const {person}=await visit(t);
    const {page,add,records,reload,main,sees,dialog,go}=await person();
    await add('journal','A gray morning',{date:shift(-1),notes:'Fog over the harbor',tags:['sea'],data:{format:'Morning pages',emotions:['calm']}});
    await add('journal','Second page that day',{date:shift(-1),notes:'It lifted by noon',data:{format:'Gratitude'}});
    await add('checkin','Mood check-in',{date:shift(-1),rating:4,energy:3});
    await reload('journal/entries');
    await main.getByRole('button',{name:'Begin with an idea'}).click();const formats=await main.locator('.begin-with .drop-panel').getByRole('button').allInnerTexts();
    for(const name of ['Free writing','Morning pages','Evening reflection','Gratitude','Dream journal','Emotional reflection','Brain dump','Creative writing','Private letter','Future self'])assert.ok(formats.includes(name),name);
    await main.getByRole('button',{name:'Dream journal'}).click();
    const leaf=main.locator('.note-page'),editor=leaf.locator('[contenteditable=true]');
    await editor.click();await page.keyboard.type('A staircase ');await leaf.getByRole('button',{name:/^Bold/}).click();await page.keyboard.type('made of paper');
    // The draft survives closing the page before it was saved.
    await page.waitForTimeout(300);await page.reload();await page.locator('.folders').first().waitFor({state:'attached'});
    // On a slow computer the page may already have been saved, and then it waits in the contents.
    if(!await editor.getByText('made of paper').waitFor({timeout:2500}).then(()=>true,()=>false))await main.locator('.journal-entry').filter({hasText:'staircase'}).getByRole('button').first().click();
    assert.match(await editor.innerText(),/A staircase made of paper/,'an unsaved page is kept');
    await editor.click();await page.keyboard.press('End');await page.keyboard.type('.');await leaf.getByText(/^Saved \d/).waitFor();
    const dream=(await records('journal')).find(entry=>entry.data.format==='Dream journal');
    assert.match(dream.data.html,/<(b|strong)>made of paper/);
    await main.getByLabel('Search').fill('harbor');await sees('A gray morning');assert.equal(await main.locator('.journal-entry').count(),1);
    const filters=main.locator('.filter-drop > button');
    await main.getByLabel('Search').fill('');await filters.click();await main.getByRole('combobox',{name:/^Kind(?! of)/}).selectOption('Gratitude');assert.equal(await main.locator('.journal-entry').count(),1);
    await main.getByRole('combobox',{name:/^Kind(?! of)/}).selectOption('');await main.getByRole('combobox',{name:/^Tag/}).selectOption('sea');assert.equal(await main.locator('.journal-entry').count(),1);
    await page.keyboard.press('Escape');await main.getByRole('button',{name:'Add A gray morning to favorites'}).click();await page.waitForTimeout(300);await filters.click();
    await main.getByRole('combobox',{name:/^Tag/}).selectOption('');await main.getByLabel('Favorites',{exact:true}).check();assert.equal(await main.locator('.journal-entry').count(),1);
    await go('journal/calendar');
    const cells=await main.locator('.journal-month').first().evaluate(grid=>[...grid.querySelectorAll('button')].map(cell=>{const box=cell.getBoundingClientRect();return [box.left,box.top,box.right,box.bottom];}));
    assert.ok(cells.length>=28);
    for(let i=0;i<cells.length;i++)for(let j=i+1;j<cells.length;j++){const [a,b]=[cells[i],cells[j]];assert.ok(a[2]<=b[0]+.6||b[2]<=a[0]+.6||a[3]<=b[1]+.6||b[3]<=a[1]+.6,'no two days overlap');}
    assert.ok(cells.every(cell=>cell[2]-cell[0]>=24&&cell[3]-cell[1]>=24),'days are large enough to read and press');
    if(shift(-1).slice(0,7)===today().slice(0,7)){await main.locator('.journal-month button').nth(Number(shift(-1).slice(8))-1).click();await sees('A gray morning','Second page that day');}
  });
  test('letters stay sealed until their day, reflections cover every occasion, and intentions become tasks',async t=>{
    const {person}=await visit(t);
    const {page,add,records,reload,main,sees,dialog,go,api}=await person('Letters',{about:{birthday:'1990'+today().slice(4)}});
    await add('letter','To me in spring',{date:shift(-90),notes:'Did you plant the garden?',data:{opens:shift(-1),type:'Letter to future me'}});
    await add('letter','A secret title',{date:shift(0),notes:'Not yet',data:{opens:shift(200),type:'Annual time capsule'}});
    const goal=await add('goal','Speak in public',{goalPeriod:'annual'});
    await add('affirmation','I can begin quietly',{date:shift(0),data:{type:'Reframe',oldThought:'I freeze on stage',collection:'Stage',goal:goal.id,step:'Read aloud for five minutes'}});
    await reload('journal/letters');
    await sees('Sealed letter');assert.equal(await main.getByText('A secret title').count(),0);
    // A sealed one can be picked up, and says nothing but when it opens.
    await main.locator('.envelope[data-state=sealed]').click();await dialog.getByRole('heading',{name:'This letter is sealed.'}).waitFor();assert.ok(!/Not yet|A secret title/.test(await page.locator('.shell').innerText()));await dialog.getByRole('button',{name:'Put it back'}).click();
    await main.getByRole('button',{name:/To me in spring/}).click();await dialog.getByText('Did you plant the garden?').waitFor();await go('journal/letters');
    await main.getByRole('button',{name:'Choose who it’s for'}).click();await main.getByRole('button',{name:'Annual time capsule',exact:true}).click();await dialog.getByRole('button',{name:'Finish',exact:true}).click();
    assert.equal(await dialog.getByLabel('Open it on').inputValue(),String(Number(today().slice(0,4))+1)+today().slice(4).replace('02-29','02-28'));
    await go('journal/reflections');await sees('Happy birthday to you.');const kinds=main.locator('.reflect-kind');await kinds.getByRole('button').first().click();
    for(const type of ['Morning check-in','Evening reflection','Weekly review','Monthly review','Quarterly review','Annual review','Birthday reflection','Five-year reflection','Goal completion','Project completion'])await kinds.getByRole('button',{name:type,exact:true}).waitFor();
    await kinds.getByRole('button',{name:'Five-year reflection'}).click();await main.getByRole('button',{name:'Begin with this'}).click();assert.equal(await dialog.getByLabel('Kind of reflection').inputValue(),'Five-year reflection');
    await go('journal/intentions/becoming');await sees('Instead of: I freeze on stage');
    await main.getByRole('button',{name:'Do today: Read aloud for five minutes'}).click();await page.waitForTimeout(400);
    const task=(await records('task'))[0];assert.equal(task.title,'Read aloud for five minutes');assert.equal(task.parent,goal.id);assert.equal(task.date,today());
    assert.ok(await api('workspace'));
  });
  test('water: serving sizes, units, targets, editing and history',async t=>{
    const {person}=await visit(t);
    const {page,add,records,reload,main,sees,dialog}=await person('Water',{waterServing:300,waterTarget:6,waterUnit:'ml'});
    await add('water','Water log',{date:shift(-1),amount:2,data:{ml:600}});
    await reload('wellness/water');await sees(/of 1,?800 ml/);
    await main.getByRole('button',{name:/^A glass · 300 ml/}).click();await page.waitForTimeout(400);
    await main.getByLabel('Milliliters').fill('150');await main.getByRole('button',{name:'Add',exact:true}).click();await page.waitForTimeout(400);
    await sees(/^450 ml today/);
    await main.locator('.record-list').first().getByRole('button').first().click();
    await dialog.getByLabel('Milliliters').fill('200');await dialog.getByRole('button',{name:/^Save/}).click();await page.waitForTimeout(500);
    await sees(/^(500|350) ml today/);
    assert.equal((await records('water')).length,3,'yesterday is still there');
  });
  test('habits: schedules, quantities, partial days, rest, routines, heatmap; sleep averages',async t=>{
    const {person}=await visit(t);
    const {page,add,records,reload,main,sees,go}=await person();
    const read=await add('habit','Read pages',{data:{frequency:'Every day',measure:'Quantity',target:20,unit:'pages',routine:'Evening',steps:'Tea\nLamp on'}});
    await add('habit','Piano',{data:{frequency:'Chosen days',days:[(new Date(shift(1)+'T12:00Z').getUTCDay()+6)%7]}});
    await add('habit','Swim',{data:{frequency:'Times per week',times:2,measure:'Minutes',target:30}});
    await add('habitLog','Read pages',{parent:read.id,date:shift(-1),amount:20,done:true});await add('habitLog','Read pages',{parent:read.id,date:shift(-2),amount:5});await add('habitLog','Read pages',{parent:read.id,date:shift(-3),data:{status:'Rest day'}});
    await reload('wellness/habits');await sees('Evening routine','Read pages','Swim');
    assert.equal(await main.locator('.window-body').first().getByText('Piano').count(),0,'a habit for another day is not asked for today');
    await go('wellness/habits/month');await main.getByRole('navigation',{name:'Choose a habit'}).getByRole('button',{name:'Read pages'}).click();await main.getByRole('button',{name:'Half a year'}).click();
    const marks=await main.locator('.half-year .day-grid').first().evaluate(grid=>[...grid.querySelectorAll('[aria-label],[title]')].map(cell=>cell.getAttribute('aria-label')||cell.title).slice(-4));
    assert.match(marks[2],/Done/);assert.match(marks[1],/Partly done/);assert.match(marks[0],/Rest day/);assert.match(marks[3],/No record/);
    await add('sleep','Sleep log',{date:shift(0),amount:8,data:{bedtime:'23:00',wake:'07:00',quality:4,morningEnergy:3}});await add('sleep','Sleep log',{date:shift(-1),amount:6,data:{quality:2,morningEnergy:3}});await add('sleep','Sleep log',{date:shift(0),amount:1,data:{nap:true}});
    await reload('wellness/sleep/patterns');
    assert.match(flat(await main.locator('.number-strip').innerText()),/7 h .*3 of 5.*3 of 5/s,'naps are left out of the average night');
    await add('checkin','Mood check-in',{date:shift(0),rating:5,energy:4});await reload('wellness/mood');await sees('You said bright today');
    await go('wellness/cycle');await sees('Mark the day your last period started, or wait for the next one.');
    assert.equal((await records('habitLog')).length,3);assert.ok(page);
  });
  test('movement: a plan, a live session with rest, recovery days and personal bests',async t=>{
    const {person}=await visit(t);
    const {page,add,records,reload,main,sees}=await person();
    const day=weekdayName(shift(0));
    await add('workoutPlan','Two days a week',{data:{days:[{day,focus:'Upper body',exercise:'Row',sets:2,reps:8,weight:40},{day,focus:'Upper body',exercise:'Plank',minutes:1}]}});
    await add('workout','Earlier',{date:shift(-7),done:true,state:'Completed',amount:30,data:{exercises:[{exercise:'Row',sets:3,reps:8,weight:35}]}});
    await add('exercise','Row',{data:{activity:'Strength',equipment:'Gym',how:'Back straight'}});
    await reload('wellness/movement');await sees('Row 2×8','Plank 1 min');
    await main.getByRole('button',{name:/Start today’s/}).click();await sees('Upper body','Best 35 kg');
    await main.getByLabel('Rest between sets').selectOption('30');
    await main.getByRole('button',{name:/^Set done/}).first().click();await sees(/^Rest (30|29)s/);await sees('Set done · 1/2');
    await main.getByRole('button',{name:/^Set done/}).first().click();
    await main.getByRole('button',{name:'Finish and save'}).click();await page.waitForTimeout(600);
    const saved=(await records('workout')).find(entry=>entry.date===today());
    assert.deepEqual(saved.data.exercises,[{exercise:'Row',sets:2,reps:8,weight:40},{exercise:'Plank',minutes:1}]);
    await reload('wellness/movement/progress');await sees(/40 kg/);
    await reload('wellness/movement/start');await main.getByRole('button',{name:/recovery/i}).click();await page.locator('dialog,[role=dialog]').last().getByRole('checkbox',{name:'Recovery day'}).waitFor();
  });
  test('meals: week grid, allergies, groceries, preparation and budget',async t=>{
    const {person}=await visit(t);
    const {page,add,records,reload,main,sees,dialog}=await person('Meals',{allergies:'nuts'});
    const soup=await add('recipe','Walnut soup',{data:{servings:2,prep:10,cook:20,ingredients:[{item:'Walnuts',quantity:100,unit:'g'},{item:'Onion',quantity:1},{item:'Salt'}],steps:'Chop\nBoil',allergens:['nuts']}});
    await add('meal','Walnut soup',{date:shift(0),state:'Planned',data:{type:'Dinner',recipe:soup.id,servings:4,prepDate:shift(0),cost:12}});
    await reload('wellness/meals/recipes');await sees('Mentions nuts');await main.locator('.recipe-list').getByLabel('Add to favorite recipes').click();await reload('wellness/meals/week');
    await sees('To prepare',/^Walnut soup cost/);
    const rows=await main.locator('.meal-grid tbody th').allInnerTexts();assert.deepEqual(rows,['Breakfast','Lunch','Dinner','Snack']);
    await main.getByRole('button',{name:'Add it to my budget'}).waitFor();await reload('wellness/meals/groceries');assert.match(await main.locator('.next-action').innerText(),/walnuts \(200 g\)/i,'quantities follow the servings');
    await main.getByRole('button',{name:'Add 3 items'}).click();await page.waitForTimeout(900);assert.equal((await records('grocery')).length,3);
    await reload('wellness/meals/week');await main.getByRole('button',{name:'Add it to my budget'}).click();
    assert.equal(await dialog.getByLabel('Amount',{exact:true}).inputValue(),'12');await dialog.getByRole('button',{name:'Save transaction'}).click();await page.waitForTimeout(400);
    assert.equal((await records('transaction'))[0].data.meal,(await records('meal'))[0].id);
    assert.equal(await main.getByRole('button',{name:'Add it to my budget'}).count(),0,'it is offered only once');await reload('wellness/meals/groceries');
    await main.locator('.grocery-line').first().getByRole('button',{name:/^Complete/}).click();await page.waitForTimeout(400);
    await sees('In the basket');await main.getByRole('button',{name:'Clear the basket'}).click();await page.waitForTimeout(700);
    assert.equal((await records('grocery')).length,2);await reload('wellness/meals/pantry');assert.equal(await main.getByText('Pantry').count(),0,'the pantry is gone');
  });
  test('calm: a timed session is logged; challenges count from records and give a certificate',async t=>{
    const {person}=await visit(t);
    const {page,add,records,reload,main,sees,go}=await person();
    await add('book','One',{state:'Read',done:true,date:shift(0)});await add('book','Two',{state:'Read',done:true,date:shift(0)});
    await add('challenge','Two books',{date:shift(-5),state:'Active',data:{measure:'book',target:2,until:shift(5)}});await add('challenge','Cold swims',{date:shift(-5),state:'Active',data:{measure:'manual',target:3,current:1}});
    await reload('wellness/calm');
    await main.getByLabel('Rhythm').selectOption({label:'Box breathing'});await main.getByRole('button',{name:'Begin'}).click();await sees('Breathe in');
    await page.waitForTimeout(4600);await sees('Hold');await page.waitForTimeout(8500);await main.getByRole('button',{name:'Finish here'}).click();await page.waitForTimeout(500);
    const calm=(await records('calm'))[0];assert.equal(calm.data.type,'Breathing');assert.ok(calm.data.minutes>=.2&&calm.data.minutes<=.3);
    await go('wellness/challenges');await sees('2 of 2','1 of 3');
    await main.getByRole('button',{name:/Cold swims/}).first().click();await main.getByRole('button',{name:'Add one'}).click();await page.waitForTimeout(400);await go('wellness/challenges');await sees('2 of 3');
    await main.getByRole('button',{name:/Two books/}).first().click();await main.getByRole('button',{name:'Celebrate and finish'}).click();await page.waitForTimeout(500);
    const [file]=await Promise.all([page.waitForEvent('download'),main.getByRole('button',{name:/certificate/i}).first().click()]);
    assert.equal(file.suggestedFilename(),'certificate.png');
  });
  test('money: month, transfers, rollover, accounts, debts, bills, jars, wishes and the year',async t=>{
    const {person}=await visit(t);
    const {page,add,records,reload,main,sees,dialog,go}=await person('Money',{currency:'EUR'});
    const now=today().slice(0,7)+'-01',before=shift(-Number(today().slice(8))).slice(0,7)+'-01';
    const daily=await add('account','Everyday',{amount:1000,currency:'EUR',data:{type:'Current account',opened:before}}),pot=await add('account','Rainy day',{amount:0,currency:'EUR',data:{type:'Savings account',opened:before}});
    const debt=await add('debt','Bicycle loan',{amount:300,currency:'EUR',date:before,data:{minimum:50}});
    await add('transaction','Salary',{date:now,amount:2000,category:'Work',currency:'EUR',data:{account:daily.id}});await add('transaction','Rent',{date:now,amount:-700,category:'Home',currency:'EUR',data:{account:daily.id,cost:'Fixed'}});
    await add('transaction','Market',{date:now,amount:-80.5,category:'Food',currency:'EUR',data:{account:daily.id,merchant:'The square'}});await add('transaction','Returned jar',{date:now,amount:10.5,category:'Food',currency:'EUR',data:{account:daily.id,refund:true}});
    await add('transfer','To savings',{date:now,amount:200,data:{from:daily.id,to:pot.id}});
    await add('budgetLimit','Food',{date:before,amount:100,category:'Food',currency:'EUR',data:{rollover:true}});await add('budgetLimit','Food',{date:now,amount:100,category:'Food',currency:'EUR',data:{rollover:true}});
    await add('debtPayment','Bicycle loan',{date:now,amount:50,data:{debt:debt.id,account:daily.id}});
    await add('recurring','Phone plan',{date:shift(5),amount:15,currency:'EUR',recurrence:'monthly',category:'Home',data:{type:'Bill'}});await add('recurring','Film club',{date:shift(8),amount:120,currency:'EUR',recurrence:'yearly',data:{type:'Subscription'}});
    const jar=await add('saving','Night train',{amount:0,target:200,currency:'EUR',data:{style:'Suitcase'}});await add('contribution','Night train',{date:now,amount:60,data:{jar:jar.id}});await add('contribution','Night train',{date:now,amount:-10,data:{jar:jar.id}});
    await add('wish','A lamp',{amount:45,currency:'EUR',data:{waitUntil:shift(20),priority:'Someday'}});
    await reload('budget/month');
    const strip=flat(await main.locator('.money-trio').innerText());
    assert.match(strip,/Income €2,000\.00 .*Expenses €770\.00 .*Net cash flow \+€1,230\.00/i,strip);
    // What was left last month is carried into this one: €200 to spend, €70 of it gone.
    assert.match(flat(await main.locator('.plan-table').innerText()),/Food €200\.00 €70\.00 €130\.00/);
    await go('budget/transactions');await main.getByRole('combobox',{name:'Category filter'}).selectOption('Food');await sees('Market');assert.equal(await main.locator('.ledger-book').getByText('Rent',{exact:true}).count(),0);
    await go('budget/accounts');
    const accounts=flat(await main.innerText());
    assert.match(accounts,/Everyday Current account €1,980\.00/,accounts.slice(0,900));assert.match(accounts,/Rainy day Savings account €200\.00/);assert.match(accounts,/Still owed €250\.00/);assert.match(accounts,/Together €1,930\.00/i);
    await main.getByRole('button',{name:'Transfer',exact:true}).click();await dialog.getByRole('combobox',{name:'To',exact:true}).waitFor();assert.equal(await dialog.getByLabel('Currency').count(),0,'the sending account decides the currency');await page.keyboard.press('Escape');await go('budget/accounts/transfers');await sees('To savings');await go('budget/accounts/debts');await sees(/€250\.00 still owed/);
    await go('budget/bills/recurring');assert.match(flat(await main.locator('.recurring-groups').innerText()),/Subscriptions €10\.00 a month/i);
    await go('budget/bills');await main.getByRole('button',{name:'Paid: Phone plan'}).first().click();await dialog.getByRole('button',{name:'Save',exact:true}).click();await dialog.waitFor({state:'detached'});await sees('Paid already');
    await go('budget/savings');await sees('€50.00 of €200.00');await go('budget/savings/wishlist');await sees(/A lamp/);
    await go('budget/year/yearly');await sees('Month by month','Largest categories');
    assert.ok((await records('transaction')).length>=5);assert.ok(page);
    assert.doesNotMatch(await main.innerText(),/invest in|you should buy/i);
  });
});
