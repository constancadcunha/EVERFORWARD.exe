// The two looks: the painted rooms someone starts with, and the old computer with its backgrounds and Start menu.
import test,{ describe } from 'node:test';
import assert from 'node:assert/strict';
import { visit } from './browser.mjs';

describe('desk',{concurrency:2},()=>{
  test('the painted rooms come first, and Settings changes the look and the background on this device',async t=>{
    const {person}=await visit(t,{list:false});const {page,main,go,reload,dialog}=await person('Robin',{motion:false}),shell=page.locator('.shell');
    assert.equal(await shell.getAttribute('data-look'),'painted');
    await go('journal');await main.locator('.scene-room').waitFor();assert.equal(await main.locator('.folder-icons').count(),0);
    await page.getByRole('button',{name:/^Settings/}).first().click();await dialog.getByRole('button',{name:'Look',exact:true}).or(dialog.getByRole('tab',{name:'Look',exact:true})).first().click();
    assert.equal(await dialog.getByLabel('Desktop background').count(),0);await dialog.getByLabel('Style').selectOption('os');assert.equal(await shell.getAttribute('data-look'),'os');
    await dialog.getByLabel('Desktop background').selectOption('waves');assert.equal(await shell.getAttribute('data-backdrop'),'waves');
    await page.keyboard.press('Escape');await reload('journal');await main.locator('.folder-room .folder-icons').waitFor();assert.equal(await page.locator('.scene-room').count(),0);assert.equal(await shell.getAttribute('data-backdrop'),'waves');
  });
  test('the Start menu opens any folder by keyboard',async t=>{
    const {person}=await visit(t,{list:false,look:'os'});const {page}=await person('Robin',{motion:false}),menu=page.locator('.start-menu');
    await menu.getByRole('button',{name:'Start'}).focus();await page.keyboard.press('Enter');await menu.getByRole('link',{name:'Wellness'}).focus();await page.keyboard.press('Enter');
    await page.waitForURL(/#wellness/);
  });
});
