// How things leave the app: files from each module, pages made for paper, shared and deleted pictures, and the picture formats that come in.
import test,{ describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { fox,safari,shift,today,visit } from './browser.mjs';
import { picture,text } from './files.mjs';

const shots=process.env.CHECK_SHOTS;
describe('ending',{concurrency:2},()=>{
  test('each module gives its own records as a file',async t=>{
    const {person}=await visit(t);const {page,add,reload,main}=await person();
    await add('transaction','Bread',{date:today(),amount:-3.5,category:'Food',currency:'EUR'});await add('book','Middlemarch, again',{creator:'George Eliot',state:'Read',done:true});await add('movie','Paterson',{state:'Watched',done:true});
    await add('task','Post the parcel',{date:today()});await add('contact','Ana');await add('garment','Blue coat');await add('event','Tea',{date:shift(2),time:'16:00',duration:30});
    const field='11111111-1111-4111-8111-111111111111',tracker=await add('collection','Birds',{fields:[{id:field,name:'Place',type:'text',choices:[]}]});await add('collectionEntry','Robin',{parent:tracker.id,date:today(),values:{[field]:'Garden'}});
    const file=async(path,button,...words)=>{
      await reload(path);if(path.startsWith('library')&&await main.getByRole('button',{name:'List',exact:true}).getAttribute('aria-pressed')!=='true')await main.getByRole('button',{name:'List',exact:true}).click();const [download]=await Promise.all([page.waitForEvent('download'),button().click()]);const content=await readFile(await download.path(),'utf8');for(const word of words)assert.ok(content.includes(word),path+' '+word+' in '+content.slice(0,200));return content;
    };
    await file('budget/transactions',()=>main.getByRole('button',{name:'CSV'}).first(),'Bread','-3.5','Food','EUR');
    await file('library/books',()=>main.getByRole('button',{name:'Download as CSV'}).first(),'"Middlemarch, again"','George Eliot');await file('library/screen',()=>main.getByRole('button',{name:'Download as CSV'}).first(),'Paterson');
    await file('admin/people',()=>main.getByRole('button',{name:/^Download .* as CSV$/}).first(),'Ana');await file('admin/wardrobe',()=>main.getByRole('button',{name:/^Download .* as CSV$/}).first(),'Blue coat');
    await file('planner/calendars',()=>main.getByRole('button',{name:'Tasks as CSV'}),'Post the parcel');const calendar=await file('planner/calendars',()=>main.getByRole('button',{name:'Download .ics'}),'SUMMARY:Tea','DURATION:PT30M');assert.match(calendar,/PRODID:-\/\/EVERFORWARD\.exe/);
  });
  test('photographs come in as PNG, JPG and WebP, and anything pretending to be one is refused',async t=>{
    const {person}=await visit(t);const {page,reload,main,dialog,records,api}=await person();
    const made=type=>page.evaluate(async type=>{const canvas=document.createElement('canvas');canvas.width=300;canvas.height=200;const pen=canvas.getContext('2d');pen.fillStyle='#a56151';pen.fillRect(0,0,300,200);const blob=await new Promise(done=>canvas.toBlob(done,type));return {type:blob.type,data:[...new Uint8Array(await blob.arrayBuffer())]};},type);
    for(const [name,type] of [['a.png','image/png'],['b.jpg','image/jpeg'],['c.webp','image/webp']]){
      const {type:real,data}=await made(type);if(real!==type)continue; // Safari’s engine can’t write WebP itself.
      await reload('future/board');await main.getByRole('button',{name:'Add image'}).click();await dialog.locator('input[type=file]').setInputFiles({name,mimeType:type,buffer:Buffer.from(data)});await dialog.locator('button.primary').click();await dialog.waitFor({state:'detached'});
      const kept=(await records('vision'))[0];assert.ok(kept.asset,name);assert.ok(await page.evaluate(async id=>{const image=new Image();image.src='/api/assets/'+id+'?preview=1';await image.decode();return image.naturalWidth;},kept.asset),name+' can be shown');
    }
    const before=(await api('storage')).count;await reload('future/board');await main.getByRole('button',{name:'Add image'}).click();await dialog.locator('input[type=file]').setInputFiles(text('fake.png','not a picture','image/png'));
    await dialog.locator('button.primary').click().catch(()=>{});await dialog.getByRole('alert').first().waitFor();assert.equal((await api('storage')).count,before);
  });
  test('a photo strip can be shared, printed at its size and deleted with its picture',async t=>{
    const {person}=await visit(t);const {page,reload,dialog,records,api,main}=await person('Poser',{motion:false});
    await page.addInitScript(()=>{window.shared=[];navigator.canShare=()=>true;navigator.share=async({files})=>{window.shared.push([files[0].name,files[0].type,files[0].size]);};window.printed=0;window.print=()=>{window.printed++;};});
    await reload('archive/photobooth');await main.getByRole('button',{name:'Open the photobooth'}).first().click();await dialog.getByLabel('Choose photos').setInputFiles([picture('one.png',400,300),picture('two.png',400,300),picture('three.png',400,300),picture('four.png',400,300)]);await dialog.getByAltText('Photo 4').waitFor();
    await dialog.getByRole('button',{name:'Print my strip'}).click();await dialog.getByText('Here you are.').waitFor({timeout:15000});
    await dialog.getByRole('button',{name:'Share',exact:true}).click();await page.waitForFunction(()=>window.shared.length===1);const [name,type,size]=(await page.evaluate(()=>window.shared))[0];assert.match(name,/\.png$/);assert.equal(type,'image/png');assert.ok(size>1000);
    await dialog.getByRole('button',{name:'Print on paper'}).click();assert.equal(await page.evaluate(()=>window.printed),1);
    if(!safari&&!fox){
      await page.emulateMedia({media:'print'});const seen=await page.evaluate(()=>{const paper=document.querySelector('img.paper-copy').getBoundingClientRect();return {width:paper.width,height:paper.height,others:[...document.querySelectorAll('body *')].filter(item=>getComputedStyle(item).visibility==='visible'&&item.getClientRects().length&&!item.contains(document.querySelector('img.paper-copy'))&&!item.matches('img.paper-copy')&&(item.textContent.trim()||item.matches('img,button,input'))).map(item=>item.tagName+'.'+item.className).slice(0,5)};});
      assert.deepEqual([seen.width,seen.height],[192,576],'2 by 6 inches');assert.deepEqual(seen.others,[],'nothing else is printed');
      const pdf=await page.pdf({format:'A4',path:shots&&shots+'/strip.pdf'});assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,1,'one sheet');await page.emulateMedia({media:null});
    }
    await dialog.getByRole('button',{name:'Save to Archive'}).click();await dialog.waitFor({state:'detached'});assert.equal((await api('storage')).count,1);
    await reload('archive/photobooth');await main.getByRole('button',{name:/Photo strip/}).first().click();await dialog.getByRole('button',{name:/^Delete/}).click();await dialog.getByRole('button',{name:/^(Yes|Delete)/}).last().click();await dialog.waitFor({state:'detached'});
    for(let i=0;i<40&&((await records('photostrip')).length||(await api('storage')).count);i++)await page.waitForTimeout(200);
    assert.equal((await records('photostrip')).length,0);assert.equal((await api('storage')).count,0,'the picture is gone too');
  });
  test('the yearbook and the vision board print on their own, without the desktop around them',{skip:(safari||fox)&&'Only Chrome can draw the printed page here.'},async t=>{
    const {person}=await visit(t);const {page,add,reload,main}=await person('Robin',{motion:false});const day=today().slice(0,4)+'-01-02';
    await add('book','Middlemarch',{date:day,done:true,state:'Read'});await add('memory','The lighthouse',{date:day,notes:'Wind everywhere'});await add('vision','A desk by a window',{category:'Home',position:{x:10,y:10,width:30}});
    for(const [path,wanted] of [['archive/yearbook','Middlemarch'],['future/board','A desk by a window']]){
      await reload(path);if(path.endsWith('board'))await main.getByLabel('Board',{exact:true}).selectOption('Home');await page.getByText(wanted).first().waitFor();await page.emulateMedia({media:'print'});
      const words=await page.evaluate(()=>{const shown=[];const walk=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);while(walk.nextNode()){const holder=walk.currentNode.parentElement;if(walk.currentNode.data.trim()&&holder.getClientRects().length&&getComputedStyle(holder).visibility==='visible')shown.push(walk.currentNode.data.trim());}return shown.join('|');});
      assert.ok(words.includes(wanted),path+': '+words.slice(0,300));for(const chrome of ['MY WORKSPACE','My workspace','Falling Forward','Install app','Skip to the page'])assert.ok(!words.includes(chrome),path+' prints '+chrome);
      const pdf=await page.pdf({format:'A4',path:shots&&shots+'/'+path.replace('/','-')+'.pdf'});assert.ok(pdf.length>2000);if(path.endsWith('board')){assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g)||[]).length,1,'the board fits one sheet');const wall=await page.locator('.cork-wall').boundingBox();assert.ok(wall.x<2&&wall.y<2&&wall.height>200,'the board starts at the top of the sheet '+JSON.stringify(wall));}if(path.endsWith('yearbook'))assert.ok((await page.locator('.yearbook-section h3,.yearbook-section h4').evaluateAll(items=>items.map(item=>getComputedStyle(item).color))).every(color=>color==='rgb(38, 57, 74)'),'dark ink on white paper');await page.emulateMedia({media:null});
    }
  });
});
