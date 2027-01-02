import React,{ useEffect,useRef,useState } from 'react';
import { HoldButton } from './motion';
import { ArrowDown,ArrowLeft,ArrowRight,ArrowUp,Plus,Send,Trash2 } from './glyphs.js';
import { api,kinds,plural,shortDate } from './model';
import { Dictate } from './rich';
import { Empty,Tabs,TextButton } from './components';
import { Failure } from './forms';
import { useDesk } from './desk';
import { proposeCapture } from './capture';
import { guidedReply,guidePrompts,intentOf } from './guide';
import { topics } from './engine';
import { Pixel,Room,defaultRoom,furniture,moods,isPainted,nameOf,spriteWidth } from './pixels';
import { roomMood } from './home';

const withDates=['task','event','goal','transaction','water','sleep','checkin','workout','meal','memory','reminder','journal','reflection','assignment','book','movie','trip','tripItem'];
const amountNames={transaction:'Amount (negative for spending)',water:'Glasses',sleep:'Hours',workout:'Minutes'};
// Suggestions stay editable until someone confirms them, and can be undone together afterwards.
export function Proposals({items,done}) {
  const {save,remove,records,today,clock,say}=useDesk();
  const [rows,setRows]=useState(()=>items.map(item=>({...item,keep:true,id:crypto.randomUUID()})));
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const change=(id,values)=>setRows(current=>current.map(row=>row.id===id?{...row,...values}:row));
  const kept=rows.filter(row=>row.keep&&row.title.trim());
  async function confirm(){
    setBusy(true);setError('');
    const made=[],byKey=new Map();let failed=0;
    for(const {id,keep,key,refs,...row} of kept){
      const parent=row.parent||byKey.get(refs?.parent)?.id;
      let entry={...row,...(parent?{parent}:{})};
      // A milestone belongs to a goal. Without one, the step is still useful as a task.
      if(entry.kind==='milestone'&&!parent)entry={kind:'task',title:entry.title,notes:entry.notes,date:entry.date};
      if(entry.kind==='reminder')entry={...entry,date:entry.date||today,time:entry.time||clock};
      if(['event','transaction','water','sleep','checkin'].includes(entry.kind)&&!entry.date)entry.date=today;
      const saved=await save(entry,true,true);
      if(!saved){failed++;continue;}
      made.push(saved);if(key)byKey.set(key,saved);
    }
    setBusy(false);
    if(failed&&!made.length){setError('These could not be saved. Check the details and try again.');return;}
    say(plural(made.length,'suggestion')+' saved.'+(failed?' '+failed+' could not be saved.':''),async()=>{for(const entry of made.reverse())await remove(entry,true,true);});
    done(made);
  }
  return <div className="revision proposals"><strong>Review before saving</strong><ul className="proposal-list">{rows.map(row=><li key={row.id} className={row.keep?'':'skipped'}><label className="inline"><input type="checkbox" checked={row.keep} onChange={event=>change(row.id,{keep:event.target.checked})}/>{kinds[row.kind][0]}</label><input aria-label={'Name of this '+kinds[row.kind][0].toLowerCase()} value={row.title} maxLength={500} disabled={!row.keep} onChange={event=>change(row.id,{title:event.target.value})}/>
    {withDates.includes(row.kind)&&<input type="date" aria-label={'Date for '+row.title} value={row.date||''} disabled={!row.keep} onChange={event=>change(row.id,{date:event.target.value})}/>}
    {['event','reminder'].includes(row.kind)&&<input type="time" aria-label={'Time for '+row.title} value={row.time||''} disabled={!row.keep} onChange={event=>change(row.id,{time:event.target.value})}/>}
    {amountNames[row.kind]&&<label className="compact">{amountNames[row.kind]}<input type="number" step="0.01" value={row.amount??''} disabled={!row.keep} onChange={event=>change(row.id,{amount:Number(event.target.value)})}/></label>}
    {row.parent&&<small>For {records.find(entry=>entry.id===row.parent)?.title||'a linked goal'}</small>}{row.notes&&<small>{row.notes.slice(0,200)}</small>}</li>)}</ul>
    <Failure text={error}/><div className="form-actions"><button data-busy={busy||undefined} type="button" className="primary" disabled={busy||!kept.length} onClick={confirm}>{busy?'Saving…':'Save '+plural(kept.length,'item')}</button><button type="button" className="button plain" disabled={busy} onClick={()=>done([])}>No, thanks</button></div></div>;
}

const contextKinds=['goal','milestone','task','event','habit','project','skill','companionMemory'];
const privateKinds=['journal','reflection','checkin','water','sleep','workout','meal'];
function Talk({mood,corner}) {
  const {records,today,clock,profile,save,edit,open}=useDesk();
  const name=profile?.mascot||'Mochi';
  // In the corner, a few suggestions that fit the hour. The rest are one press away.
  const [more,setMore]=useState(false),hour=Number(clock.slice(0,2)),fitting=hour<12?['plan','next','routine','overwhelm']:hour<18?['next','breakdown','overwhelm','goals']:['reflect','suggest','discuss','week'];
  const settings=profile?.companion||{topics:[],history:false,memory:true};
  const earlier=records.filter(entry=>entry.kind==='companionChat').slice(0,6).reverse();
  const [lines,setLines]=useState(()=>settings.history?earlier.map(entry=>({user:entry.notes,text:entry.reply,past:true})):[]);
  const [draft,setDraft]=useState('');
  const [available,setAvailable]=useState(false);
  const [ai,setAi]=useState(false);
  const [context,setContext]=useState([]);
  const [sensitive,setSensitive]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [private_,setPrivate]=useState(false);
  const end=useRef();
  useEffect(()=>{if(profile)api('companion').then(result=>setAvailable(result.enabled)).catch(()=>{});},[Boolean(profile)]);
  useEffect(()=>{if(lines.some(line=>!line.past))end.current?.scrollIntoView({block:'nearest'});},[lines]);
  const update=(index,values)=>setLines(current=>current.map((line,i)=>i===index?{...line,...values}:line));
  async function add(user,reply){
    setLines(current=>[...current,{user,...reply}].slice(-20));
    if(settings.history&&!private_&&!reply.care)await save({kind:'companionChat',title:'Companion conversation',notes:user,reply:reply.text.slice(0,8000),date:today},true,true);
  }
  const answer=(intent,user,subject)=>add(user,guidedReply(intent,{records,today,clock,profile,text:user,subject}));
  async function send(event){
    event.preventDefault();
    const text=draft.trim();
    if(!text||busy)return;
    setError('');
    const intent=intentOf(text);
    const capture=proposeCapture(text,today,records);
    if(capture){setDraft('');await add(text,{text:'I can write that down. Does this look right?',proposals:[capture]});return;}
    if(!ai||intent==='care'||intent==='remember'){setDraft('');await answer(intent,text);return;}
    const past=lines.filter(line=>line.ai).slice(-4).flatMap(line=>[{role:'user',content:line.user.slice(0,1500)},{role:'assistant',content:line.text.slice(0,1500)}]);
    setBusy(true);
    try{
      const result=await api('companion','POST',{allowProvider:true,messages:[...past,{role:'user',content:text}],context,allowSensitive:sensitive,today});
      setDraft('');await add(text,{text:result.reply,proposals:result.proposals?.length?result.proposals:undefined,ai:true});
    }catch(failure){setError(failure.message);}
    finally{setBusy(false);}
  }
  function act(action){
    if(action.open)open(action.open,action.fields);
    else if(action.record){const entry=records.find(item=>item.id===action.record);if(entry)edit(entry.kind,entry);}
    else edit(action.edit,null,action.defaults);
  }
  const closed=profile?.companion?.closedNotebooks||[],shareable=records.filter(entry=>!entry.data?.private&&!closed.includes(entry.data?.notebook)&&(contextKinds.includes(entry.kind)||sensitive&&privateKinds.includes(entry.kind))).slice(0,150);
  return <>{!corner&&<div className="room-frame"><Room profile={profile} mood={busy?'thinking':mood} height={260} size={74}/></div>}
    {available&&<label className="inline"><input type="checkbox" checked={ai} disabled={busy} onChange={event=>setAi(event.target.checked)}/>Use AI for this conversation</label>}
    {ai&&<details className="revision"><summary>What gets sent to OpenAI</summary><p>Your message, the last few replies{settings.topics.length?', up to 70 short records from '+settings.topics.map(id=>topics[id][0].toLowerCase()).join(', '):''}{settings.memory?', and the memories you approved':''}. Nothing else is shared.</p><TextButton onClick={()=>open('settings',{start:'companion'})}>Change what I can read</TextButton>
      <p>You can also hand over specific records for this conversation ({context.length} of 8).</p><label className="inline"><input type="checkbox" checked={sensitive} onChange={event=>{setSensitive(event.target.checked);if(!event.target.checked)setContext(context.filter(id=>contextKinds.includes(records.find(entry=>entry.id===id)?.kind)));}}/>Include journal and wellness records in this list</label>
      <div className="dependency-list">{shareable.map(entry=><label key={entry.id} className="inline"><input type="checkbox" checked={context.includes(entry.id)} disabled={context.length>=8&&!context.includes(entry.id)} onChange={event=>setContext(event.target.checked?[...context,entry.id]:context.filter(id=>id!==entry.id))}/>{entry.title} · {kinds[entry.kind][0]}</label>)}</div></details>}
    <div className="companion-chat" aria-live="polite">{!lines.length&&<p><strong>{name}</strong> How would you like to begin?</p>}{lines.map((line,index)=><div key={index} className={line.past?'past-line':''}><p className="chat-user">{line.user}</p><p><strong>{name}</strong> {line.text}</p>
      {line.permission&&<TextButton onClick={()=>open('settings',{start:'companion'})}>Choose what {name} can read</TextButton>}
      {!!line.choices?.length&&<select aria-label={line.about==='discuss'?'Choose something to talk about':'Choose something to break down'} value="" onChange={event=>{const item=line.choices.find(choice=>choice.id===event.target.value);if(item)answer(line.about||'breakdown',(line.about==='discuss'?'Let’s talk about ':'Break down ')+item.title,item.id);}}><option value="">Choose one</option>{line.choices.map(item=><option key={item.id} value={item.id}>{item.title}</option>)}</select>}
      {!!line.actions?.length&&<div className="action-list">{line.actions.map(action=><TextButton key={action.label} onClick={()=>act(action)}>{action.label}</TextButton>)}</div>}
      {!!line.proposals?.length&&<Proposals items={line.proposals} done={made=>update(index,{proposals:null,note:made.length?plural(made.length,'item')+' saved.':'Left as it was.'})}/>}{line.note&&<small className="muted">{line.note}</small>}
      {!!line.used?.length&&<small className="muted">Worked out from your {line.used.map(item=>item.toLowerCase()).join(' and ')}.</small>}</div>)}<span ref={end}/></div>
    <form className="form-inline" onSubmit={send}><input aria-label="Message companion" value={draft} maxLength={1500} placeholder="Tell me something, or ask" onChange={event=>setDraft(event.target.value)} disabled={busy}/><Dictate compact onText={words=>setDraft(current=>[current,words].filter(Boolean).join(' ').slice(0,1500))}/><button data-busy={busy||undefined} className="primary" aria-label="Send" disabled={!draft.trim()||busy}>{busy?'Thinking…':<Send size={15}/>}</button></form>
    <Failure text={error}/>
    <div className="tag-list">{Object.entries(guidePrompts).filter(([id])=>!corner||more||fitting.includes(id)).map(([id,label])=><button type="button" className="button" key={id} disabled={busy} onClick={()=>answer(id,label)}>{label}</button>)}{corner&&!more&&<button type="button" className="button plain" onClick={()=>setMore(true)}>More ideas</button>}</div>
    {settings.history?<label className="inline"><input type="checkbox" checked={private_} onChange={event=>setPrivate(event.target.checked)}/>Don’t save this conversation</label>:<small className="muted">Conversations aren’t kept. You can change that in Settings.</small>}
    <small className="muted">{name} is a planning companion, not a therapist, doctor or financial adviser.</small></>;
}
function MemoryBook() {
  const {records,profile,edit,remove,saveSettings,refresh,say,open}=useDesk();
  const [confirm,setConfirm]=useState(false);
  const [error,setError]=useState('');
  const memories=records.filter(entry=>entry.kind==='companionMemory');
  const history=records.filter(entry=>entry.kind==='companionChat');
  const settings=profile?.companion;
  if(!settings)return <Empty>Sign in to keep memories.</Empty>;
  return <><h3>What I remember</h3><p className="muted">Only what you added or approved. Edit or delete anything here.</p>
    <label className="inline"><input type="checkbox" checked={settings.memory} onChange={event=>saveSettings({companion:{...settings,memory:event.target.checked}})}/>Use these memories in AI conversations</label>
    {memories.map(entry=><div className="trip-line" key={entry.id}><button className="card-title" onClick={()=>edit('companionMemory',entry)}>{entry.title}</button><small>{entry.data?.type}</small><button className="square" aria-label={'Forget '+entry.title} onClick={()=>remove(entry,true)}><Trash2 size={13}/></button></div>)}{!memories.length&&<Empty>Say “Remember that…” or add one yourself.</Empty>}<TextButton icon={Plus} onClick={()=>edit('companionMemory')}>Add a memory</TextButton>
    <h3>What I can read</h3><p>{settings.topics.length?settings.topics.map(id=>topics[id][0]).join(', '):'Nothing is here so far.'}</p><TextButton onClick={()=>open('settings',{start:'companion'})}>Change permissions</TextButton>
    <h3>Our conversations</h3><p className="muted">{settings.history?settings.retentionDays?'Kept for '+settings.retentionDays+' days.':'Kept until you delete them.':'New conversations aren’t saved.'}</p>
    {history.slice(0,30).map(entry=><details key={entry.id} className="revision"><summary>{shortDate(entry.date)} · {entry.notes.slice(0,80)}</summary><p className="chat-user">{entry.notes}</p><p>{entry.reply}</p><button className="button plain danger-text" onClick={()=>remove(entry,true)}>Delete this one</button></details>)}{!history.length&&<Empty>No saved conversations.</Empty>}
    {!!history.length&&(confirm?<div className="form-actions"><span>Delete all {history.length} saved turns?</span><button className="button" onClick={()=>setConfirm(false)}>Cancel</button><HoldButton onConfirm={async()=>{try{await api('companion/history','DELETE');await refresh();setConfirm(false);say('The conversations are deleted.');}catch(failure){setError(failure.message);}}}>Hold to delete them</HoldButton></div>:<button className="button plain danger-text" onClick={()=>setConfirm(true)}>Delete all conversations</button>)}<Failure text={error}/></>;
}
const walls={painted:'Painted room',cream:'Cream',blue:'Powder blue',stripes:'Stripes',rose:'Rose',sage:'Sage',night:'Night'};
const floors={wood:'Wood',checker:'Checkerboard',rug:'Carpet',tile:'Tile'};
export function RoomEditor() {
  const {profile,saveSettings,open}=useDesk();
  const kept=profile?.room||{wall:'cream',floor:'wood',items:[]};
  const [room,setRoom]=useState(isPainted(profile?.room)?{wall:'painted',floor:'wood',items:kept.items}:{...kept,items:kept.items.length?kept.items:defaultRoom});
  const [selected,setSelected]=useState('');
  const [busy,setBusy]=useState(false);
  const area=useRef();
  const drag=useRef(null);
  const clamp=value=>Math.round(Math.max(0,Math.min(100,value))*10)/10;
  const move=(id,x,y)=>setRoom(current=>({...current,items:current.items.map(item=>item.id===id?{...item,x:clamp(x),y:clamp(y)}:item)}));
  const current=room.items.find(item=>item.id===selected);
  const nudge=(dx,dy)=>current&&move(current.id,current.x+dx,current.y+dy);
  if(!profile)return <Empty>Sign in to decorate.</Empty>;
  return <><div className={'pixel-room room-editor'+(room.wall==='painted'?' painted':'')} ref={area} data-wall={room.wall} data-floor={room.floor}>{room.items.map(item=><button type="button" key={item.id} className={'room-item'+(item.id===selected?' selected':'')} style={{left:item.x+'%',top:item.y+'%'}} aria-pressed={item.id===selected} aria-label={nameOf(item.sprite)+'. Drag, or use the arrow keys to move.'} onClick={()=>setSelected(item.id)}
      onPointerDown={event=>{setSelected(item.id);drag.current={id:item.id,rect:area.current.getBoundingClientRect(),dx:event.clientX,dy:event.clientY,x:item.x,y:item.y};event.currentTarget.setPointerCapture(event.pointerId);}}
      onPointerMove={event=>{const active=drag.current;if(active?.id===item.id)move(item.id,active.x+(event.clientX-active.dx)*100/active.rect.width,active.y+(event.clientY-active.dy)*100/active.rect.height);}}
      onPointerUp={()=>{drag.current=null;}} onPointerCancel={()=>{drag.current=null;}}
      onKeyDown={event=>{const step={ArrowLeft:[-3,0],ArrowRight:[3,0],ArrowUp:[0,-4],ArrowDown:[0,4]}[event.key];if(step){event.preventDefault();move(item.id,item.x+step[0],item.y+step[1]);}if(['Delete','Backspace'].includes(event.key))setRoom({...room,items:room.items.filter(other=>other.id!==item.id)});}}><Pixel name={item.sprite} size={spriteWidth(item.sprite)}/></button>)}</div>
    <div className="item-tools">{current?<><strong>{nameOf(current.sprite)}</strong>{[[ArrowLeft,-3,0,'left'],[ArrowRight,3,0,'right'],[ArrowUp,0,-4,'up'],[ArrowDown,0,4,'down']].map(([Icon,x,y,label])=><button type="button" className="square" key={label} aria-label={'Move '+label} onClick={()=>nudge(x,y)}><Icon size={13}/></button>)}<button type="button" className="button" onClick={()=>{setRoom({...room,items:room.items.filter(item=>item.id!==selected)});setSelected('');}}>Put away</button></>:<span className="muted">Choose something in the room to move it.</span>}</div>
    <div className="form-grid"><label>Wallpaper<select value={room.wall} onChange={event=>setRoom({...room,wall:event.target.value})}>{Object.entries(walls).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label><label>Floor<select value={room.floor} onChange={event=>setRoom({...room,floor:event.target.value})}>{Object.entries(floors).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label></div>
    {Object.entries(furniture).map(([group,items])=><div key={group}><h3>{group[0].toUpperCase()+group.slice(1)}</h3><div className="sticker-shelf">{items.map(sprite=><button type="button" key={sprite} title={nameOf(sprite)} aria-label={'Add '+nameOf(sprite)} disabled={room.items.length>=40} onClick={()=>{const id=crypto.randomUUID();setRoom({...room,items:[...room.items,{id,sprite,x:50,y:group==='decorations'?25:60}]});setSelected(id);}}><Pixel name={sprite} size={30}/></button>)}</div></div>)}
    <div className="form-actions"><button className="primary" disabled={busy} onClick={async()=>{setBusy(true);await saveSettings({room},'Your room is saved.');setBusy(false);}}>Save the room</button><button className="button" onClick={()=>{setRoom({wall:'painted',floor:'wood',items:[]});setSelected('');}}>Start over</button><button className="button" onClick={()=>open('settings',{start:'companion'})}>Change companion</button></div></>;
}
export const CornerTalk=()=><Talk corner/>;
export function Companion() {
  const {profile,clock,focus}=useDesk();
  const [tab,setTab]=useState('talk');
  const mood=roomMood(profile,clock,focus);
  const name=profile?.mascot||'Mochi';
  return <div className="form companion"><h2>{name}’s room</h2><p className="muted">{moods[mood]}.</p><Tabs items={{talk:'Talk',memory:'Memory',room:'Decorate'}} value={tab} onChange={setTab} label="Companion"/>{tab==='talk'?<Talk mood={mood}/>:tab==='memory'?<MemoryBook/>:<RoomEditor/>}</div>;
}
