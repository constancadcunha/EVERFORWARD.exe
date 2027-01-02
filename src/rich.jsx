import React,{ useEffect,useRef,useState } from 'react';
import { createPortal } from 'react-dom';
import { AudioLines,Bold,Ellipsis,Image,Italic,Letters,Link2,List,ListChecks,ListOrdered,Mic,Minus,RotateCcw,RotateCw,Square,Strikethrough,Underline } from './glyphs.js';
import { Drop } from './components';
import { Palette,isHex } from './colors';
import { inkColors,inkHex,nightHex,pageWide } from './strokes.js';
import { fileUrl,preparePhoto,uploadFile } from './model';
import { currentRegion } from './dates';

const allowed=new Set(['P','DIV','BR','B','STRONG','I','EM','U','S','STRIKE','H2','H3','BLOCKQUOTE','UL','OL','LI','IMG','HR','A','SPAN','FONT']);
const linkPath=/^(https?:\/\/|mailto:)/i;
const photoPath=/^\/api\/assets\/[0-9a-f-]{36}\?preview=1$/;
// Browsers leave a non-breaking space where someone paused while typing; it becomes an ordinary one so phrases can be found.
const beside=node=>node&&(node.nodeType===Node.TEXT_NODE||['B','STRONG','I','EM','U','S','STRIKE'].includes(node.tagName));
const plainSpaces=node=>{
  let text=node.data.replace(/(\S)\u00a0(?=\S)/g,'$1 ');
  if(beside(node.nextSibling))text=text.replace(/(\S)\u00a0$/,'$1 ');
  if(beside(node.previousSibling))text=text.replace(/^\u00a0(?=\S)/,' ');
  return text;
};
/* How words look. Kept as names, so each paper can choose its own shade, or as the number of a colour someone made.
   While a page is being written the same looks are ordinary styles, which is what the browser's own undo understands. */
export const fonts={serif:['Book serif','Georgia,"Times New Roman",serif'],hand:['Handwriting','"Bradley Hand","Segoe Print",Noteworthy,cursive'],typed:['Typewriter','"Courier New",monospace'],plain:['Plain','"Avenir Next",Avenir,"Segoe UI",system-ui,sans-serif']};
const sizes={small:['Small',2,'small'],normal:['Normal',3,'medium'],large:['Large',5,'x-large'],huge:['Huge',6,'xx-large']};
const familyOf=font=>'ef-'+font+','+fonts[font][1];
const names={};for(const list of [inkHex,nightHex])for(const [name,hex] of Object.entries(list))names[hex]??=name;
const used=new Set();
const numbers=value=>{const found=/^rgba?\((\d+), (\d+), (\d+)(?:, ([\d.]+))?\)$/.exec(value||'');return found&&found[4]!=='0'?'#'+found.slice(1,4).map(part=>Number(part).toString(16).padStart(2,'0')).join(''):'';};
// Only colours that were chosen here count. Browsers write other ones into the page by themselves when lines are joined.
const chosenColor=value=>{const hex=numbers(value);return names[hex]||(used.has(hex)?hex:'');};
const colorOk=value=>Boolean(inkColors[value])||isHex(value);
// Chrome writes what is typed after choosing a colour as an old font tag, and what is chosen for words already there as a style.
function styleOf(node){
  if(node.tagName!=='FONT')return node.style;
  const probe=document.createElement('i').style;probe.color=node.getAttribute('color')||'';
  return {color:node.style.color||probe.color,backgroundColor:node.style.backgroundColor,fontFamily:node.style.fontFamily||node.getAttribute('face')||'',fontSize:node.style.fontSize||Object.values(sizes).find(([,number])=>String(number)===node.getAttribute('size'))?.[2]||''};
}
function lookOf(node){
  const {ink,mark,font,size}=node.dataset,style=styleOf(node),look={};
  look.ink=colorOk(ink)?ink:chosenColor(style.color);look.mark=colorOk(mark)?mark:chosenColor(style.backgroundColor);
  look.font=fonts[font]?font:/^["']?ef-(serif|hand|typed|plain)/.exec(style.fontFamily)?.[1]||'';
  look.size=sizes[size]?size:Object.keys(sizes).find(name=>sizes[name][2]===style.fontSize)||'';
  for(const key of ['ink','mark'])if(isHex(look[key]))used.add(look[key]);
  return look;
}
const marker=hex=>`rgba(${[1,3,5].map(at=>parseInt(hex.slice(at,at+2),16)).join(', ')}, 0.38)`;
const shade=(color,night)=>isHex(color)?color:(night?nightHex:inkHex)[color];
function liveHtml(html,night){
  const page=new DOMParser().parseFromString(cleanHtml(html),'text/html');
  for(const node of page.querySelectorAll('span')){
    const {ink,mark,font,size}=node.dataset;node.removeAttribute('style');
    if(ink)node.style.color=shade(ink,night);if(mark)node.style.backgroundColor=marker(shade(mark));if(font)node.style.fontFamily=familyOf(font);if(size)node.style.fontSize=sizes[size][2];
    for(const key of ['ink','mark','font','size'])delete node.dataset[key];
  }
  return page.body.innerHTML;
}
// Keeps a short list of formatting tags and only images stored in this workspace. Everything else becomes plain text.
export function cleanHtml(source,{pasted}={}) {
  const page=new DOMParser().parseFromString(String(source||''),'text/html');
  const output=document.implementation.createHTMLDocument('');
  function copy(from,to,above={}){
    for(const node of from.childNodes){
      if(node.nodeType===Node.TEXT_NODE){to.append(output.createTextNode(plainSpaces(node)));continue;}
      if(node.nodeType!==Node.ELEMENT_NODE||['SCRIPT','STYLE','TEMPLATE','NOSCRIPT','IFRAME','SVG','MATH'].includes(node.tagName.toUpperCase()))continue;
      if(!allowed.has(node.tagName)){copy(node,to,above);continue;}
      if(pasted)for(const name of ['style','color','face','size'])node.removeAttribute(name);
      // What is the same as the words around it isn't written down again.
      const look=lookOf(node),now={...above},worn=output.createElement('SPAN');
      for(const key of ['ink','mark','font','size'])if(look[key]&&look[key]!==(above[key]||{ink:'ink',size:'normal'}[key])){now[key]=look[key];worn.dataset[key]=look[key];}
      if(isHex(now.ink)&&worn.dataset.ink)worn.style.color=now.ink;if(isHex(now.mark)&&worn.dataset.mark)worn.style.backgroundColor=marker(now.mark);
      const dressed=Object.keys(worn.dataset).length>0;
      if(node.tagName==='SPAN'||node.tagName==='FONT'){if(dressed){copy(node,worn,now);if(worn.childNodes.length)to.append(worn);}else copy(node,to,above);continue;}
      const next=output.createElement(node.tagName);
      if(node.tagName==='IMG'){
        const path=node.getAttribute('src')||'';
        if(!photoPath.test(path))continue;
        next.setAttribute('src',path);next.setAttribute('alt',(node.getAttribute('alt')||'').slice(0,200));
      }
      if(node.tagName==='A'){
        const href=node.getAttribute('href')||'';
        if(!linkPath.test(href)){copy(node,to,above);continue;}
        next.setAttribute('href',href.slice(0,2000));next.setAttribute('target','_blank');next.setAttribute('rel','noreferrer');
      }
      if(node.tagName==='UL'&&node.dataset.list==='check')next.dataset.list='check';
      if(node.tagName==='LI'&&node.dataset.done)next.dataset.done='1';
      if(dressed){copy(node,worn,now);next.append(worn);}else copy(node,next,above);
      to.append(next);
    }
  }
  copy(page.body,output.body);
  return output.body.innerHTML;
}
export const RichView=({html,className=''})=><div className={'rich-view '+className} dangerouslySetInnerHTML={{__html:cleanHtml(html)}}/>;
const escape=text=>text.replace(/[&<>]/g,letter=>({'&':'&amp;','<':'&lt;','>':'&gt;'})[letter]);
export const textToHtml=(text)=>String(text||'').split(/\n/).map(line=>line?'<p>'+escape(line)+'</p>':'<p><br></p>').join('');

// Speech to text from the browser itself. Some browsers send the sound to their own maker, so this says so first.
const Listener=typeof window==='undefined'?null:window.SpeechRecognition||window.webkitSpeechRecognition;
export function Dictate({onText,compact}) {
  const [state,setState]=useState('');
  const [error,setError]=useState('');
  const session=useRef(null);
  useEffect(()=>()=>{if(session.current){session.current.onend=null;session.current.abort();}},[]);
  if(!Listener)return null;
  function begin(){
    try{localStorage.setItem('everforward-dictation','1');}catch{}
    setError('');
    const next=new Listener();
    next.lang=currentRegion();next.continuous=true;next.interimResults=false;
    next.onresult=event=>{for(let index=event.resultIndex;index<event.results.length;index++)if(event.results[index].isFinal)onText(event.results[index][0].transcript.trim());};
    next.onerror=event=>{if(event.error!=='no-speech'&&event.error!=='aborted')setError(event.error==='network'?'Dictation needs a connection in this browser.':'The microphone is unavailable. Allow it for this site to dictate.');};
    next.onend=()=>{session.current=null;setState('');};
    session.current=next;
    try{next.start();setState('on');}catch{setError('Dictation could not start.');setState('');}
  }
  const start=()=>{let known=false;try{known=Boolean(localStorage.getItem('everforward-dictation'));}catch{}if(known)begin();else setState('ask');};
  const on=state==='on';
  return <><button type="button" className={on?'danger':compact?'square':'button'} title={on?'Stop dictating':'Dictate'} aria-label={on?'Stop dictating':'Dictate'} aria-pressed={on} onMouseDown={event=>event.preventDefault()} onClick={()=>on?session.current?.stop():start()}><AudioLines size={14}/>{on?'Listening':compact?'':'Dictate'}</button>
    {state==='ask'&&<span className="revision dictate-note"><span>Your browser does the listening. Chrome and some others send the sound to their own servers to do it. Nothing passes through EVERFORWARD.exe.</span><span className="button-group"><button type="button" className="button" onClick={begin}>Start dictating</button><button type="button" className="button plain" onClick={()=>setState('')}>Not now</button></span></span>}
    {error&&<span role="alert" className="failure">{error}</span>}</>;
}
const readable=text=>text.replace(/\u00a0/g,' ').replace(/\n{3,}/g,'\n\n').trim().slice(0,30000);
const addressOf=value=>{const text=value.trim();if(!text)return '';const whole=/^(https?:|mailto:)/i.test(text)?text:/^[^\s@/]+@[^\s@/]+\.\w+$/.test(text)?'mailto:'+text:'https://'+text;try{const found=new URL(whole);return linkPath.test(found.href)?found.href:'';}catch{return '';}};
const Group=({children})=><span className="tool-group">{children}</span>;
const marks=['yellow','pink','green','blue','purple'],inks=['ink','blue','red','green','purple'];
/* The words of a page, and the tools for them. `tools` says where outside the page those stand, so they stay put while the
   page scrolls, and how many fit side by side. What doesn't fit waits in the menu at the end. */
export function RichEditor({html,text,onChange,label='Entry',insert,tools,placeholder,night}) {
  const area=useRef(),picker=useRef(),caret=useRef(null),glance=useRef(),place=tools?.at,fits=tools?.fits||12;
  const [error,setError]=useState(''),[on,setOn]=useState({}),[link,setLink]=useState(null);
  useEffect(()=>{area.current.innerHTML=liveHtml(html||textToHtml(text),night);area.current.toggleAttribute('data-empty',!readable(area.current.innerText)&&!area.current.querySelector('img,li,hr'));},[]);
  const send=useRef();send.current=onChange;
  const changed=()=>{const box=area.current;box.toggleAttribute('data-empty',!readable(box.innerText)&&!box.querySelector('img,li,hr'));send.current({html:cleanHtml(box.innerHTML),text:readable(box.innerText)});};
  // Where the cursor was, so a tool from a menu works on the same words.
  useEffect(()=>{
    const look=()=>{
      const chosen=getSelection(),box=area.current;
      if(!box||!chosen.rangeCount||!box.contains(chosen.anchorNode))return;
      caret.current=chosen.getRangeAt(0).cloneRange();
      const node=chosen.anchorNode.nodeType===1?chosen.anchorNode:chosen.anchorNode.parentElement,inside=name=>Boolean(node.closest(name)&&box.contains(node.closest(name))&&node.closest(name)!==box),state={};
      for(const name of ['bold','italic','underline','strikeThrough'])try{state[name]=document.queryCommandState(name);}catch{/* An older browser doesn't say. */}
      const list=node.closest('ul,ol');
      Object.assign(state,{H2:inside('h2'),H3:inside('h3'),BLOCKQUOTE:inside('blockquote'),link:inside('a'),check:list?.dataset.list==='check',insertUnorderedList:list?.tagName==='UL'&&!list.dataset.list,insertOrderedList:list?.tagName==='OL'});
      if(state.H2||state.H3)state.bold=false;
      const near=get=>{for(let at=node;at&&at!==box;at=at.parentElement){const found=get(styleOf(at));if(found)return found;}return '';};
      Object.assign(state,{ink:near(style=>chosenColor(style.color))||'ink',mark:near(style=>chosenColor(style.backgroundColor)),font:near(style=>/^["']?ef-(\w+)/.exec(style.fontFamily)?.[1]),size:near(style=>Object.keys(sizes).find(name=>sizes[name][2]===style.fontSize))||'normal'});
      setOn(before=>JSON.stringify(before)===JSON.stringify(state)?before:state);
    };
    glance.current=look;document.addEventListener('selectionchange',look);return()=>document.removeEventListener('selectionchange',look);
  },[]);
  // Adds spoken words at the end, so they never land in the middle of a sentence.
  const speak=words=>{
    const block=document.createElement('p');block.textContent=words;
    const last=area.current.lastElementChild;
    if(last&&['P','DIV'].includes(last.tagName)&&!last.textContent.trim()&&!last.querySelector('img'))last.replaceWith(block);else area.current.append(block);
    changed();
  };
  // Typing begins where there is room for it: under what was written by hand, or on the line that was pressed.
  function begin(y){
    const box=area.current,last=box.lastElementChild,line=31,empty=!readable(box.innerText)&&!box.querySelector('img,li,hr');
    if(empty&&box.children.length>1)box.replaceChildren();
    const foot=box.lastElementChild&&!(empty&&!last)?box.lastElementChild.getBoundingClientRect().bottom:box.getBoundingClientRect().top,lines=Math.min(200,Math.ceil((y-foot)/line));
    for(let count=0;count<lines;count++){const row=document.createElement('p');row.append(document.createElement('br'));box.append(row);}
    box.focus({preventScroll:lines<1});const chosen=getSelection(),spot=document.createRange();spot.selectNodeContents(box.lastElementChild||box);spot.collapse(false);chosen.removeAllRanges();chosen.addRange(spot);
    if(lines>0){changed();(box.lastElementChild||box).scrollIntoView({block:'nearest'});}
  }
  const spoken=speak;
  spoken.below=low=>{const box=area.current,sheet=box.closest('.page-sheet').getBoundingClientRect();if(readable(box.innerText)||!low){back();return;}begin(sheet.top+low/pageWide*sheet.width+31);};
  spoken.at=event=>{const box=area.current,last=box.lastElementChild;if(event.target.closest('button,input,a,select,textarea,.pieces')||event.clientY<=(last||box).getBoundingClientRect()[last?'bottom':'top'])return;begin(event.clientY);};
  if(insert)insert.current=spoken;
  function back(){
    const kept=caret.current,away=document.activeElement!==area.current;area.current.focus({preventScroll:true});const chosen=getSelection();
    if(kept&&area.current.contains(kept.startContainer)&&(away||!area.current.contains(chosen.anchorNode))){chosen.removeAllRanges();chosen.addRange(kept);}
  }
  function format(command,value){
    back();
    // Pressing a heading or a quotation again turns it back into an ordinary line.
    if(command==='formatBlock'&&on[value])document.execCommand(value==='BLOCKQUOTE'?'outdent':'formatBlock',false,'P');else document.execCommand(command,false,value);
    if(value==='BLOCKQUOTE'&&on[value]&&getSelection().anchorNode?.parentElement.closest('blockquote'))document.execCommand('formatBlock',false,'P');
    // Bold with nothing chosen moves no caret, so the button is told by hand.
    changed();glance.current();
  }
  // Colour, font and size belong to the chosen words, or to the next ones that are typed.
  function wear(key,value){
    back();
    const hex=key==='ink'?shade(value||'ink',night):key==='mark'&&value?shade(value):'';if(hex)used.add(hex);
    document.execCommand('styleWithCSS',false,true);
    if(key==='ink')document.execCommand('foreColor',false,hex);
    else if(key==='mark')document.execCommand('hiliteColor',false,value?marker(hex):'transparent');
    else if(key==='font')document.execCommand('fontName',false,familyOf(value));
    else document.execCommand('fontSize',false,sizes[value][1]);
    document.execCommand('styleWithCSS',false,false);changed();setOn(now=>({...now,[key]:value}));
  }
  const become=next=>{if(next===kind)return;if(kind==='BLOCKQUOTE'||next==='P')format('formatBlock',kind);if(next!=='P')format('formatBlock',next);};
  const listAt=()=>{const node=getSelection().anchorNode;return (node?.nodeType===1?node:node?.parentElement)?.closest('ul');};
  function checklist(){
    back();let list=listAt();
    if(list?.dataset.list==='check')document.execCommand('insertUnorderedList');
    else{if(!list||!area.current.contains(list)){document.execCommand('insertUnorderedList');list=listAt();}if(list&&area.current.contains(list))list.dataset.list='check';}
    changed();
  }
  const tick=item=>{if(item.dataset.done)delete item.dataset.done;else item.dataset.done='1';changed();};
  function openLink(){
    const node=caret.current?.startContainer,found=(node?.nodeType===1?node:node?.parentElement)?.closest('a');
    setLink({value:found?.getAttribute('href')||'',found:found&&area.current.contains(found)?found:null});
  }
  function keepLink(event){
    event.preventDefault();event.stopPropagation();const href=addressOf(link.value);
    if(!href){setLink({...link,wrong:true});return;}
    if(link.found)link.found.setAttribute('href',href);
    else{back();if(getSelection().isCollapsed)document.execCommand('insertHTML',false,`<a href="${escape(href).replace(/"/g,'&quot;')}">${escape(link.value.trim())}</a>&nbsp;`);else document.execCommand('createLink',false,href);}
    setLink(null);changed();area.current.focus({preventScroll:true});
  }
  async function photo(file){
    if(!file)return;
    setError('');
    try{const saved=await uploadFile(await preparePhoto(file),true);back();document.execCommand('insertHTML',false,`<img src="${fileUrl(saved.id)}" alt="">`);changed();}
    catch(failure){setError(failure.message);}
  }
  const tool=([name,Icon,act,pressed])=><button type="button" className="square" key={name} title={name} aria-label={name} aria-pressed={pressed===undefined?undefined:Boolean(pressed)} onMouseDown={event=>event.preventDefault()} onClick={act}><Icon size={16}/></button>;
  const line=([name,Icon,act,pressed])=><button type="button" key={name} aria-pressed={pressed===undefined?undefined:Boolean(pressed)} onMouseDown={event=>event.preventDefault()} onClick={act}><Icon size={15}/>{name}</button>;
  const all={Undo:[RotateCcw,()=>format('undo')],Redo:[RotateCw,()=>format('redo')],Bold:[Bold,()=>format('bold'),on.bold||false],Italic:[Italic,()=>format('italic'),on.italic||false],Underline:[Underline,()=>format('underline'),on.underline||false],
    Checklist:[ListChecks,checklist,on.check||false],'Bulleted list':[List,()=>format('insertUnorderedList'),on.insertUnorderedList||false],'Add a photo':[Image,()=>picker.current.click()],Link:[Link2,openLink,on.link||false],
    'Numbered list':[ListOrdered,()=>format('insertOrderedList'),on.insertOrderedList||false],Strikethrough:[Strikethrough,()=>format('strikeThrough'),on.strikeThrough||false],'A line across':[Minus,()=>format('insertHorizontalRule')]};
  const first=['Bold','Checklist','Italic','Underline','Undo','Redo','Add a photo','Bulleted list','Link'],shown=new Set(first.slice(0,Math.max(1,fits-(Listener?5:4)))),row=(...list)=>{const here=list.filter(name=>shown.has(name));return here.length>0&&<Group>{here.map(name=>tool([name,...all[name]]))}</Group>;};
  const kind=on.H2?'H2':on.H3?'H3':on.BLOCKQUOTE?'BLOCKQUOTE':'P',kinds=[['P','Normal'],['H2','Heading'],['H3','Small heading'],['BLOCKQUOTE','Quotation']];
  const choice=(label,pressed,act,style)=><button type="button" key={label} aria-pressed={pressed} style={style} onMouseDown={event=>event.preventDefault()} onClick={act}>{label}</button>;
  const style=<Drop bare stay home={back} arrow={false} icon={Letters} className="style-drop" name="Style, font and size"><span className="sheet-title">Style</span><span className="pairs" role="group" aria-label="Style">{kinds.map(([id,label])=>choice(label,kind===id,()=>become(id)))}</span>
    <span className="sheet-title">Font</span><span className="pairs" role="group" aria-label="Font">{Object.entries(fonts).map(([id,[label,family]])=>choice(label,on.font===id,()=>wear('font',id),{fontFamily:family}))}</span>
    <span className="sheet-title">Size</span><span className="segmented" role="group" aria-label="Size">{Object.entries(sizes).map(([id,[label]])=>choice(label,(on.size||'normal')===id,()=>wear('size',id)))}</span></Drop>;
  const tints=<Group><Drop bare stay home={back} arrow={false} className="color-drop" name="Text colour" label={<span className="tint">A<i style={{background:shade(on.ink||'ink',night)}}/></span>}>{close=><Palette title="Text colour" colors={inks} value={on.ink||'ink'} onPick={color=>{wear('ink',color);close();}}/>}</Drop>
    <Drop bare stay home={back} arrow={false} className="color-drop" name="Highlight" label={<span className="tint marked" style={{background:on.mark?marker(shade(on.mark)):undefined}}>A</span>}>{close=><Palette title="Highlight" none="No highlight" colors={marks} value={on.mark||''} onPick={color=>{wear('mark',color);close();}}/>}</Drop></Group>;
  const bar=<><div className="rich-tools" role="toolbar" aria-label="Text formatting">{style}{tints}{row('Bold','Italic','Underline')}{row('Bulleted list','Checklist')}{row('Link','Add a photo')}{row('Undo','Redo')}
      <input ref={picker} hidden type="file" accept="image/*" onChange={event=>{photo(event.target.files[0]);event.target.value='';}}/>
      <Drop bare arrow={false} icon={Ellipsis} name="More formatting" className="more-tools"><span className="sheet-title">More formatting</span>{Object.keys(all).filter(name=>!shown.has(name)).map(name=>line([name,...all[name]]))}</Drop><Dictate compact onText={speak}/></div>
    {link&&<form className="link-row" onSubmit={keepLink}><label><span className="visually-hidden">Address of the link</span><input autoFocus value={link.value} placeholder="Paste or type an address" aria-invalid={link.wrong||undefined} onChange={event=>setLink({...link,value:event.target.value,wrong:false})} onKeyDown={event=>{if(event.key==='Escape'){event.preventDefault();event.stopPropagation();setLink(null);area.current.focus({preventScroll:true});}}}/></label><button className="button">{link.found?'Change it':'Add the link'}</button>{link.found&&<><a className="button plain" href={link.found.getAttribute('href')} target="_blank" rel="noreferrer">Open</a><button type="button" className="button plain" onClick={()=>{link.found.replaceWith(...link.found.childNodes);setLink(null);changed();}}>Remove</button></>}<button type="button" className="button plain" onClick={()=>setLink(null)}>Cancel</button>{link.wrong&&<small role="alert" className="failure">That doesn’t look like an address.</small>}</form>}</>;
  return <div className="rich-editor">
    {place&&createPortal(bar,place)}
    <div ref={area} className="rich-area" contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label={label} data-placeholder={placeholder}
      onInput={event=>{if(event.nativeEvent.inputType==='insertParagraph'){const item=getSelection().anchorNode,row=(item?.nodeType===1?item:item?.parentElement)?.closest('li[data-done]');if(row&&!row.textContent.trim())delete row.dataset.done;}changed();glance.current?.();}} onBlur={changed}
      onClick={event=>{const row=event.target.closest('li'),anchor=event.target.closest('a');if(anchor){if(event.metaKey||event.ctrlKey){window.open(anchor.href,'_blank','noopener');return;}setLink({value:anchor.getAttribute('href'),found:anchor});return;}if(row?.parentElement.dataset.list==='check'&&event.clientX<row.getBoundingClientRect().left+2)tick(row);}}
      onKeyDown={event=>{if(event.key==='Enter'&&(event.metaKey||event.ctrlKey)){const node=getSelection().anchorNode,row=(node?.nodeType===1?node:node?.parentElement)?.closest('ul[data-list=check] > li');if(row){event.preventDefault();tick(row);}}}}
      onPaste={event=>{
      const image=[...event.clipboardData.files].find(file=>file.type.startsWith('image/'));
      event.preventDefault();event.stopPropagation();
      if(image){photo(image);return;}
      const pasted=event.clipboardData.getData('text/html');
      document.execCommand('insertHTML',false,pasted?cleanHtml(pasted,{pasted:true}):textToHtml(event.clipboardData.getData('text/plain')));changed();
    }}/>
    {error&&<p role="alert" className="failure">{error}</p>}
  </div>;
}

export function VoiceRecorder({onSaved}) {
  const [state,setState]=useState('idle');
  const [seconds,setSeconds]=useState(0);
  const [error,setError]=useState('');
  const recorder=useRef(null);
  useEffect(()=>()=>{if(recorder.current?.state==='recording'){recorder.current.onstop=null;recorder.current.stop();}recorder.current?.stream.getTracks().forEach(track=>track.stop());},[]);
  useEffect(()=>{if(state!=='recording')return;const timer=setInterval(()=>setSeconds(value=>value+1),1000);return()=>clearInterval(timer);},[state]);
  async function start(){
    setError('');setSeconds(0);
    try{
      const stream=await navigator.mediaDevices.getUserMedia({audio:true});
      const type=['audio/mp4','audio/webm;codecs=opus','audio/webm'].find(item=>MediaRecorder.isTypeSupported(item));
      const next=new MediaRecorder(stream,type?{mimeType:type}:undefined);
      const parts=[];
      next.ondataavailable=event=>parts.push(event.data);
      next.onstop=async()=>{
        stream.getTracks().forEach(track=>track.stop());setState('saving');
        const kind=next.mimeType.includes('mp4')?'m4a':'webm';
        try{onSaved(await uploadFile(new File(parts,'voice-note-'+new Date().toISOString().slice(0,16).replace(':','')+'.'+kind,{type:next.mimeType})));}
        catch(failure){setError(failure.message);}
        setState('idle');
      };
      recorder.current=next;next.start();setState('recording');
    }catch{setError('The microphone is unavailable. You can still attach an audio file.');}
  }
  if(!navigator.mediaDevices?.getUserMedia||typeof MediaRecorder==='undefined')return null;
  return <><button type="button" className={state==='recording'?'danger':'button'} disabled={state==='saving'} onClick={()=>state==='recording'?recorder.current.stop():start()}>{state==='recording'?<Square size={14}/>:<Mic size={14}/>}{state==='recording'?'Stop and keep · '+Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0'):state==='saving'?'Saving…':'Record a voice note'}</button>{error&&<p role="alert" className="failure">{error}</p>}</>;
}
