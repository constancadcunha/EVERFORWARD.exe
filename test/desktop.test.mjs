import assert from 'node:assert/strict';
import test from 'node:test';
import { arrangeIcons,arrangeWindows,calmDesktop,deskForHour,deskSizes,leadOf,widthOf,desktopsOf,firstShortcuts,greetingFor,littleNote,placeOf,places,shortcutsOf,snapTo,spotOf,untouchedDesktop,views } from '../src/desktop.js';
import { start } from './helpers.mjs';

const overlap=boxes=>{const all=Object.entries(boxes);return all.flatMap(([a,one],index)=>all.slice(index+1).filter(([,two])=>one.x<two.x+two.w&&two.x<one.x+one.w&&one.y<two.y+two.h&&two.y<one.y+one.h).map(([b])=>a+' and '+b));};

const inside=(boxes,width,height)=>{for(const [id,box] of Object.entries(boxes))assert.ok(box.x>=0&&box.y>=0&&box.x+box.w<=width&&box.y+box.h<=height,id+' stays on the desktop '+JSON.stringify(box));};
test('windows find their own place, never cover each other and never leave the desktop; what doesn’t fit waits in the drawer',()=>{
  const ids=[...new Set(Object.values(views).flatMap(([,list])=>list))],cat={x:0,y:0,w:78,h:66};
  for(const [width,height] of [[640,400],[1030,373],[1113,433],[1684,700]]){
    const corner={...cat,x:width-78,y:height-66},{boxes,waiting}=arrangeWindows({ids,width,height,blocked:[corner]});
    assert.deepEqual([...Object.keys(boxes),...waiting].sort(),[...ids].sort(),'every window is somewhere');assert.deepEqual(overlap({...boxes,corner}),[],width+' wide');inside(boxes,width,height);
  }
  for(const [name,list] of Object.values(views))assert.deepEqual(arrangeWindows({ids:list,width:1030,height:412,heights:{morning:222,news:160,rituals:200,today:207,focus:116,projects:140,schedule:110,inbox:115,evening:290,daymemory:112,favorites:165,shelf:215,random:140,ahead:170}}).waiting,[],name+' needs no drawer');
});
test('each desktop has one leading window, the wide ones share its column, and the cottage stays in view',()=>{
  const heights={morning:250,news:180,rituals:190,today:250,focus:116,projects:140,schedule:110,inbox:115,evening:275,daymemory:112,favorites:190,shelf:150,random:140,ahead:170,calendar:279,'wide rituals':160,'wide projects':150,'wide shelf':150};
  for(const [width,height] of [[1113,464],[1656,724]])for(const [key,ids] of [['mine',calmDesktop.slice(1)],...Object.entries(views).map(([key,[,list]])=>[key,list])]){
    const sizes=deskSizes(key),{boxes,waiting}=arrangeWindows({ids,width,height,heights,sizes}),lead=boxes[leadOf(key,ids)];assert.deepEqual(waiting,[],key);assert.deepEqual([lead.x,lead.y,lead.w],[0,0,widthOf('expanded',width)],key);
    for(const box of Object.values(boxes)){assert.ok(box.w<=lead.w);assert.ok(box.x+box.w<width*.72,key+' leaves the right of the wallpaper free');}
  }
  const tight=arrangeWindows({ids:['today','calendar','rituals'],width:1030,height:365,heights,sizes:deskSizes('mine')});assert.deepEqual(tight.narrow,['rituals']);assert.deepEqual([tight.waiting,tight.boxes.rituals.y],[[],0],'without room underneath it stands beside');
  const chosen=arrangeWindows({ids:['today','calendar','rituals'],width:1030,height:365,heights,sizes:deskSizes('mine'),spots:{rituals:{x:0,y:0,w:0,h:0,min:false,placed:false,size:'expanded'}}});assert.deepEqual(chosen.narrow,[],'a size someone chose is kept');
});
test('a window that was moved keeps its place, pushes others aside, and comes back onto a smaller screen',()=>{
  const spot=spotOf({x:900,y:120,w:300,h:200},1200,{w:300});assert.equal(spot.x,1);assert.equal(spot.placed,true);
  const there=width=>arrangeWindows({ids:['today'],width,height:500,spots:{today:spot}}).boxes.today;
  assert.equal(there(1200).x,900);assert.equal(there(700).x,400);assert.equal(there(200).w,200);assert.equal(there(1200).y,120);
  const same={...spotOf({x:0,y:0,w:288,h:200},1000)},{boxes}=arrangeWindows({ids:['today','rituals'],width:1000,height:500,spots:{today:same,rituals:same},first:'rituals'});assert.deepEqual([boxes.rituals.x,boxes.rituals.y],[0,0],'the one just moved wins');assert.deepEqual(overlap(boxes),[]);
  assert.equal(snapTo(39,900),32);assert.equal(snapTo(895,900),900);assert.equal(snapTo(-5,900),0);
  const tall=arrangeWindows({ids:['today'],width:600,height:300,heights:{today:900}}).boxes.today;assert.equal(tall.h,300,'a long list scrolls inside its window');
});
test('icons keep to their squares, and windows keep off the icons',()=>{
  const items=[...firstShortcuts.map(id=>({id})),{id:'budget',c:4,r:2},{id:'habits',c:4,r:2},{id:'sleep',c:50,r:50}],cells=arrangeIcons(items,1113,433);
  assert.equal(Object.keys(cells).length,items.length);assert.equal(new Set(Object.values(cells).map(at=>at.c+':'+at.r)).size,items.length);assert.deepEqual([cells.budget.c,cells.budget.r],[4,2]);inside(cells,1113,433);
  const {boxes}=arrangeWindows({ids:['today','calendar','rituals'],width:1113,height:433,blocked:Object.values(cells)});assert.deepEqual(overlap({...cells,...boxes}),[]);
});
test('a desktop can suit the hour, be renamed, and lead to any page',()=>{
  const friday='2027-01-01',sunday='2027-01-03';assert.deepEqual(['07:00','12:00','20:00','01:00','03:00'].map(clock=>deskForHour(clock,friday)),['morning','work','evening','evening','mine']);assert.equal(deskForHour('12:00',sunday),'mine');
  assert.deepEqual(desktopsOf({deskNames:{work:'Studio'},desktops:[{id:'my-sea',name:'By the sea'}]}).map(item=>item.name),['My Desktop','Morning','Studio','Evening','Personal','By the sea']);
  const pages={wellness:{pages:{water:['Water']}}};assert.equal(placeOf('wellness/water',pages)[0],'Water');assert.equal(placeOf('wellness/nowhere',pages),null);
});

test('the greeting follows the hour, and a note never mentions what was missed or reads the calendar without permission',()=>{
  assert.equal(greetingFor('Ada','08:10'),'Good morning, Ada.');assert.equal(greetingFor('Ada','13:00'),'Good afternoon, Ada.');assert.equal(greetingFor('','19:00'),'Good evening.');assert.equal(greetingFor('Ada','02:00'),'It’s quiet out, Ada.');
  const upcoming=[{title:'Dentist',occurrence:'2027-01-01',time:'15:00'}],note=topics=>littleNote({profile:{companion:{topics}},clock:'10:00',today:'2027-01-01',upcoming});
  assert.match(note(['schedule']),/Dentist/);assert.doesNotMatch(note([]),/Dentist/);
  for(let hour=0;hour<24;hour++)assert.doesNotMatch(littleNote({profile:{},clock:String(hour).padStart(2,'0')+':00',today:'2027-01-02'}),/miss|forgot|streak|haven’t|should/i);
});

test('only a desktop nobody changed is replaced by the calm one',()=>{
  const first=['today','wellness','future','journal','calendar','companion','habits'];
  assert.ok(untouchedDesktop(first,{}));assert.ok(!untouchedDesktop([...first].reverse(),{}));assert.ok(!untouchedDesktop(first,{calendar:'wide'}));
  assert.deepEqual(shortcutsOf({}).map(item=>item.id),firstShortcuts);assert.deepEqual(shortcutsOf({shortcuts:[]}),[]);for(const id of firstShortcuts)assert.ok(places[id]);
});

test('each account keeps its own desktop, and the server refuses what does not belong there',async t=>{
  const app=await start(t),one=await app.register('One'),two=await app.register('Two');
  const mine={desk:{mine:{today:{x:.5,y:40,w:300,h:220,min:true,placed:true,size:'compact'}},evening:{},'my-sea':{}},viewWidgets:{evening:['mood']},shortcuts:[{id:'jar',name:'Little things',c:2,r:1},{id:'wellness/water',name:''}],scenery:'dusk',desktops:[{id:'my-sea',name:'By the sea'}],deskNames:{work:'Studio'},launcher:'icons',deskLooks:{evening:{scenery:'stars'},work:{light:'night'},personal:{scenery:'mine',light:'dusk'}},sign:'leo'};
  await app.request('profile',{method:'PUT',cookie:one,body:mine});
  const {profile}=await app.json('workspace',{cookie:one});for(const [key,value] of Object.entries(mine))assert.deepEqual(profile[key],value,key);
  const other=(await app.json('workspace',{cookie:two})).profile;assert.deepEqual(other.desktopWidgets,calmDesktop);assert.deepEqual(other.desk,{});assert.equal(other.shortcuts,null);assert.equal(other.scenery,null);
  for(const body of [{desk:{attic:{}}},{desk:{mine:{today:{x:4,y:0,w:0,h:0,min:false,placed:true}}}},{shortcuts:[{id:'nowhere',name:''}]},{scenery:'moon'},{desktops:[{id:'mine',name:'Another'}]},{deskNames:{attic:'x'}},{launcher:'dock'},{sign:'dragon'},{deskLooks:{attic:{}}},{deskLooks:{work:{light:'neon'}}},{viewWidgets:{evening:['nonsense']}}])await app.request('profile',{method:'PUT',cookie:one,body,expected:400});
});
