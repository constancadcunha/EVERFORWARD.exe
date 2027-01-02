import assert from 'node:assert/strict';
import test from 'node:test';
import { iconsKnown,kindIcon,pageIcon } from '../src/icons.js';
import { kinds } from '../src/model.js';
import { desktopNames,iconNames } from '../src/scenes.js';
import { appsOf,worlds } from '../src/worlds.js';

test('every page, record and window has a picture that was really drawn',()=>{
  const {pages,kindIcons,dialogIcons,flat}=iconsKnown();
  for(const own of Object.values(pages))for(const name of typeof own==='string'?[own]:Object.values(own))assert.ok(iconNames.includes(name),name);
  for(const name of [...Object.values(kindIcons),...Object.values(dialogIcons)])assert.ok(iconNames.includes(name),name);
  for(const name of Object.values(flat))assert.ok(desktopNames.includes(name),name+' on the old desktop');
  for(const kind of Object.keys(kinds))assert.ok(kindIcons[kind],kind+' is a record without a picture');
});
test('what is unknown gets a folder, and only water is a glass of water',()=>{
  assert.equal(kindIcon('something new'),'projects');assert.equal(pageIcon('nowhere/at-all'),'projects');
  const {pages,kindIcons}=iconsKnown(),glass=[...Object.entries(pages).flatMap(([space,own])=>typeof own==='string'?[[space,own]]:Object.entries(own).map(([tab,name])=>[space+'/'+tab,name])),...Object.entries(kindIcons)].filter(([,name])=>name==='water').map(([id])=>id);
  assert.deepEqual(glass,['wellness/water','water']);
});
test('every wellness page is in the folder of trackers, or one of the four main places',()=>{
  const listed=appsOf('wellness').flatMap(([,list])=>list),open=new Set([...listed.map(({href})=>href.split('/')[1]),'room',...['today','all','insights']]);
  for(const id of Object.keys(worlds.wellness.tabs||worlds.wellness.pages||{}))assert.ok(open.has(id),id+' can be found');
  assert.equal(new Set(listed.map(({icon})=>icon)).size,listed.length,'no two trackers share a picture');
});
