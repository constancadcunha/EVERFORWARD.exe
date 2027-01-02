import React,{ useEffect,useMemo,useState } from 'react';
import { ArrowDownToLine,ArrowRight,Trash2 } from './glyphs.js';
import { api,careerCategories,download,kinds,plural,preparePhoto,shortDate,uploadFile } from './model';
import { details,forms } from './catalogue';
import { addDays,dateKey,weekStart } from './dates';
import { courseFromText,dateOrder,flashcardsFromText,fromGoodreads,fromLetterboxd,fromStatement,itineraryFromText,journalFromText,knownFormats,linesAs,linksFromText,mealsFromText,openDocument,planFromText,readAmount,readDate,recipeFromText,recognize,statementColumns,tableFrom,tasksFromText,workoutFromText } from './documents';
import { parseCalendar } from './calendar-import';
import { readHealth } from './health';
import { Failure } from './forms';
import { useDesk } from './desk';

const isPicture=file=>/^image\/(?!gif|svg)/.test(file.type)||/\.(png|jpe?g|webp|hei[cf])$/i.test(file.name);
// The scan beside the text that was read from it, so the two can be compared.
function ScanPages({pages}) {
  const [urls,setUrls]=useState([]);
  useEffect(()=>{const made=pages.map(page=>URL.createObjectURL(page));setUrls(made);return()=>made.forEach(url=>URL.revokeObjectURL(url));},[pages]);
  return <div className="scan-pages" tabIndex={0} role="group" aria-label="The scan">{urls.map((url,index)=><img key={url} src={url} alt={'Scanned page '+(index+1)}/>)}</div>;
}

const textFormats={plan:'A plan with goals and milestones',tasks:'A task list',journal:'Journal entries by date',recipe:'One recipe',meals:'A weekly meal plan',workout:'A workout plan',itinerary:'A travel itinerary',flashcards:'Flashcards (word – meaning)',course:'A course outline',project:'A project with its tasks',ideas:'Ideas, one per line',books:'Books, one per line',movies:'Films, one per line',grocery:'A shopping list',links:'Links, one per line',note:'One journal entry with the whole text'};
const spaceDefaults={planner:'tasks',journal:'journal',wellness:'recipe',library:'books',study:'course',archive:'itinerary',admin:'ideas'};
const tableKinds=['task','event','goal','journal','transaction','habit','water','sleep','workout','meal','checkin','book','movie','series','album','song','favorite','hobby','memory','trip','contact','importantDate','gift','shopping','grocery','pantry','belonging','document','bookmark','idea','resource','bucket','recurring','account','assignment','exam','flashcard','skill','project','reminder','article','affirmation'];
const commonFields={title:'Title',date:'Date',time:'Time',notes:'Notes',amount:'Amount',category:'Category',creator:'Author or maker',url:'Link',rating:'Rating',state:'Status',done:'Completed',tags:'Tags',estimate:'Estimated minutes',energy:'Energy',currency:'Currency',level:'Current level',target:'Target'};
const guesses={title:/^(title|name|task|event|description|item|book|film|movie|word|question|t[ií]tulo|nome|tarefa)$/i,date:/date|when|data|day|due/i,time:/^(time|start time|hora)/i,notes:/note|comment|detail|review|notas/i,amount:/amount|price|cost|value|valor|hours|glasses|total/i,category:/categor|genre|type|tipo/i,creator:/author|artist|director|autor/i,url:/url|link|website/i,rating:/rating|stars|score|mood/i,state:/status|state|shelf|estado/i,done:/done|complete|finished|conclu/i,tags:/tag|label/i,estimate:/estimate|minutes|duration/i,energy:/energy/i,currency:/currency|moeda/i,level:/^(level|current level)$/i,target:/target/i};
const isYes=value=>/^(yes|true|1|x|done|complete|completed|sim|✓|✔)$/i.test(String(value).trim());
const finished=/^(read|watched|done|completed|finished|visited|logged)$/i;
function detailValue(field,text,order) {
  if(['int','number'].includes(field.type)){const amount=readAmount(text);return amount===null?undefined:field.type==='int'?Math.round(amount):amount;}
  if(field.type==='date')return readDate(text,order)||undefined;
  if(field.type==='check')return isYes(text)||undefined;
  if(field.type==='tags')return text.split(/[,;]/).map(item=>item.trim()).filter(Boolean);
  if(field.type==='url')return /^https?:/.test(text)?text:undefined;
  if(field.type==='choice'&&Array.isArray(field.options))return field.options.find(option=>option.toLowerCase()===text.toLowerCase());
  if(field.type==='time')return text.match(/^\d{1,2}:\d{2}/)?.[0].padStart(5,'0');
  return text;
}
const simple=kind=>(details[kind]||[]).filter(field=>!field.hidden&&!['rows','ref','refs','weekdays','elements','html'].includes(field.type));
function mapRows(rows,kind,map,category) {
  const {order}=dateOrder(rows.map(row=>row[map.date]));
  const skipped=[];
  const records=rows.flatMap((row,index)=>{
    const read=id=>map[id]?String(row[map[id]]??'').trim():'';
    const record={kind,title:read('title')||(['water','sleep','checkin'].includes(kind)?kinds[kind][0]:'')};
    if(!record.title){skipped.push(index+2);return [];}
    const date=readDate(read('date'),order);
    if(read('date')&&!date){skipped.push(index+2);return [];}
    if(date)record.date=date;
    for(const id of ['notes','category','creator','state'])if(read(id))record[id]=read(id);
    if(/^https?:/.test(read('url')))record.url=read('url');
    for(const id of ['amount','rating','estimate','energy','level','target'])if(read(id)){const amount=readAmount(read(id));if(amount!==null)record[id]=amount;}
    if(record.rating){if(record.rating>5)record.rating/=2;record.rating=Math.min(5,Math.round(record.rating*2)/2);}
    const time=read('time').match(/^(\d{1,2}:\d{2})/);if(time)record.time=time[1].padStart(5,'0');
    if(read('tags'))record.tags=read('tags').split(/[,;]/).map(item=>item.trim().slice(0,40)).filter(Boolean);
    if(/^(EUR|USD|GBP|CAD|AUD|JPY|BRL)$/i.test(read('currency')))record.currency=read('currency').toUpperCase();
    if(read('done')?isYes(read('done')):finished.test(record.state||''))record.done=true;
    if(kind==='task'){const states=['inbox','planned','in progress','waiting','done','archived'];record.state=record.done?'done':states.find(state=>state===record.state?.toLowerCase())||'planned';}
    if(kind==='careerItem'&&!record.category)record.category=category;
    const data=Object.fromEntries(simple(kind).flatMap(field=>{const text=read('data.'+field.id);const value=text&&detailValue(field,text,order);return value===undefined||value===''?[]:[[field.id,value]];}));
    return [{...record,...(Object.keys(data).length?{data}:{})}];
  });
  return {records,skipped,order};
}
function guessMap(columns,kind) {
  const used=new Set();
  const map={};
  for(const [id,test] of Object.entries(guesses)){const found=columns.find(column=>!used.has(column)&&test.test(column));if(found){map[id]=found;used.add(found);}}
  if(!map.title)map.title=columns.find(column=>!used.has(column))||columns[0];
  for(const field of simple(kind)){const found=columns.find(column=>!used.has(column)&&column.toLowerCase()===field.label.toLowerCase());if(found){map['data.'+field.id]=found;used.add(found);}}
  return map;
}
const sampleRows={task:'title,date,estimate,notes\nReview portfolio,2026-11-03,45,\n',transaction:'title,date,amount,category\nGroceries,2026-11-03,-24.50,Food\n',book:'title,creator,date,rating,state\nMiddlemarch,George Eliot,2026-10-12,5,Read\n'};

// The page someone was on says what they are probably bringing.
const pageFormats={'study/cards':'flashcards','wellness/movement':'workout','wellness/meals':'meals','planner/projects':'project','admin/links':'links','admin/home':'grocery','library/screen':'movies','future/roadmap':'plan','future/hierarchy':'plan'},pageKinds={'library/screen':'movie','library/music':'album','planner/projects':'project','archive/memories':'memory','admin/people':'contact','future/roadmap':'goal','future/hierarchy':'goal','journal/entries':'journal'};
const herePage=()=>location.hash.slice(1);
export function ImportForm({space,complete,timeZone,history,seed}) {
  const {records:existing,today,edit,profile}=useDesk();
  const [source,setSource]=useState(null);
  const [mode,setMode]=useState('read');
  const [pasted,setPasted]=useState('');
  const [sheet,setSheet]=useState(0);
  const [format,setFormat]=useState(seed?.format||pageFormats[herePage()]||spaceDefaults[space]||'tasks');
  const [kind,setKind]=useState('task');
  const [map,setMap]=useState({});
  const [statement,setStatement]=useState({account:'',currency:'',flip:false});
  const [target,setTarget]=useState({trip:seed?.trip||'',category:'Learning resource',deck:'My deck',monday:weekStart(today)});
  const [preview,setPreview]=useState(null);
  const [problems,setProblems]=useState([]);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [dragging,setDragging]=useState(false);
  const [ai,setAi]=useState({enabled:null,approved:false});
  const [progress,setProgress]=useState('');
  const [pictureAgreed,setPictureAgreed]=useState(false);
  const [result,setResult]=useState(null);
  const table=useMemo(()=>source?.sheets?tableFrom(source.sheets[sheet]?.rows||[[]]):[],[source,sheet]);
  const columns=Object.keys(table[0]||{});
  const known=recognize(columns);
  const accounts=existing.filter(entry=>entry.kind==='account');
  const trackers=existing.filter(entry=>entry.kind==='collection');
  const tracker=trackers.find(entry=>'tracker:'+entry.id===kind);
  const run=async action=>{setBusy(true);setError('');try{await action();}catch(failure){setError(failure.message);}finally{setBusy(false);setProgress('');}};
  const checkAi=()=>{if(ai.enabled===null)api('services').then(value=>setAi(current=>({...current,enabled:value.ai}))).catch(()=>setAi(current=>({...current,enabled:false})));};
  function begin(next,index=0){
    setSource(next);setSheet(index);setPreview(null);setProblems([]);setResult(null);
    if(!next.sheets)return;
    const names=Object.keys(tableFrom(next.sheets[index].rows)[0]||{});
    const type=recognize(names);
    if(type==='statement'){setMap(statementColumns(names));setMode('statement');}
    else{setMode(type||'table');const first=pageKinds[herePage()]||(space==='budget'?'transaction':space==='library'?'book':space==='planner'||space==='home'?'task':kind);setKind(first);setMap(guessMap(names,first));}
  }
  const open=file=>run(async()=>{
    const name=file.name.toLowerCase();
    if(name.endsWith('.ics')||file.type==='text/calendar'){
      const found=parseCalendar(await file.text(),timeZone);
      setSource({name:file.name,done:true});setPreview(found.records);setProblems(found.omitted);return;
    }
    if(/\.(zip|xml)$/.test(name)){
      const found=await readHealth(file,profile?.waterServing);
      if(!found.length)throw new Error('This export has no sleep, workouts or water to bring in.');
      setSource({name:file.name,done:true});setPreview(found.slice(0,2000));
      setProblems(['Sleep, workouts and water are read. Everything else in the export stays out, and the file itself isn’t uploaded.',...(found.length>2000?['Only the 2,000 most recent of '+found.length.toLocaleString('en')+' entries are here.']:[])]);return;
    }
    if(name.endsWith('.json')){
      let parsed;
      try{parsed=JSON.parse(await file.text());}catch{throw new Error('This JSON file could not be read.');}
      if(parsed?.schema===1)throw new Error('This is an EVERFORWARD.exe backup. Open Settings, then Restore a backup.');
      const rows=Array.isArray(parsed)?parsed:Array.isArray(parsed?.records)?parsed.records:null;
      if(!rows?.length)throw new Error('The file needs a list of records.');
      if(rows.every(row=>kinds[row?.kind]&&row.title)){setSource({name:file.name,done:true});setPreview(rows.map(({id,version,created,updated,asset,assets,links,parent,project,trip,...row})=>row));return;}
      const names=[...new Set(rows.flatMap(row=>Object.keys(row||{})))];
      begin({name:file.name,sheets:[{name:file.name,rows:[names,...rows.map(row=>names.map(column=>typeof row[column]==='object'?JSON.stringify(row[column]):String(row[column]??'')))]}]});return;
    }
    let document;
    if(!isPicture(file))try{document=await openDocument(file);}catch(failure){if(!failure.scanned)throw failure;}
    if(!document){
      setProgress('Getting the text reader ready…');
      const scan=await (await import('./ocr')).readScan(file,setProgress);
      setPictureAgreed(false);checkAi();
      begin({name:file.name,text:scan.text,scan});return;
    }
    if(document.bookmarks){setSource({name:file.name,done:true});setPreview(document.bookmarks);return;}
    begin({name:file.name,...document});
  });
  const keepFiles=files=>run(async()=>{
    const saved=[];
    for(const file of files){
      const image=/^image\/|\.hei[cf]$/i.test(file.type||file.name)&&file.type!=='image/gif';
      const stored=await uploadFile(image?await preparePhoto(file):file,image);
      const date=file.lastModified?dateKey(new Date(file.lastModified),timeZone):today;
      const title=file.name.replace(/\.[^.]+$/,'').slice(0,300)||'Imported file';
      saved.push(image?{kind:'memory',title,date,assets:[stored.id]}:{kind:'attachment',title:file.name.slice(0,300),asset:stored.id,date});
    }
    for(const row of saved)await api('records','POST',row);
    await complete();
    setResult({added:saved,skipped:0,files:true});
  });
  function read(){
    setError('');
    let found={records:[],skipped:[]};
    const text=source.text;
    if(mode==='goodreads')found.records=fromGoodreads(table);
    else if(mode==='letterboxd')found.records=fromLetterboxd(table,source.name);
    else if(mode==='statement'){found=fromStatement(table,map,statement);if(!found.sure)setError('These dates could be read as day/month or month/day. They were read as day/month, so check a few below.');}
    else if(source.sheets&&tracker)found.records=table.map(row=>({kind:'collectionEntry',parent:tracker.id,title:String(row[map.title]||tracker.title),date:readDate(row[map.date])||today,values:Object.fromEntries(tracker.fields.flatMap(field=>{const value=map[field.id]&&row[map[field.id]];if(!value)return [];const next=['number','progress','rating'].includes(field.type)?readAmount(value):field.type==='checkbox'?isYes(value):field.type==='date'?readDate(value):value;return next===null||next===''?[]:[[field.id,next]];}))}));
    else if(source.sheets)found=mapRows(table,kind,map,target.category);
    else found.records={
      plan:()=>planFromText(text,{title:source.name?.replace(/\.[^.]+$/,'')}),tasks:()=>tasksFromText(text),journal:()=>journalFromText(text,today),
      note:()=>[{kind:'journal',title:(source.name||text.split('\n')[0]).replace(/\.[^.]+$/,'').slice(0,100),date:today,notes:text.slice(0,30000)}],
      recipe:()=>recipeFromText(text),meals:()=>mealsFromText(text,target.monday,addDays),workout:()=>workoutFromText(text,source.name?.replace(/\.[^.]+$/,'')),
      itinerary:()=>itineraryFromText(text,{year:Number(today.slice(0,4))}).map(row=>({...row,trip:target.trip})),
      flashcards:()=>flashcardsFromText(text,target.deck||'My deck'),course:()=>courseFromText(text),ideas:()=>linesAs(text,'idea'),books:()=>linesAs(text,'book',{state:'To read'}).map(row=>{const [title,...by]=row.title.split(/\s+(?:by|–|—)\s+/);return {...row,title,creator:by.join(' '),state:row.done?'Read':'To read'};}),
      movies:()=>linesAs(text,'movie',{state:'Watchlist'}).map(row=>({...row,state:row.done?'Watched':'Watchlist'})),grocery:()=>linesAs(text,'grocery'),links:()=>linksFromText(text),
      project:()=>{const [first,...rest]=text.split(/\r?\n/).filter(line=>line.trim());return [{kind:'project',title:first.replace(/^#+\s*/,'').slice(0,300),state:'Planned',key:'project'},...tasksFromText(rest.join('\n')).map(row=>({...row,refs:{project:'project'}}))];},
    }[format]();
    if(format==='itinerary'&&source.text&&!target.trip){setError('Choose the trip this itinerary belongs to.');return;}
    setProblems(found.skipped?.length?['Rows '+found.skipped.slice(0,20).join(', ')+' were left out because a title, date or amount could not be read.']:[]);
    if(!found.records.length){setError('Nothing could be read as this type. Try another format.');return;}
    setPreview(found.records);
  }
  const extract=()=>run(async()=>{
    const {records}=await api('extract','POST',{allowProvider:true,text:source.text.slice(0,60000),about:textFormats[format]});
    if(!records.length)throw new Error('No records were suggested. You can choose a format and read the text yourself.');
    setPreview(records);setProblems(['These rows were suggested by AI. Check each one against your document.']);
  });
  const readHandwriting=()=>run(async()=>{
    setProgress('Reading the handwriting…');
    const {forProvider}=await import('./ocr');
    const {text}=await api('read-picture','POST',{allowProvider:true,pages:await forProvider(source.scan.pages)});
    setSource({...source,text,scan:{...source.scan,doubts:[],ai:true}});
  });
  const change=(index,values)=>setPreview(rows=>rows.map((row,i)=>i===index?{...row,...values}:row));
  const drop=index=>setPreview(rows=>{const key=rows[index].key;return rows.filter((_,i)=>i!==index).map(row=>key&&Object.values(row.refs||{}).includes(key)?{...row,refs:rows[index].refs||{}}:row);});
  const confirm=()=>run(async()=>{
    const saved=await api('import','POST',preview.map(row=>Object.fromEntries(Object.entries(row).filter(([,value])=>value!==undefined&&value!==''&&!(typeof value==='object'&&!Array.isArray(value)&&!Object.keys(value).length)))));
    await complete();setResult(saved);setPreview(null);
  });
  // Rows that say exactly the same thing are saved once, so that is said before saving and not only after.
  const twins=useMemo(()=>{const first=new Map(),found=[];(preview||[]).forEach((row,index)=>{const {key:_key,...rest}=row,print=JSON.stringify({...rest,title:row.title.trim().toLowerCase()});if(first.has(print))found.push([first.get(print),index]);else first.set(print,index);});return found;},[preview]);
  const restart=()=>{setSource(null);setPreview(null);setResult(null);setProblems([]);setError('');setPasted('');setMode('read');};

  if(result)return <div className="form"><h2>Everything is in.</h2><p>{plural(result.added.length,'record')} added{result.skipped?', '+result.skipped+' already here and skipped':''}.</p>{result.files?<p className="muted">Photos are in the Archive as memories. Other files are under Files.</p>:<p className="muted">You can undo this import from the history as long as its records haven’t changed.</p>}<div className="form-actions"><button className="primary" onClick={restart}>Import something else</button>{!result.files&&<button className="button" onClick={history}>Import history</button>}</div></div>;
  const pickColumn=(id,label)=><label key={id}>{label}<select value={map[id]||''} onChange={event=>setMap({...map,[id]:event.target.value})}><option value="">Don’t import</option>{columns.map(column=><option key={column}>{column}</option>)}</select></label>;
  return <div className="form importer"><h2>Bring something in</h2>
    {!source&&<>
      <p>Spreadsheets, PDFs, Word documents, text, calendars, Goodreads, Letterboxd, bank statements, Apple Health exports, bookmarks, screenshots and scans. You’ll see everything before it’s saved.</p>
      <label className={'drop-zone '+(dragging?'dragging':'')} onDragOver={event=>{event.preventDefault();setDragging(true);}} onDragLeave={()=>setDragging(false)} onDrop={event=>{event.preventDefault();setDragging(false);const file=event.dataTransfer.files[0];if(file)open(file);}}>Drop a file here, or choose one<input type="file" aria-label="Choose a file to read" disabled={busy} accept=".xlsx,.xlsm,.csv,.tsv,.pdf,.docx,.txt,.md,.json,.ics,.html,.htm,.zip,.xml,.png,.jpg,.jpeg,.webp,.heic,.heif" onChange={event=>{const file=event.target.files[0];event.target.value='';if(file)open(file);}}/></label>
      <label>Or paste text, or a screenshot<textarea rows={4} value={pasted} maxLength={400000} placeholder="A plan, a recipe, a packing list…" onPaste={event=>{const file=event.clipboardData.files[0];if(file){event.preventDefault();open(file);}}} onChange={event=>setPasted(event.target.value)}/></label>
      <div className="form-actions"><button className="primary" disabled={!pasted.trim()||busy} onClick={()=>begin({name:'',text:pasted})}>Continue with this text</button></div>
      <label className="file-picker">Keep photos or files as they are<input type="file" multiple disabled={busy} onChange={event=>{const files=[...event.target.files];event.target.value='';if(files.length)keepFiles(files);}}/></label>
      <div className="form-actions"><button className="button" onClick={history}>Import history</button><details><summary>Example files</summary><div className="form-actions">{Object.entries(sampleRows).map(([id,text])=><button type="button" className="text-button" key={id} onClick={()=>download(text,'everforward-'+id+'s.csv','text/csv')}>{kinds[id][0]}s<ArrowDownToLine size={13}/></button>)}</div></details></div>
    </>}
    {source&&!preview&&!source.done&&<>
      <p><strong>{source.name||'Pasted text'}</strong>{source.sheets?' · '+plural(table.length,'row'):' · '+source.text.length.toLocaleString('en')+' characters'}</p>
      {source.sheets?.length>1&&<label>Sheet<select value={sheet} onChange={event=>begin(source,Number(event.target.value))}>{source.sheets.map((item,index)=><option key={index} value={index}>{item.name}</option>)}</select></label>}
      {source.text!==undefined&&<>
        <label>What is this?<select aria-label="Text format" value={format} onChange={event=>setFormat(event.target.value)}>{Object.entries(textFormats).map(([id,label])=><option key={id} value={id}>{label}</option>)}</select></label>
        {format==='itinerary'&&<label>Trip<select value={target.trip} onChange={event=>setTarget({...target,trip:event.target.value})}><option value="">Choose a trip</option>{existing.filter(entry=>entry.kind==='trip').map(entry=><option key={entry.id} value={entry.id}>{entry.title}</option>)}</select>{!existing.some(entry=>entry.kind==='trip')&&<button type="button" className="text-button" onClick={()=>edit('trip')}>Create a trip first</button>}</label>}
        {format==='flashcards'&&<label>Deck<input value={target.deck} maxLength={200} onChange={event=>setTarget({...target,deck:event.target.value})}/></label>}
        {format==='meals'&&<label>Week starting<input type="date" value={target.monday} onChange={event=>event.target.value&&setTarget({...target,monday:weekStart(event.target.value)})}/></label>}
        {source.scan?<div className="scan-review"><ScanPages pages={source.scan.pages}/><div>
          <label>Text from the scan<textarea rows={12} value={source.text} onChange={event=>setSource({...source,text:event.target.value})}/></label>
          <p className="muted">{source.scan.ai?'AI copied this out. Anything it couldn’t read says [unclear]. Compare it with the scan before you go on.':source.text.trim()?'This was read on your device and may contain mistakes. Compare it with the scan before you go on.':'No printed text was found. Type what you need while looking at the scan.'}</p>
          {!!source.scan.doubts.length&&<p><strong>Check these words</strong> {source.scan.doubts.slice(0,24).join(' · ')}{source.scan.doubts.length>24&&' and '+(source.scan.doubts.length-24)+' more'}</p>}
          {source.scan.unread>0&&<p role="status">The first 20 pages were read. {plural(source.scan.unread,'page')} left out.</p>}
          {ai.enabled&&!source.scan.ai&&<details><summary>Is it handwritten?</summary><p className="muted">The reader on your device only handles print. AI can try the handwriting{source.scan.pages.length>4?' on the first four pages':''}.</p><label className="inline"><input type="checkbox" checked={pictureAgreed} onChange={event=>setPictureAgreed(event.target.checked)}/>Send {source.scan.pages.length===1?'this picture':'these pictures'} to OpenAI to copy out the writing</label><button type="button" className="button" disabled={!pictureAgreed||busy} onClick={readHandwriting}>Read the handwriting</button></details>}
        </div></div>:<details><summary>Show the text</summary><textarea rows={8} aria-label="Document text" value={source.text} onChange={event=>setSource({...source,text:event.target.value})}/></details>}
      </>}
      {source.sheets&&<>
        <label>Read this as<select value={mode} onChange={event=>{const next=event.target.value;setMode(next);if(next==='statement')setMap(statementColumns(columns));if(next==='table')setMap(guessMap(columns,kind));}}><option value="table">A table I’ll match to fields</option>{['goodreads','letterboxd'].filter(id=>known===id).map(id=><option key={id} value={id}>{knownFormats[id]}</option>)}<option value="statement">Bank statement</option></select></label>
        {mode==='table'&&<><label>Save each row as<select value={kind} onChange={event=>{setKind(event.target.value);setMap(guessMap(columns,event.target.value));}}>{[...tableKinds,'careerItem'].map(id=><option key={id} value={id}>{kinds[id][0]}</option>)}{!!trackers.length&&<optgroup label="My trackers">{trackers.map(entry=><option key={entry.id} value={'tracker:'+entry.id}>{entry.title}</option>)}</optgroup>}</select></label>
          {kind==='careerItem'&&<label>Career category<select value={target.category} onChange={event=>setTarget({...target,category:event.target.value})}>{careerCategories.map(name=><option key={name}>{name}</option>)}</select></label>}
          <div className="form-grid">{tracker?[['title','Entry name'],['date','Date'],...tracker.fields.filter(field=>!['photo','attachment'].includes(field.type)).map(field=>[field.id,field.name])].map(([id,label])=>pickColumn(id,label)):[...Object.entries(commonFields).filter(([id])=>map[id]||['title','date','notes'].includes(id)||!forms[kind]),...simple(kind).map(field=>['data.'+field.id,field.label])].map(([id,label])=>pickColumn(id,label))}</div></>}
        {mode==='statement'&&<><p className="muted">The file stays yours: it’s read in this browser, and only the rows you confirm are saved. No bank sign-in is ever needed.</p><div className="form-grid">{[['date','Date'],['title','Description'],['amount','Amount'],['debit','Money out'],['credit','Money in'],['category','Category'],['currency','Currency']].map(([id,label])=>pickColumn(id,label))}
          <label>Account<select value={statement.account} onChange={event=>setStatement({...statement,account:event.target.value,currency:accounts.find(entry=>entry.id===event.target.value)?.currency||''})}><option value="">Not linked</option>{accounts.map(entry=><option key={entry.id} value={entry.id}>{entry.title}</option>)}</select></label></div>
          <label className="inline"><input type="checkbox" checked={statement.flip} onChange={event=>setStatement({...statement,flip:event.target.checked})}/>Spending is shown as positive numbers in this file</label></>}
      </>}
      <div className="form-actions"><button className="primary" disabled={busy||source.text!==undefined&&!source.text.trim()} onClick={read}>Preview<ArrowRight size={15}/></button><button className="button" onClick={restart}>Start again</button></div>
      {source.text!==undefined&&<details onToggle={event=>event.currentTarget.open&&checkAi()}><summary>Have AI read it instead</summary>{ai.enabled?<><label className="inline"><input type="checkbox" checked={ai.approved} onChange={event=>setAi({...ai,approved:event.target.checked})}/>Send this document’s text to OpenAI to suggest records</label><button data-busy={busy||undefined} className="button" disabled={!ai.approved||busy} onClick={extract}>{busy?'Reading…':'Suggest records'}</button></>:<p className="muted">{ai.enabled===false?'AI reading isn’t set up on this server. The formats above work without it.':'Checking…'}</p>}</details>}
    </>}
    {preview&&<>
      <p>{plural(preview.length,'record')} ready. Edit or remove anything before saving.</p>
      {twins.length>0&&<p role="status" className="twin-rows">{twins.slice(0,3).map(([one,two])=>'Row '+(two+1)+' is the same as row '+(one+1)).join('. ')+(twins.length>3?', and '+(twins.length-3)+' more like that':'')}. Only one of each is kept. If both are real, change a title, such as “{preview[twins[0][1]].title} 2”.</p>}
      {problems.map(text=><p key={text} role="status" className="muted">{text}</p>)}
      <ul className="preview-rows">{preview.slice(0,200).map((row,index)=><li key={index} className={row.refs?.parent||row.refs?.project?'nested':''}><small>{kinds[row.kind]?.[0]}</small><input aria-label={'Title for row '+(index+1)} value={row.title} maxLength={500} onChange={event=>change(index,{title:event.target.value})}/><input type="date" aria-label={'Date for '+row.title} value={row.date||''} onChange={event=>change(index,{date:event.target.value})}/>{(row.time||row.data?.due)&&<small>{[row.time,row.data?.due&&'deadline '+shortDate(row.data.due)].filter(Boolean).join(' · ')}</small>}{row.amount!==undefined&&<input type="number" step="0.01" aria-label={'Amount for '+row.title} value={row.amount} onChange={event=>change(index,{amount:Number(event.target.value)})}/>}<button type="button" className="square" aria-label={'Leave out '+row.title} onClick={()=>drop(index)}><Trash2 size={13}/></button></li>)}</ul>
      {preview.length>200&&<p className="muted">Showing the first 200. All {preview.length} will be saved.</p>}
      {preview.length>2000&&<p role="alert" className="failure">Imports hold up to 2,000 records at a time. Split this file into smaller parts.</p>}
      {preview.some(row=>!row.title.trim())&&<p role="status">Row {preview.findIndex(row=>!row.title.trim())+1} needs a title before these can be saved.</p>}
      <div className="form-actions"><button data-busy={busy||undefined} className="primary" disabled={busy||!preview.length||preview.length>2000||preview.some(row=>!row.title.trim())} onClick={confirm}>{busy?'Saving…':'Save '+plural(preview.length,'record')}</button><button className="button" disabled={busy} onClick={()=>source.done?restart():setPreview(null)}>Back</button></div>
    </>}
    {progress&&<p role="status">{progress}</p>}
    <Failure text={error}/>
  </div>;
}
