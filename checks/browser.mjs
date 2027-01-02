// Shared by the browser checks. Each one drives the built app in the Chrome that is installed on this computer,
// against a real server with a temporary database.
import assert from 'node:assert/strict';
import { chromium,firefox,webkit } from 'playwright-core';
import { start } from '../test/helpers.mjs';

// `npm run check:safari` and `npm run check:firefox` run the same checks in WebKit, the engine inside Safari, and in Firefox.
// Each needs `npx playwright-core install webkit` or `firefox` once.
export const safari=process.env.CHECK_BROWSER==='webkit',fox=process.env.CHECK_BROWSER==='firefox';

// Only Chrome can print a page to a PDF file, so test PDFs come from there in either browser.
export async function printed(html) {
  const browser=await chromium.launch({channel:'chrome'});
  try{const page=await browser.newPage();await page.setContent(html);return await page.pdf();}finally{await browser.close();}
}

export async function visit(t,{env,width=1360,height=900,list=true,open=true,look,...options}={}) {
  const app=await start(t,env);
  const browser=safari?await webkit.launch():fox?await firefox.launch({firefoxUserPrefs:{'media.navigator.streams.fake':true,'media.navigator.permission.disabled':true,'media.autoplay.default':0}}):await chromium.launch({channel:'chrome',args:['--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--autoplay-policy=no-user-gesture-required','--disable-audio-output']});
  t.after(()=>browser.close());
  const problems=[];
  t.after(()=>assert.deepEqual(problems,[],'the page reported errors'));
  // Every person gets a separate browser profile, account and page.
  async function person(name='Tester',profile) {
    const context=await browser.newContext({viewport:{width,height},acceptDownloads:true,...options});
    const page=await context.newPage();
    page.setDefaultTimeout(6000);
    // WebKit calls a file that was still loading when the page was left an error. Chrome doesn't.
    page.on('pageerror',error=>safari&&/Importing a module script failed/.test(error.message)||problems.push(page.url().split('#')[1]+': '+error.message));
    page.on('console',message=>{if(message.type()==='error'&&!/Failed to load resource/.test(message.text()))problems.push(message.text().slice(0,300));});
    if(list)await page.addInitScript(()=>localStorage.setItem('everforward-start','list'));
    // Most checks are about what a page can do, so they start with every window open. `open:false` is the calm way the app begins.
    if(open)await page.addInitScript(()=>localStorage.setItem('everforward-panels','open'));
    if(look)await page.addInitScript(look=>localStorage.setItem('everforward-look',look),look);
    await page.goto(app.origin);
    const api=(path,method='GET',body)=>page.evaluate(async([path,method,body])=>{
      const response=await fetch('/api/'+path,{method,headers:body===undefined?{}:{'Content-Type':'application/json'},body:body===undefined?undefined:JSON.stringify(body)});
      const result=await response.json();
      if(!response.ok)throw new Error(method+' '+path+' '+JSON.stringify(body)?.slice(0,300)+': '+result.error);
      return result;
    },[path,method,body]);
    await api('register','POST',{name,email:name.toLowerCase()+'@example.test',password:'test-account-passphrase',timeZone:'Europe/Lisbon'});
    if(profile)await api('profile','PUT',profile);
    const add=(kind,title,rest={})=>api('records','POST',{kind,title,...rest});
    const records=async kind=>(await api('workspace')).records.filter(record=>!kind||record.kind===kind);
    const go=async path=>{
      for(let i=0;i<4&&await page.locator('[role=dialog],dialog').count();i++){await page.keyboard.press('Escape');await page.waitForTimeout(80);}
      await page.evaluate(path=>{location.hash=path;},path);
      await page.waitForTimeout(250);
    };
    const reload=async path=>{if(path)await page.evaluate(path=>{location.hash=path;},path);await page.reload();await page.locator('.folders,.mobile-tabs').first().waitFor({state:'attached'});await page.waitForTimeout(250);};
    const dialog=page.locator('[role=dialog],dialog').last(),main=page.locator('main');
    const sees=(...texts)=>Promise.all(texts.map(text=>main.getByText(text).filter({visible:true}).first().waitFor().catch(()=>{throw new Error('Not on the page: '+text);})));
    // A drop-down found by the words in front of it.
    const choose=(label,value)=>main.locator('label:has(select)').filter({hasText:new RegExp('^'+label)}).first().locator('select').selectOption(value);
    await page.reload();await page.locator('.folders,.mobile-tabs').first().waitFor({state:'attached'});
    const view=async name=>{await page.getByRole('button',{name:/\. View$/}).click();await page.locator('.mode-menu').getByRole('button',{name:new RegExp('^'+name)}).click();};
    return {view,choose,page,api,add,records,go,reload,dialog,main,sees,origin:app.origin,context};
  }
  return {app,person,browser};
}
export const today=()=>new Intl.DateTimeFormat('en-CA',{timeZone:'Europe/Lisbon'}).format(new Date());
export const shift=days=>{const date=new Date(today()+'T12:00:00Z');date.setUTCDate(date.getUTCDate()+days);return date.toISOString().slice(0,10);};
