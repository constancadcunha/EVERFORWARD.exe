// Fills in every control of every kind of record, saves it, reloads the page, and expects to find the same answers.
import test,{ describe } from 'node:test';
import assert from 'node:assert/strict';
import { shift,visit } from './browser.mjs';

// A tracker is designed in its own builder, which trackers.check.mjs covers.
// Water and the timer need no form, and the last line only opens the rest of the list.
const elsewhere=['Custom tracker','Focus timer'],notAKind=/^(A glass of water|Everything else|More for this section)/;
const control='input:not([type=file]),select,textarea';
async function answers(form) {
  return form.evaluate((form,control)=>{
    const found={};
    const put=(name,value)=>{let key=name,count=2;while(key in found)key=name+' #'+count++;found[key]=value;};
    for(const item of form.querySelectorAll(control)){
      const label=(item.getAttribute('aria-label')||[...item.closest('label')?.childNodes||[]].filter(node=>node.nodeType===3||node.tagName==='SMALL').map(node=>node.textContent).join(' ')).trim();
      if(/^Connect to another record/.test(label)||item.closest('.tag-field')||item.type==='radio'||item.closest('.word-own'))continue;
      put(label,item.type==='checkbox'?item.checked:item.value);
    }
    for(const field of form.querySelectorAll('.tag-field'))put('tags: '+field.querySelector('label').firstChild.textContent,[...field.querySelectorAll('.tag')].map(tag=>tag.textContent));
    for(const editor of form.querySelectorAll('[contenteditable=true]'))put('writing',editor.textContent);
    return found;
  },control);
}
async function fill(page,form,kind,round) {
  const done=new Set();
  // Choosing one answer can reveal another question, so look again until nothing is new.
  for(let pass=0;pass<4;pass++){
    await form.evaluate(form=>{for(const item of form.querySelectorAll('details'))item.open=true;});
    for(const add of await form.getByRole('button',{name:'Add a row'}).all())if(!pass)await add.click();
    // A category is a word to press, and an amount is a number in a box that also takes a comma.
    for(const group of await form.locator('.category-pick').all())if(!await group.locator('.word[aria-pressed=true]').count())await group.locator('.word').first().click();
    let fresh=0;
    for(const item of await form.locator(control).elementHandles()){
      if(!await item.evaluate(node=>node.isConnected))continue;
      const about=await item.evaluate(node=>{node.dataset.seen??=String(Math.random());return {key:node.dataset.seen,tag:node.tagName,type:node.type,money:Boolean(node.closest('.amount-box'))||node.inputMode==='decimal',label:(node.getAttribute('aria-label')||node.closest('label')?.textContent||'').trim(),disabled:node.disabled,min:node.min,max:node.max,step:node.step,tags:Boolean(node.closest('.tag-field')),options:node.options&&[...node.options].map(option=>option.value)};});
      if(done.has(about.key)||about.disabled||/^Connect to another record/.test(about.label))continue;
      done.add(about.key);fresh++;
      if(about.tags){await item.fill('one tag');await item.press('Enter');continue;}
      if(about.type==='radio')continue;if(about.money){await item.fill('7');continue;}
      if(about.type==='checkbox'){if(!/Completed\s*$|This was a nap|Recovery day/.test(about.label))await item.check();continue;}
      if(about.tag==='SELECT'){const values=about.options.filter(Boolean);if(values.length)await item.selectOption(about.label==='To account'?values.at(round?0:-1):about.label==='Currency'?'EUR':about.label==='Planning period'?values.at(round?-1:1):values.at(round?-1:0));continue;}
      const past=/Watched again|Listened|Date$/.test(about.label);
      const value={date:/^(Opens on|Repeat through|Return date|Ends|Until|Target date|Return)/.test(about.label)?shift(40):past?shift(-3):shift(0),time:/^Wake/.test(about.label)?'07:15':'09:30',url:'https://example.com/a-page',number:String(Math.min(Number(about.max)||7,Math.max(Number(about.min)||1,7)))}[about.type]??'Words for '+(about.label.slice(0,30)||kind);
      await item.fill(value);
    }
    for(const editor of await form.locator('[contenteditable=true]').all())if(!pass)await editor.fill('Words written here');
    if(!fresh)break;
  }
}
describe('the record editor',{concurrency:3},()=>{for(const [round,label] of [[0,'first'],[1,'last']])for(const part of [0,1])test('every record keeps every answer, with the '+label+' choice of each list, part '+(part+1),{timeout:240000},async t=>{
  // The second round starts the calm way, where a form shows its first questions and keeps the rest behind "More details".
  const {person}=await visit(t,{open:!round});
  const {page,add,records,reload,dialog}=await person('Writer');
  const goal=await add('goal','A linked goal',{goalPeriod:'five-year'});
  for(const [kind,title,rest] of [['project','A linked project'],['trip','A linked trip'],['habit','A linked habit',{data:{frequency:'Every day'}}],['task','A linked task'],['skill','A linked skill',{target:5}],['subject','A linked subject'],['course','A linked course'],['contact','A linked person'],['garment','A linked coat'],['recipe','A linked recipe'],['meal','A linked meal',{date:shift(0)}],['workoutPlan','A linked plan'],['account','A linked account',{amount:10}],['account','Another account',{amount:5}],['saving','A linked jar',{target:50,amount:0}],['debt','A linked debt',{amount:50}],['recurring','A linked bill',{amount:5,date:shift(3),recurrence:'monthly'}],['book','A linked book'],['hobby','A linked hobby']])await add(kind,title,rest);
  assert.ok(goal);
  await reload('home');
  const before=new Set((await records()).map(record=>record.id));
  const opener=page.locator('.toolbar').getByRole('button',{name:'New',exact:true});
  const menu=async()=>{await opener.click();const rest=dialog.locator('.quick-menu .fold-line[aria-expanded=false]');await dialog.locator('.quick-menu button').first().waitFor();while(await rest.count())await rest.first().click();};
  await menu();
  const listed=(await dialog.locator('.quick-menu button').allInnerTexts()).map(text=>text.trim()).filter(kind=>!elsewhere.includes(kind)&&!notAKind.test(kind));
  assert.ok(listed.length>70,'the New menu lists every kind');
  // Journal pages, letters and reflections are written on a page of their own. checks/journal.check.mjs looks after their answers.
  const pages=['Journal entry','Letter','Reflection'];for(const name of pages)assert.ok(listed.includes(name),name+' can be made from the New menu');
  const kinds=listed.filter((name,index)=>index%2===part&&!pages.includes(name));
  const kept=[],failures=[];
  for(const kind of kinds){
    if(!await dialog.locator('.quick-menu').count()){await page.keyboard.press('Escape');await menu();}
    try{
      await dialog.locator('.quick-menu button').filter({hasText:new RegExp('^\\s*'+kind.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\s*$')}).first().click();
      const form=dialog.locator('form.form').first();
      if(!await form.waitFor({timeout:2500}).then(()=>true,()=>false)){failures.push(kind+': no form');continue;}
      await fill(page,form,kind,round);
      const given=await answers(form);
      await form.getByRole('button',{name:/^Save /}).last().click();
      await form.waitFor({state:'detached',timeout:4000}).catch(async()=>{throw new Error('not saved: '+(await form.getByRole('alert').allInnerTexts()).join(' ')+' '+await form.evaluate(form=>[...form.querySelectorAll(':invalid')].map(item=>(item.getAttribute('aria-label')||item.closest('label')?.textContent||item.tagName)+' '+item.validationMessage).join('; ')));});
      const added=(await records()).find(record=>!before.has(record.id)&&!['taskLog','habitLog'].includes(record.kind));
      if(!added)throw new Error('nothing was stored');
      for(const record of await records())before.add(record.id);
      kept.push({kind,given,id:added.id,type:added.kind,title:added.title});
    }catch(error){failures.push(kind+': '+error.message.split('\n').slice(0,2).join(' ').slice(0,500));await page.keyboard.press('Escape');}
  }
  await reload('home');
  for(const {kind,given,title,type} of kept){
    try{
      await page.locator('.toolbar').getByRole('button',{name:/Search/}).first().click();
      await dialog.locator('.search-filters').evaluate(item=>{item.open=true;});
      await dialog.getByLabel('Search your workspace').fill(title);
      if(!await dialog.locator('.search-filters select').first().selectOption(type,{timeout:800}).catch(()=>0)){failures.push(kind+': not in search');await page.keyboard.press('Escape');continue;}
      await dialog.locator('.search-result').first().click();
      const form=dialog.locator('form.form').first();
      await form.waitFor({timeout:2500});
      const now=await answers(form);
      const lost=Object.entries(given).filter(([name,value])=>name!=='Completed'&&JSON.stringify(now[name])!==JSON.stringify(value)&&!(value&&now[name]&&Number(now[name])===Number(value))).map(([name,value])=>`${name}: gave ${JSON.stringify(value)}, found ${JSON.stringify(now[name])}`);
      if(lost.length)failures.push(kind+' lost '+lost.join(' | '));
    }catch(error){failures.push(kind+' reopening: '+error.message.split('\n')[0]);}
    for(let i=0;i<3&&await page.locator('[role=dialog],dialog').count();i++)await page.keyboard.press('Escape');
  }
  t.diagnostic(kept.length+' of '+kinds.length+' kinds saved and reopened, '+kept.reduce((sum,item)=>sum+Object.keys(item.given).length,0)+' answers compared');
  assert.deepEqual(failures,[]);
});});
