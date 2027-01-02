import React,{ useEffect,useRef,useState } from 'react';
import { ArrowDownToLine,Camera,Printer,RefreshCw,Share2,SwitchCamera,X } from './glyphs.js';
import { api,download,fileUrl } from './model';
import { useDesk } from './desk';
import { Failure } from './forms';
import { Pixel,drawSprite,nameOf,spriteRatio,stickers } from './pixels';
import { canShareFiles,imagesToPdf,shareImage } from './pdf';

export const filters={natural:'Natural color',mono:'Black and white',sepia:'Sepia',warm:'Warm analog',vintage:'Vintage film',grain:'Soft grain',cool:'Faded blue'};
export const stripFrames={cream:['Cream','#fcf1da','#293f52'],black:['Black','#1f1e1e','#f7f1e5'],blue:['Powder blue','#afc7d9','#26394a'],rose:['Dusty rose','#ecd0cd','#5b3a36'],film:['Film strip','#241f1c','#f2dfb2'],gingham:['Gingham','#fdf6ee','#8a4c40']};
// Works on pixels directly because Safari does not support canvas filters.
export function applyFilter(pixels,name,seed=7) {
  if(name==='natural')return pixels;
  const data=pixels.data;let random=seed;
  for(let i=0;i<data.length;i+=4){
    let [r,g,b]=[data[i],data[i+1],data[i+2]];
    const light=.299*r+.587*g+.114*b;
    if(name==='mono')r=g=b=(light-128)*1.08+128;
    if(name==='sepia'){r=light*1.07+22;g=light*.92+12;b=light*.72;}
    if(name==='warm'){r=r*1.07+9;g=g*1.01+3;b=b*.88;}
    if(name==='vintage'){r=(r*.82+light*.18)*.9+30;g=(g*.82+light*.18)*.88+24;b=(b*.72+light*.28)*.8+30;}
    if(name==='cool'){r=(r*.8+light*.2)*.92+12;g=(g*.85+light*.15)*.95+14;b=b*.93+28;}
    if(name==='grain'||name==='vintage'){random=(random*16807)%2147483647;const noise=(random/2147483647-.5)*(name==='grain'?34:20);r+=noise;g+=noise;b+=noise;}
    data[i]=r;data[i+1]=g;data[i+2]=b;
  }
  return pixels;
}
// Draws a strip at 600 dots per inch: 2 by 6 inches for three or four photos, 4 by 6 for a single one.
export function drawStrip(frames,{filter,frame,caption,date,sticker}) {
  const single=frames.length===1;
  const width=single?2400:1200,height=3600;
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const context=canvas.getContext('2d',{willReadFrequently:true});
  const [,paper,ink]=stripFrames[frame]||stripFrames.cream;
  context.fillStyle=paper;context.fillRect(0,0,width,height);
  if(frame==='gingham'){context.fillStyle='#c9797026';for(let i=0;i<height;i+=100){context.fillRect(0,i,width,50);if(i<width)context.fillRect(i,0,50,height);}}
  if(frame==='film'){context.fillStyle='#efe6d2';for(let y=30;y<height;y+=110){context.beginPath();context.roundRect(18,y,42,60,8);context.roundRect(width-60,y,42,60,8);context.fill();}}
  const inset=frame==='film'?82:60,gap=44,foot=caption||date?340:120;
  const h=(height-inset-foot-gap*(frames.length-1))/frames.length,w=width-inset*2;
  frames.forEach((image,index)=>{
    const scale=Math.max(w/image.width,h/image.height),sw=w/scale,sh=h/scale,y=inset+index*(h+gap);
    context.drawImage(image,(image.width-sw)/2,(image.height-sh)/2,sw,sh,inset,y,w,h);
    if(filter!=='natural')context.putImageData(applyFilter(context.getImageData(inset,y,w,h),filter,index+7),inset,y);
  });
  if(sticker){const size=single?260:190;drawSprite(context,sticker,width-inset-size*.8,inset-20,size);drawSprite(context,sticker,inset-30,inset+(h+gap)*(frames.length-1)+h-size*spriteRatio(sticker)*.7,size*.85);}
  context.fillStyle=ink;context.textAlign='center';
  if(caption){context.font=`600 ${single?96:76}px Georgia,serif`;context.fillText(caption,width/2,height-foot+(date?150:190),w);}
  if(date){context.font=`${single?66:52}px "SFMono-Regular",Consolas,monospace`;context.fillText(date,width/2,height-(caption?100:140),w);}
  return canvas;
}
export function doubleStrip(strip) {
  if(strip.width===2400)return strip;
  const sheet=document.createElement('canvas');sheet.width=2400;sheet.height=3600;
  const context=sheet.getContext('2d');context.drawImage(strip,0,0);context.drawImage(strip,1200,0);
  return sheet;
}
const toBlob=(canvas,type='image/png')=>new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('The photo strip could not be exported.')),type,.95));

// The strip travels out of the slot, between the machine and its front lip, so it can only ever be seen below the slot.
function PixelPrinter({url,printing,done,single,busy,count,total,print,ready}) {
  return <div className={'booth-machine'+(printing?' printing':'')+(busy?' busy':'')}><div className="machine-body"><img className="machine-art" src="/rooms/printer.png" alt=""/><i className="machine-light" aria-hidden="true"/>
      <div className={'machine-paper'+(single?' single':'')}>{url&&<img key={url} src={url} alt="Your printed photo strip" onAnimationEnd={done}/>}</div><img className="machine-lip" src="/rooms/printerLip.png" alt=""/></div>
    {!url&&<div className="machine-words"><strong>{count?count+' of '+total+' photos':'Take your place'}</strong><small>{count>=total?'Ready to print.':count?'You can print with fewer photos too.':'Your strip comes out right here.'}</small><button data-busy={busy||undefined} type="button" className="primary" disabled={!ready} onClick={print}><Printer size={16}/>{busy?'Developing…':'Print my strip'}</button></div>}</div>;
}

export function Photobooth({complete}) {
  const {today,profile,save,say,refresh,records,edit}=useDesk();
  const [count,setCount]=useState(4);
  const [seconds,setSeconds]=useState(3);
  const [photos,setPhotos]=useState([]);
  const [look,setLook]=useState({filter:'natural',frame:'cream',caption:'',showDate:true,sticker:''});
  const [camera,setCamera]=useState(false);
  const [facing,setFacing]=useState('user');
  const [countdown,setCountdown]=useState(0);
  const [running,setRunning]=useState(false);
  const [flash,setFlash]=useState(0);
  const [strip,setStrip]=useState(null);
  const [printing,setPrinting]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const [title,setTitle]=useState('');
  const [places,setPlaces]=useState({journal:false,scrapbook:false});
  const video=useRef(),stream=useRef(null),run=useRef(0),sheet=useRef(null);
  const taken=useRef([]);
  const dateText=new Intl.DateTimeFormat('en-GB',{day:'2-digit',month:'2-digit',year:'numeric'}).format(new Date(today+'T12:00:00')).replaceAll('/','.');
  function stopStream(){run.current++;stream.current?.getTracks().forEach(track=>track.stop());stream.current=null;}
  function closeCamera(){stopStream();setCamera(false);setCountdown(0);setRunning(false);}
  useEffect(()=>()=>{stopStream();taken.current.forEach(photo=>URL.revokeObjectURL(photo.url));},[]);
  useEffect(()=>{taken.current=photos;},[photos]);
  useEffect(()=>{if(camera&&video.current&&stream.current){video.current.srcObject=stream.current;video.current.play().catch(()=>{});}},[camera,facing]);
  useEffect(()=>()=>{if(strip?.url)URL.revokeObjectURL(strip.url);},[strip?.url]);
  const settle=next=>{setLook(current=>({...current,...next}));setStrip(null);};
  async function openCamera(direction=facing){
    setError('');stopStream();const token=run.current;
    try{
      const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:direction,width:{ideal:1920},height:{ideal:1440}},audio:false});
      if(run.current!==token){media.getTracks().forEach(track=>track.stop());return;}
      stream.current=media;setFacing(direction);setCamera(true);
      if(video.current){video.current.srcObject=media;video.current.play().catch(()=>{});}
    }catch{setCamera(false);setError('The camera is unavailable. Allow camera access in your browser, or choose existing photos.');}
  }
  function click(){
    if(!profile?.sounds)return;
    try{const audio=new AudioContext(),tone=audio.createOscillator(),level=audio.createGain();tone.type='square';tone.frequency.value=1100;level.gain.setValueAtTime(.05,audio.currentTime);level.gain.exponentialRampToValueAtTime(.0001,audio.currentTime+.07);tone.connect(level).connect(audio.destination);tone.start();tone.stop(audio.currentTime+.08);tone.onended=()=>audio.close();}catch{}
  }
  async function shoot(){
    const frame=video.current;
    if(!frame?.videoWidth)throw new Error('The camera is still starting. Try again in a moment.');
    const canvas=document.createElement('canvas');canvas.width=frame.videoWidth;canvas.height=frame.videoHeight;
    const context=canvas.getContext('2d');
    // Match the mirrored preview, so the photo looks the way you posed.
    if(facing==='user'){context.translate(canvas.width,0);context.scale(-1,1);}
    context.drawImage(frame,0,0);
    const blob=await toBlob(canvas,'image/jpeg');
    return {blob,url:URL.createObjectURL(blob)};
  }
  async function sequence(replace=-1){
    const token=++run.current;setRunning(true);setError('');setStrip(null);
    const wait=ms=>new Promise(resolve=>setTimeout(resolve,ms));
    try{
      const goal=replace>=0?1:count-photos.length;
      for(let shot=0;shot<goal;shot++){
        for(let left=seconds;left>0;left--){if(run.current!==token)return;setCountdown(left);await wait(1000);}
        if(run.current!==token)return;
        setCountdown(0);setFlash(value=>value+1);click();
        const photo=await shoot();
        if(run.current!==token){URL.revokeObjectURL(photo.url);return;}
        setPhotos(current=>{if(replace>=0){URL.revokeObjectURL(current[replace]?.url);return current.map((item,index)=>index===replace?photo:item);}return [...current,photo].slice(0,count);});
        await wait(500);
      }
    }catch(failure){setError(failure.message);}
    finally{if(run.current===token){setRunning(false);setCountdown(0);}}
  }
  function choose(files){const added=[...files].map(blob=>({blob,url:URL.createObjectURL(blob)}));setPhotos(current=>[...current,...added].slice(0,count));setStrip(null);}
  function removePhoto(index){URL.revokeObjectURL(photos[index].url);setPhotos(photos.filter((_,i)=>i!==index));setStrip(null);}
  async function develop(){
    setBusy(true);setError('');const images=[];
    try{
      for(const photo of photos)images.push(await createImageBitmap(photo.blob,{imageOrientation:'from-image'}));
      const canvas=drawStrip(images,{...look,date:look.showDate?dateText:''});
      sheet.current=canvas;
      const blob=await toBlob(canvas,'image/png');
      closeCamera();
      setPrinting(profile?.motion!==false&&!matchMedia('(prefers-reduced-motion: reduce)').matches);
      setStrip({blob,url:URL.createObjectURL(blob),single:images.length===1});
    }catch{setError('One of these images could not be opened. Try a JPG, PNG or WebP.');}
    finally{images.forEach(image=>image.close());setBusy(false);}
  }
  async function act(action){setBusy(true);setError('');try{await action();}catch(failure){setError(failure.message);}finally{setBusy(false);}}
  const file='photo-strip-'+today;
  const keep=()=>act(async()=>{
    const name=title.trim()||(look.caption||'Photo strip')+' · '+today;
    const saved=await api('assets?'+new URLSearchParams({name:file+'.png',kind:'photostrip',title:name,date:today}),'POST',strip.blob);
    const extra=[];
    if(places.journal)extra.push({kind:'journal',title:name,date:today,assets:[saved.asset],links:[saved.id]});
    if(places.scrapbook)extra.push({kind:'collage',title:name,assets:[saved.asset],data:{surface:'scrapbook',paper:'kraft',ratio:'page',elements:[{id:'strip',type:'photo',asset:saved.asset,x:strip.single?25:36,y:10,w:strip.single?50:28,h:strip.single?75:84,r:-3,frame:'none'}]}});
    // Every place refers to the same stored photo.
    for(const entry of extra)if(!await save(entry,true,true))throw new Error('The strip is saved in the Archive, but it could not be added to every place you chose.');
    await refresh();say('Photo strip saved to the Archive.');complete();
  });
  const strips=records.filter(entry=>entry.kind==='photostrip').slice(0,8);
  return <div className="photobooth"><header className="booth-sign"><Pixel name="star" size={26}/><div><h2>The photobooth</h2><p>Photos stay on this device until you save the strip.</p></div><Pixel name="star" size={26}/></header>
    <div className="booth-columns"><section className="booth-camera form" aria-label="Camera"><h3>1 · Camera</h3>
      <div className="viewfinder-frame"><div className={'viewfinder '+(facing==='user'?'mirrored':'')}>{camera?<video ref={video} data-filter={look.filter} autoPlay muted playsInline aria-label="Photobooth camera preview"/>:<><img className="booth-curtain" src="/rooms/curtain.png" alt=""/><p>{strip?'The curtain is closed while your strip prints.':'Pull the curtain when you’re ready.'}</p></>}{countdown>0&&<strong className="countdown" role="status">{countdown}</strong>}{flash>0&&<span key={flash} className="shutter"/>}</div></div>
      {!strip&&<><div className="form-actions">{camera?<><button className="primary" disabled={running||photos.length>=count||busy} onClick={()=>sequence()}><Camera size={15}/>{running?'Hold that pose…':photos.length>=count?'All photos taken':photos.length?'Take the rest':'Start'}</button>{running&&<button className="button" onClick={()=>{run.current++;setRunning(false);setCountdown(0);}}>Stop</button>}<button className="square" title="Switch camera" aria-label="Switch camera" disabled={running} onClick={()=>openCamera(facing==='user'?'environment':'user')}><SwitchCamera size={16}/></button><button className="button" disabled={running} onClick={closeCamera}>Close camera</button></>:navigator.mediaDevices?.getUserMedia&&<button className="primary" disabled={photos.length>=count} onClick={()=>openCamera()}><Camera size={16}/>Open camera</button>}<label className="file-picker">Choose existing photos<input aria-label="Choose photos" type="file" accept="image/*" multiple disabled={photos.length>=count||running} onChange={event=>{choose(event.target.files);event.target.value='';}}/></label></div>
      <div className="booth-shots" aria-label="Your photos">{Array.from({length:count},(_,index)=>photos[index]?<figure key={photos[index].url}><img src={photos[index].url} data-filter={look.filter} alt={'Photo '+(index+1)}/><div>{camera&&<button className="square" title="Retake" aria-label={'Retake photo '+(index+1)} disabled={running} onClick={()=>sequence(index)}><RefreshCw size={13}/></button>}<button className="square" title="Remove" aria-label={'Remove photo '+(index+1)} disabled={running} onClick={()=>removePhoto(index)}><X size={13}/></button></div></figure>:<span key={index} className="empty-shot">{index+1}</span>)}</div>
      <div className="form-grid"><label>Photos<select aria-label="Number of photos" value={count} disabled={running||photos.length>0} onChange={event=>setCount(Number(event.target.value))}><option value="4">Four-photo strip</option><option value="3">Three-photo strip</option><option value="1">Single photo</option></select></label><label>Countdown<select value={seconds} disabled={running} onChange={event=>setSeconds(Number(event.target.value))}>{[2,3,5,10].map(value=><option key={value} value={value}>{value} seconds</option>)}</select></label><label>Film<select aria-label="Photo finish" value={look.filter} onChange={event=>settle({filter:event.target.value})}>{Object.entries(filters).map(([id,name])=><option key={id} value={id}>{name}</option>)}</select></label><label>Frame<select value={look.frame} onChange={event=>settle({frame:event.target.value})}>{Object.entries(stripFrames).map(([id,[name]])=><option key={id} value={id}>{name}</option>)}</select></label><label>Caption<input maxLength={40} value={look.caption} placeholder="Optional" onChange={event=>settle({caption:event.target.value})}/></label><label>Sticker<select value={look.sticker} onChange={event=>settle({sticker:event.target.value})}><option value="">None</option>{stickers.map(name=><option key={name} value={name}>{nameOf(name)}</option>)}</select></label></div>
      <label className="inline"><input type="checkbox" checked={look.showDate} onChange={event=>settle({showDate:event.target.checked})}/>Stamp the date · {dateText}</label></>}
      {strip&&<div className="form-actions"><button className="button" disabled={printing} onClick={()=>setStrip(null)}>Change something</button><button className="button" disabled={printing} onClick={()=>{photos.forEach(photo=>URL.revokeObjectURL(photo.url));setPhotos([]);setStrip(null);openCamera();}}><RefreshCw size={14}/>Retake</button></div>}
      {strip&&<div className="form print-strip" data-single={strip.single||undefined}><p role="status">{printing?'Printing…':'Here you are.'}</p><img className="paper-copy" src={strip.url} alt=""/>
        {!printing&&<><label>Title<input value={title} maxLength={300} placeholder={'Photo strip · '+today} onChange={event=>setTitle(event.target.value)}/></label>
        <label className="inline"><input type="checkbox" checked={places.journal} onChange={event=>setPlaces({...places,journal:event.target.checked})}/>Also start a journal entry with it</label><label className="inline"><input type="checkbox" checked={places.scrapbook} onChange={event=>setPlaces({...places,scrapbook:event.target.checked})}/>Also put it on a scrapbook page</label>
        <button className="primary" disabled={busy} onClick={keep}>Save to Archive</button>
        <div className="form-actions"><button className="button" onClick={()=>download(strip.blob,file+'.png')}><ArrowDownToLine size={14}/>PNG</button><button className="button" onClick={()=>act(async()=>download(await toBlob(sheet.current,'image/jpeg'),file+'.jpg'))}>JPG</button>{!strip.single&&<button className="button" onClick={()=>act(async()=>download(await imagesToPdf([{canvas:sheet.current,width:2,height:6}]),file+'-2x6.pdf'))}>PDF, 2 × 6 in</button>}<button className="button" onClick={()=>act(async()=>download(await imagesToPdf([{canvas:doubleStrip(sheet.current),width:4,height:6}]),file+'-4x6.pdf'))}>PDF, 4 × 6 in{strip.single?'':' with two strips'}</button><button className="button" onClick={()=>window.print()}><Printer size={14}/>Print on paper</button>{canShareFiles()&&<button className="button" onClick={()=>act(()=>shareImage(strip.blob,file+'.png'))}><Share2 size={14}/>Share</button>}</div></>}</div>}</section>
    <section className="booth-print" aria-label="Printer"><h3>2 · Printer</h3><PixelPrinter url={strip?.url} printing={printing} single={strip?.single} busy={busy&&!strip} count={photos.length} total={count} ready={photos.length>0&&!running&&!busy} print={develop} done={()=>setPrinting(false)}/>
      <Failure text={error}/>
</section>
    <section className="booth-wall" aria-label="My photo strips"><h3>3 · My strips</h3>{strips.length?<div className="strip-line">{strips.map((entry,index)=><button type="button" key={entry.id} style={{'--turn':[-2,1.5,-1,2.2][index%4]+'deg'}} onClick={()=>edit('photostrip',entry)} aria-label={'Open '+entry.title}><img src={fileUrl(entry.asset)} alt="" loading="lazy"/></button>)}</div>:<div className="empty-strips"><span aria-hidden="true"><i/><i/><i/><i/></span><p>Strips you save hang here.</p></div>}<a className="text-button" href="#archive/photobooth" onClick={()=>complete()}>All of them</a></section></div>
  </div>;
}
