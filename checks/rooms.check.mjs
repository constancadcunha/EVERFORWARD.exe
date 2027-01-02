// The rooms as rooms: every door opens, sound is real, walls change color, and nothing depends on a mouse.
import test,{ describe } from 'node:test';
import assert from 'node:assert/strict';
import { printed,shift,today,visit } from './browser.mjs';
import { picture,pixel,text,tone } from './files.mjs';

const rooms=['planner/room','future','journal','identity','library/books','library/movies','library/music','library/hobbies','archive','archive/travel','study','wellness','budget','admin','stats','gazette'];
const furnish=async add=>{
  await add('book','Middlemarch',{creator:'George Eliot',state:'Reading',data:{pages:800,page:120}});await add('album','Harbor Lights',{creator:'The Tides'});await add('movie','Paterson',{state:'Watched',done:true,date:today()});await add('trip','Porto',{date:shift(-30),data:{country:'Portugal'}});
  await add('goal','Open a studio',{goalPeriod:'five-year'});await add('journal','A page',{date:today(),notes:'Rain'});await add('account','Everyday',{amount:100,currency:'EUR'});await add('course','Botany');await add('hobby','Pottery');await add('task','Post the parcel',{date:today()});
};
describe('rooms',{concurrency:2},()=>{
  const small={width:390,height:844,hasTouch:true,isMobile:true};
  for(const [name,size] of [['on a desk',{look:'painted'}],['on a phone',{look:'painted',...small}],['as a folder on a desk',{look:'os'}],['as a folder on a phone',{look:'os',...small}]])test('every room '+name+' opens each of its doors by keyboard, and nothing spills over the edge',async t=>{
    const {person}=await visit(t,{list:false,...size});const {page,add,reload,main,dialog}=await person('Visitor',{motion:false});await furnish(add);let doors=0;
    for(const room of rooms){
      await reload(room);const scene=main.locator('.scene').first();await scene.waitFor();
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),room+' fits the screen');
      assert.deepEqual(await page.evaluate(()=>[...document.querySelectorAll('.scene img')].filter(image=>image.complete&&!image.naturalWidth).map(image=>image.src)),[],room+' has all its pictures');
      const within='.scene-list,.folder-icons',list=main.locator(within).first(),listed=async()=>{const key=main.getByRole('button',{name:'In this room'});if(!await list.count()&&await key.count())await key.click();};await listed();if(!await list.count())continue;
      const names=await list.locator('li > *').evaluateAll(items=>items.map(item=>item.innerText.split('\n')[0]));assert.ok(names.length>=2,room);
      for(const [index,label] of names.entries()){
        const before=await page.evaluate(()=>location.hash+document.querySelectorAll('.stage,.window,dialog,[role=dialog]').length+document.querySelector('main').innerText.length+document.activeElement?.tagName+document.querySelector('main').scrollTop);
        const door=main.locator(within).first().locator('li > *').nth(index);await door.focus();await page.keyboard.press('Enter');await page.waitForTimeout(170);doors++;
        const after=await page.evaluate(()=>location.hash+document.querySelectorAll('.stage,.window,dialog,[role=dialog]').length+document.querySelector('main').innerText.length+document.activeElement?.tagName+document.querySelector('main').scrollTop);
        assert.notEqual(after,before,room+': “'+label+'” does something');
        for(let i=0;i<3&&await dialog.count();i++){await page.keyboard.press('Escape');await page.waitForTimeout(60);}
        await page.evaluate(room=>{location.hash='home';},room);await page.waitForTimeout(40);await page.evaluate(room=>{location.hash=room;},room);await main.locator('.scene').first().waitFor().catch(()=>{throw new Error(room+': “'+label+'” left the room behind');});await listed();
      }
    }
    assert.ok(doors>60,doors+' doors');
  });
  for(const [look,turning] of [['painted','.vinyl.spinning'],['os','.reel.turning']])test('the record room plays files someone owns, '+(look==='os'?'in the cassette deck':'on the turntable')+': it turns only while there is sound, and the day is remembered',async t=>{
    const {person}=await visit(t,{list:false,look});const {page,add,records,reload,main}=await person('Listener',{motion:true});
    const album=await add('album','Harbor Lights',{creator:'The Tides'});await reload('library/music');
    await main.getByRole('button',{name:/Harbor Lights/}).first().click();const stage=main.locator('.record-stage');await stage.getByText('Nothing to play yet.').waitFor();assert.equal(await stage.locator(turning).count(),0);
    for(const seconds of [14,6]){await stage.locator('label.file-picker input').setInputFiles({name:'side-a.wav',mimeType:'audio/wav',buffer:tone(seconds)});await page.waitForTimeout(700);}
    await stage.locator('.track-list li').nth(1).waitFor();const play=stage.getByRole('button',{name:'Play',exact:true});await page.waitForTimeout(1700);assert.equal(await stage.locator(turning).count(),0,'still before the music starts');
    await play.click();await stage.locator(turning).first().waitFor();await stage.getByText('Now playing').waitFor();await page.waitForTimeout(1200);
    await stage.getByRole('button',{name:'Pause',exact:true}).click();await page.waitForTimeout(800);assert.equal(await stage.locator(turning).count(),0,'pausing stops the record');
    await play.click();await page.waitForTimeout(10500);const [heard]=await records('album');assert.deepEqual(heard.data.listens?.map(item=>item.when),[today()]);assert.equal(heard.id,album.id);
    await stage.getByLabel('Position in the track').fill('13');await page.waitForTimeout(2600);assert.equal(await stage.locator('.track-list button[aria-current=true]').innerText(),'My file 2','the next track follows');
    await stage.getByLabel('Volume').fill('0.2');await stage.getByRole('button',{name:/favorite tracks: My file 1/}).click();await page.waitForTimeout(400);assert.deepEqual((await records('album'))[0].data.songs,['My file 1']);
    await stage.getByRole('button',{name:'Pause',exact:true}).click();await page.keyboard.press('Escape');await stage.waitFor({state:'detached'});
  });
  test('the library opens a book you own, moves the ribbon and logs the reading',async t=>{
    const {person}=await visit(t,{list:false});const {page,add,records,reload,main}=await person('Reader',{motion:false});
    const pdf=await printed('<h1>Chapter one</h1>');
    await add('book','Middlemarch',{creator:'George Eliot',state:'To read',data:{pages:800}});await reload('library/books');await main.getByRole('button',{name:/Middlemarch/}).first().click();const book=main.locator('.book-stage');
    await book.locator('label.file-picker input').setInputFiles([{name:'middlemarch.pdf',mimeType:'application/pdf',buffer:pdf}]);const link=book.locator('a.file-link');await link.waitFor();
    assert.equal(await page.evaluate(async href=>(await (await fetch(href)).blob()).size,await link.getAttribute('href')),pdf.length,'the file comes back whole');
    await book.getByRole('combobox',{name:/^Shelf/}).selectOption('Reading');await page.waitForTimeout(300);await book.getByLabel('Page I’m on').fill('42');await book.getByRole('button',{name:'Move the ribbon'}).click();await book.getByText('Page 42 of 800').waitFor();
    await book.getByLabel('My notes').fill('Slow and kind');await book.getByRole('button',{name:'Save my notes'}).click();await page.waitForTimeout(400);
    const [saved]=await records('book');assert.equal(saved.data.page,42);assert.equal(saved.data.started,today());assert.equal(saved.notes,'Slow and kind');assert.equal((await records('readingSession')).length,1);
    await page.keyboard.press('Escape');await book.waitFor({state:'detached'});assert.match(await page.evaluate(()=>document.activeElement?.matches('main button')?document.activeElement.getAttribute('aria-label')||document.activeElement.innerText:''),/Middlemarch/,'focus goes back to the shelf');
  });
  test('walls can be repainted and hung with pictures, and the furniture keeps its own colors',async t=>{
    const {person}=await visit(t,{list:false,look:'painted'});const {page,api,reload,main}=await person('Painter');await reload('journal');
    const shades=async()=>page.evaluate(async()=>{
      const room=document.querySelector('.scene-room'),paint=room.querySelector('.scene-paint');const load=url=>new Promise((done,fail)=>{const image=new Image();image.onload=()=>done(image);image.onerror=fail;image.src=url;});const canvas=new OffscreenCanvas(1920,1080),context=canvas.getContext('2d');
      for(const element of [room,paint].filter(Boolean))context.drawImage(await load(getComputedStyle(element).backgroundImage.slice(5,-2)),0,0);
      return [[40,200],[900,705],[1000,850]].map(([x,y])=>context.getImageData(x,y,1,1).data.join());});
    const before=await shades();await main.getByRole('button',{name:'Decorate'}).click();const box=main.locator('.decorating'),part=name=>box.getByRole('button',{name,exact:true}).click();await part('Walls');const colors=box.getByRole('group',{name:'Walls'}).getByRole('button');const seen=new Set();
    for(let at=1;at<await colors.count();at++){await colors.nth(at).click();const id=await colors.nth(at).innerText(),now=await shades();seen.add(now[0]);assert.notEqual(now[0],before[0],id);assert.equal(now[1],before[1],id+' leaves the desk alone');}
    assert.ok(seen.size>=5);await colors.filter({hasText:'Sage'}).click();await part('Light');await box.getByRole('group',{name:'Light'}).getByRole('button',{name:'Evening'}).click();await part('Photos');
    await main.locator('.decorating label.file-picker input').setInputFiles(picture('poster.png'));const poster=main.locator('.scene-room .ornament');await poster.waitFor();const from=await poster.boundingBox();
    await page.mouse.move(from.x+5,from.y+5);await page.mouse.down();await page.mouse.move(from.x-95,from.y+35,{steps:5});await page.mouse.up();assert.ok(Math.abs((await poster.boundingBox()).x-from.x+100)<8);
    await part('Stickers');await main.locator('.decorating .sticker-shelf button').first().click();assert.equal(await poster.count(),2);await main.getByRole('button',{name:'Keep it like this'}).click();await page.waitForTimeout(500);
    const {profile}=await api('workspace');assert.equal(profile.rooms.journal.paper,'sage');assert.equal(profile.rooms.journal.light,'evening');assert.equal(profile.rooms.journal.items.length,2);
    await reload('journal');assert.notEqual((await shades())[0],before[0]);assert.equal(await poster.count(),2);assert.ok(pixel&&text);
  });
});
