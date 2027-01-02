// The Budget room, from a first purchase to a year: the sums are right, they change everywhere at once, and nothing is counted twice.
import test,{ describe } from 'node:test';
import assert from 'node:assert/strict';
import { visit } from './browser.mjs';

const day=(ago=0)=>{const at=new Date();at.setDate(at.getDate()-ago);return [at.getFullYear(),at.getMonth()+1,at.getDate()].map(part=>String(part).padStart(2,'0')).join('-');};
const today=day(),month=today.slice(0,7),last=(()=>{const at=new Date();at.setDate(1);at.setMonth(at.getMonth()-1);return at.getFullYear()+'-'+String(at.getMonth()+1).padStart(2,'0');})();
const trio=async main=>(await main.locator('.money-trio').innerText()).replace(/\s+/g,' ');
const text=(name,body,mimeType='text/plain')=>({name,mimeType,buffer:Buffer.from(body)});

describe('budget',{concurrency:3},()=>{
  test('income, an expense, a transfer and a refund add up, and an edit or a deletion is seen on every page',async t=>{
    const {person}=await visit(t),{page,main,reload,add,records,dialog,sees}=await person('Sums',{motion:false});
    const first=await add('account','Everyday',{amount:0,currency:'EUR',data:{type:'Current account',opened:month+'-01'}}),second=await add('account','Rainy days',{amount:0,currency:'EUR',data:{type:'Savings account',opened:month+'-01'}});
    await reload('budget/transactions');
    const write=async(type,amount,what)=>{await main.getByRole('button',{name:'Transaction',exact:true}).or(main.getByRole('button',{name:/first transaction|Write down a transaction/i})).first().click();if(type==='Refund'){await dialog.getByRole('button',{name:'Another kind'}).click();await page.getByRole('button',{name:type,exact:true}).click();}else if(type!=='Expense')await dialog.getByRole('button',{name:type,exact:true}).click();await dialog.getByLabel('Amount',{exact:true}).fill(amount);await dialog.getByLabel(type==='Income'?'Where from':'What for').fill(what);await dialog.getByRole('combobox',{name:'Account',exact:true}).selectOption(first.id);await dialog.getByRole('button',{name:'Save transaction'}).click();await dialog.waitFor({state:'detached'});};
    await write('Income','1.000,00','Salary');await write('Expense','300','Groceries and a coat');await write('Refund','20','The coat went back');
    await reload('budget/accounts');await main.getByRole('button',{name:'Transfer',exact:true}).click();await dialog.getByLabel('Amount sent').fill('200');await dialog.getByRole('combobox',{name:'From',exact:true}).selectOption(first.id);await dialog.getByRole('combobox',{name:'To',exact:true}).selectOption(second.id);await dialog.getByRole('button',{name:'Save transfer'}).click();await dialog.waitFor({state:'detached'});
    await sees('€520.00','€200.00');
    await reload('budget/month');const sums=await trio(main);assert.match(sums,/€1,000\.00/);assert.match(sums,/€280\.00/);assert.match(sums,/\+€720\.00/);await sees('€720.00');
    await reload('budget/transactions');await main.getByText('Groceries and a coat').click();await dialog.getByLabel('Amount',{exact:true}).fill('250');await dialog.getByRole('button',{name:'Save transaction'}).click();await dialog.waitFor({state:'detached'});await sees('€770.00');
    await reload('budget/accounts');await sees('€570.00');
    await reload('budget/transactions');await main.getByText('The coat went back').click();await dialog.getByRole('button',{name:'Delete',exact:true}).click();await dialog.getByRole('button',{name:'Hold to delete'}).click({delay:900});await dialog.waitFor({state:'detached'});assert.equal((await records('transaction')).length,2);
    await reload('budget/month');assert.match(await trio(main),/\+€750\.00/);await reload('budget/year');await sees('€750.00');
  });
  test('every page is one step away, and a window closes on the month it opened from',async t=>{
    const {person}=await visit(t),{page,main,reload,add,dialog,sees}=await person('Paths',{motion:false}),tabs=page.getByRole('navigation',{name:"Pages in this section"});
    await add('transaction','Old rent',{date:last+'-05',amount:-500,category:'Housing',currency:'EUR'});
    await reload('budget/month');for(const [name,path] of [['Transactions','transactions'],['Accounts','accounts'],['Bills','bills'],['Savings','savings'],['Reports','year'],['Overview','month']]){await tabs.getByText(name,{exact:true}).click();await page.waitForURL(new RegExp('#budget/'+path));await main.locator('.page').first().waitFor();}
    await reload('budget/accounts');for(const [name,path] of [['Transfers','accounts/transfers'],['Debts','accounts/debts']]){await main.getByRole('button',{name,exact:true}).click();await page.waitForURL(new RegExp(path));}
    await reload('budget/savings');for(const name of ['Wishlist','Contributions'])await main.getByRole('button',{name,exact:true}).click();
    await reload('budget/bills');for(const name of ['Recurring','Calendar'])await main.getByRole('button',{name,exact:true}).click();
    await reload('budget/transactions');await main.getByRole('button',{name:'Previous month'}).click();await sees('Old rent');await main.getByText('Old rent').click();await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});await sees('Old rent');
    assert.ok(page.url().endsWith('#budget/transactions'));
    await tabs.getByText('Overview',{exact:true}).click();assert.match(await trio(main),/€500\.00/,'the month is the same on the next page');
    // The name of the month opens a list of months, in every browser.
    await main.getByLabel('Choose a month').click({force:true});const months=page.locator('.picker');await months.getByRole('button',{name:'Earlier year'}).click();await months.getByRole('button',{name:'March'}).click();await main.getByText('March '+(Number(last.slice(0,4))-1),{exact:true}).waitFor();await main.getByRole('button',{name:'This month',exact:true}).click();await main.getByRole('button',{name:'Previous month'}).click();assert.match(await trio(main),/€500\.00/);
    await main.getByRole('button',{name:'Previous month'}).click();await main.getByRole('button',{name:'Previous month'}).click();assert.match(await trio(main),/No entries yet/,'a month without entries has no invented sums');
  });
  test('a bill is matched to the payment that was already written down, and counted once',async t=>{
    const {person}=await visit(t),{main,reload,add,records,dialog,sees,page}=await person('Bills',{motion:false});
    await add('recurring','Phone plan',{date:today,amount:15,category:'Housing',currency:'EUR',recurrence:'monthly',data:{type:'Bill'}});await add('transaction','PHONE CO 8812',{date:today,amount:-15,currency:'EUR'});
    await reload('budget/month');assert.match(await trio(main),/€15\.00/);
    await reload('budget/bills');await main.getByRole('button',{name:/^Paid/}).first().click();await dialog.getByRole('radio',{name:/PHONE CO/}).check();await dialog.getByRole('button',{name:'Save',exact:true}).click();await dialog.waitFor({state:'detached'});
    assert.equal((await records('transaction')).length,1);assert.ok((await records('transaction'))[0].data.bill);await reload('budget/month');assert.match(await trio(main),/€15\.00/);
    await reload('planner/month');await main.getByText('Phone plan').first().waitFor();assert.doesNotMatch(await main.innerText(),/€/,'the calendar never shows an amount');
    await reload('budget/bills/calendar');await main.getByRole('checkbox',{name:/Planner’s calendar/}).uncheck();await page.waitForTimeout(400);await reload('planner/month');await main.locator('.month-grid').waitFor();assert.equal(await main.getByText('Phone plan').count(),0);
  });
  test('a statement is checked line by line, and what is already here stays out',async t=>{
    const {person}=await visit(t),{page,main,reload,add,records,dialog}=await person('Import',{motion:false});
    const account=await add('account','Everyday',{amount:0,currency:'EUR',data:{type:'Current account',opened:day(400)}}),dollars=await add('account','Dollars',{amount:0,currency:'USD',data:{type:'Current account',opened:day(400)}});
    await add('transaction','Market Hall',{date:day(3),amount:-24.5,category:'Groceries',currency:'EUR',data:{account:account.id}});
    await reload('budget/transactions/records');const open=async()=>{await main.getByRole('button',{name:'Import',exact:true}).click();await dialog.getByRole('heading',{name:'Bring in transactions'}).waitFor();};
    await open();await dialog.getByLabel('Choose a file to read').setInputFiles(text('bank.csv',`Date;Description;Debit;Credit\n${day(3)};MARKET HALL 0042;24,50;\n${day(2)};Market Hall 0077;12,00;\n${day(1)};Wages;;1.500,00\n${day(1)};Tram;2,00;\n${day(1)};Tram;2,00;\n`,'text/csv'));
    await dialog.getByRole('combobox',{name:'Account',exact:true}).selectOption(account.id);await dialog.getByRole('button',{name:'Check the lines'}).click();
    await dialog.getByText('which you already have').waitFor();assert.equal(await dialog.getByRole('checkbox',{name:/^Bring in/}).first().isChecked(),false,'a line that is already here starts unticked');
    assert.equal(await dialog.getByLabel(/^Category of Market Hall 0077/).inputValue(),'Groceries','a shop keeps the category it had');
    assert.equal((await records('transaction')).length,1,'nothing is saved before it is confirmed');
    await dialog.getByRole('button',{name:'Save 4 transactions'}).click();await dialog.getByText('4 transactions added').waitFor();await dialog.getByRole('button',{name:'See the ledger'}).click();await dialog.waitFor({state:'detached'});
    const saved=await records('transaction');assert.equal(saved.length,5);assert.equal(saved.filter(entry=>entry.title==='Tram').length,2,'two equal fares stay two');assert.equal(saved.find(entry=>entry.title==='Wages').amount,1500);assert.ok(saved.every(entry=>!('doubt' in entry)&&!('twin' in entry)));
    const ofx=`OFXHEADER:100\n<OFX><CURDEF>USD<BANKTRANLIST><STMTTRN><TRNTYPE>DEBIT<DTPOSTED>${day(1).replaceAll('-','')}<TRNAMT>-9.99<FITID>1<NAME>Book shop</STMTTRN></BANKTRANLIST></OFX>`;
    await reload('budget/transactions/records');await open();await dialog.getByLabel('Choose a file to read').setInputFiles(text('bank.ofx',ofx));await dialog.getByRole('combobox',{name:'Account',exact:true}).selectOption(account.id);await dialog.getByRole('button',{name:'Check the lines'}).click();await dialog.getByText(/in the same currency/).waitFor();
    await dialog.getByRole('combobox',{name:'Account',exact:true}).selectOption(dollars.id);await dialog.getByRole('button',{name:'Check the lines'}).click();await dialog.getByRole('button',{name:'Save 1 transaction',exact:true}).click();await dialog.getByText('1 transaction added').waitFor();
    await dialog.getByRole('button',{name:'Import another'}).click();await dialog.locator('textarea').first().fill(`${day(1)}\tLunch\t-8,40\n${day(1)}\tStamps\t-3,10`);await dialog.getByRole('button',{name:'Continue with this text'}).click();await dialog.getByRole('button',{name:'Check the lines'}).click();assert.equal(await dialog.getByLabel('Name of line 1').inputValue(),'Lunch','cells without a line of names keep their first line');
    await dialog.getByRole('button',{name:'Save 2 transactions'}).click();await dialog.getByText('2 transactions added').waitFor();
    await reload('budget/month');assert.match(await trio(main),/€1,500\.00/,'dollars are not added to euros');
    await page.keyboard.press('Escape');
  });
  test('the spreadsheet edits in place, files several lines at once, and can undo it',async t=>{
    const {person}=await visit(t),{page,main,reload,add,records}=await person('Cells',{motion:false});for(const [title,amount] of [['Bread',-3],['Cheese',-7],['Paint',-22]])await add('transaction',title,{date:today,amount,currency:'EUR'});
    await reload('budget/transactions');await main.getByRole('button',{name:'Spreadsheet'}).click();const cell=main.getByLabel(/^Amount, row/).first();await cell.fill('-4,50');await cell.press('Enter');await main.locator('tfoot').getByText(/33\.50|30\.50|13\.50|14\.50|11\.50/).waitFor();assert.ok((await records('transaction')).some(entry=>entry.amount===-4.5));
    await main.getByLabel('Choose Bread').check();await main.getByLabel('Choose Cheese').check();await main.getByLabel('File under').fill('Groceries');await main.getByRole('button',{name:'File',exact:true}).click();await page.getByText('2 lines filed under Groceries').waitFor();assert.equal((await records('transaction')).filter(entry=>entry.category==='Groceries').length,2);
    await page.getByRole('button',{name:'Undo',exact:true}).click();await page.waitForTimeout(600);assert.equal((await records('transaction')).filter(entry=>entry.category==='Groceries').length,0);
    await main.getByLabel('New row: description').fill('Apples');await main.getByLabel('New row: amount').fill('2,20');await main.getByLabel('New row: amount').press('Enter');await main.getByLabel('Choose Apples').waitFor();assert.ok((await records('transaction')).some(entry=>entry.title==='Apples'&&entry.amount===-2.2));
  });
  test('money put aside changes no account, unless it moves, and the amounts can be hidden everywhere',async t=>{
    const {person}=await visit(t),{page,main,reload,add,dialog,sees,records}=await person('Jars',{motion:false});
    const one=await add('account','Everyday',{amount:500,currency:'EUR',data:{type:'Current account',opened:month+'-01'}}),two=await add('account','Savings book',{amount:0,currency:'EUR',data:{type:'Savings account',opened:month+'-01'}}),jar=await add('saving','A bicycle',{amount:0,target:400,currency:'EUR',data:{style:'Jam jar'}});
    const put=async(amount,move)=>{await reload('budget/savings/main/'+jar.id);await dialog.getByRole('button',{name:'Put money in'}).click();await dialog.getByLabel('Amount',{exact:true}).fill(amount);if(move){await dialog.getByRole('radio',{name:/It moves/}).check();await dialog.getByRole('combobox',{name:'From',exact:true}).selectOption(one.id);await dialog.getByRole('combobox',{name:'To',exact:true}).selectOption(two.id);}await dialog.getByRole('button',{name:/^Save/}).click();await page.waitForTimeout(700);};
    await put('100');await reload('budget/accounts');await sees('€500.00');assert.equal((await records('transfer')).length,0);
    await put('50',true);await reload('budget/accounts');await sees('€450.00','€50.00');assert.equal((await records('contribution')).reduce((sum,entry)=>sum+entry.amount,0),150);assert.match(await main.innerText(),/€500\.00/,'the sum of the accounts is still the same');
    await main.getByRole('button',{name:'Hide amounts'}).click();for(const path of ['budget/accounts','budget/month','budget/savings','budget/year','budget/room','home']){await reload(path);assert.doesNotMatch(await main.innerText(),/€\d/,path+' hides every amount');}
  });
  test('on a phone nothing is wider than the screen, and the fields bring the number keys',async t=>{
    const {person}=await visit(t,{width:390,height:844,isMobile:true,hasTouch:true}),{page,main,reload,go,add,dialog}=await person('Pocket',{motion:false});
    const account=await add('account','A very long name for an everyday account at the old savings bank',{amount:1234567.89,currency:'EUR',data:{type:'Current account',opened:month+'-01'}});await add('transaction','A transaction whose description goes on and on, as banks like to write them, 0042-7781',{date:today,amount:-98765.43,category:'Shopping',currency:'EUR',data:{account:account.id}});await add('recurring','Insurance',{date:today,amount:1240.5,currency:'EUR',recurrence:'monthly',data:{type:'Bill',every:3}});await add('saving','The house by the sea',{amount:10,target:250000,currency:'EUR',data:{style:'Little house'}});await add('wish','A lamp',{amount:65,currency:'EUR'});
    await reload('budget/room');for(const width of [320,390]){await page.setViewportSize({width,height:width===320?568:844});for(const path of ['room','month','month/plan','transactions','transactions/records','accounts','accounts/transfers','accounts/debts','bills','bills/recurring','bills/calendar','savings','savings/wishlist','savings/contributions','year','year/yearly','year/reflections']){await go('budget/'+path);const wide=await page.evaluate(()=>{const most=innerWidth+1,out=[...document.querySelectorAll('main *')].filter(item=>{const box=item.getBoundingClientRect();return box.width>0&&box.right>most&&!item.closest('.sheet-scroll,.world-picture,.scene-room,.scene-scroll,.scene-layers,.visually-hidden,[data-scrolls]')&&getComputedStyle(item).visibility!=='hidden';});return [document.documentElement.scrollWidth,out.slice(0,3).map(item=>item.className+' '+item.textContent.slice(0,30))];});assert.ok(wide[0]<=width,path+' at '+width);assert.deepEqual(wide[1],[],path+' at '+width);}}
    await reload('budget/transactions');await main.getByRole('button',{name:'Transaction',exact:true}).click();assert.equal(await dialog.getByLabel('Amount',{exact:true}).getAttribute('inputmode'),'decimal');
  });
  test('a first month is set up by answering a few questions, and every one of them can be skipped',async t=>{
    const {person}=await visit(t),{main,reload,dialog,records,sees}=await person('Begin',{motion:false});await reload('budget/month');await main.getByRole('button',{name:'Set it up together'}).click();
    for(let step=0;step<5;step++)await dialog.getByRole('button',{name:/Skip/}).click();await dialog.getByText('Nothing was added').waitFor();await dialog.getByRole('button',{name:/Done|Open|Begin/}).last().click();await dialog.waitFor({state:'detached'});assert.equal((await records()).length,0);
    await reload('budget/month/setup');const next=()=>dialog.getByRole('button',{name:'Go on',exact:true}).click();await next();await dialog.getByLabel('Name').fill('Wallet');await dialog.getByLabel('What is in it today').fill('40');await next();await dialog.getByRole('button',{name:/^It changes/}).click();await dialog.getByLabel('In a usual month, after tax').fill('900');await next();await dialog.getByRole('button',{name:'Groceries',exact:true}).click();await dialog.getByLabel('Groceries each month').fill('200');await next();await dialog.getByRole('button',{name:/Skip/}).click();await dialog.getByText(/Saved: Wallet/).waitFor();
    assert.deepEqual((await records()).map(entry=>entry.kind).sort(),['account','budgetLimit','budgetLimit']);await reload('budget/month');await sees('€900.00 expected','€200.00 planned');
  });
  test('before anything is written down every page shows what it is about, without amounts, and its things open the right form',async t=>{
    const {person}=await visit(t,{width:1366,height:768}),{page,main,go,reload,dialog,records}=await person('Blank',{motion:false}),pages=['month','month/plan','transactions','accounts','accounts/transfers','accounts/debts','bills','bills/recurring','bills/calendar','savings','savings/wishlist','savings/contributions','year','year/yearly','year/reflections'];
    await reload('budget/month');for(const [width,height] of [[1366,768],[1024,768],[320,568]]){await page.setViewportSize({width,height});for(const path of pages){await go('budget/'+path);const still=main.locator('.money-start .still');await still.waitFor();const box=await still.evaluate(item=>{const box=item.getBoundingClientRect(),button=item.parentElement.querySelector('.start-words button');return {width:box.width,height:box.height,text:item.textContent,button:button.getBoundingClientRect().bottom,out:[...item.querySelectorAll('button,.still-book,.pay-book,.tag-string > div')].filter(part=>{const own=part.getBoundingClientRect();return own.left<box.left-1||own.right>box.right+1;}).length};});
      assert.ok(box.height>=230&&box.width>=width*.35,path+' has a small picture');assert.ok(box.button<height,path+' keeps its button in sight at '+width);assert.equal(box.out,0,path+' spills out at '+width);assert.doesNotMatch(box.text,/[€$£]|\d[.,]\d\d/,path+' shows an amount');}}
    await page.setViewportSize({width:1366,height:768});
    await go('budget/accounts');await main.getByRole('button',{name:'Cash',exact:true}).click();assert.equal(await dialog.getByLabel('Type',{exact:true}).inputValue(),'Cash');await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});
    await go('budget/savings');await main.getByRole('button',{name:'Suitcase',exact:true}).click();assert.ok(await dialog.getByRole('radio',{name:'Suitcase'}).isChecked());await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});
    await go('budget/bills');await main.getByRole('button',{name:'Salary',exact:true}).click();assert.equal(await dialog.getByLabel('Name',{exact:true}).inputValue(),'Salary');assert.equal(await dialog.getByRole('button',{name:'Income',exact:true}).getAttribute('aria-pressed'),'true');await page.keyboard.press('Escape');await dialog.waitFor({state:'detached'});
    await go('budget/transactions');await main.locator('.still').getByRole('button',{name:'Groceries',exact:true}).click();await dialog.getByLabel('Amount',{exact:true}).fill('4');await dialog.getByRole('button',{name:/^Save/}).click();await dialog.waitFor({state:'detached'});const all=await records();assert.equal(all.length,1);assert.equal(all[0].category,'Groceries');assert.equal(all[0].amount,-4);
  });
});
