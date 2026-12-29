import React, { useEffect, useRef, useState } from 'react';
import { ArrowDownToLine, BookOpen, Camera, ChevronLeft, ChevronRight, Folder, Image, Newspaper, Plus, Printer, Sparkles, Wallet } from 'lucide-react';
import { api,dateKey,fullDate,kinds,localDate,money } from './model';
import { Empty,RecordList,TextButton,Window } from './components';
import { Failure } from './forms';
import { proposeCapture } from './capture';
import { CareerDesk,GoalHierarchy } from './life-systems';

export function Future({records,today,edit,open,save,...opts}) {
  const thisYear=Number(today.slice(0,4));
  const [start,setStart]=useState(thisYear);
  const [year,setYear]=useState(thisYear);
  const [tab,setTab]=useState('roadmap');
  const [board,setBoard]=useState('Five-year vision');
  const goals=records.filter(entry=>entry.kind==='goal');
  const yearOf=entry=>entry.year||Number(entry.date?.slice(0,4))||null;
  const chosen=goals.filter(entry=>yearOf(entry)===year);
  const goalIds=new Set(chosen.map(entry=>entry.id));
  const dates=Array.from({length:5},(_,i)=>start+i);
  const unplaced=goals.filter(entry=>!dates.includes(yearOf(entry)));
  const cards=records.filter(entry=>entry.kind==='vision');
  const boards=[...new Set(['Five-year vision','Career','Home','Travel','Wellness',...cards.map(entry=>entry.category).filter(Boolean)])];
  const visibleCards=cards.filter(entry=>(entry.category||'Five-year vision')===board);
  function shift(amount) {
    setStart(start+amount);
    setYear(year+amount);
  }
  return <div className="workbench">
    <div className="tabs module-tabs" aria-label="Future views">
      <button className={tab==='roadmap'?'active':''} aria-pressed={tab==='roadmap'} onClick={()=>setTab('roadmap')}>Five-year roadmap</button>
      <button className={tab==='board'?'active':''} aria-pressed={tab==='board'} onClick={()=>setTab('board')}>Vision board</button>
      <button className={tab==='hierarchy'?'active':''} aria-pressed={tab==='hierarchy'} onClick={()=>setTab('hierarchy')}>Goal hierarchy</button>
      <button className={tab==='career'?'active':''} aria-pressed={tab==='career'} onClick={()=>setTab('career')}>Career desk</button>
    </div>
    {tab==='roadmap'?<>
      <Window title="five_year_plan.folder" icon={Folder} collapsible={false}>
        <div className="window-body">
          <div className="widget-heading"><h3>{start}–{start+4}</h3><TextButton onClick={()=>open('career',{year:start})}>Start a career roadmap</TextButton><div className="button-group"><button className="square" aria-label="Earlier roadmap years" onClick={()=>shift(-1)}><ChevronLeft size={16}/></button><button className="square" aria-label="Later roadmap years" onClick={()=>shift(1)}><ChevronRight size={16}/></button></div></div>
          <div className="year-folders">{dates.map(value=><button type="button" className={value===year?'selected':''} key={value} aria-pressed={value===year} onClick={()=>setYear(value)}><Folder size={28}/><strong>{value}</strong><small>{goals.filter(entry=>yearOf(entry)===value).length} goals</small></button>)}</div>
        </div>
      </Window>
      <div className="two-windows"><Window title={year+'.goals'} icon={Sparkles} collapsible={false}>
        <div className="window-body">
          <div className="widget-heading"><h3>Goals for {year}</h3><TextButton icon={Plus} onClick={()=>edit('goal',null,{year,goalPeriod:'annual'})}>Add goal</TextButton></div>
          <RecordList entries={chosen} {...opts} edit={edit} empty="Give this year a goal when you’re ready."/>
        </div>
      </Window><Window title="milestones.txt" icon={Folder} collapsible={false}>
        <div className="window-body">
          <div className="widget-heading"><h3>Milestones and next tasks</h3>{chosen.length>0&&<TextButton icon={Plus} onClick={()=>edit('milestone',null,{parent:chosen[0].id})}>Add milestone</TextButton>}</div>
          <RecordList entries={records.filter(entry=>goalIds.has(entry.parent)&&['milestone','task'].includes(entry.kind))} {...opts} edit={edit} empty="Link milestones and tasks to a goal to see them here."/>
        </div>
      </Window></div>
      {unplaced.length>0&&<Window title="other_goals.folder" icon={Folder}><div className="window-body"><RecordList entries={unplaced} {...opts} edit={edit} empty=""/></div></Window>}
    </>:tab==='hierarchy'?<GoalHierarchy {...{goals,records,today,edit}} {...opts}/>:tab==='career'?<CareerDesk {...{records,today,edit}} {...opts}/>:<Window title="vision_board.canvas" icon={Image} collapsible={false}>
      <div className="window-body">
        <div className="widget-heading board-actions">
          <label>Board<select aria-label="Board" value={board} onChange={event=>setBoard(event.target.value)}>{boards.map(name=><option key={name}>{name}</option>)}</select></label>
          <div className="button-group">{!!visibleCards.length&&<button className="button" onClick={()=>window.print()}><Printer size={16}/>Print board</button>}<button className="button" onClick={()=>open('visionPhoto',{category:board})}><Image size={16}/>Add image</button><button className="primary" onClick={()=>edit('vision',null,{category:board})}><Plus size={16}/>Add note</button></div>
        </div>
        <VisionCanvas cards={visibleCards} edit={edit} save={save}/>
      </div>
    </Window>}
  </div>;
}

function VisionCanvas({cards,edit,save}) {
  const area=useRef();
  const drag=useRef(null);
  const [preview,setPreview]=useState(null);
  const canvasHeight=Math.max(460,Math.ceil(cards.length/3)*185+70);
  const position=(entry,index)=>entry.position||{x:3+(index%3)*32,y:(14+Math.floor(index/3)*185)*100/canvasHeight,width:29};
  function begin(event,entry,index) {
    const rect=area.current.getBoundingClientRect();
    drag.current={id:entry.id,startX:event.clientX,startY:event.clientY,rect,position:position(entry,index)};
    event.currentTarget.setPointerCapture(event.pointerId);
  }
  function move(event) {
    const active=drag.current;
    if(!active)return;
    const {id,startX,startY,rect,position}=active;
    const x=Math.min(100-position.width,Math.max(0,position.x+(event.clientX-startX)*100/rect.width));
    const y=Math.min(82,Math.max(0,position.y+(event.clientY-startY)*100/rect.height));
    setPreview({id,position:{...position,x,y}});
  }
  return <div className="vision-canvas" ref={area} style={{'--canvas-height':canvasHeight+'px'}}>
    {!cards.length&&<Empty>Add a photo, a link, or a note about what you want to make room for.</Empty>}
    {cards.map((entry,index)=>{
      const layout=preview?.id===entry.id?preview.position:position(entry,index);
      function adjust(dx,dy,resize=0) {
        const width=Math.min(75,Math.max(18,layout.width+resize));
        save({...entry,position:{width,x:Math.min(100-width,Math.max(0,layout.x+dx)),y:Math.min(82,Math.max(0,layout.y+dy))}},true);
      }
      return <article className="vision-card" key={entry.id} style={{left:layout.x+'%',top:Math.min(82,layout.y)+'%',width:layout.width+'%'}}>
        <button className="vision-handle" onPointerDown={event=>begin(event,entry,index)} onPointerMove={move} onPointerCancel={()=>{drag.current=null;setPreview(null);}} onPointerUp={()=>{
          if(preview?.id===entry.id)save({...entry,position:preview.position},true);
          drag.current=null;setPreview(null);
        }} aria-label={'Move '+entry.title+' with arrow keys'} onKeyDown={event=>{
          const move={ArrowLeft:[-3,0],ArrowRight:[3,0],ArrowUp:[0,-3],ArrowDown:[0,3]}[event.key];
          if(move){event.preventDefault();adjust(...move);}
        }}>⠿</button>
        {entry.asset&&<img src={'/api/assets/'+entry.asset+'?preview=1'} alt={entry.title}/>}
        <button className="card-title" onClick={()=>edit('vision',entry)}>{entry.title}</button>
        {entry.notes&&<p>{entry.notes}</p>}
        {entry.url&&<a href={entry.url} target="_blank" rel="noreferrer">Open inspiration</a>}
        <div className="vision-controls"><button aria-label={'Shrink '+entry.title} onClick={()=>adjust(0,0,-5)}>−</button><button aria-label={'Enlarge '+entry.title} onClick={()=>adjust(0,0,5)}>+</button></div>
      </article>;
    })}
  </div>;
}

export function VisionPhoto({category,upload,complete}) {
  const [name,setName]=useState('');
  const [board,setBoard]=useState(category);
  const [file,setFile]=useState(null);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  return <form className="form" onSubmit={async event=>{
    event.preventDefault();setBusy(true);setError('');
    try{await upload(file,{kind:'vision',title:name||file.name,category:board});complete();}
    catch(failure){setError(failure.message);}
    finally{setBusy(false);}
  }}>
    <h2>Add a vision board image</h2>
    <label>Photo<input type="file" accept="image/png,image/jpeg,image/webp" required onChange={event=>setFile(event.target.files[0])}/></label>
    <label>Caption<input value={name} onChange={event=>setName(event.target.value)} maxLength={500}/></label>
    <label>Board<input required value={board} onChange={event=>setBoard(event.target.value)} maxLength={80}/></label>
    <Failure text={error}/><button className="primary" disabled={!file||busy}>Save image</button>
  </form>;
}

const cents=(entry)=>Math.round(entry.amount*100);
export function Budget({records,today,edit,profile,...opts}) {
  const [month,setMonth]=useState(today.slice(0,7));
  const currency=profile?.currency||'EUR';
  const [unit,setUnit]=useState(currency);
  const units=[...new Set([currency,...records.filter(record=>record.currency).map(record=>record.currency)])];
  const rows=records.filter(entry=>entry.kind==='transaction'&&entry.date.startsWith(month)&&(entry.currency||currency)===unit);
  const limits=records.filter(entry=>entry.kind==='budgetLimit'&&entry.date.startsWith(month)&&(entry.currency||currency)===unit);
  const savings=records.filter(entry=>entry.kind==='saving'&&(entry.currency||currency)===unit);
  const income=rows.filter(row=>row.amount>0).reduce((sum,row)=>sum+cents(row),0);
  const expenses=rows.filter(row=>row.amount<0).reduce((sum,row)=>sum-cents(row),0);
  const stamp=month===today.slice(0,7)?today:month+'-01';
  return <div className="workbench">
    <Window title="monthly_budget.xls" icon={Wallet} collapsible={false}>
      <div className="window-body">
        <div className="toolbar-fields"><label>Month<input type="month" value={month} onChange={event=>{if(event.target.value)setMonth(event.target.value);}}/></label><label>Currency<select aria-label="View currency" value={unit} onChange={event=>setUnit(event.target.value)}>{units.map(code=><option key={code}>{code}</option>)}</select></label></div>
        <div className="number-strip">{[['Income',income],['Expenses',expenses],['Net',income-expenses]].map(([label,value])=><div key={label}><span>{label}</span><strong>{rows.length?money(value/100,unit):'—'}</strong></div>)}</div>
        <div className="widget-heading"><h3>Category spending</h3><TextButton icon={Plus} onClick={()=>edit('budgetLimit',null,{date:stamp,currency:unit})}>Add limit</TextButton></div>
        {!limits.length&&<Empty>Choose a monthly limit for a category you want to track.</Empty>}
        {limits.map(limit=>{
          const spent=rows.filter(row=>row.amount<0&&row.category?.toLowerCase()===limit.category.toLowerCase()).reduce((sum,row)=>sum-cents(row),0);
          return <div className="budget-line" key={limit.id}><button className="card-title" onClick={()=>edit('budgetLimit',limit)}>{limit.category}</button><progress aria-label={limit.category+' spending'} value={Math.min(spent,cents(limit))} max={cents(limit)}/><span>{money(spent/100,unit)} / {money(limit.amount,unit)}</span></div>;
        })}
      </div>
    </Window>
    <div className="two-windows"><Window title="transactions.txt" icon={Wallet}><div className="window-body"><div className="widget-heading"><h3>Ledger</h3><TextButton icon={Plus} onClick={()=>edit('transaction',null,{date:stamp,currency:unit})}>Add transaction</TextButton></div><RecordList entries={rows} {...opts} profile={profile} edit={edit} empty="No transactions recorded for this month and currency."/></div></Window>
      <Window title="savings.jar" icon={Sparkles}><div className="window-body"><div className="widget-heading"><h3>Savings goals</h3><TextButton icon={Plus} onClick={()=>edit('saving',null,{currency:unit})}>Add savings goal</TextButton></div>{!savings.length&&<Empty>Set a target for something you’re saving toward.</Empty>}{savings.map(entry=><div className="budget-line" key={entry.id}><button className="card-title" onClick={()=>edit('saving',entry)}>{entry.title}</button><progress aria-label={entry.title+' progress'} value={Math.min(entry.amount,entry.target)} max={entry.target}/><span>{money(entry.amount,unit)} / {money(entry.target,unit)}</span></div>)}</div></Window>
    </div>
  </div>;
}

export function Stats({records,today}) {
  const [range,setRange]=useState('30');
  const start=localDate(today);
  start.setDate(start.getDate()-(Number(range)||1)+1);
  const first=dateKey(start);
  const selected=records.filter(entry=>range==='all'||(entry.date||entry.created?.slice(0,10))>=first&&(entry.date||entry.created?.slice(0,10))<=today);
  const of=(kind)=>selected.filter(entry=>entry.kind===kind);
  const completed=(kind)=>of(kind).filter(entry=>entry.done).length;
  const water=of('water');
  const sleep=of('sleep');
  const habitDays=new Set(of('habitLog').map(entry=>entry.date)).size;
  const values=[
    ['Tasks completed',of('task').filter(entry=>entry.done&&!entry.recurrence).length+of('taskLog').length,of('task').length+of('taskLog').length],['Milestones reached',completed('milestone'),of('milestone').length],
    ['Books read',completed('book'),of('book').length],['Movies watched',completed('movie'),of('movie').length],
    ['Glasses logged',water.reduce((sum,entry)=>sum+entry.amount,0),water.length],
    ['Mean hours slept',sleep.length?(sleep.reduce((sum,entry)=>sum+entry.amount,0)/sleep.length).toFixed(1):null,sleep.length],
    ['Days with habit check-ins',habitDays,habitDays],['Workouts completed',completed('workout'),of('workout').length],
    ['Memories saved',of('memory').length,of('memory').length],['Meals recorded',completed('meal'),of('meal').length],['Focus minutes logged',Math.round(of('focus').reduce((sum,entry)=>sum+entry.amount,0)),of('focus').length],
  ];
  return <div className="workbench">
    <Window title="life_in_numbers.dat" icon={Sparkles} collapsible={false}><div className="window-body">
      <div className="toolbar-fields"><label>Period<select aria-label="Statistics period" value={range} onChange={event=>setRange(event.target.value)}><option value="7">Last 7 days</option><option value="30">Last 30 days</option><option value="365">Last year</option><option value="all">All time</option></select></label></div>
      <div className="stats-grid">{values.map(([label,value,count])=><div key={label}><span>{label}</span><strong>{count?value:'—'}</strong><small>{count===0?'No records yet':count+(count===1?' record or day':' records or days')}</small></div>)}</div>
      {!!water.length&&<div className="tracker-history"><h3>Hydration by logged day</h3>{Object.entries(water.reduce((days,entry)=>({...days,[entry.date]:(days[entry.date]||0)+entry.amount}),{})).sort((a,b)=>b[0].localeCompare(a[0])).slice(0,14).map(([day,count])=><div className="budget-line" key={day}><span>{day}</span><progress aria-label={day+' hydration'} value={count} max={Math.max(8,count)}/><span>{count} glasses</span></div>)}</div>}
    </div></Window>
  </div>;
}

export function BookShelf({records,today,edit,toggle,progress,profile}) {
  const [tab,setTab]=useState('book');
  const [filter,setFilter]=useState('all');
  const categories=[['book','Books'],['movie','Movies'],['favorite','Favorites right now'],['hobby','Hobbies'],['media','Other media']];
  const items=records.filter(entry=>entry.kind===tab&&(filter==='all'||(filter==='complete'?entry.done:!entry.done)));
  return <Window title="the_library.catalogue" icon={BookOpen} collapsible={false}><div className="window-body">
    <div className="tabs">{categories.map(([id,label])=><button key={id} aria-pressed={tab===id} className={tab===id?'active':''} onClick={()=>{setTab(id);setFilter('all');}}>{label}</button>)}</div>
    <div className="widget-heading"><h3>{categories.find(([id])=>id===tab)[1]}</h3><TextButton icon={Plus} onClick={()=>edit(tab)}>Add {kinds[tab][0].toLowerCase()}</TextButton></div>
    {['book','movie'].includes(tab)&&<div className="filters shelf-filters">{[['all','All'],['open',tab==='book'?'To read or reading':'Watchlist'],['complete',tab==='book'?'Read':'Watched']].map(([id,label])=><button className="button" key={id} aria-pressed={filter===id} onClick={()=>setFilter(id)}>{label}</button>)}</div>}
    <RecordList entries={items} {...{edit,toggle,progress,profile}} empty="There’s room on this shelf for your first entry."/>
    {filter!=='complete'&&items.some(entry=>['book','movie'].includes(entry.kind)&&!entry.done)&&<details><summary>Quick completion</summary><div className="action-list">{items.filter(entry=>!entry.done).map(entry=><TextButton key={entry.id} onClick={()=>toggle({...entry,done:true,state:tab==='book'?'Read':'Watched',date:today})}>{tab==='book'?'Finished ':'Watched '}{entry.title}</TextButton>)}</div></details>}
  </div></Window>;
}

export function Gazette({records,today,edit,...opts}) {
  const [edition,setEdition]=useState(null);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  async function load(){
    setBusy(true);setError('');
    try{setEdition(await api('gazette'));}
    catch(failure){setError(failure.message);}
    finally{setBusy(false);}
  }
  useEffect(()=>{load();},[]);
  const saved=records.filter(entry=>entry.kind==='article');
  return <div className="workbench">
    <Window title="gazette.press" icon={Newspaper} collapsible={false}><div className="newspaper">
      <div className="newspaper-masthead"><span>{fullDate(localDate(today))}</span><h2>The Everforward Gazette</h2><button className="button" disabled={busy} onClick={load}>{busy?'Loading edition…':'Refresh edition'}</button></div>
      <Failure text={error}/>
      <div className="news-columns">{edition?.sources.map(source=><section key={source.name}>
        <h3>{source.name}</h3>
        {source.error?<Empty>Publisher feed unavailable. Try again later.</Empty>:source.articles.map(article=><article key={article.url}><a href={article.url} target="_blank" rel="noreferrer">{article.title}</a><div className="news-meta">{article.published&&<time dateTime={article.published}>{fullDate(new Date(article.published),undefined,{day:'numeric',month:'short'})}</time>}<TextButton icon={Plus} onClick={()=>edit('article',null,{title:article.title,url:article.url,category:source.name,date:article.published?.slice(0,10)||today})}>{saved.some(entry=>entry.url===article.url)?'Save another copy':'Save article'}</TextButton></div></article>)}
      </section>)}</div>
    </div></Window>
    <Window title="reading_clippings.folder" icon={Folder}><div className="window-body"><div className="widget-heading"><h3>Saved articles</h3><TextButton icon={Plus} onClick={()=>edit('article')}>Save a link</TextButton></div><RecordList entries={saved} {...opts} edit={edit} empty="Save a headline or add an article link to return to it later."/></div></Window>
  </div>;
}

export function Photobooth({today,upload,complete}) {
  const [files,setFiles]=useState([]);
  const [strip,setStrip]=useState(null);
  const [finish,setFinish]=useState('color');
  const [caption,setCaption]=useState('EVERFORWARD.exe');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [title,setTitle]=useState('');
  const [camera,setCamera]=useState(false);
  const [countdown,setCountdown]=useState(0);
  const video=useRef();
  const stream=useRef(null);
  const cameraActive=useRef(false);
  const timeout=useRef(null);
  const mounted=useRef(true);
  function closeCamera(){
    cameraActive.current=false;
    stream.current?.getTracks().forEach(track=>track.stop());
    stream.current=null;
    clearTimeout(timeout.current);
    if(mounted.current){setCamera(false);setCountdown(0);}
  }
  useEffect(()=>{
    mounted.current=true;
    return()=>{mounted.current=false;closeCamera();};
  },[]);
  useEffect(()=>{
    if(camera&&video.current&&stream.current){video.current.srcObject=stream.current;video.current.play().catch(()=>{});}
  },[camera]);
  async function openCamera(){
    setError('');cameraActive.current=true;
    try{
      const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:'user',width:{ideal:1280},height:{ideal:960}},audio:false});
      if(!mounted.current||!cameraActive.current){media.getTracks().forEach(track=>track.stop());return;}
      if(stream.current){media.getTracks().forEach(track=>track.stop());return;}
      stream.current=media;setCamera(true);
    }catch{if(mounted.current&&cameraActive.current)setError('Camera access is unavailable. You can still choose existing photos.');}
  }
  function capture(){
    setError('');
    function tick(seconds){
      setCountdown(seconds);
      if(seconds>0){timeout.current=setTimeout(()=>tick(seconds-1),1000);return;}
      const frame=video.current;
      if(!frame?.videoWidth){setError('The camera is still loading. Try again in a moment.');return;}
      const canvas=document.createElement('canvas');
      canvas.width=Math.min(1280,frame.videoWidth);canvas.height=Math.round(frame.videoHeight*canvas.width/frame.videoWidth);
      canvas.getContext('2d').drawImage(frame,0,0,canvas.width,canvas.height);
      canvas.toBlob(blob=>{
        if(!blob||!mounted.current)return;
        setFiles(current=>[...current,new File([blob],'camera-'+Date.now()+'.jpg',{type:'image/jpeg'})].slice(0,3));
        setStrip(null);
      },'image/jpeg',.9);
    }
    tick(3);
  }
  const url=strip?.url;
  useEffect(()=>()=>{if(url)URL.revokeObjectURL(url);},[url]);

  async function develop() {
    setBusy(true);setError('');
    const frames=[];
    try{
      for(const file of files)frames.push(await createImageBitmap(file,{resizeWidth:1024}));
      const canvas=document.createElement('canvas');
      const width=540, height=330, gap=18, inset=28, top=63;
      canvas.width=width;canvas.height=top+(height+gap)*frames.length+66;
      const context=canvas.getContext('2d');
      context.fillStyle='#fcf1da';context.fillRect(0,0,width,canvas.height);
      context.fillStyle='#293f52';context.textAlign='center';context.font='bold 22px monospace';
      context.fillText(caption||'EVERFORWARD.exe',width/2,40,width-2*inset);
      frames.forEach((frame,index)=>{
        const inner=width-2*inset;
        const scale=Math.max(inner/frame.width,height/frame.height);
        const sw=inner/scale,sh=height/scale;
        context.filter=finish==='mono'?'grayscale(1)':finish==='warm'?'sepia(.52) contrast(.92)':'none';
        context.drawImage(frame,(frame.width-sw)/2,(frame.height-sh)/2,sw,sh,inset,top+index*(height+gap),inner,height);
      });
      context.filter='none';context.fillStyle='#6c5546';context.font='19px monospace';
      context.fillText(today,width/2,canvas.height-26);
      const blob=await new Promise(resolve=>canvas.toBlob(resolve,'image/png'));
      if(!blob)throw new Error('Photo strip could not be developed.');
      setStrip({blob,url:URL.createObjectURL(blob)});
    }catch{setError('One of these images could not be opened. Try an original JPG, PNG or WebP.');}
    finally{frames.forEach(frame=>frame.close());setBusy(false);}
  }
  function select(event){setFiles([...files,...event.target.files].slice(0,3));setStrip(null);event.target.value='';}
  return <div className="form">
    <h2>Everforward Photobooth</h2>
    <p>Take or choose up to three photographs, then develop a strip to keep or print.</p>
    <div className="form-grid"><label>Choose photos<input aria-label="Choose photos" type="file" accept="image/*" multiple onChange={select} disabled={files.length===3||busy}/></label><label>Take a photo<input aria-label="Take a photo" type="file" accept="image/*" capture="user" onChange={select} disabled={files.length===3||busy}/></label></div>
    {navigator.mediaDevices?.getUserMedia&&(!camera?<button className="button" disabled={files.length===3||busy} onClick={openCamera}><Camera size={16}/>Open live camera</button>:<div className="camera-frame"><video ref={video} autoPlay muted playsInline aria-label="Photobooth camera preview"/><div className="form-actions"><button className="primary" disabled={files.length===3||countdown>0||busy} onClick={capture}>{countdown>0?'Photo in '+countdown:'Take photo'}</button><button className="button" onClick={closeCamera}>Close camera</button></div></div>)}
    {!!files.length&&<div className="frame-list">{files.map((file,index)=><div key={index}><span>{index+1}. {file.name}</span><button className="button" disabled={busy} onClick={()=>{setFiles(files.filter((_,i)=>i!==index));setStrip(null);}}>Remove</button></div>)}</div>}
    <div className="form-grid"><label>Caption<input maxLength={70} value={caption} onChange={event=>{setCaption(event.target.value);setStrip(null);}}/></label><label>Finish<select aria-label="Photo finish" value={finish} onChange={event=>{setFinish(event.target.value);setStrip(null);}}><option value="color">Original color</option><option value="mono">Black & white</option><option value="warm">Warm film</option></select></label></div>
    <button className="primary" disabled={!files.length||busy} onClick={develop}><Printer size={16}/>Develop strip</button>
    <Failure text={error}/>
    {strip&&<div className="form print-strip"><img src={strip.url} alt="Developed photo strip"/><label>Archive title<input value={title} onChange={event=>setTitle(event.target.value)} placeholder={'Photo strip · '+today}/></label><div className="form-actions"><button className="primary" disabled={busy} onClick={async()=>{
      setBusy(true);setError('');
      try{await upload(strip.blob,{kind:'photostrip',title:title.trim()||'Photo strip · '+today,date:today});complete();}
      catch(failure){setError(failure.message);}
      finally{setBusy(false);}
    }}>Save to Archive</button><a className="button" href={strip.url} download={'everforward-'+today+'.png'}><ArrowDownToLine size={15}/>Download PNG</a><button className="button" onClick={()=>window.print()}><Printer size={15}/>Print</button></div></div>}
  </div>;
}

export function ArchiveRoom({records,today,edit,open,...opts}) {
  const [tab,setTab]=useState('memory');
  const [year,setYear]=useState(today.slice(0,4));
  const [allYears,setAllYears]=useState(true);
  const categories=[['memory','Memories'],['photostrip','Photobooth'],['trip','Trips'],['yearbook','Yearbook'],['attachment','Files']];
  const years=[...new Set([today.slice(0,4),...records.filter(record=>['memory','photostrip','trip','book','movie'].includes(record.kind)&&record.date).map(record=>record.date.slice(0,4))])].sort().reverse();
  const ofYear=(entry)=>entry.date?.startsWith(year);
  const strip=records.filter(entry=>entry.kind==='photostrip'&&(allYears||ofYear(entry)));
  const entries=tab==='yearbook'?records.filter(entry=>ofYear(entry)&&(['memory','photostrip'].includes(entry.kind)||(['trip','book','movie'].includes(entry.kind)&&entry.done))).sort((a,b)=>a.date.localeCompare(b.date)):records.filter(entry=>entry.kind===tab&&(allYears||tab==='attachment'||ofYear(entry)));
  return <Window title="the_archive.folder" icon={Folder} collapsible={false}><div className="window-body">
    <div className="tabs">{categories.map(([id,label])=><button key={id} aria-pressed={tab===id} className={tab===id?'active':''} onClick={()=>setTab(id)}>{label}</button>)}</div>
    <div className="widget-heading archive-heading"><h3>{tab==='yearbook'?year+' Yearbook':categories.find(([id])=>id===tab)[1]}</h3><div className="button-group">
      {tab!=='attachment'&&<select aria-label="Archive year" value={tab!=='yearbook'&&allYears?'all':year} onChange={event=>{setAllYears(event.target.value==='all');if(event.target.value!=='all')setYear(event.target.value);}}>{tab!=='yearbook'&&<option value="all">All years</option>}{years.map(value=><option key={value}>{value}</option>)}</select>}
      {tab==='photostrip'?<button className="primary" onClick={()=>open('photobooth')}><Camera size={16}/>Open photobooth</button>:tab!=='yearbook'&&<TextButton icon={Plus} onClick={()=>edit(tab)}>Add {kinds[tab][0].toLowerCase()}</TextButton>}
    </div></div>
    {tab==='photostrip'&&!!strip.length&&<div className="strip-gallery">{strip.map(entry=><article key={entry.id}><img src={'/api/assets/'+entry.asset+'?preview=1'} alt={entry.title}/><button className="card-title" onClick={()=>edit('photostrip',entry)}>{entry.title}</button><a className="file-link" href={'/api/assets/'+entry.asset}><ArrowDownToLine size={14}/>Download strip</a></article>)}</div>}
    {(tab!=='photostrip'||!strip.length)&&<RecordList entries={entries} {...opts} edit={edit} empty={tab==='yearbook'?'Dated memories, trips and finished media will appear here.':'Nothing has been saved here yet.'}/>}
    {tab==='trip'&&entries.map(trip=>{
      const links=records.filter(record=>record.trip===trip.id);
      if(!links.length)return null;
      return <details key={trip.id}><summary>{trip.title} linked records ({links.length})</summary><RecordList entries={links} {...opts} edit={edit}/></details>;
    })}
  </div></Window>;
}

export function Companion({name,today,records,edit,close,profile,save,changed}) {
  const conversations={
    reset:{reply:'Let’s make today smaller. What’s one necessary thing, one thing for future you, and one way to rest? Pick whichever feels easiest to start.',kind:'task',defaults:{date:today,priority:true}},
    energy:{reply:'Look for a next step you can do in five minutes. Opening a document or writing a single sentence is enough to get started.',kind:'task',defaults:{date:today}},
    reflect:{reply:'What took the most energy today? What gave some of it back? Write whatever you want to keep.',kind:'reflection',defaults:{date:today}},
    future:{reply:'What matters about that future? Choose one small action for this week and give it a day.',kind:'intention',defaults:{date:today}},
  };
  const prompts={reset:'Help me reset',energy:'I have low energy',reflect:'Help me reflect',future:'Help with a goal'};
  const [lines,setLines]=useState([]);
  const [selected,setSelected]=useState('');
  const [draft,setDraft]=useState('');
  const [available,setAvailable]=useState(false);
  const [aiMode,setAiMode]=useState(false);
  const [aiLines,setAiLines]=useState([]);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [capture,setCapture]=useState(null);
  const [persist,setPersist]=useState(false);
  const [allowSensitive,setAllowSensitive]=useState(false);
  const [context,setContext]=useState([]);
  const [clear,setClear]=useState(false);
  const allowed=['goal','milestone','task','event','habit','project','skill','companionMemory'];
  const sensitive=['journal','reflection','checkin','water','sleep','workout','meal'];
  const shareable=records.filter(entry=>allowed.includes(entry.kind)||allowSensitive&&sensitive.includes(entry.kind));
  const history=records.filter(entry=>entry.kind==='companionChat');
  const memories=records.filter(entry=>entry.kind==='companionMemory');
  useEffect(()=>{
    if(profile)api('companion').then(result=>setAvailable(result.enabled)).catch(()=>{});
  },[Boolean(profile)]);
  async function remember(user,reply){
    if(!persist)return;
    const saved=await save({kind:'companionChat',title:'Companion conversation',notes:user,reply,date:today},true);
    if(!saved)setError('The conversation turn could not be saved.');
  }
  async function respond(key,text=prompts[key]) {
    const next=conversations[key];
    setLines(current=>[...current,{user:text,reply:next.reply}].slice(-6));
    setSelected(key);setDraft('');setCapture(null);
    await remember(text,next.reply);
  }
  async function send(event) {
    event.preventDefault();
    const text=draft.trim();
    if(!text)return;
    const proposed=proposeCapture(text,today);
    if(proposed){setCapture(proposed);setDraft('');setError('');return;}
    setCapture(null);
    if(!aiMode){
      const phrase=text.toLowerCase();
      const key=/tired|overwhelm|energy|exhaust/.test(phrase)?'energy':/goal|future|ambition/.test(phrase)?'future':/reflect|feel|journal|sad/.test(phrase)?'reflect':'reset';
      await respond(key,text);return;
    }
    const messages=aiLines.slice(-4).flatMap(({user,reply})=>[{role:'user',content:user},{role:'assistant',content:reply.slice(0,1500)}]);
    messages.push({role:'user',content:text});
    setBusy(true);setError('');
    try {
      const result=await api('companion','POST',{allowProvider:true,messages,context,allowSensitive});
      setAiLines(current=>[...current,{user:text,reply:result.reply}].slice(-6));
      setDraft('');
      await remember(text,result.reply.slice(0,8000));
    }catch(failure){setError(failure.message);}
    finally{setBusy(false);}
  }
  const datedTodos=records.filter(entry=>entry.kind==='task'&&entry.date===today&&!entry.done);
  return <div className="form"><h2>{name}’s room</h2><p>{datedTodos.length?`You have ${datedTodos.length} unfinished ${datedTodos.length===1?'task':'tasks'} planned for today. How would you like to begin?`:'How would you like to begin?'}</p>
    {profile&&<label className="inline"><input type="checkbox" checked={persist} onChange={event=>setPersist(event.target.checked)}/>Save turns from this conversation</label>}
    {profile&&<details><summary>Saved memory and conversations</summary>
      <TextButton icon={Plus} onClick={()=>edit('companionMemory')}>Add an approved memory</TextButton>
      <ul>{memories.map(entry=><li key={entry.id}><button className="card-title" onClick={()=>edit('companionMemory',entry)}>{entry.title}</button><p>{entry.notes}</p></li>)}</ul>
      {history.slice(0,20).map(entry=><article key={entry.id} className="revision"><small>{entry.date}</small><p>{entry.notes}</p><p>{entry.reply}</p></article>)}
      {!!history.length&&(clear?<button type="button" className="danger" onClick={async()=>{try{await api('companion/history','DELETE');await changed();setClear(false);}catch(error){setError(error.message);}}}>Confirm delete saved conversations</button>:<button type="button" className="button plain danger-text" onClick={()=>setClear(true)}>Delete saved conversations</button>)}
    </details>}
    {available&&<label className="inline"><input type="checkbox" checked={aiMode} disabled={busy} onChange={event=>{setAiMode(event.target.checked);setError('');setDraft('');if(!event.target.checked)setAiLines([]);}}/>Use AI for this conversation</label>}
    {aiMode?<><p>Sending shares this prompt, recent replies, and only the records you select below with OpenAI.</p>
      <details><summary>Choose records for this conversation ({context.length}/8)</summary>
        <label className="inline"><input type="checkbox" checked={allowSensitive} onChange={event=>{setAllowSensitive(event.target.checked);if(!event.target.checked)setContext(context.filter(id=>!sensitive.includes(records.find(entry=>entry.id===id)?.kind)));}}/>Show journal and wellness records</label>
        <div className="dependency-list">{shareable.map(entry=><label key={entry.id} className="inline"><input type="checkbox" checked={context.includes(entry.id)} disabled={context.length>=8&&!context.includes(entry.id)} onChange={event=>setContext(event.target.checked?[...context,entry.id]:context.filter(id=>id!==entry.id))}/>{entry.title} · {kinds[entry.kind][0]}</label>)}</div>
        {!!context.length&&<p>Selected records share title, type, date, completion, next action, and up to 600 characters of notes per record.</p>}
      </details></>:<div className="form-actions">{Object.entries(prompts).map(([key,text])=><button className="button" key={key} onClick={()=>respond(key)}>{text}</button>)}</div>}
    <div className="companion-chat" aria-live="polite">{(aiMode?aiLines:lines).map(({user,reply},index)=><div key={index}><p className="chat-user">{user}</p><p><strong>{name}</strong> {reply}</p></div>)}</div>
    <form className="form-inline" onSubmit={send}><input aria-label="Message companion" value={draft} maxLength={500} placeholder="What’s on your mind?" onChange={event=>setDraft(event.target.value)} disabled={busy}/><button className="primary" disabled={!draft.trim()||busy}>{busy?'Waiting…':'Send'}</button></form>
    <Failure text={error}/>
    {capture&&<div className="revision"><p>Proposed {kinds[capture.kind][0].toLowerCase()} · {capture.title} · {capture.date}</p><TextButton onClick={()=>edit(capture.kind,null,capture)}>Review and edit before saving</TextButton><button className="button plain" type="button" onClick={()=>setCapture(null)}>Dismiss</button></div>}
    {selected&&!aiMode&&<button className="button" onClick={()=>edit(conversations[selected].kind,null,conversations[selected].defaults)}>Open {kinds[conversations[selected].kind][0].toLowerCase()}</button>}
    {selected==='reset'&&!aiMode&&<div className="form-actions"><button className="button" onClick={()=>{location.hash='planner';close();}}>Review my planner</button><button className="button" onClick={()=>edit('reflection',null,{date:today,title:'Reset reflection'})}>Write a reset reflection</button></div>}
    <small className="muted">{persist?'New turns will be saved to your private workspace.':'Conversation history is off for this chat.'}</small>
  </div>;
}

export function Reminders({due,today,clock,edit,toggle}) {
  const [permission,setPermission]=useState(typeof Notification==='undefined'?'unsupported':Notification.permission);
  return <div className="form"><h2>Reminders</h2>
    <div className="form-actions"><button className="primary" onClick={()=>edit('reminder',null,{date:today,time:clock})}><Plus size={16}/>New reminder</button>
    {permission==='default'&&<button className="button" onClick={async()=>{try{setPermission(await Notification.requestPermission());}catch{setPermission('unsupported');}}}>Enable browser alerts</button>}</div>
    <p>{permission==='granted'?'Browser alerts and in-app reminders work while the workspace is open.':'Due reminders appear in the app while it’s open.'}</p>
    {!due.length&&<Empty>No reminders are due.</Empty>}
    {due.map(entry=><div key={entry.id} className="widget-heading"><button className="card-title" onClick={()=>edit('reminder',entry)}>{entry.title}</button><button className="button" onClick={()=>toggle({...entry,done:true})}>Mark done</button></div>)}
  </div>;
}

export function CareerRoadmap({profile,year,complete}) {
  const [target,setTarget]=useState(profile?.ambition||'');
  const [start,setStart]=useState(year);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  return <form className="form" onSubmit={async event=>{
    event.preventDefault();setBusy(true);setError('');
    try{const result=await api('career-roadmap','POST',{target,year:Number(start),hierarchy:true});await complete(result);}
    catch(failure){setError(failure.message);}
    finally{setBusy(false);}
  }}>
    <h2>Start a five-year career roadmap</h2>
    <p>Create editable goals for role research, skill building, experience, portfolio and networking, and applications. Each year starts with one concrete milestone.</p>
    <label>Career target<input value={target} onChange={event=>setTarget(event.target.value)} required maxLength={130} placeholder="A company, field, or dream role"/></label>
    <label>First year<input type="number" value={start} onChange={event=>setStart(event.target.value)} required min={1900} max={9995}/></label>
    <Failure text={error}/><button className="primary" disabled={busy}>Create roadmap</button>
  </form>;
}

const trackerTypes={text:'Text',number:'Number',date:'Date',checkbox:'Checkbox',rating:'Rating',choice:'Choice',tags:'Tags'};
export function TrackerForm({entry,onSave,onDelete}) {
  const [title,setTitle]=useState(entry?.title||'');
  const [notes,setNotes]=useState(entry?.notes||'');
  const [fields,setFields]=useState(entry?.fields?.map(field=>({...field,choices:field.choices.join(', ')}))||[]);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [confirm,setConfirm]=useState(false);
  function change(id,values){setFields(current=>current.map(field=>field.id===id?{...field,...values}:field));}
  async function run(action){
    setError('');setBusy(true);
    try{await action();}
    catch(failure){setError(failure.message);}
    finally{setBusy(false);}
  }
  return <form className="form" onSubmit={event=>{
    event.preventDefault();
    run(()=>onSave({...entry,kind:'collection',title,notes,fields:fields.map(field=>({...field,choices:[...new Set(field.choices.split(',').map(value=>value.trim()).filter(Boolean))]}))}));
  }}>
    <h2>{entry?'Edit custom tracker':'Create a custom tracker'}</h2>
    <label>Name<input value={title} onChange={event=>setTitle(event.target.value)} required maxLength={500} placeholder="Language practice, plants, …"/></label>
    <label>Description<textarea value={notes} onChange={event=>setNotes(event.target.value)} maxLength={30000}/></label>
    {fields.map((field,index)=><fieldset key={field.id} className="tracker-field"><legend>Field {index+1}</legend><div className="form-grid"><label>Name<input value={field.name} onChange={event=>change(field.id,{name:event.target.value})} required maxLength={60}/></label><label>Type<select aria-label={'Type for field '+(index+1)} value={field.type} disabled={Boolean(entry?.fields?.some(old=>old.id===field.id))} onChange={event=>change(field.id,{type:event.target.value})}>{Object.entries(trackerTypes).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label></div>
      {field.type==='choice'&&<label>Options, separated by commas<input required value={field.choices} onChange={event=>change(field.id,{choices:event.target.value})}/></label>}
      <button type="button" className="button plain danger-text" onClick={()=>setFields(current=>current.filter(item=>item.id!==field.id))}>Remove field</button>
    </fieldset>)}
    <TextButton icon={Plus} onClick={()=>{if(fields.length<16)setFields([...fields,{id:crypto.randomUUID(),name:'',type:'text',choices:''}]);}}>Add field</TextButton>
    <Failure text={error}/>
    {!confirm?<div className="form-actions"><button className="primary" disabled={busy||!fields.length}>Save tracker</button>{entry&&<button type="button" className="button plain danger-text" onClick={()=>setConfirm(true)}>Delete tracker</button>}</div>:<div className="form-actions"><p>Delete this tracker? Existing entries are kept in your exported data.</p><button className="button" type="button" onClick={()=>setConfirm(false)}>Cancel</button><button className="danger" type="button" onClick={()=>run(()=>onDelete(entry))} disabled={busy}>Delete tracker</button></div>}
  </form>;
}

export function TrackerEntryForm({tracker,entry,today,onSave,onDelete}) {
  const [title,setTitle]=useState(entry?.title||'');
  const [date,setDate]=useState(entry?.date||today);
  const [values,setValues]=useState(entry?.values||{});
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [confirm,setConfirm]=useState(false);
  if(!tracker)return <Empty>This tracker is unavailable.</Empty>;
  function change(id,value){setValues(current=>({...current,[id]:value}));}
  async function run(action){
    setError('');setBusy(true);
    try{await action();}
    catch(failure){setError(failure.message);}
    finally{setBusy(false);}
  }
  return <form className="form" onSubmit={event=>{event.preventDefault();run(()=>onSave({...entry,kind:'collectionEntry',title:title.trim()||tracker.title,date,values,parent:tracker.id}));}}>
    <h2>{tracker.title}</h2><label>Entry name<input maxLength={500} value={title} onChange={event=>setTitle(event.target.value)}/></label><label>Date<input type="date" value={date} onChange={event=>setDate(event.target.value)} required/></label>
    {tracker.fields.map(field=>{
      const value=values[field.id];
      if(field.type==='checkbox')return <label key={field.id} className="inline"><input type="checkbox" checked={Boolean(value)} onChange={event=>change(field.id,event.target.checked)}/>{field.name}</label>;
      if(field.type==='choice'||field.type==='rating'){
        const options=field.type==='rating'?[1,2,3,4,5]:[...new Set([...field.choices,...(value?[value]:[])])];
        return <label key={field.id}>{field.name}<select aria-label={field.name} value={value??''} onChange={event=>change(field.id,field.type==='rating'&&event.target.value?Number(event.target.value):event.target.value)}><option value="">Choose</option>{options.map(choice=><option key={choice}>{choice}</option>)}</select></label>;
      }
      return <label key={field.id}>{field.name}<input type={field.type==='number'?'number':field.type==='date'?'date':'text'} step={field.type==='number'?'any':undefined} maxLength={1000} value={value??''} onChange={event=>change(field.id,field.type==='number'&&event.target.value?Number(event.target.value):event.target.value)}/></label>;
    })}
    <Failure text={error}/>
    {!confirm?<div className="form-actions"><button className="primary" disabled={busy}>Save entry</button>{entry&&<button type="button" className="button plain danger-text" onClick={()=>setConfirm(true)}>Delete entry</button>}</div>:<div className="form-actions"><button className="button" type="button" onClick={()=>setConfirm(false)}>Cancel</button><button className="danger" type="button" onClick={()=>run(()=>onDelete(entry))} disabled={busy}>Confirm delete</button></div>}
  </form>;
}

export function Trackers({records,open}) {
  const collections=records.filter(entry=>entry.kind==='collection');
  return <div className="workbench">
    {!collections.length&&<Empty>Make a tracker with fields that fit something you want to keep track of.</Empty>}
    {collections.map(tracker=>{
      const entries=records.filter(entry=>entry.kind==='collectionEntry'&&entry.parent===tracker.id).sort((a,b)=>b.date.localeCompare(a.date));
      return <section className="tracker-card" key={tracker.id}>
        <div className="widget-heading"><h3>{tracker.title}</h3><div className="button-group"><button className="button" onClick={()=>open('tracker',{entry:tracker})}>Edit tracker</button><button className="primary" onClick={()=>open('trackerEntry',{tracker})}><Plus size={15}/>Log entry</button></div></div>
        {tracker.notes&&<p className="muted">{tracker.notes}</p>}
        {entries.length?<div className="tracker-table"><table><thead><tr><th scope="col">Entry</th><th scope="col">Date</th>{tracker.fields.map(field=><th scope="col" key={field.id}>{field.name}</th>)}</tr></thead><tbody>{entries.map(entry=><tr key={entry.id}><th scope="row"><button className="card-title" onClick={()=>open('trackerEntry',{entry,tracker})}>{entry.title}</button></th><td>{entry.date}</td>{tracker.fields.map(field=>{
          const value=entry.values?.[field.id];
          return <td key={field.id}>{value===true?'Yes':value===false?'No':value??'—'}</td>;
        })}</tr>)}</tbody></table></div>:<Empty>No entries logged.</Empty>}
      </section>;
    })}
  </div>;
}

export function FocusRoom({today,records,save,session,setSession}) {
  const {minutes,choice,project,deadline,remaining,started,notes,distractions}=session;
  const [distraction,setDistraction]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const change=fields=>setSession(current=>({...current,...fields}));
  useEffect(()=>{
    if(!deadline)return;
    const update=()=>{
      const next=Math.max(0,Math.ceil((deadline-Date.now())/1000));
      setSession(current=>current.deadline===deadline?{...current,remaining:next,deadline:next?deadline:null}:current);
    };
    const timer=setInterval(update,250);
    update();
    return()=>clearInterval(timer);
  },[deadline,setSession]);
  const elapsed=Math.max(0,minutes*60-remaining);
  const label=String(Math.floor(remaining/60)).padStart(2,'0')+':'+String(remaining%60).padStart(2,'0');
  function reset(){change({deadline:null,started:false,remaining:minutes*60,notes:'',distractions:[]});}
  return <div className="form"><h2>Focus room</h2>
    <div className="form-grid"><label>Interval<select aria-label="Focus interval" value={minutes} disabled={started} onChange={event=>{const value=Number(event.target.value);change({minutes:value,remaining:value*60});}}>{[...new Set([5,15,25,45,60,minutes])].sort((a,b)=>a-b).map(value=><option key={value} value={value}>{value} minutes</option>)}</select></label>
    <label>Project<select aria-label="Focus project" value={project} onChange={event=>change({project:event.target.value})}><option value="">None</option>{records.filter(entry=>entry.kind==='project').map(entry=><option key={entry.id} value={entry.id}>{entry.title}</option>)}</select></label></div>
    {!started&&<label>Custom interval in minutes<input key={'interval-'+minutes} type="number" min="1" max="180" defaultValue={minutes} onBlur={event=>{const value=Number(event.target.value);if(Number.isInteger(value)&&value>=1&&value<=180)change({minutes:value,remaining:value*60});}}/></label>}
    <label>What are you working on?<input value={choice} onChange={event=>change({choice:event.target.value})} maxLength={400} list="focus-tasks"/><datalist id="focus-tasks">{records.filter(entry=>entry.kind==='task'&&!entry.done).map(entry=><option key={entry.id}>{entry.title}</option>)}</datalist></label>
    <div className="focus-display" role="timer" aria-label="Remaining focus time">{label}</div>
    <div className="form-actions"><button className="primary" disabled={remaining===0||busy} onClick={()=>{
      if(deadline)change({deadline:null,remaining:Math.max(0,Math.ceil((deadline-Date.now())/1000))});
      else change({started:true,deadline:Date.now()+remaining*1000});
    }}>{deadline?'Pause':started?'Resume':'Start'}</button>
    {started&&<button className="button" disabled={busy} onClick={reset}>Reset timer</button>}</div>
    {started&&<label>Optional distraction log<div className="form-inline"><input aria-label="Distraction" value={distraction} maxLength={500} onChange={event=>setDistraction(event.target.value)}/><button type="button" className="button" disabled={!distraction.trim()||distractions.length>=15} onClick={()=>{change({distractions:[...distractions,distraction.trim()]});setDistraction('');}}>Log</button></div></label>}
    {!!distractions.length&&<p className="muted">{distractions.length} distractions logged.</p>}
    {(started&&!deadline)&&<><label>What did you accomplish?<textarea aria-label="Focus session notes" value={notes} onChange={event=>change({notes:event.target.value})} maxLength={22000}/></label>
      <button className="button" disabled={!elapsed||busy} onClick={async()=>{
        setBusy(true);setError('');
        try{
          await save({kind:'focus',title:choice.trim()||'Focus session',date:today,amount:Number((elapsed/60).toFixed(2)),notes:[notes,...distractions.map(text=>'Distraction: '+text)].filter(Boolean).join('\n'),project,done:true});
          reset();
        }catch(failure){setError(failure.message);}
        finally{setBusy(false);}
      }}>Save session</button></>}
    <Failure text={error}/>
  </div>;
}
