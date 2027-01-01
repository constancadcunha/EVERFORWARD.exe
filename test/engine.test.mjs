import test from 'node:test';
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { strToU8,zipSync } from 'fflate';
import * as engine from '../src/engine.js';
import { thoughtsIn } from '../src/capture.js';
import * as documents from '../src/documents.js';
import { addDays,addMonths,nextRepeat,repeatsOn } from '../src/dates.js';
import { calendarText } from '../src/calendar-export.js';
import { expandCalendar,parseCalendar } from '../src/calendar-import.js';

const make=(kind,fields={})=>({id:randomUUID(),kind,title:kind,date:'',time:'',amount:0,done:false,notes:'',category:'',created:'2027-01-01T08:00:00.000Z',data:{},...fields});

test('dates handle month ends, leap days and repeats',()=>{
  assert.equal(addMonths('2027-01-31',1),'2027-02-28');
  assert.equal(addMonths('2028-01-31',1),'2028-02-29');
  const rent={date:'2027-01-31',recurrence:'monthly'};
  assert.ok(repeatsOn(rent,'2027-02-28'));
  assert.equal(nextRepeat(rent,'2027-02-28'),'2027-03-31');
  assert.equal(nextRepeat({...rent,recurrenceEnd:'2027-03-01'},'2027-02-28'),null);
  assert.equal(engine.yearlyDate('2000-02-29','2027-01-05'),'2027-02-28');
  assert.equal(engine.yearlyDate('2000-02-29','2028-01-05'),'2028-02-29');
});

test('money keeps transfers and refunds out of income, and rolls budgets over',()=>{
  const current=make('account',{amount:1000,currency:'EUR'}),savings=make('account',{amount:200,currency:'EUR'});
  const jar=make('saving',{amount:50,target:500,currency:'EUR'}),debt=make('debt',{amount:300,currency:'EUR'});
  const rent=make('recurring',{amount:-600,date:'2026-12-31',recurrence:'monthly',currency:'EUR'});
  const records=[current,savings,jar,debt,rent,
    make('transaction',{date:'2027-01-02',amount:2000,currency:'EUR',data:{account:current.id}}),
    make('transaction',{date:'2027-01-03',amount:-.1,currency:'EUR',category:'Food',data:{account:current.id}}),
    make('transaction',{date:'2027-01-03',amount:-.2,currency:'EUR',category:'food',data:{account:current.id}}),
    make('transaction',{date:'2027-01-04',amount:-80,currency:'EUR',category:'Clothes'}),
    make('transaction',{date:'2027-01-09',amount:30,currency:'EUR',category:'Clothes',data:{refund:true}}),
    make('transaction',{date:'2027-01-30',amount:-600,currency:'EUR',category:'Rent',data:{bill:rent.id,cost:'Fixed'}}),
    make('transaction',{date:'2027-01-05',amount:-999,currency:'USD',category:'Food'}),
    make('transfer',{date:'2027-01-06',amount:300,currency:'EUR',data:{from:current.id,to:savings.id}}),
    make('contribution',{date:'2027-01-06',amount:25.5,data:{jar:jar.id}}),
    make('debtPayment',{date:'2027-01-07',amount:110,data:{debt:debt.id,interest:10,account:current.id}}),
  ];
  const month=engine.monthSummary(records,'2027-01','EUR');
  assert.equal(month.income,200000);
  assert.equal(month.expenses,30+5000+60000);
  assert.equal(month.refunds,3000);
  assert.equal(month.fixed,60000);
  assert.equal(month.moved,30000);
  assert.deepEqual(month.categories.map(row=>[row.name,row.cents]),[['Rent',60000],['Clothes',5000],['Food',30]]);
  assert.equal(engine.accountBalance(current,records),100000+200000-30-30000-11000);
  assert.equal(engine.accountBalance(savings,records),50000);
  assert.equal(engine.jarTotal(jar,records),7550);
  assert.equal(engine.debtRemaining(debt,records),20000);
  assert.equal(engine.netWorth(records,'EUR').total,engine.accountBalance(current,records)+50000-20000);
  assert.equal(engine.netWorth([],'EUR'),null);
  const january=make('budgetLimit',{date:'2027-01-01',amount:100,currency:'EUR',category:'Clothes',data:{rollover:true}});
  const february=make('budgetLimit',{date:'2027-02-01',amount:100,currency:'EUR',category:'clothes'});
  assert.deepEqual(engine.limitState(february,[...records,january,february]),{spent:0,carried:5000,available:15000,remaining:15000});
  const bills=engine.upcomingBills(records,'2027-01-29',35);
  assert.deepEqual(bills.map(item=>[item.date,item.recorded]),[['2027-01-31',true],['2027-02-28',false]]);
});

test('habits ignore rest days and never invent missed days before they began',()=>{
  const habit=make('habit',{created:'2027-01-08T10:00:00.000Z',data:{measure:'Quantity',target:10}});
  const log=(date,amount,status)=>make('habitLog',{parent:habit.id,date,amount,data:{status}});
  const records=[habit,log('2027-01-08',10),log('2027-01-09',4),log('2027-01-10',0,'Rest day')];
  const summary=engine.habitSummary(habit,records,'2027-01-11');
  assert.deepEqual([summary.done,summary.planned,summary.rest,summary.rate],[1,2,1,.5]);
  assert.equal(engine.habitSummary(make('habit',{created:'2027-01-11T10:00:00.000Z'}),[],'2027-01-11').rate,null);
});

test('planning ranks unblocked work, respects commitments and explains itself',()=>{
  const goal=make('goal',{title:'Work in design',goalPeriod:'five-year'}),annual=make('goal',{title:'Portfolio',parent:goal.id,nextAction:'Sketch a case study'});
  const blocker=make('task',{title:'Interview users',estimate:60}),blocked=make('task',{title:'Write findings',parent:annual.id,priority:true,dependencies:[blocker.id]});
  const due=make('task',{title:'Submit form',data:{due:'2027-01-04'},estimate:15}),linked=make('task',{title:'Outline page',parent:annual.id,estimate:45});
  const meeting=make('event',{title:'Class',date:'2027-01-04',time:'10:00',duration:120});
  const records=[goal,annual,blocker,blocked,due,linked,meeting];
  const ranked=engine.rankTasks(records,'2027-01-04');
  assert.equal(ranked[0].task.id,due.id);
  assert.ok(!ranked.some(item=>item.task.id===blocked.id));
  assert.ok(ranked.find(item=>item.task.id===linked.id).reasons.some(reason=>reason.includes('Work in design')));
  const plan=engine.planDay(records,'2027-01-04',{from:'09:00',to:'14:00',mode:'deep',clock:'00:00'});
  for(const item of plan.proposals){
    const start=Number(item.start.slice(0,2))*60+Number(item.start.slice(3));
    assert.ok(start+item.minutes<=600||start>=720,item.task.title+' overlaps the class');
  }
  assert.equal(engine.planDay(records,'2027-01-04',{mode:'rest'}).proposals.length,0);
  assert.equal(engine.stepsTowardGoals(records,'2027-01-04')[0].task.id,linked.id);
  assert.equal(engine.stepsTowardGoals([goal,annual],'2027-01-04')[0].title,'Sketch a case study');
  assert.equal(engine.goalProgress(make('goal',{data:{metricTarget:10,metricNow:4,metric:'pages'}}),[]).done,4);
});

test('insights need enough records, permission and evidence',()=>{
  const checks=Array.from({length:10},(_,index)=>make('checkin',{date:addDays('2027-01-01',index),rating:3,energy:index%2?4:2,data:{activities:[index%2?'Outside':'Reading']}}));
  assert.deepEqual(engine.findInsights(checks,'2027-01-20',[]),[]);
  assert.deepEqual(engine.findInsights(checks.slice(0,5),'2027-01-20',['mood']),[]);
  const found=engine.findInsights(checks,'2027-01-20',['mood']);
  assert.ok(found.every(item=>item.type==='pattern'&&item.evidence.length===10&&item.caution));
  assert.ok(found.some(item=>item.title.includes('higher energy')&&item.title.includes('outside')));
  assert.equal(engine.permitted([make('journal'),make('task'),make('memory',{data:{private:true}})],['tasks','memories']).length,1);
});

test('challenges, reading goals, groceries, workouts and notices use real records',()=>{
  const book=make('book',{date:'2027-01-05',done:true}),session=make('readingSession',{date:'2027-01-05',data:{fromPage:10,toPage:42}});
  assert.equal(engine.challengeProgress(make('challenge',{date:'2027-01-01',data:{measure:'book',target:1}}),[book],'2027-01-09').complete,true);
  assert.equal(engine.mediaGoalProgress(make('mediaGoal',{target:100,data:{measure:'Pages',year:2027}}),[session]).value,32);
  const recipe=make('recipe',{data:{servings:2,ingredients:[{item:'Rice',quantity:200,unit:'g'},{item:'Salt'}]}});
  const meal=make('meal',{title:'Risotto',date:'2027-01-06',data:{recipe:recipe.id,servings:4}});
  const needs=engine.groceryNeeds([recipe,meal,make('pantry',{title:'rice',data:{quantity:150,unit:'g'}}),make('pantry',{title:'Salt'})],'2027-01-04','2027-01-10');
  assert.equal(needs.find(item=>item.title==='Rice').quantity,250);
  assert.equal(needs.find(item=>item.title==='Salt').covered,true);
  const best=engine.personalRecords([make('workout',{date:'2027-01-02',done:true,data:{exercises:[{exercise:'Squat',weight:40}]}}),make('workout',{date:'2027-01-05',done:true,data:{exercises:[{exercise:'squat',weight:45}]}}),make('workout',{date:'2027-01-06',data:{exercises:[{exercise:'Squat',weight:90}]}})]);
  assert.deepEqual(best[0].weight,{value:45,date:'2027-01-05'});
  const letter=make('letter',{data:{opens:'2027-01-05'}});
  assert.equal(engine.dueNotices([letter],'2027-01-04','10:00',{}).length,0);
  assert.equal(engine.dueNotices([letter],'2027-01-05','10:00',{}).length,1);
  assert.equal(engine.dueNotices([letter],'2027-01-05','10:00',{notices:{off:['letters']}}).length,0);
  assert.ok(engine.quietNow({notices:{quietStart:'22:00',quietEnd:'07:00'}},'2027-01-05','23:30'));
  assert.ok(!engine.quietNow({notices:{quietStart:'22:00',quietEnd:'07:00'}},'2027-01-05','12:00'));
  const card=make('flashcard');
  assert.equal(engine.reviewCard(card,2,'2027-01-01').due,'2027-01-02');
  assert.equal(engine.reviewCard({...card,data:{interval:6,ease:2.5}},2,'2027-01-01').interval,15);
  assert.equal(engine.reviewCard({...card,data:{interval:6,ease:2.5}},0,'2027-01-01').due,'2027-01-01');
  assert.deepEqual(engine.series([make('water',{date:'2027-01-02',amount:3})],engine.bucketsFor('2027-01-01','2027-01-03'),entry=>entry.amount),[null,3,null]);
});

test('documents become editable proposals without invented dates',()=>{
  const plan=documents.planFromText('# Work at a design company\n\n## 2027\n- Finish the course by 30 June 2027\n- Build two projects\n\n## 2028: Gain experience\nLook for a studio role.\n- Apply to five studios');
  assert.deepEqual(plan.map(row=>[row.kind,row.title,row.year,row.date||'']),[
    ['goal','Work at a design company',2027,''],['goal','2027 goals',2027,''],['milestone','Finish the course by 30 June 2027',undefined,'2027-06-30'],
    ['milestone','Build two projects',undefined,''],['goal','Gain experience',2028,''],['milestone','Apply to five studios',undefined,'']]);
  assert.equal(plan[4].notes,'Look for a studio role.');
  assert.equal(plan[5].refs.parent,plan[4].key);
  assert.deepEqual(['1.234,56','1,234.56','(20.00)','-3,5','€ 1 000','12,345'].map(documents.readAmount),[1234.56,1234.56,-20,-3.5,1000,12345]);
  assert.equal(documents.readDate('03/04/2027'),'2027-04-03');
  assert.equal(documents.readDate('31/02/2027'),'');
  assert.equal(documents.dateOrder(['01/13/2027']).order,'mdy');
  assert.equal(documents.recognize(['Data','Descrição','Débito','Crédito','Saldo']),'statement');
  const rows=[{Data:'02/01/2027',Descrição:'Supermercado',Débito:'12,50',Crédito:''},{Data:'03/01/2027',Descrição:'Ordenado',Débito:'',Crédito:'1.500,00'},{Data:'',Descrição:'Saldo final',Débito:'',Crédito:''}];
  const statement=documents.fromStatement(rows,documents.statementColumns(Object.keys(rows[0])));
  assert.deepEqual(statement.records.map(row=>[row.date,row.amount]),[['2027-01-02',-12.5],['2027-01-03',1500]]);
  assert.deepEqual(statement.skipped,[4]);
  assert.equal(statement.sure,false);
  const books=documents.fromGoodreads([{Title:'Emma',Author:'Jane Austen','My Rating':'5','Exclusive Shelf':'read','Date Read':'2026/12/03','Number of Pages':'474',ISBN13:'="9780141439587"',Bookshelves:'classics'}]);
  assert.deepEqual([books[0].date,books[0].state,books[0].data.isbn,books[0].tags[0]],['2026-12-03','Read','9780141439587','classics']);
  const films=documents.fromLetterboxd([{Name:'Aftersun',Year:'2022',Rating:'4.5','Watched Date':'2026-01-02','Letterboxd URI':'https://boxd.it/a'},{Name:'Aftersun',Year:'2022',Rating:'5','Watched Date':'2026-08-02','Letterboxd URI':'https://boxd.it/b'}],'diary.csv');
  assert.deepEqual([films.length,films[0].date,films[0].rating,films[0].data.rewatches[0].when],[1,'2026-01-02',5,'2026-08-02']);
  assert.deepEqual(documents.readIngredient('- 1 ½ cups of flour'),{item:'flour',quantity:1.5,unit:'cups'});
  const workout=documents.workoutFromText('Monday: Legs\n- Squat 3x8 @ 40 kg\n- Plank 5 min\nWednesday\n- Row 4 x 10');
  assert.deepEqual(workout[0].data.days.map(row=>[row.day,row.exercise,row.sets,row.weight,row.minutes]),[['Monday','Squat',3,40,undefined],['Monday','Plank',undefined,undefined,5],['Wednesday','Row',4,undefined,undefined]]);
  const meals=documents.mealsFromText('Monday\nLunch: Soup\nDinner: Pasta\nTuesday: Breakfast - Oats','2027-01-04',addDays);
  assert.deepEqual(meals.map(row=>[row.date,row.data.type,row.title]),[['2027-01-04','Lunch','Soup'],['2027-01-04','Dinner','Pasta'],['2027-01-05','Breakfast','Oats']]);
  const trip=documents.itineraryFromText('12 May 2027\n09:30 Flight to Rome\n- Visit the Pantheon\nPacking:\n- Passport');
  assert.deepEqual(trip.map(row=>[row.data.type,row.date,row.time,row.title]),[['Itinerary','2027-05-12','09:30','Flight to Rome'],['Itinerary','2027-05-12','','Visit the Pantheon'],['Packing','','','Passport']]);
});

test('Excel and Word files are read, including dates and headings',()=>{
  const book=zipSync({
    'xl/workbook.xml':strToU8('<workbook xmlns:r="r"><sheets><sheet name="Budget" sheetId="1" r:id="rId1"/></sheets></workbook>'),
    'xl/_rels/workbook.xml.rels':strToU8('<Relationships><Relationship Id="rId1" Target="worksheets/sheet1.xml"/></Relationships>'),
    'xl/sharedStrings.xml':strToU8('<sst><si><t>My budget</t></si><si><t>Date</t></si><si><t>What</t></si><si><t>Amount</t></si><si><r><t>Cof</t></r><r><t>fee &amp; cake</t></r></si></sst>'),
    'xl/styles.xml':strToU8('<styleSheet><cellXfs><xf numFmtId="0"/><xf numFmtId="14"/></cellXfs></styleSheet>'),
    'xl/worksheets/sheet1.xml':strToU8('<worksheet><sheetData><row r="1"><c r="A1" t="s"><v>0</v></c></row><row r="2"><c r="A2" t="s"><v>1</v></c><c r="B2" t="s"><v>2</v></c><c r="C2" t="s"><v>3</v></c></row><row r="3"><c r="A3" s="1"><v>46390</v></c><c r="B3" t="s"><v>4</v></c><c r="C3"><v>-3.25</v></c></row></sheetData></worksheet>'),
  });
  const [sheet]=documents.readWorkbook(book);
  assert.deepEqual(documents.tableFrom(sheet.rows),[{Date:'2027-01-03',What:'Coffee & cake',Amount:'-3.25'}]);
  const word=zipSync({'word/document.xml':strToU8('<w:document><w:body><w:p><w:pPr><w:pStyle w:val="Heading1"/></w:pPr><w:r><w:t>2027</w:t></w:r></w:p><w:p><w:pPr><w:numPr><w:ilvl w:val="1"/></w:numPr></w:pPr><w:r><w:t xml:space="preserve">Learn </w:t></w:r><w:r><w:t>Swift</w:t></w:r></w:p></w:body></w:document>')});
  assert.equal(documents.readWord(word),'# 2027\n  - Learn Swift');
  assert.throws(()=>documents.readWord(new Uint8Array([1,2,3])),/docx/);
});

test('calendar export can be read back and folds long lines',()=>{
  const event=make('event',{title:'Café, planning; '+'long '.repeat(30),date:'2027-01-05',time:'09:00',duration:45,recurrence:'weekly'});
  const text=calendarText([event],{timeZone:'Europe/Lisbon'});
  assert.ok(text.split('\r\n').every(line=>new TextEncoder().encode(line).length<=75));
  const [row]=parseCalendar(text,'Europe/Lisbon').records;
  assert.deepEqual([row.title,row.date,row.time,row.duration,row.recurrence],[event.title.trimEnd(),'2027-01-05','09:00',45,'weekly']);
});

test('subscribed calendars expand complex repeats, exceptions and time zones',()=>{
  const text=['BEGIN:VCALENDAR','VERSION:2.0',
    'BEGIN:VEVENT','UID:a','SUMMARY:Studio','DTSTART:20270105T090000Z','DTEND:20270105T100000Z','RRULE:FREQ=WEEKLY;COUNT=4;BYDAY=TU,FR','EXDATE:20270108T090000Z','END:VEVENT',
    'BEGIN:VEVENT','UID:b','SUMMARY:Holiday','DTSTART;VALUE=DATE:20270110','END:VEVENT','END:VCALENDAR'].join('\r\n');
  assert.deepEqual(expandCalendar(text,'2027-01-01','2027-01-31','Europe/Madrid').map(row=>[row.title,row.date,row.time,row.duration]),[
    ['Studio','2027-01-05','10:00',60],['Holiday','2027-01-10','',0],['Studio','2027-01-12','10:00',60],['Studio','2027-01-15','10:00',60]]);
});
test('a review compares two stretches and leaves unrecorded measures empty',async()=>{
  const {reviewFacts}=await import('../src/engine.js');
  const records=[{kind:'focus',date:'2026-03-03',amount:50},{kind:'sleep',date:'2026-03-03',amount:7},{kind:'sleep',date:'2026-03-04',amount:8},{kind:'sleep',date:'2026-03-04',amount:1,data:{nap:true}},{kind:'transaction',date:'2026-02-24',amount:-12.5,currency:'EUR'},{kind:'transaction',date:'2026-03-03',amount:-9,currency:'USD'},{kind:'task',date:'2026-03-03',done:false}];
  const facts=Object.fromEntries(reviewFacts(records,['2026-03-02','2026-03-08'],['2026-02-23','2026-03-01'],'EUR').map(([name,...rest])=>[name,rest.slice(0,2)]));
  assert.deepEqual(facts['Focus'],[50,null]);assert.deepEqual(facts['Sleep, average hours'],[7.5,null]);assert.deepEqual(facts['Spent'],[null,12.5]);assert.deepEqual(facts['Tasks finished'],[null,null]);
});

test('a chosen plan puts the priorities first, leaves pauses and says why something has no time',()=>{
  const day='2027-01-04',meeting=make('event',{title:'Class',date:day,time:'10:00',duration:60});
  const [small,main,long,fixed]=[make('task',{title:'Small',estimate:20,date:day}),make('task',{title:'Main',estimate:60}),make('task',{title:'Long',estimate:600}),make('task',{title:'Fixed',date:day,time:'15:00',estimate:30})];
  const records=[meeting,small,main,long,fixed],before=JSON.stringify(records);
  const plan=engine.planDay(records,day,{from:'09:00',to:'17:00',chosen:[small.id,main.id,long.id,fixed.id],first:[main.id]});
  assert.deepEqual(plan.proposals.map(item=>[item.task.title,item.start]),[['Main','09:00'],['Small','11:00']]);
  assert.match(plan.later.find(item=>item.task.id===long.id).why,/600 minutes in one piece/);
  assert.ok(!plan.proposals.some(item=>item.task.id===fixed.id),'what has a time keeps it');assert.ok(plan.breaks.length>0);
  assert.ok(plan.proposals.reduce((sum,item)=>sum+item.minutes,0)<plan.free*.8,'the day is never filled');
  assert.equal(engine.planDay(records,day,{mode:'rest',chosen:[small.id]}).proposals.length,0);assert.equal(JSON.stringify(records),before);
});
test('a page of loose thoughts becomes lines, and only a plain time becomes a reminder or an appointment',()=>{
  const found=thoughtsIn('- buy paper\n1. Buy paper\n\n   \n[ ] call the bank\n— \nremind me to ring Ana tomorrow at 10:00','2027-01-04');
  assert.deepEqual(found.map(item=>[item.kind,item.title.toLowerCase()]).slice(0,2),[['inbox','buy paper'],['inbox','call the bank']]);
  assert.equal(found.length,3);assert.deepEqual([found[2].kind,found[2].date,found[2].time],['reminder','2027-01-05','10:00']);assert.deepEqual(thoughtsIn('','2027-01-04'),[]);
  assert.deepEqual(thoughtsIn('call the framer tomorrow at 11:00\n11 lemons for tomorrow\nread chapter 10:15 notes','2027-01-04').map(item=>[item.kind,item.title,item.date,item.time]).slice(0,2),[['reminder','Call the framer','2027-01-05','11:00'],['inbox','11 lemons for tomorrow','','']]);
});
test('finishing a task in a project moves the goal it belongs to',()=>{
  const goal=make('goal'),project=make('project',{parent:goal.id}),empty=make('project',{parent:goal.id}),one=make('task',{project:project.id,done:true}),two=make('task',{project:project.id}),gone=make('task',{project:project.id,state:'archived'});
  const of=records=>{const {done,total}=engine.goalProgress(goal,records);return [done,total];};
  assert.deepEqual(of([goal,project,empty,one,two,gone]),[1,3]);assert.deepEqual(of([goal,project,one,two,{...one,parent:goal.id}]),[1,2],'a task linked both ways counts once');
  assert.deepEqual(of([goal,project,one,make('milestone',{parent:goal.id})]),[0,1],'milestones still decide when there are any');
});
test('a task reminds only when asked to, at the time chosen',()=>{
  const day='2027-01-04',at=(records,clock)=>engine.dueNotices(records,day,clock,{}).filter(notice=>notice.topic==='reminders').map(notice=>notice.detail);
  const timed=make('task',{date:day,time:'14:00',data:{remind:'30 minutes before'}}),loose=make('task',{date:day,data:{remind:'At its time'}}),quiet=make('task',{date:day,time:'08:00'});
  assert.deepEqual(at([timed,quiet],'13:29'),[]);assert.deepEqual(at([timed,quiet],'13:30'),['Planned for 14:00']);assert.deepEqual(at([loose],'08:00'),[]);assert.deepEqual(at([loose],'09:00'),['On today’s page']);
  assert.deepEqual(at([{...timed,done:true}],'15:00'),[]);assert.deepEqual(at([{...timed,date:'2027-01-03'}],'15:00'),[]);
  const weekly={...timed,date:'2026-12-28',recurrence:'weekly'};assert.equal(at([weekly],'14:00').length,1);assert.deepEqual(at([weekly,make('taskLog',{parent:weekly.id,date:day})],'14:00'),[]);
});
test('periods are counted from the days written down, and the guess stays a range',()=>{
  const note=(date,phase)=>make('cycleLog',{date,data:{phase}}),today='2027-03-10';
  assert.equal(engine.cycleFacts([],today).latest,undefined);assert.equal(engine.cycleFacts([],today).next,null);
  const one=engine.cycleFacts([note('2027-03-09','Period started')],today);assert.deepEqual([one.day,one.inPeriod,one.next],[2,true,null],'one start is no pattern');
  const logs=[note('2026-12-15','Period started'),note('2026-12-19','Period ended'),note('2027-01-12','Period'),note('2027-01-13','Period'),note('2027-01-15','Period ended'),note('2027-01-28','Spotting'),note('2027-02-11','Period started'),note('2027-02-15','Period ended')];
  const facts=engine.cycleFacts(logs,today);
  assert.deepEqual(facts.periods.map(period=>period.start),['2026-12-15','2027-01-12','2027-02-11'],'a period begins at its first marked day, and spotting isn’t one');
  assert.deepEqual([facts.lengths,facts.usual,facts.bleeding,facts.inPeriod,facts.day],[[28,30],29,5,false,28]);assert.deepEqual(facts.next,{on:'2027-03-12',from:'2027-03-09',to:'2027-03-15'});
  const missed=engine.cycleFacts([note('2026-08-01','Period started'),...logs],today);assert.equal(missed.lengths[0],136);assert.equal(missed.usual,29,'a forgotten month changes nothing');
  assert.equal(engine.cycleFacts([...logs,note('2027-04-01','Period started')],today).periods.length,3,'later days are ignored');
  assert.equal(engine.cycleFacts([note('2027-01-01','Period started'),note('2027-01-03','Period'),note('2027-01-04','Period started')],today).periods.length,1);
  assert.equal(engine.permitted([logs[0]],Object.keys(engine.topics)).length,0,'the companion and the patterns can never read it');
});
