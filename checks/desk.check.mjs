// The old computer: the look, its backgrounds, the Start menu, and the way back to the painted rooms.
import test,{ describe } from 'node:test';
import assert from 'node:assert/strict';
import { visit } from './browser.mjs';

describe('desk',{concurrency:2},()=>{
  test('it is the first thing someone sees, and Settings changes the look and the background on this device',async t=>{
    const {person}=await visit(t,{list:false});const {page,main,go,reload,dialog}=await person('Robin',{motion:false}),shell=page.locator('.shell');
    assert.equal(await shell.getAttribute('data-look'),'os');
    await go('journal');await main.locator('.folder-room .folder-icons').waitFor();assert.equal(await page.locator('.scene-room').count(),0);
    await page.getByRole('button',{name:/^Settings/}).first().click();await dialog.getByRole('button',{name:'Look',exact:true}).or(dialog.getByRole('tab',{name:'Look',exact:true})).first().click();
    await dialog.getByLabel('Desktop background').selectOption('waves');assert.equal(await shell.getAttribute('data-backdrop'),'waves');
    await dialog.getByLabel('Style').selectOption('painted');assert.equal(await shell.getAttribute('data-look'),'painted');assert.equal(await dialog.getByLabel('Desktop background').count(),0);
    await page.keyboard.press('Escape');await reload('journal');await main.locator('.scene-room').waitFor();
    await page.evaluate(()=>localStorage.setItem('everforward-look','os'));await reload('journal');await main.locator('.folder-icons').waitFor();assert.equal(await shell.getAttribute('data-backdrop'),'waves');
  });
  test('the Start menu opens any folder by keyboard',async t=>{
    const {person}=await visit(t,{list:false});const {page}=await person('Robin',{motion:false}),menu=page.locator('.start-menu');
    await menu.getByRole('button',{name:'Start'}).focus();await page.keyboard.press('Enter');await menu.getByRole('link',{name:'Wellness'}).focus();await page.keyboard.press('Enter');
    await page.waitForURL(/#wellness/);
  });
});
