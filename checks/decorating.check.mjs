// Decorating: the room stays in sight beside its toolbox, the page never grows, and everything can be undone.
import test,{ describe } from 'node:test';
import assert from 'node:assert/strict';
import { visit } from './browser.mjs';
import { picture } from './files.mjs';

const sizes={laptop:{width:1366,height:700},'small window':{width:900,height:540},'tablet on its side':{width:1180,height:820},'upright tablet':{width:820,height:1180},phone:{width:390,height:844,hasTouch:true,isMobile:true}};
const begin=async main=>{await main.getByRole('button',{name:/^Decorate/}).first().click();const box=main.locator('.decorating');await box.waitFor();return box;};
// What covers the middle of a control, if it isn't the control itself.
const reached=target=>target.evaluate(element=>{const box=element.getBoundingClientRect(),x=box.left+box.width/2,y=box.top+box.height/2;if(box.width<8||box.height<8||box.left<-1||box.top<-1||box.right>innerWidth+1||box.bottom>innerHeight+1)return 'outside the screen '+[box.left,box.top,box.right,box.bottom].map(Math.round);const top=document.elementFromPoint(x,y);return element.contains(top)||element.closest('label')?.contains(top)?'':'covered by '+(top?.className||top?.tagName);});
describe('decorating',{concurrency:2},()=>{
  for(const [name,size] of Object.entries(sizes))test('on a '+name+' the room and its toolbox share the screen',async t=>{
    const {person}=await visit(t,{list:false,look:'painted',...size});const {page,reload,main}=await person('Painter',{motion:false});
    for(const room of ['journal','planner/room','planner/focus','library/music']){
      await reload(room);await main.locator('.scene').first().waitFor();await page.waitForTimeout(250);
      const tall=()=>page.evaluate(()=>{const main=document.querySelector('.main');return Math.max(main.scrollHeight-main.clientHeight,document.documentElement.scrollHeight-innerHeight);});
      const box=await begin(main);await page.waitForTimeout(200);assert.ok(await tall()<=1,room+' does not scroll while decorating');
      const wall=await main.locator('.scene-room').first().boundingBox(),tools=await box.boundingBox();assert.ok((wall.width>=300&&wall.height>=150||wall.width>=230&&wall.height>=400)&&wall.y+wall.height<=size.height,room+' stays in sight: '+JSON.stringify(wall));
      assert.ok(wall.x+wall.width<=tools.x+2||wall.y+wall.height<=tools.y+2,room+' is not under the toolbox '+JSON.stringify([wall,tools]));
      await box.getByRole('button',{name:'Stickers',exact:true}).click();await box.locator('.sticker-shelf button').first().click();
      for(const key of ['Undo','Cancel','Keep it like this'])assert.equal(await reached(box.getByRole('button',{name:key,exact:true})),'',room+': '+key);
      const down=box.getByRole('button',{name:'Take it down'});await down.scrollIntoViewIfNeeded();assert.equal(await reached(down),'',room+': Take it down');
      await box.getByRole('button',{name:'Fold the toolbox away'}).click();for(const key of ['Open the toolbox','Undo','Cancel','Keep it like this'])assert.equal(await reached(box.getByRole('button',{name:key,exact:true})),'',room+' folded: '+key);
      assert.ok(await tall()<=1,room+' does not scroll with the toolbox folded');await box.getByRole('button',{name:'Cancel'}).click();await box.waitFor({state:'detached'});assert.equal(await main.locator('.scene-room .ornament').count(),0,room+' is as it was');
    }
  });
  test('a picture can be carried, pulled larger, turned, framed, undone and kept',async t=>{
    const {person}=await visit(t,{list:false,look:'painted',width:1366,height:800});const {page,api,reload,main}=await person('Painter',{motion:false});await reload('journal');const box=await begin(main);
    await box.getByRole('button',{name:'Photos',exact:true}).click();await box.locator('label.file-picker input').setInputFiles(picture('poster.png'));const poster=main.locator('.scene-room .ornament');await poster.waitFor();
    const pull=async(handle,x,y)=>{const at=await handle.boundingBox();await page.mouse.move(at.x+at.width/2,at.y+at.height/2);await page.mouse.down();await page.mouse.move(at.x+at.width/2+x,at.y+at.height/2+y,{steps:6});await page.mouse.up();};
    const from=await poster.boundingBox();await pull(poster.locator('.ornament-hold'),-80,60);const moved=await poster.boundingBox();assert.ok(Math.abs(moved.x-from.x+80)<8&&Math.abs(moved.y-from.y-60)<8);
    await pull(poster.locator('.ornament-pull'),60,0);assert.ok((await poster.boundingBox()).width>moved.width+40,'the corner makes it larger');
    await pull(poster.locator('.ornament-turn'),50,30);const turned=Number(await box.getByLabel('Tilt').inputValue());assert.ok(turned>10&&turned<120,'turned '+turned);
    await box.getByLabel('Frame').selectOption('print');const wide=Number(await box.getByLabel('Size').inputValue());
    await poster.locator('.ornament-hold').focus();await page.keyboard.press('+');await page.keyboard.press('ArrowLeft');assert.equal(Number(await box.getByLabel('Size').inputValue()),wide+1);
    await box.getByRole('button',{name:'Undo',exact:true}).click();await page.keyboard.press('ControlOrMeta+z');assert.equal(Number(await box.getByLabel('Size').inputValue()),wide,'two steps back');
    await box.getByRole('button',{name:'Keep it like this'}).click();await box.waitFor({state:'detached'});
    const [item]=(await api('workspace')).profile.rooms.journal.items;assert.equal(item.r,turned);assert.equal(item.frame,'print');assert.equal(item.w,wide);
    await reload('journal');const again=main.locator('.scene-room .ornament');await again.waitFor();assert.match(await again.getAttribute('style'),new RegExp('rotate\\('+turned+'deg\\)'));
    const second=await begin(main);await second.getByRole('button',{name:'Clear the walls'}).click();assert.equal(await again.count(),0);await second.getByRole('button',{name:'Cancel'}).click();await again.waitFor();assert.equal((await api('workspace')).profile.rooms.journal.items.length,1,'cancelling keeps what was there');
  });
  test('every window control does what it says',async t=>{
    const {person}=await visit(t,{list:false,look:'painted',width:1366,height:800});const {page,reload,main}=await person('Keeper',{motion:false});
    for(const place of ['today','month','tasks','projects','reviews']){
      await reload('planner/'+place);const controls=main.locator('.window-controls').first();await controls.waitFor();const wide=async()=>(await main.locator('.window').first().boundingBox()).width,before=await wide();
      const grow=controls.getByRole('button',{name:/maximi[sz]e|enlarge|full|larger/i}).first();
      if(await grow.count()){await grow.click();await page.waitForTimeout(150);assert.ok(await wide()>before||await main.evaluate(element=>element.className).then(name=>/focus-page|maximi/.test(name)),place+' grows');await main.locator('.window-controls').first().getByRole('button').first().click();await page.waitForTimeout(150);}
      const shut=main.locator('.window-button.shut').first();assert.equal(await shut.count(),1,place+' can be closed');await shut.click();await page.waitForFunction(()=>location.hash==='#planner/room');
    }
  });
  for(const mode of ['room','plain','focus'])test('the timer and its buttons are in sight, '+mode,async t=>{
    const {person}=await visit(t,{list:false,open:false,look:'painted',width:1366,height:700});const {page,reload,main}=await person('Worker',{motion:false});await reload('planner/focus');await page.evaluate(mode=>localStorage.setItem('everforward-mode',mode),mode);await page.reload();
    const clock=main.locator('.hall [role=timer]').first();await clock.waitFor();assert.equal(await reached(clock),'');for(const name of ['Start','Take a break'])assert.equal(await reached(main.locator('.machine-keys').getByRole('button',{name,exact:true})),'',name);
  });
});
