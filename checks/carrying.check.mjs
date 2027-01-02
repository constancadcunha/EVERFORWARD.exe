// What comes in, what goes out, and what holds records together.
import test,{ describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { printed,safari,shift,today,visit } from './browser.mjs';
import { picture,text,tone } from './files.mjs';

const year=today().slice(0,4);
const paper=lines=>'<html><body style="font:16px Georgia">'+lines.map(line=>'<p>'+line+'</p>').join('')+'</body></html>';
describe('carrying',{concurrency:3},()=>{
  const importer=async({page,dialog,reload},place='home')=>{
    await reload(place);const main=page.locator('.toolbar').getByRole('button',{name:'Import',exact:true});
    const open=async()=>{for(let i=0;i<3&&await dialog.count();i++){await page.keyboard.press('Escape');await page.waitForTimeout(80);}await main.click();await dialog.getByText('Bring something in').waitFor();};
    const choose=async file=>{await open();await dialog.getByLabel('Choose a file to read').setInputFiles(file);};
    const paste=async(words,format)=>{await open();await dialog.getByLabel('Or paste text').fill(words);await dialog.getByRole('button',{name:'Continue with this text'}).click();await dialog.getByLabel('Text format').selectOption(format);};
    const preview=()=>dialog.getByRole('button',{name:'Preview'}).click();
    const keep=async()=>{await dialog.getByRole('button',{name:/^Save \d+ record/}).click();await dialog.getByText('Everything is in.').waitFor();};
    return {open,choose,paste,preview,keep};
  };
  test('pasted text becomes the right kind of record, shown first and saved after a yes',async t=>{
    const {person}=await visit(t);const desk=await person();const {add,records,dialog}=desk;const trip=await add('trip','Porto',{date:shift(20)});
    const {paste,preview,keep}=await importer(desk);
    for(const [format,words,kinds,check] of [
      ['tasks','- [ ] Buy primer\n- [x] Measure the hall',{task:2},rows=>rows.find(row=>row.title==='Measure the hall').done===true],
      ['plan','# Move to the coast\n## Find a town\n- Visit three places\n## Save a deposit\n- Open an account',{},rows=>rows.some(row=>row.kind==='goal')&&rows.some(row=>row.kind==='milestone')],
      ['journal',`${year}-01-04\nSnow all day.\n\n${year}-01-05\nIt melted.`,{journal:2},rows=>rows.some(row=>row.date===year+'-01-05'&&/melted/.test(row.notes))],
      ['note','One long thought\nthat stays whole.',{journal:1},()=>true],
      ['recipe','Lentil soup\nServes 4\nIngredients\n200 g lentils\n1 onion\nMethod\nChop the onion.\nSimmer for 30 minutes.',{recipe:1},rows=>/lentil/i.test(JSON.stringify(rows[0].data))],
      ['meals','Monday\nBreakfast: Porridge\nDinner: Soup\nTuesday\nLunch: Salad',{meal:3},rows=>new Set(rows.map(row=>row.date)).size===2],
      ['workout','Leg day\nSquats 3x8\nLunges 3x10',{},rows=>rows.length===1&&rows[0].kind==='workoutPlan'&&rows[0].title==='Leg day'&&rows[0].data.days.length===2],
      ['flashcards','le pain – bread\nle vin – wine',{flashcard:2},()=>true],
      ['course','Botany\nUnit 1: Mosses\nUnit 2: Ferns',{course:1},rows=>rows[0].data.modules?.length===2||JSON.stringify(rows[0].data).includes('Ferns')],
      ['project','Repaint the hall\n- Buy brushes\n- Tape the edges',{project:1,task:2},rows=>{const project=rows.find(row=>row.kind==='project');return rows.filter(row=>row.kind==='task').every(row=>row.project===project.id);}],
      ['ideas','A map of smells\nA tiny newspaper',{idea:2},()=>true],
      ['books','Middlemarch by George Eliot\nEmma – Jane Austen',{book:2},rows=>rows.some(row=>row.creator==='George Eliot')&&rows.every(row=>row.state==='To read')],
      ['movies','Paterson\nAftersun',{movie:2},rows=>rows.every(row=>row.state==='Watchlist')],
      ['grocery','Lemons\nRice',{grocery:2},()=>true],
      ['links','An essay: https://example.com/essay',{bookmark:1},rows=>rows[0].url==='https://example.com/essay'],
      ['itinerary',`Day 1 - ${shift(20)}\n09:30 Tile museum\n13:00 Lunch by the river`,{},rows=>rows.length>=2&&rows.every(row=>row.trip===trip.id)],
    ]){
      const before=new Set((await records()).map(row=>row.id));await paste(words,format);
      if(format==='itinerary'){await preview();await dialog.getByText('Choose the trip this itinerary belongs to.').waitFor();await dialog.getByRole('combobox',{name:/^Trip/}).selectOption(trip.id);}
      await preview();await dialog.locator('.preview-rows li').first().waitFor().catch(async()=>{throw new Error(format+' gave no rows: '+await dialog.innerText());});
      assert.equal((await records()).length,before.size,format+': nothing is saved while it is a preview');await keep();
      const made=(await records()).filter(row=>!before.has(row.id));for(const [kind,count] of Object.entries(kinds))assert.equal(made.filter(row=>row.kind===kind).length,count,format+' '+kind);
      assert.ok(check(made),format+' '+JSON.stringify(made).slice(0,900));
    }
  });
  test('tables, statements, reading and film histories, calendars, bookmarks and PDFs are read from files',async t=>{
    const {person}=await visit(t);const desk=await person('Bringer',{currency:'EUR'});const {page,dialog,records,add,api,context}=desk;const account=await add('account','Everyday',{amount:0,currency:'EUR'});
    const {choose,preview,keep}=await importer(desk),check=()=>dialog.getByRole('button',{name:'Check the lines'}).click();
    await choose(text('list.csv','title,date,notes\nReview portfolio,2026-11-03,Bring samples\n,2026-11-04,no title\n','text/csv'));await dialog.getByRole('combobox',{name:/^Save each row as/}).selectOption('task');await preview();await dialog.getByText(/Rows 3 were left out/).waitFor();
    await dialog.getByLabel('Title for row 1').fill('Review my portfolio');await keep();assert.deepEqual((await records('task')).map(row=>[row.title,row.date,row.notes]),[['Review my portfolio','2026-11-03','Bring samples']]);
    // Undo takes back exactly one import.
    await dialog.getByRole('button',{name:'Import history'}).click();await dialog.locator('details.revision summary').first().click();await dialog.getByRole('button',{name:'Undo this import'}).click();await dialog.getByRole('button',{name:/^Confirm undo/}).click();await dialog.getByText(/undone/).waitFor();assert.equal((await records('task')).length,0);
    await choose(text('statement.csv','Date;Description;Debit;Credit\n25/11/2026;Coffee;3,50;\n26/11/2026;Salary;;1.500,00\n','text/csv'));await dialog.getByRole('combobox',{name:/^Account/}).selectOption(account.id);await check();await dialog.getByRole('button',{name:'Save 2 transactions'}).click();await dialog.getByText('2 transactions added').waitFor();
    assert.deepEqual((await records('transaction')).map(row=>[row.title,row.amount,row.date]).sort(),[['Coffee',-3.5,'2026-11-25'],['Salary',1500,'2026-11-26']]);
    await choose(text('statement.csv','Date;Description;Debit;Credit\n25/11/2026;Coffee;3,50;\n26/11/2026;Salary;;1.500,00\n','text/csv'));await dialog.getByRole('combobox',{name:/^Account/}).selectOption(account.id);await check();await dialog.getByText(/2 lines are probably in your ledger already/).waitFor();for(const box of await dialog.getByRole('checkbox',{name:/^Bring in/}).all())assert.equal(await box.isChecked(),false);assert.equal((await records('transaction')).length,2,'the same file twice adds nothing');
    await choose(text('repeats.csv','Date;Description;Debit;Credit\n27/11/2026;Tram;2,00;\n27/11/2026;Tram;2,00;\n','text/csv'));await check();await dialog.getByText(/The same as another line in this file/).waitFor();await dialog.getByRole('button',{name:'Save 2 transactions'}).click();await dialog.getByText('2 transactions added').waitFor();assert.equal((await records('transaction')).length,4,'two real purchases can both be kept');
    await choose(text('goodreads_library_export.csv','Book Id,Title,Author,My Rating,Date Read,Exclusive Shelf,Number of Pages,Bookshelves\n1,Middlemarch,George Eliot,5,2026/03/02,read,880,classics\n2,Emma,Jane Austen,0,,to-read,474,\n','text/csv'));await preview();await keep();const books=await records('book');assert.equal(books.find(row=>row.title==='Middlemarch').rating,5);assert.equal(books.find(row=>row.title==='Emma').state,'To read');
    await choose(text('diary.csv','Date,Name,Year,Letterboxd URI,Rating,Rewatch,Tags,Watched Date\n2026-02-01,Paterson,2016,https://boxd.it/x,4.5,,,2026-01-31\n','text/csv'));await preview();await keep();const [film]=await records('movie');assert.equal(film.rating,4.5);assert.equal(film.done,true);
    await choose(text('week.ics','BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nUID:1\r\nDTSTART:20261203T090000Z\r\nDTEND:20261203T100000Z\r\nSUMMARY:Dentist\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n','text/calendar'));await keep();const event=(await records('event'))[0];assert.equal(event.time,'09:00');assert.equal(event.duration,60);
    await choose(text('bookmarks.html','<!DOCTYPE NETSCAPE-Bookmark-file-1><DL><p><DT><H3>Reading</H3><DL><p><DT><A HREF="https://example.com/a">An essay</A></DL></DL>','text/html'));await keep();assert.equal((await records('bookmark'))[0].url,'https://example.com/a');
    const pdf=await printed(paper(['- Call the framer','- Post the parcel']));
    await choose({name:'tasks.pdf',mimeType:'application/pdf',buffer:pdf});await dialog.getByLabel('Text format').selectOption('tasks');await preview();await keep();assert.deepEqual((await records('task')).map(row=>row.title).sort(),['Call the framer','Post the parcel']);
    await choose(text('odd.bin','\u0000\u0001'));await dialog.getByRole('alert').first().waitFor();
    const spoken=await dialog.getByRole('alert').first().innerText();assert.doesNotMatch(spoken,/undefined|TypeError|JSON/);
    assert.ok((await api('import-history')).length>=6);
  });
  test('a full backup and a JSON export hold everything, and another account can restore it with files and links',async t=>{
    const {person}=await visit(t);const first=await person('Keeper');const {page,dialog,add,reload,records}=first;
    const book=await add('book','Middlemarch',{creator:'George Eliot'});await add('journal','A page',{date:today(),notes:'Kept',links:[book.id]});
    const {open}=await importer(first);await open();await dialog.locator('label.file-picker input').setInputFiles([picture('lamp.png'),text('letter.txt','Dear you')]);await dialog.getByText('Everything is in.').waitFor();assert.deepEqual((await records()).map(row=>row.kind).sort(),['attachment','book','journal','memory']);
    await reload('home');await page.locator('.sidebar').getByRole('button',{name:'Settings'}).click();await dialog.locator('.tabs').getByRole('button',{name:'Privacy and data'}).click();
    const save=async name=>{const [file]=await Promise.all([page.waitForEvent('download'),dialog.getByRole('link',{name}).click()]);return {name:file.suggestedFilename(),bytes:await readFile(await file.path())};};
    const whole=await save('Full backup');const json=JSON.parse((await save('JSON export')).bytes);assert.equal(json.records.length,4);
    const second=await person('Other');await second.reload('home');
    assert.equal(await second.page.evaluate(async id=>(await fetch('/api/assets/'+id)).status,(await records('memory'))[0].assets[0]),404,'someone else’s photo cannot be opened');
    assert.equal((await second.records()).length,0,'accounts never see each other');
    await second.page.locator('.sidebar').getByRole('button',{name:'Settings'}).click();await second.dialog.locator('.tabs').getByRole('button',{name:'Privacy and data'}).click();await second.dialog.getByRole('button',{name:'Restore a backup'}).click();await second.dialog.locator('input[type=file]').setInputFiles({name:whole.name,mimeType:'application/octet-stream',buffer:whole.bytes});await second.dialog.locator('button.primary').click();await second.page.getByText(/4 restored/).waitFor();
    const rows=await second.records();assert.equal(rows.length,4);assert.equal(rows.find(row=>row.kind==='journal').links[0],rows.find(row=>row.kind==='book').id);
    assert.equal(await second.page.evaluate(async id=>(await fetch('/api/assets/'+id)).status,rows.find(row=>row.kind==='memory').assets[0]),200);
  });
  test('records connect to one another, carry photos, sound, video and files, and can be found by any of their words',async t=>{
    const {person}=await visit(t);const {page,dialog,add,records,reload,main,sees}=await person();
    await add('trip','Porto in the rain',{date:shift(-40),data:{country:'Portugal'}});await add('book','Middlemarch',{creator:'George Eliot'});await add('idea','A map of smells',{tags:['senses'],notes:'Start with the bakery'});
    await reload('journal/entries');await main.getByRole('button',{name:'New entry'}).click();const leaf=main.locator('.note-page');await leaf.locator('[contenteditable=true]').click();await page.keyboard.type('We read on the train');
    await leaf.getByRole('button',{name:'Page details'}).click();const extras=dialog.locator('details',{has:page.getByText(/^Files, tags and connections/)}).last();if(!await extras.evaluate(element=>element.open))await extras.locator('summary').first().click();
    for(const name of ['Porto in the rain','Middlemarch']){await extras.getByLabel(/^Connect to another record/).fill(name.slice(0,6));await extras.locator('.connection-results button').first().click();}
    await extras.locator('input[type=file]').first().setInputFiles([picture('window.png'),{name:'rain.wav',mimeType:'audio/wav',buffer:tone(1)},text('ticket.txt','Seat 21')]);await extras.locator('figure').nth(2).waitFor();
    // The WebKit used here has no pretend microphone.
    if(!safari){await extras.getByRole('button',{name:/voice|record/i}).first().click();await page.waitForTimeout(1300);await extras.getByRole('button',{name:/stop/i}).click();await extras.locator('figure').nth(3).waitFor();}
    assert.ok(await extras.locator('audio').count()>=1);await dialog.getByRole('button',{name:'Done'}).click();await leaf.getByText(/^Saved \d/).waitFor();await page.waitForTimeout(2300);
    const [entry]=await records('journal');assert.equal(entry.links.length,2);assert.equal(entry.assets.length,safari?3:4);
    const audio=await page.evaluate(async ids=>Promise.all(ids.map(async id=>(await fetch('/api/assets/'+id+'?view=1',{method:'HEAD'})).headers.get('content-type'))),entry.assets);assert.ok(audio.some(type=>/^audio\//.test(type)),audio.join());assert.ok(audio.some(type=>/^image\//.test(type)));
    // Any word finds it: a tag, a note, a country, an author.
    for(const [word,title] of [['senses','A map of smells'],['bakery','A map of smells'],['portugal','Porto in the rain'],['eliot','Middlemarch'],['train','We read']]){await page.keyboard.press('ControlOrMeta+k');await dialog.getByLabel('Search your workspace').fill(word);await dialog.locator('.record-list .search-result').first().waitFor();assert.ok((await dialog.locator('.record-list').first().innerText()).includes(title)||word==='train',word);await page.keyboard.press('Escape');}
    await page.keyboard.press('ControlOrMeta+k');await dialog.getByText('Filter',{exact:true}).click();await dialog.getByRole('combobox',{name:/^Type/}).selectOption('trip');await dialog.getByText('Porto in the rain').first().waitFor();assert.equal(await dialog.locator('.record-list .search-result').count(),1);await dialog.locator('.search-result').first().click();await dialog.getByText('edit_record.txt').waitFor();
  });
  test('sharing makes a page without notes, and stopping it closes the door; locking hides the desk',async t=>{
    const {app,person}=await visit(t);const {page,dialog,add,reload,context,main}=await person();
    await add('recipe','Lentil soup',{notes:'My secret thoughts',rating:4,data:{servings:2}});await reload('home');
    await page.keyboard.press('ControlOrMeta+k');await dialog.getByLabel('Search your workspace').fill('Lentil');await dialog.locator('.search-result').first().click();await dialog.getByRole('button',{name:/^Share/}).first().click();await dialog.getByRole('button',{name:'Create the link'}).click();
    const address=await dialog.getByLabel('Shared link').inputValue();const outsider=await context.browser().newContext();const seen=await outsider.newPage();await seen.goto(address);const words=await seen.locator('body').innerText();assert.match(words,/Lentil soup/);assert.doesNotMatch(words,/secret|Tester/);
    await page.keyboard.press('Escape');await page.locator('.sidebar').getByRole('button',{name:'Settings'}).click();await dialog.locator('.tabs').getByRole('button',{name:'Privacy and data'}).click();await dialog.getByRole('button',{name:/Stop sharing|Stop/}).first().click();await page.waitForTimeout(400);assert.ok((await seen.goto(address)).status()>=400||!/Lentil/.test(await seen.locator('body').innerText()));await outsider.close();
    await dialog.getByRole('button',{name:'Lock now'}).click();await page.getByLabel(/password/i).first().waitFor();assert.equal(await page.locator('.folders,.window:not(form)').count(),0,'nothing is behind the lock');
    await page.getByLabel(/password/i).first().fill('test-account-passphrase');await page.keyboard.press('Enter');await page.locator('.folders').waitFor();await main.waitFor();assert.ok(app);
  });
  test('ten years of records stay quick to open, search and add up',async t=>{
    const {person}=await visit(t);const {page,api,reload,go,main,dialog,add}=await person('Archivist',{desktopWidgets:['today','plan','calendar','habits','journal','countdown']});
    const rows=[];for(let i=0;i<9000;i++){const date=shift(-Math.floor(i/2.5));rows.push([{kind:'task',title:'Task '+i,date,done:i>40,state:i>40?'done':'planned'},{kind:'journal',title:'Page '+i,date,notes:'Words about day '+i+' '.repeat(3)+'and the weather, the walk and what we ate'},{kind:'transaction',title:'Shop '+i,date,amount:-(i%90)-1,currency:'EUR',category:'Food'},{kind:'water',title:'Water',date,amount:1+i%8},{kind:'checkin',title:'Mood check-in',date,rating:1+i%5,energy:1+i%5},{kind:'book',title:'Book '+i,date,done:true,state:'Read',creator:'Author '+i%200}][i%6]);}
    for(let i=0;i<rows.length;i+=1500)await api('import','POST',rows.slice(i,i+1500));await add('task','The one to find',{date:today()});
    await reload('home');const timing={};const measure=async(name,action)=>{const start=Date.now();await action();timing[name]=Date.now()-start;};
    await measure('reload',()=>page.reload().then(()=>main.locator('.widget').first().waitFor()));
    for(const [place,sign] of [['planner/calendar','.window'],['journal/entries','.journal-entry'],['library/books','h3,strong'],['budget','.window'],['stats','.almanac'],['identity/insights','.window']])await measure(place,async()=>{await page.evaluate(path=>{location.hash=path;},place);await main.locator(sign).filter({visible:true}).first().waitFor().catch(async()=>{throw new Error(place+' stayed empty: '+(await main.innerText()).slice(0,300));});await page.evaluate(()=>new Promise(done=>requestAnimationFrame(()=>setTimeout(done))));});
    await page.keyboard.press('ControlOrMeta+k');await measure('search',async()=>{await dialog.getByLabel('Search your workspace').fill('one to find');await dialog.getByText('The one to find').first().waitFor();});await page.keyboard.press('Escape');
    t.diagnostic(JSON.stringify(timing));for(const [name,time] of Object.entries(timing))assert.ok(time<(name==='reload'?6000:3000),name+' took '+time+' ms');await go('home');
  });
});
