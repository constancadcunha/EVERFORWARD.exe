import assert from 'node:assert/strict';
import test from 'node:test';
import { horoscopeFor,moonLongitude,moonSign,signIds,signOf,signShapes } from '../src/horoscope.js';

test('the moon is where it really was: eclipses put it beside or across from the sun',()=>{
  // Total eclipses, with the moon's published place at the greatest eclipse. By noon it has moved a few degrees at most.
  assert.ok(Math.abs(moonLongitude('2024-04-08')-15.9)<1.5);assert.equal(moonSign('2024-04-08'),'aries');assert.equal(moonSign('2000-01-21'),'leo');assert.equal(moonSign('2025-03-14'),'virgo');
  assert.equal(horoscopeFor('leo','2024-04-08').phase,'New moon');assert.equal(horoscopeFor('leo','2025-03-14').phase,'Full moon');
});
test('a sign follows from a birthday, at the edges too, and is never guessed without one',()=>{
  assert.deepEqual(['1999-03-20','1999-03-21','1999-12-31','2000-01-19','2000-01-20','2000-02-29'].map(signOf),['pisces','aries','capricorn','capricorn','aquarius','pisces']);
  for(let day=0;day<366;day++)assert.ok(signOf(new Date(Date.UTC(2000,0,1+day)).toISOString().slice(0,10)));
  assert.equal(signOf(''),'');assert.equal(signOf(undefined),'');assert.equal(horoscopeFor('','2027-01-01'),null);
});
test('a horoscope is the same all day, new the next day, and never frightens or gives advice on health or money',()=>{
  for(const sign of signIds){let before='';for(let day=0;day<120;day++){const date=new Date(Date.UTC(2027,0,1+day)).toISOString().slice(0,10),found=horoscopeFor(sign,date);assert.deepEqual(found,horoscopeFor(sign,date));assert.ok(found.text&&found.line&&found.house>=1&&found.house<=12);assert.notEqual(found.text,before);before=found.text;assert.doesNotMatch(found.text+found.line,/danger|warning|beware|illness|invest|money|doctor|diagnos|bad luck/i);}
    const rows=signShapes[sign].split(' ');assert.ok(rows.every(row=>row.length===9));}
});
