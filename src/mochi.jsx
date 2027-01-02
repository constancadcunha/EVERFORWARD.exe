import React,{ useState } from 'react';
import { ArrowLeft,RefreshCw } from './glyphs.js';
import { kinds,shortDate } from './model';
import { TextButton } from './components';
import { SideSheet } from './page';
import { useDesk } from './desk';
import { Friend } from './pixels';
import { Proposals } from './companion';
import { aboutToday,asks,canRead,handOnly,helps,lookingAt,organize,patterns,prompts,readsPage,shown,stepsIn,toAppreciate } from './page-help.js';

/* Help with a page, from the companion. It only opens when someone asks, it says what it read, and its words stay outside the page. */
export function PageHelp({page,id,use,close}) {
  const {records,today,profile,edit,save,say}=useDesk(),name=profile?.mascot||'Mochi';
  const [what,setWhat]=useState(''),[ticked,setTicked]=useState([]),[ready,setReady]=useState(false),[turn,setTurn]=useState(()=>Math.floor(Math.random()*prompts.length)),[own,setOwn]=useState(''),[done,setDone]=useState('');
  const open=canRead(page,profile),choose=next=>{setWhat(next);setTicked([]);setDone('');setOwn('');setReady(!asks[next].length);};
  const seen=ready?shown(records,ticked,profile,id):[],from=ticked.map(item=>lookingAt[item][0].toLowerCase());
  const answer=lines=><ul className="help-lines">{lines.map(line=><li key={line}><span>{line}</span><TextButton onClick={()=>{use(line);close();}}>Write about this</TextButton></li>)}</ul>;
  const steps=what==='step'&&open?stepsIn(page.notes):[],kept=what==='appreciate'&&ready?toAppreciate(seen,turn):null,found=what==='patterns'&&ready?patterns([...seen,...ticked.includes('journal')&&open?[{kind:'journal',notes:page.notes,tags:page.tags,date:page.date,data:page.data}]:[]]):null;
  const closed=readsPage[what]&&!open,blank=readsPage[what]&&open&&!page.notes.trim();
  return <SideSheet file={name.toLowerCase()+'.room'} title={what?helps[what]:name+' can help, if you like'} close={close}>
    {!what?<><p>Nothing here reads your pages until you ask, and nothing is sent anywhere. These are simple rules on this device, not someone who understands you.</p><div className="help-list">{Object.entries(helps).map(([key,label])=><button type="button" className="button" key={key} onClick={()=>choose(key)}>{label}</button>)}</div></>:<>
      <button type="button" className="button plain back-to" onClick={()=>setWhat('')}><ArrowLeft size={14}/>Other ways to help</button>
      {closed?<p>This page is kept away from {name}. You can change that in the page’s details.</p>:blank?<p>{handOnly(page)?name+' can’t read handwriting. ':''}There are no typed words on this page yet.</p>:!ready?<><p>What may {name} look at for this? Only what you tick, and only now.</p>{asks[what].map(item=><label className="inline" key={item}><input type="checkbox" checked={ticked.includes(item)} onChange={event=>setTicked(event.target.checked?[...ticked,item]:ticked.filter(other=>other!==item))}/>{lookingAt[item][0]}</label>)}<div className="form-actions"><button type="button" className="primary" disabled={what==='patterns'&&!ticked.includes('journal')} onClick={()=>setReady(true)}>{ticked.length?'Look at these':'Carry on without'}</button></div>{what==='patterns'&&<small className="muted">Patterns need your journal pages. Pages and notebooks you keep away from {name} are left out.</small>}</>:<div className="help-said">
        <p className="help-by"><Friend kind={profile?.mascotKind} wears={profile?.mascotWears} size={30}/>{name} suggests</p>
        {what==='prompt'&&<><p className="help-prompt">{prompts[turn%prompts.length]}</p><div className="button-group"><button type="button" className="primary" onClick={()=>{use(prompts[turn%prompts.length]);close();}}>Write about this</button><button type="button" className="button" onClick={()=>setTurn(turn+1)}><RefreshCw size={14}/>Another one</button></div></>}
        {what==='today'&&answer(aboutToday(seen,today))}
        {what==='organize'&&<>{organize(page.notes).map(([title,lines])=><section key={title}><h3>{title}</h3><ul className="own-words">{lines.slice(0,12).map((line,index)=><li key={index}>{line}</li>)}</ul></section>)}<small className="muted">These are your own sentences, only sorted. The page hasn’t changed.</small></>}
        {what==='patterns'&&(found.lines.length?<><ul className="own-words">{found.lines.map(line=><li key={line}>{line}</li>)}</ul><small className="muted">These are counts. What they mean is yours to say.</small></>:<p>{found.pages<3?'There aren’t enough pages to compare yet. Three is where this begins.':'Nothing comes back often enough to mention.'}</p>)}
        {what==='appreciate'&&(kept?<><p className="help-prompt">{kept.title}</p><p className="muted">{kinds[kept.kind][0]}{kept.date?', '+shortDate(kept.date):''}. You kept this yourself.</p>{kept.notes&&<blockquote>{kept.notes.slice(0,300)}</blockquote>}<div className="button-group"><button type="button" className="button" onClick={()=>edit(kept.kind,kept)}>Open it</button><button type="button" className="button" onClick={()=>setTurn(turn+1)}><RefreshCw size={14}/>Another one</button></div></>:<p className="help-prompt">What is one small thing from today you’d be glad to have again?</p>)}
        {what==='step'&&(done?<p role="status">{done}</p>:steps.length?<><p>You wrote that you want to do this. Nothing becomes a task unless you keep it.</p><Proposals items={steps.map(title=>({kind:'task',title,date:'',links:id?[id]:[]}))} done={made=>setDone(made.length?'Kept in your planner, and connected to this page.':'Left as it was.')}/></>:<form className="form" onSubmit={async event=>{event.preventDefault();if(await save({kind:'task',title:own.trim(),links:id?[id]:[]},true,true)){setDone('Kept in your planner, and connected to this page.');say('');}}}><p>Nothing on this page sounds like a plan, and it doesn’t have to. If there is one small thing, write it here.</p><label>One small step<input maxLength={300} value={own} onChange={event=>setOwn(event.target.value)}/></label><button className="primary" disabled={!own.trim()}>Keep it as a task</button></form>)}
        {from.length>0&&<small className="muted">Looked at {from.join(' and ')}, on this device.</small>}</div>}</>}
    <small className="muted">{name} isn’t a therapist or a doctor. If things are heavy, please reach for someone you trust.</small></SideSheet>;
}
