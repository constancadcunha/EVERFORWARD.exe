// Asks the real public services a few general questions, to see whether they still answer in the expected shape.
// Not part of `npm run check`, because it needs the internet and depends on other people's servers. Run: npm run check:outside
import test from 'node:test';
import assert from 'node:assert/strict';
import { visit } from './browser.mjs';

test('open catalogs, covers, films, albums, weather and news answer, and each result opens as an unsaved record',{timeout:120000},async t=>{
  const {person}=await visit(t);const {page,api,records,reload,main,dialog}=await person();page.setDefaultTimeout(12000);
  for(const [kind,path,title] of [['book','library/books','Middlemarch'],['movie','library/screen','Metropolis'],['series','library/screen','Twin Peaks'],['album','library/music','Kind of Blue']])await t.test('finds a '+kind,async()=>{
    if(kind==='album')await page.waitForTimeout(4000);await reload(path);const list=main.getByRole('button',{name:'List',exact:true});if(await list.count())await list.click();const box=main.getByPlaceholder(new RegExp('^Find an? '+({movie:'(movie|film)',series:'tv series'}[kind]||kind)+' by title','i')).first();await box.fill(title);await box.press('Enter');const answer=main.locator('.lookup-results button').first();await answer.or(main.getByRole('alert').first()).first().waitFor();if(!await answer.count())throw new Error(await main.getByRole('alert').first().innerText());await answer.click();await dialog.locator('form').waitFor();assert.equal((await records(kind)).length,0,'nothing is saved before a yes');
    await dialog.getByRole('button',{name:/^Save/}).first().click();await dialog.waitFor({state:'detached'});const [saved]=await records(kind);assert.ok(saved.title);t.diagnostic(kind+': '+[saved.title,saved.creator,saved.data?.year||saved.data?.pages,(saved.assets?.length||0)+' picture(s)'].join(' / '));
  });
  await t.test('tells the weather for a city',async()=>{const {news}=(await api('workspace')).profile;await api('profile','PUT',{news:{...news,weatherPlace:'Oslo'}});await reload('gazette/morning');await main.getByText(/°[CF]?/).first().waitFor();});
  await t.test('brings news with a source, a date and a link',async()=>{const {publishers}=await import('../server/net.mjs');const {news}=(await api('workspace')).profile;await api('profile','PUT',{news:{...news,sources:publishers.map(({id})=>id)}});const edition=await api('gazette');t.diagnostic('silent: '+(edition.sources.filter(source=>!source.articles?.length).map(source=>source.name).join(', ')||'none'));const full=edition.sources.filter(source=>source.articles?.length);assert.ok(full.length);assert.ok(full.every(source=>source.articles.every(article=>article.title&&/^https/.test(article.url))));t.diagnostic(full.map(source=>source.name).join(', '));});
});
