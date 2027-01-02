// The sums behind Budget, each with numbers small enough to check by hand.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import * as engine from '../src/engine.js';
import { nextRepeat,repeatsOn } from '../src/dates.js';
import * as statements from '../src/statements.js';

const make=(kind,fields={})=>({id:randomUUID(),kind,title:kind,date:'2027-01-05',amount:0,done:false,category:'',currency:'EUR',created:'2027-01-01T08:00:00.000Z',data:{},...fields});
const spent=(amount,category,more={})=>make('transaction',{amount:-amount,category,...more});

test('€1,000 in, €300 out, €200 moved and €20 refunded leaves €720',()=>{
  const a=make('account',{amount:500}),b=make('account',{amount:0}),pay=make('transaction',{amount:1000,data:{account:a.id}}),shoes=spent(300,'Shopping',{data:{account:a.id}}),back=make('transaction',{amount:20,category:'Shopping',data:{refund:true,account:a.id}}),move=make('transfer',{amount:200,data:{from:a.id,to:b.id}});
  const records=[a,b,pay,shoes,back,move],month=engine.monthSummary(records,'2027-01','EUR');
  assert.deepEqual([month.income,month.expenses,month.refunds,month.net,month.moved],[100000,28000,2000,72000,20000]);
  assert.deepEqual([engine.accountBalance(a,records),engine.accountBalance(b,records)],[50000+100000-30000+2000-20000,20000]);
  // Changing or taking away one line changes every sum made from it.
  const dearer=records.map(entry=>entry===shoes?{...shoes,amount:-350}:entry);assert.equal(engine.monthSummary(dearer,'2027-01','EUR').net,67000);assert.equal(engine.accountBalance(a,dearer),97000);
  const without=records.filter(entry=>entry!==shoes);assert.equal(engine.monthSummary(without,'2027-01','EUR').net,102000);assert.equal(engine.accountBalance(a,without),132000);
  const empty=engine.monthSummary(records,'2027-02','EUR');assert.deepEqual([empty.rows.length,empty.income,empty.expenses],[0,0,0]);
});
test('money a friend pays back lowers spending, and a split line goes to each of its categories',()=>{
  const dinner=spent(60,'Eating out',{data:{splits:[{category:'Gifts',amount:25},{category:'Transport',amount:5}]}}),share=make('transaction',{amount:20,category:'Eating out',data:{repaid:true}}),limit=make('budgetLimit',{date:'2027-01-01',amount:100,category:'gifts'});
  const records=[dinner,share,limit],month=engine.monthSummary(records,'2027-01','EUR');
  assert.equal(month.income,0);assert.equal(month.expenses,4000);assert.deepEqual(month.categories.map(row=>[row.name,row.cents]),[['Gifts',2500],['Eating out',1000],['Transport',500]]);
  assert.equal(engine.limitState(limit,records).remaining,7500);
  const odd=spent(10,'Food',{data:{splits:[{category:'Gifts',amount:25}]}});assert.equal(engine.spendingParts(odd).reduce((sum,part)=>sum+part.cents,0),1000,'parts never add up to more than the line');
});
test('a plan keeps expected income, limits and savings apart, and currencies never mix',()=>{
  const line=(plan,category,amount,more={})=>make('budgetLimit',{date:'2027-01-01',category,amount,...more,data:{plan,...more.data}});
  const records=[line('Income','Salary',1500),line(undefined,'Housing',600,{data:{cost:'Fixed'}}),line(undefined,'Groceries',200),line('Savings','Trip',150),line(undefined,'Groceries',900,{currency:'USD'}),spent(50,'Groceries'),spent(33,'Books'),spent(70,'Groceries',{currency:'USD'})],plan=engine.monthPlan(records,'2027-01','EUR');
  assert.deepEqual([plan.income,plan.planned,plan.fixed,plan.flexible,plan.savings,plan.free],[150000,80000,60000,20000,15000,55000]);
  assert.deepEqual([plan.spent,plan.remaining],[5000,75000]);assert.deepEqual(plan.outside,[{name:'Books',cents:3300}]);
  assert.equal(engine.monthPlan(records.slice(1),'2027-01','EUR').free,null,'without expected income nothing is said to be left');
  assert.equal(engine.monthSummary(records,'2027-01','USD').expenses,7000);
});
test('payments repeat every few weeks, months or years, and cost what they cost a year',()=>{
  const quarter=make('recurring',{date:'2027-01-31',amount:-30,recurrence:'monthly',data:{every:3}}),pair=make('recurring',{date:'2027-01-04',amount:-10,recurrence:'weekly',data:{every:2}}),two=make('recurring',{date:'2027-03-01',amount:-48,recurrence:'yearly',data:{every:2}});
  assert.equal(nextRepeat(quarter,'2027-01-31'),'2027-04-30');assert.equal(repeatsOn(quarter,'2027-02-28'),false);assert.equal(nextRepeat(pair,'2027-01-04'),'2027-01-18');assert.equal(nextRepeat(two,'2027-03-01'),'2029-03-01');
  assert.deepEqual([engine.yearlyCost(quarter),engine.monthlyCost(quarter),engine.yearlyCost(pair),engine.yearlyCost(two)],[-12000,-1000,-26000,-2400]);
});
test('a payment is paid by a transaction or by saying so, and is never spending on its own',()=>{
  const bill=make('recurring',{title:'Power',date:'2027-01-10',amount:-40,recurrence:'monthly',data:{type:'Bill'}}),near=spent(41.2,'Housing',{title:'POWER CO 1234',date:'2027-01-11'}),far=spent(90,'Housing',{date:'2027-01-11'});
  let records=[bill,near,far];const [item]=engine.upcomingBills(records,'2027-01-12',5);
  assert.deepEqual([item.date,item.recorded,item.overdue],['2027-01-10',false,true]);assert.equal(engine.monthSummary(records,'2027-01','EUR').expenses,13120);
  assert.deepEqual(engine.billMatches(item,records).map(entry=>entry.id),[near.id]);
  records=[bill,{...near,data:{bill:bill.id}},far];assert.equal(engine.upcomingBills(records,'2027-01-12',5)[0].recorded,true);assert.equal(engine.monthSummary(records,'2027-01','EUR').expenses,13120,'joining them adds nothing');assert.equal(engine.billMatches(item,records).length,0);
  assert.equal(engine.upcomingBills([{...bill,data:{settled:[{when:'2027-01-10'}]}}],'2027-01-12',5)[0].recorded,true);
});
test('money in a jar is still the same money, and a debt is only estimated from numbers that were given',()=>{
  const account=make('account',{amount:900}),jar=make('saving',{amount:0,target:1000,data:{until:'2027-07-04'}}),records=[account,jar,make('contribution',{amount:300,data:{jar:jar.id}})];
  assert.equal(engine.netWorth(records,'EUR').total,90000);assert.equal(engine.monthSummary(records,'2027-01','EUR').saved,30000);assert.equal(engine.monthSummary(records,'2027-01','EUR').expenses,0);
  const pace=engine.jarPace(jar,records,'2027-01-04');assert.equal(pace.left,70000);assert.ok(pace.monthly>11600&&pace.monthly<11900);assert.equal(engine.jarPace({...jar,data:{}},records,'2027-01-04').monthly,null);
  assert.deepEqual(engine.payoff(100000,10000,0),{months:10,interest:0});assert.equal(engine.payoff(100000,1000,12),null);assert.deepEqual(engine.payoff(10000,5100,12),{months:2,interest:150});
});
test('bank files, text statements and receipts are read, and what is unsure is said',()=>{
  const ofx=statements.fromOfx('<OFX><CURDEF>EUR<BANKTRANLIST><STMTTRN><TRNTYPE>DEBIT<DTPOSTED>20270103120000<TRNAMT>-12.50<NAME>CAFE &amp; CO</STMTTRN><STMTTRN><DTPOSTED>20270104<TRNAMT>900.00<NAME>Salary</STMTTRN></BANKTRANLIST></OFX>');
  assert.deepEqual(ofx.records.map(row=>[row.date,row.title,row.amount,row.currency]),[['2027-01-03','CAFE & CO',-12.5,'EUR'],['2027-01-04','Salary',900,'EUR']]);
  assert.deepEqual(statements.fromQif("!Type:Bank\nD25/01/2027\nT-8.20\nPBakery\nLFood\n^\n").records.map(row=>[row.date,row.title,row.amount,row.category]),[['2027-01-25','Bakery',-8.2,'Food']]);
  const text=statements.fromStatementText('Date Description Amount Balance\n28/01/2027 Opening 1.000,00 1.000,00\n29/01/2027 Market hall 20,00 980,00\n30/01/2027 Refund shop 5,00 985,00\n31/01/2027 Kiosk -3,10 981,90\nPage 1 of 1',{year:2027}).records;
  assert.deepEqual(text.slice(1).map(row=>[row.date,row.amount,Boolean(row.doubt)]),[['2027-01-29',-20,false],['2027-01-30',5,false],['2027-01-31',-3.1,false]]);assert.ok(text[0].doubt);
  const receipt=statements.fromReceipt('PADARIA DO BAIRRO\nNIF 123\n2027-01-02\nBread 2,10\nSubtotal 4,30\nTOTAL EUR 4,30\nCash 5,00','2027-01-05');assert.deepEqual([receipt.title,receipt.date,receipt.amount],['PADARIA DO BAIRRO','2027-01-02',-4.3]);
  assert.match(statements.fromReceipt('Shop\nBread','2027-01-05').doubt,/the total or the date/);
});
test('a line that is already written down is found, and the same coffee twice is two coffees',()=>{
  const kept=[spent(4.5,'Coffee',{title:'Cafe Sol 0102',date:'2027-01-02'})],rows=[{kind:'transaction',title:'CAFE SOL 0104',date:'2027-01-04',amount:-4.5},{kind:'transaction',title:'Cafe Sol',date:'2027-01-03',amount:-4.5},{kind:'transaction',title:'Cinema',date:'2027-01-02',amount:-9}];
  const found=statements.alreadyHere(rows,kept);assert.equal(found.size,1);assert.equal(statements.usualCategories(kept).get(statements.plainName('CAFE SOL 99')),'Coffee');
});
test('the server files many lines at once, renames a category everywhere, and keeps one account out of another',async t=>{
  const {start}=await import('./helpers.mjs'),{request,json,register,all}=await start(t),me=await register('Filer'),other=await register('Other');
  const add=(who,body)=>json('records',{method:'POST',cookie:who,body,expected:201}),line=(title,category='',data={})=>({kind:'transaction',title,date:'2027-01-02',amount:-5,category,data});
  const a=await add(me,line('One','Food')),b=await add(me,line('Two','',{splits:[{category:'food',amount:2}]})),theirs=await add(other,line('Theirs','Food'));
  await add(me,{kind:'budgetLimit',title:'Food',category:'Food',date:'2027-01-01',amount:100});await add(me,{kind:'budgetLimit',title:'Food',category:'Food',date:'2027-01-01',amount:100,data:{plan:'Savings'}});
  await request('records',{method:'POST',cookie:me,body:{kind:'budgetLimit',title:'Food',category:'Food',date:'2027-01-09',amount:100},expected:409});
  assert.equal((await json('money/file',{method:'POST',cookie:me,body:{from:'Food',to:'Groceries'}})).changed,4);
  const mine=(await all(me)),find=id=>mine.find(entry=>entry.id===id);assert.equal(find(a.id).category,'Groceries');assert.equal(find(b.id).data.splits[0].category,'Groceries');
  assert.equal((await json('money/file',{method:'POST',cookie:me,body:{ids:[a.id,b.id,theirs.id],to:'Fun'}})).changed,2);
  assert.equal((await all(other)).find(entry=>entry.id===theirs.id).category,'Food');
  await request('money/file',{method:'POST',body:{from:'x',to:'y'},expected:401});
  const saved=await json('profile',{method:'PUT',cookie:me,body:{money:{categories:[{name:'Groceries',icon:'groceries',color:'#a9bf95'}],begun:true}}});assert.equal(saved.money.categories[0].name,'Groceries');assert.equal(saved.money.calendar,true);
});
