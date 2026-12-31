import React,{ useEffect,useRef,useState } from 'react';
import { AudioLines,Bold,Heading2,Image,Italic,List,ListOrdered,Mic,Quote,Square,Strikethrough,Underline } from 'lucide-react';
import { fileUrl,preparePhoto,uploadFile } from './model';
import { currentRegion } from './dates';

const allowed=new Set(['P','DIV','BR','B','STRONG','I','EM','U','S','STRIKE','H2','H3','BLOCKQUOTE','UL','OL','LI','IMG','HR']);
const photoPath=/^\/api\/assets\/[0-9a-f-]{36}\?preview=1$/;
// Browsers leave a non-breaking space where someone paused while typing; it becomes an ordinary one so phrases can be found.
const beside=node=>node&&(node.nodeType===Node.TEXT_NODE||['B','STRONG','I','EM','U','S','STRIKE'].includes(node.tagName));
const plainSpaces=node=>{
  let text=node.data.replace(/(\S)\u00a0(?=\S)/g,'$1 ');
  if(beside(node.nextSibling))text=text.replace(/(\S)\u00a0$/,'$1 ');
  if(beside(node.previousSibling))text=text.replace(/^\u00a0(?=\S)/,' ');
  return text;
};
// Keeps a short list of formatting tags and only images stored in this workspace. Everything else becomes plain text.
export function cleanHtml(source) {
  const page=new DOMParser().parseFromString(String(source||''),'text/html');
  const output=document.implementation.createHTMLDocument('');
  function copy(from,to){
    for(const node of from.childNodes){
      if(node.nodeType===Node.TEXT_NODE){to.append(output.createTextNode(plainSpaces(node)));continue;}
      if(node.nodeType!==Node.ELEMENT_NODE||['SCRIPT','STYLE','TEMPLATE','NOSCRIPT','IFRAME','SVG','MATH'].includes(node.tagName.toUpperCase()))continue;
      if(!allowed.has(node.tagName)){copy(node,to);continue;}
      const next=output.createElement(node.tagName);
      if(node.tagName==='IMG'){
        const path=node.getAttribute('src')||'';
        if(!photoPath.test(path))continue;
        next.setAttribute('src',path);next.setAttribute('alt',(node.getAttribute('alt')||'').slice(0,200));
      }
      copy(node,next);to.append(next);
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
export function RichEditor({html,text,onChange,label='Entry',insert}) {
  const area=useRef();
  const picker=useRef();
  const [error,setError]=useState('');
  useEffect(()=>{area.current.innerHTML=cleanHtml(html||textToHtml(text));},[]);
  const changed=()=>onChange({html:cleanHtml(area.current.innerHTML),text:area.current.innerText.replace(/\u00a0/g,' ').replace(/\n{3,}/g,'\n\n').trim().slice(0,30000)});
  // Adds spoken words at the end, so they never land in the middle of a sentence.
  const speak=words=>{
    const block=document.createElement('p');block.textContent=words;
    const last=area.current.lastElementChild;
    if(last&&['P','DIV'].includes(last.tagName)&&!last.textContent.trim()&&!last.querySelector('img'))last.replaceWith(block);else area.current.append(block);
    changed();
  };
  if(insert)insert.current=speak;
  function format(command,value){area.current.focus();document.execCommand(command,false,value);changed();}
  async function photo(file){
    if(!file)return;
    setError('');
    try{const saved=await uploadFile(await preparePhoto(file),true);area.current.focus();document.execCommand('insertHTML',false,`<img src="${fileUrl(saved.id)}" alt="">`);changed();}
    catch(failure){setError(failure.message);}
  }
  const tools=[['Bold',Bold,'bold'],['Italic',Italic,'italic'],['Underline',Underline,'underline'],['Strikethrough',Strikethrough,'strikeThrough'],['Heading',Heading2,'formatBlock','H2'],['Quotation',Quote,'formatBlock','BLOCKQUOTE'],['Bulleted list',List,'insertUnorderedList'],['Numbered list',ListOrdered,'insertOrderedList']];
  return <div className="rich-editor">
    <div className="rich-tools" role="toolbar" aria-label="Text formatting">{tools.map(([name,Icon,command,value])=><button type="button" className="square" key={name} title={name} aria-label={name} onMouseDown={event=>event.preventDefault()} onClick={()=>format(command,value)}><Icon size={14}/></button>)}
      <button type="button" className="square" title="Add a photo" aria-label="Add a photo" onClick={()=>picker.current.click()}><Image size={14}/></button><input ref={picker} hidden type="file" accept="image/*" onChange={event=>{photo(event.target.files[0]);event.target.value='';}}/><Dictate compact onText={speak}/></div>
    <div ref={area} className="rich-area" contentEditable suppressContentEditableWarning role="textbox" aria-multiline="true" aria-label={label} onInput={changed} onBlur={changed} onPaste={event=>{
      const image=[...event.clipboardData.files].find(file=>file.type.startsWith('image/'));
      event.preventDefault();
      if(image){photo(image);return;}
      const pasted=event.clipboardData.getData('text/html');
      document.execCommand('insertHTML',false,pasted?cleanHtml(pasted):textToHtml(event.clipboardData.getData('text/plain')));changed();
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
