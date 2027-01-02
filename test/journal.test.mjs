import assert from 'node:assert/strict';
import test from 'node:test';
import { journalFromText } from '../src/documents.js';
import { letterState,permitted,veiled } from '../src/engine.js';
import { mergePages,meanMood,moodsByDay } from '../src/pages.js';
import { addDays } from '../src/dates.js';
import { readsPage } from '../src/page-help.js';
import { start } from './helpers.mjs';

const today='2027-01-02';
const letter=(data,more={})=>({id:'l1',kind:'letter',title:'For the day it rains',notes:'The key is under the blue pot.',tags:['home'],assets:['a1'],links:[],date:'2026-06-01',data:{html:'<p>The key is under the blue pot.</p>',...data},...more});

test('a letter is a draft, sealed, ready, opened or simply kept',() => {
  assert.equal(letterState(letter({draft:true,opens:addDays(today,5)}),today),'draft');
  assert.equal(letterState(letter({opens:addDays(today,1)}),today),'sealed');
  assert.equal(letterState(letter({opens:today}),today),'ready');
  assert.equal(letterState(letter({opens:today,opened:today}),today),'opened');
  assert.equal(letterState(letter({}),today),'kept');
});
test('a sealed letter gives nothing of itself away until its day',() => {
  const hidden=veiled(letter({opens:addDays(today,1),stamp:'star'}),today),words=JSON.stringify(hidden);
  for(const secret of ['rains','blue pot','home','a1'])assert.ok(!words.includes(secret),secret);
  assert.equal(hidden.data.stamp,'star');
  assert.equal(veiled(letter({opens:today}),today).title,'For the day it rains');
});
test('pages in a notebook that is closed to the companion are left out',() => {
  const page=(title,notebook,data={})=>({id:title,kind:'journal',title,data:{notebook,...data}});
  const seen=permitted([page('One','Studio'),page('Two','Family'),page('Three','Studio',{private:true})],['journal'],['Family']);
  assert.deepEqual(seen.map(entry=>entry.title),['One']);
});
test('two versions of a page are joined when they changed different things',() => {
  const base={title:'A',notes:'one',date:today,tags:[],assets:[],links:[],data:{html:'<p>one</p>'}};
  const joined=mergePages(base,{...base,notes:'one two',data:{html:'<p>one two</p>'}},{...base,title:'B'});
  assert.ok(!joined.clash);assert.equal(joined.page.title,'B');assert.equal(joined.page.notes,'one two');
});
test('moods of a day are averaged, and a day without one has none',() => {
  const moods=moodsByDay([{kind:'checkin',date:today,rating:5,created:'1'},{kind:'checkin',date:today,rating:2,created:'2'},{kind:'journal',date:today}]);
  assert.equal(meanMood(moods.get(today)),4);assert.equal(meanMood(moods.get(addDays(today,-1))),0);
});
test('the journal’s own Markdown is read back with its dates, notebooks, tags and formatting',() => {
  const text='# The ferry\n\n2026-12-31 · Free writing · Notebook: Trips · #sea #ana\n\nWe **nearly** missed it.\n\n## What I kept\n\n- [x] The ticket\n- [ ] The drawing\n\n---\n\nA [map](https://example.org/map) and 2 \\* 3 <b>.\n\n---\n\n# Saturday 2 January\n\n2027-01-02\n\nOne line.\n';
  const pages=journalFromText(text,today);
  assert.equal(pages.length,2);
  assert.deepEqual([pages[0].title,pages[0].date,pages[0].data.notebook,pages[0].data.format,pages[0].tags],['The ferry','2026-12-31','Trips','Free writing',['sea','ana']]);
  assert.match(pages[0].data.html,/<b>nearly<\/b>.*<h2>What I kept<\/h2><ul data-list="check"><li data-done="1">The ticket<\/li><li>The drawing<\/li><\/ul><hr>/);
  assert.match(pages[0].data.html,/<a href="https:\/\/example.org\/map">map<\/a> and 2 \* 3 &lt;b&gt;/);
  assert.equal(pages[1].notes,'One line.');
  assert.equal(journalFromText('1 March 2026\nAn older diary\n2 March 2026\nAnother day',today).length,2);
});
test('nothing that can run is taken from an imported page',() => {
  const [page]=journalFromText('# Odd\n\n2026-12-31\n\n<script>alert(1)</script> [x](javascript:alert(1))\n',today);
  assert.ok(!/<script|href="javascript/.test(page.data.html));
});
test('the same journal can be brought in twice without doubling it',async t => {
  const app=await start(t),cookie=await app.register('Robin'),records=journalFromText('# The ferry\n\n2026-12-31\n\nWe nearly missed it.\n',today);
  const send=()=>app.json('import',{method:'POST',cookie,body:records});
  assert.equal((await send()).added.length,1);const again=await send();
  assert.equal(again.skipped,1);assert.equal((await app.all(cookie)).filter(entry=>entry.title==='The ferry').length,1);
});
test('helpers that read a page say so',()=>assert.ok(readsPage.organize&&readsPage.step));
