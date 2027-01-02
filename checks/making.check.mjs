// Pages, photo strips, the companion's room and custom trackers: made by hand, then looked at again.
import test,{ describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { safari,shift,today,visit } from './browser.mjs';
import { picture,text } from './files.mjs';

const saved=async(page,action)=>{const [file]=await Promise.all([page.waitForEvent('download',{timeout:20000}),action()]);return {name:file.suggestedFilename(),bytes:await readFile(await file.path())};};
const sizeOf=bytes=>[bytes.readUInt32BE(16),bytes.readUInt32BE(20)];
describe('making',{concurrency:3},()=>{
  test('a collage: upload, drag, resize, layers, frames, stickers, notes, a goal, undo and every export',async t=>{
    const {person}=await visit(t);
    const {page,main,add,records,reload}=await person();
    const goal=await add('goal','Move to the coast',{goalPeriod:'five-year'});await reload('future/collages');
    for(const name of ['Blank page','A year I’m looking forward to','Five years from now','The work I want to do'])await main.getByRole('button',{name}).waitFor();
    await main.getByRole('button',{name:'Blank page'}).click();await main.getByLabel('Page title').fill('The coast');
    await main.getByRole('button',{name:'Photos'}).click();await main.locator('.tool-panel input[type=file]').setInputFiles([picture('a.png'),picture('b.png',240,320,[90,140,190])]);
    const items=main.locator('.collage-page:not(.thumb) .collage-item');await items.nth(1).waitFor();
    await main.getByRole('button',{name:'Photos'}).click();
    const first=items.nth(0);const box=async()=>first.boundingBox();const start=await box();
    await page.mouse.move(start.x+20,start.y+20);await page.mouse.down();await page.mouse.move(start.x+170,start.y+80,{steps:6});await page.mouse.up();
    let next=await box();assert.ok(Math.abs(next.x-start.x-150)<8&&Math.abs(next.y-start.y-60)<8,'the photo follows the pointer');
    const handle=await main.locator('.resize-handle').boundingBox();await page.mouse.move(handle.x+4,handle.y+4);await page.mouse.down();await page.mouse.move(handle.x+84,handle.y+4,{steps:5});await page.mouse.up();
    assert.ok((await box()).width>next.width+40,'the corner makes it larger');
    const tools=main.getByRole('group',{name:'Selected item'});
    const frame=tools.getByRole('combobox',{name:/^Frame/});for(const id of await frame.locator('option').evaluateAll(options=>options.map(option=>option.value))){if(id==='backdrop')continue;await frame.selectOption(id);assert.match(await first.getAttribute('class'),new RegExp('frame-'+id));}
    await frame.selectOption('polaroid');await tools.getByLabel('Caption').fill('First light');await tools.getByRole('combobox',{name:/^Linked goal/}).selectOption(goal.id);
    await tools.getByRole('button',{name:'Rotate right'}).click();await tools.getByRole('button',{name:'Forward'}).click();
    assert.match(await items.nth(1).getAttribute('aria-label'),/First light.*linked to Move to the coast/,'it is now in front of the other');
    await main.getByRole('button',{name:'Note',exact:true}).click();await tools.locator('textarea').fill('Salt air');await tools.getByRole('combobox',{name:/^Lettering/}).selectOption('serif');await tools.getByRole('combobox',{name:/^Paper/}).selectOption('blue');
    await main.getByRole('button',{name:'Stickers'}).click();assert.ok(await main.locator('.sticker-shelf button').count()>=12);await main.locator('.sticker-shelf button').first().click();
    await main.getByRole('button',{name:'Ticket'}).click();await main.getByRole('button',{name:'Tape'}).click();assert.equal(await items.count(),6);
    await main.getByRole('button',{name:'Undo'}).click();assert.equal(await items.count(),5);
    const spots=await items.evaluateAll(list=>list.slice(0,2).map(item=>item.style.left));assert.notEqual(spots[0],spots[1],'photos added together do not hide each other');
    await items.last().focus();await page.keyboard.press('ArrowRight');await page.keyboard.press(']');await tools.getByRole('button',{name:'Duplicate'}).click();assert.equal(await items.count(),6);await page.keyboard.press('Escape');
    await items.last().focus();await page.keyboard.press('Delete');assert.equal(await items.count(),5);
    await main.locator('.collage-tools').getByRole('combobox',{name:/^Paper/}).selectOption('grid');
    const png=await saved(page,()=>main.getByRole('button',{name:'PNG'}).click());assert.deepEqual(sizeOf(png.bytes),[2400,1500]);assert.equal(png.name,'the-coast.png');
    const jpg=await saved(page,()=>main.getByRole('button',{name:'JPG'}).click());assert.equal(jpg.bytes.readUInt16BE(0),0xffd8);
    const pdf=await saved(page,()=>main.getByRole('button',{name:'PDF'}).click());assert.equal(pdf.bytes.subarray(0,5).toString(),'%PDF-');
    await main.locator('.collage-editor').getByText('Saved',{exact:true}).waitFor();
    await main.getByRole('button',{name:'All pages'}).click();await main.locator('.page-shelf').getByText('The coast').waitFor();
    const [kept]=await records('collage');assert.equal(kept.data.elements.length,5);assert.equal(kept.assets.length,2);const photo=kept.data.elements.find(part=>part.text==='First light');assert.equal(photo.goal,goal.id);assert.equal(photo.frame,'polaroid');
    await reload('future/collages');await main.locator('.page-shelf button').first().click();assert.equal(await items.count(),5,'the page opens again as it was left');
  });
  test('page templates open with their pieces, on every paper and shape',async t=>{
    const {person}=await visit(t);
    const {page,main,reload,records}=await person();
    for(const [tab,names] of [['future/collages',['A year I’m looking forward to','Five years from now','The work I want to do']],['archive/scrapbook',['Polaroid wall','A trip to keep']]]){
      await reload(tab);for(const name of names){await main.getByRole('button',{name}).first().click();const items=main.locator('.collage-page:not(.thumb) .collage-item');await items.first().waitFor();assert.ok(await items.count()>=3,name);await main.getByRole('button',{name:'All pages'}).click();}
    }
    await main.locator('.page-shelf button').first().click();const tools=main.locator('.collage-tools');
    for(const label of [/^Paper/,/^Shape/]){const list=tools.getByRole('combobox',{name:label});for(const id of await list.locator('option').evaluateAll(options=>options.map(option=>option.value)))await list.selectOption(id);}
    await main.locator('.collage-editor').getByText('Saved',{exact:true}).waitFor();await page.waitForTimeout(100);
    const last=(await records('collage'))[0];assert.equal(last.data.paper,'night');assert.equal(last.data.ratio,'postcard');
  });
  test('the photobooth: camera, retake, one, three and four photos, films, frames, exports and saving',{skip:safari&&'The WebKit used here has no pretend camera.'},async t=>{
    const {person}=await visit(t);
    const {page,go,dialog,records,api,reload}=await person('Poser',{motion:false});
    const booth=async()=>{await go('home');await page.evaluate(()=>{});await page.keyboard.press('ControlOrMeta+k');await dialog.getByRole('searchbox').or(dialog.locator('input')).first().fill('photobooth');await dialog.getByText('Open the photobooth').first().click();await dialog.getByText('The photobooth').waitFor();};
    await reload('home');await booth();
    await dialog.getByRole('combobox',{name:'Countdown'}).selectOption('2');await dialog.getByLabel('Number of photos').selectOption('3');
    await dialog.getByRole('button',{name:'Open camera'}).click();await page.waitForFunction(()=>document.querySelector('.viewfinder video')?.videoWidth>0);
    await dialog.getByRole('button',{name:'Start'}).click();await dialog.getByAltText('Photo 3').waitFor({timeout:15000});
    const before=await dialog.getByAltText('Photo 2').getAttribute('src');await dialog.getByRole('button',{name:'Retake photo 2'}).click();
    await page.waitForFunction(old=>document.querySelector('[alt="Photo 2"]')?.src!==old,before,{timeout:8000});
    assert.equal((await api('storage')).count,0,'nothing is uploaded before saving');
    await dialog.getByLabel('Photo finish').selectOption('sepia');await dialog.getByRole('combobox',{name:'Frame'}).selectOption('film');await dialog.getByRole('textbox',{name:'Caption'}).fill('Rainy Sunday');await dialog.getByRole('combobox',{name:'Sticker'}).selectOption({index:2});
    await dialog.getByRole('button',{name:'Print my strip'}).click();await dialog.getByText('Here you are.').waitFor({timeout:15000});
    assert.equal(await page.evaluate(()=>document.querySelector('.viewfinder video')),null,'the camera is off while the strip prints');
    const png=await saved(page,()=>dialog.getByRole('button',{name:'PNG'}).click());assert.deepEqual(sizeOf(png.bytes),[1200,3600]);
    const jpg=await saved(page,()=>dialog.getByRole('button',{name:'JPG'}).click());assert.equal(jpg.bytes.readUInt16BE(0),0xffd8);
    const box=bytes=>bytes.toString('latin1').match(/\/MediaBox\s*\[\s*0 0 ([\d.]+) ([\d.]+)/).slice(1).map(Number);
    assert.deepEqual(box((await saved(page,()=>dialog.getByRole('button',{name:'PDF, 2 × 6 in'}).click())).bytes),[144,432]);assert.deepEqual(box((await saved(page,()=>dialog.getByRole('button',{name:/^PDF, 4 × 6 in/}).click())).bytes),[288,432]);
    await dialog.getByRole('checkbox',{name:/journal/}).check();await dialog.getByRole('checkbox',{name:/scrapbook/}).check();await dialog.getByRole('button',{name:'Save to Archive'}).click();await dialog.waitFor({state:'detached'});
    const all=await records();const strip=all.find(entry=>entry.kind==='photostrip');assert.equal(strip.title,'Rainy Sunday · '+today());assert.ok(all.some(entry=>entry.kind==='journal'&&entry.links.includes(strip.id)));assert.ok(all.some(entry=>entry.kind==='collage'));assert.equal((await api('storage')).count,1,'three places share one stored photo');
    // Existing photos, one large picture, and every film and frame.
    await booth();await dialog.getByLabel('Number of photos').selectOption('1');await dialog.getByLabel('Choose photos').setInputFiles([picture('one.png',400,300)]);await dialog.getByAltText('Photo 1').waitFor();
    const looks=new Set();
    for(const [film,frame] of [['natural','cream'],['mono','black'],['warm','blue'],['vintage','rose'],['grain','gingham'],['cool','film']]){
      await dialog.getByLabel('Photo finish').selectOption(film);await dialog.getByRole('combobox',{name:'Frame'}).selectOption(frame);await dialog.getByRole('button',{name:'Print my strip'}).click();await dialog.getByText('Here you are.').waitFor({timeout:15000});
      const out=await saved(page,()=>dialog.getByRole('button',{name:'PNG'}).click());assert.deepEqual(sizeOf(out.bytes),[2400,3600]);looks.add(out.bytes.length);await dialog.getByRole('button',{name:'Change something'}).click();
    }
    assert.equal(looks.size,6);
    await dialog.getByRole('button',{name:'Remove photo 1'}).click();await dialog.getByLabel('Choose photos').setInputFiles([text('broken.png','not a picture','image/png')]);await dialog.getByRole('button',{name:'Print my strip'}).click();await dialog.getByText(/could not be opened/).waitFor();
  });
  test('the companion’s room can be furnished by hand and by keyboard, and keeps its shape',async t=>{
    const {person}=await visit(t);
    const {page,main,api,reload,dialog}=await person('Decorator',{desktopWidgets:['today','companion']});
    await reload('home');await main.getByRole('button',{name:'Open companion room'}).click();await dialog.getByRole('button',{name:/decorate|room/i}).first().click();
    const room=dialog.locator('.room-editor');await room.waitFor();const pieces=room.locator('.room-item');const had=await pieces.count();
    await dialog.getByRole('combobox',{name:/^Wallpaper/}).selectOption('rose');await dialog.getByRole('combobox',{name:/^Floor/}).selectOption('checker');
    await dialog.locator('.sticker-shelf button').first().click();assert.equal(await pieces.count(),had+1);
    const chosen=room.locator('.room-item.selected');const at=async()=>chosen.boundingBox();const from=await at();
    await page.mouse.move(from.x+from.width/2,from.y+from.height/2);await page.mouse.down();await page.mouse.move(from.x+from.width/2-90,from.y+from.height/2+10,{steps:5});await page.mouse.up();
    const moved=await at();assert.ok(Math.abs(from.x-90-moved.x)<8);await chosen.focus();await page.keyboard.press('ArrowRight');assert.ok((await at()).x>moved.x);
    await dialog.getByRole('button',{name:'Save the room'}).click();await page.waitForTimeout(500);
    const {profile}=await api('workspace');assert.equal(profile.room.wall,'rose');assert.equal(profile.room.floor,'checker');assert.equal(profile.room.items.length,had+1);
    await dialog.getByRole('button',{name:'Put away'}).click();assert.equal(await pieces.count(),had);
  });
  test('a tracker with every kind of field, all its views, sorting, CSV, and keeping entries when it changes',async t=>{
    const {person}=await visit(t);
    const {page,main,reload,dialog,records,sees}=await person();
    await reload('wellness/trackers');await main.getByRole('button',{name:'New tracker'}).first().click();
    await dialog.getByRole('textbox',{name:'Name'}).first().fill('Houseplants');const types=['text','number','date','checkbox','rating','choice','tags','url','photo','attachment','progress'];
    await dialog.locator('summary',{hasText:'Description and more answers'}).click();for(const [index,type] of types.entries()){await dialog.getByRole('button',{name:'Add field'}).click();const field=dialog.locator('.tracker-field').nth(index);await field.getByRole('textbox',{name:'Name'}).fill('My '+type);await field.getByLabel('Type for field '+(index+2)).selectOption(type);if(type==='choice')await field.getByLabel(/^Options/).fill('Window, Shelf, Window');}
    await dialog.getByRole('button',{name:'Save tracker'}).click();await dialog.waitFor({state:'detached'});
    const [tracker]=await records('collection');assert.equal(tracker.fields[0].type,'checkbox');const more=tracker.fields.slice(1);assert.deepEqual(more.map(field=>field.type),types);await main.locator('.tracker-open').click();assert.deepEqual(more[5].choices,['Window','Shelf']);
    for(const [name,date,choice,number] of [['Fern',shift(-2),'Window','3.5'],['Aloe',shift(-1),'Shelf','12']]){
      await main.getByRole('button',{name:'Log entry'}).click();await dialog.getByLabel('Entry name').fill(name);await dialog.getByLabel('Date',{exact:true}).fill(date);
      await dialog.getByLabel('My text').fill('Leafy, quiet');await dialog.getByLabel('My number').fill(number);await dialog.getByLabel('My date').fill('2026-03-04');await dialog.getByLabel('My checkbox').check();await dialog.getByLabel('My rating').selectOption('4');await dialog.getByLabel('My choice').selectOption(choice);await dialog.getByLabel('My tags').fill('green, small');await dialog.getByLabel('My url').fill('https://example.com/plants');
      await dialog.locator('.field-block').nth(0).locator('input[type=file]').first().setInputFiles(picture('leaf.png'));await page.waitForFunction(()=>document.querySelectorAll('dialog .field-block input[type=file],[role=dialog] .field-block input[type=file]').length===1);
      await dialog.locator('.field-block').nth(1).locator('input[type=file]').setInputFiles(text('care.txt','Water weekly'));await page.waitForFunction(()=>!document.querySelector('dialog .field-block input[type=file],[role=dialog] .field-block input[type=file]'));
      await dialog.locator('input[type=range]').fill('65');await dialog.getByRole('button',{name:'Save entry'}).click();await dialog.waitFor({state:'detached'});
    }
    const entry=(await records('collectionEntry')).find(item=>item.title==='Aloe');const value=type=>entry.values[more.find(field=>field.type===type).id];
    assert.equal(value('number'),12);assert.equal(value('rating'),4);assert.equal(value('progress'),65);assert.equal(value('checkbox'),true);assert.match(value('photo'),/^file:/);assert.match(value('attachment'),/^file:/);assert.equal(value('date'),'2026-03-04');
    await sees('Fern','Aloe','65%','example.com/plants');const rows=()=>main.locator('.tracker-table tbody th').allInnerTexts();
    await main.getByRole('combobox',{name:/^Sort by/}).selectOption('title');assert.deepEqual(await rows(),['Aloe','Fern']);await main.getByRole('combobox',{name:/^Sort by/}).selectOption(more[1].id);assert.deepEqual(await rows(),['Aloe','Fern']);await main.getByRole('combobox',{name:/^Sort by/}).selectOption('date');assert.deepEqual(await rows(),['Aloe','Fern']);
    const views=main.locator('.tracker-card .tabs');const show=name=>views.getByRole('button',{name}).or(views.getByRole('tab',{name})).first().click();
    await show('Cards');assert.equal(await main.locator('.tracker-cards .tracker-entry').count(),2);await show('Board');assert.equal(await main.getByRole('region',{name:'Shelf'}).locator('.tracker-entry').count(),1);await show('Calendar');await main.locator('.day-grid').waitFor();await show('Chart');assert.ok(await main.locator('.tracker-card svg').count()>=3);
    const csv=await saved(page,()=>main.getByRole('button',{name:'Download as CSV'}).click());assert.match(csv.bytes.toString(),/Houseplants|Fern/);assert.match(csv.bytes.toString(),/"?Leafy, quiet/);
    await main.getByRole('button',{name:'Edit tracker'}).click();await dialog.getByRole('button',{name:'Delete tracker'}).click();await dialog.getByRole('button',{name:'Hold to delete'}).click({delay:750});await dialog.waitFor({state:'detached'});
    assert.equal((await records('collection')).length,0);assert.equal((await records('collectionEntry')).length,2,'the entries are still there');
  });
});
