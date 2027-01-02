import React,{ useMemo,useRef,useState } from 'react';
import { ArrowLeft,ArrowRight,ExternalLink,Pencil,Plus,Trash2 } from './glyphs.js';
import { mediaLooks } from './catalogue';
import { fileUrl,kinds,localDate,fullDate,preparePhoto,shortDate,uploadFile } from './model';
import { Empty,TextButton } from './components';
import { Attachments,useFileTypes } from './fields';
import { PopUp } from './page';
import { useDesk } from './desk';

/* What is kept with a page: photos, strips, tickets, scans, sound and files. Each can have a few words and a date of its own. */
const rowsOf=page=>new Map((page.data?.media||[]).map(row=>[row.asset,row]));
const isPicture=(type,row)=>type?type.startsWith('image/'):Boolean(row?.look);
export function Pieces({page,pick,onText}) {
  const ids=page.assets||[],types=useFileTypes(ids),rows=rowsOf(page);
  if(!ids.length)return null;
  return <div className="pieces" data-layout={page.data?.layout||undefined} aria-label="Kept with this page" role="group">{ids.map((id,index)=>{
    const row=rows.get(id),type=types[id],words=(row?.caption||row?.date)&&<figcaption>{row.caption&&<span>{row.caption}</span>}{row.date&&<time>{fullDate(localDate(row.date),undefined,{day:'numeric',month:'short',year:'numeric'})}</time>}</figcaption>;
    if(type===undefined)return <figure className="piece waiting-piece" key={id}/>;
    if(isPicture(type,row))return <figure className="piece" key={id} data-look={(row?.look||'Photo').toLowerCase().replace(/ /g,'-')} style={{'--lean':[-1.4,1.1,-.6,1.7][index%4]+'deg'}}><button type="button" aria-label={(pick?'Change ':'Open ')+(row?.caption||'picture '+(index+1))} onClick={()=>pick?pick(id):window.open(fileUrl(id),'_blank','noopener')}><img src={fileUrl(id)} alt={row?.caption||''} loading="lazy"/></button>{words}</figure>;
    return <figure className="piece loose-file" key={id}><Attachments ids={[id]} onText={onText}/>{words}{pick&&<button type="button" className="square plain" aria-label={'Change file '+(index+1)} title="Caption, date or remove" onClick={()=>pick(id)}><Pencil size={13}/></button>}</figure>;
  })}</div>;
}
export function PieceSheet({page,id,change,close}) {
  const [sure,setSure]=useState(false),types=useFileTypes([id]),row=rowsOf(page).get(id)||{asset:id},at=page.assets.indexOf(id),picture=isPicture(types[id],row);
  const set=values=>{const next={...row,...values};change({data:{media:[...(page.data.media||[]).filter(item=>item.asset!==id),next]}});};
  const move=step=>{const list=[...page.assets];list.splice(at,1);list.splice(at+step,0,id);change({assets:list});};
  if(at<0)return null;
  return <PopUp file="kept_with_this_page.png" icon="photos" title={picture?'This picture':'This file'} close={close}>{picture&&<img className="piece-large" src={fileUrl(id)} alt={row.caption||''}/>}
    <label>A few words<input maxLength={500} value={row.caption||''} placeholder="Who, where, or why you kept it" onChange={event=>set({caption:event.target.value})}/></label>
    <div className="form-grid"><label>Date<input type="date" value={row.date||''} onChange={event=>set({date:event.target.value||undefined})}/></label>{picture&&<label>What it is<select value={row.look||'Photo'} onChange={event=>set({look:event.target.value})}>{mediaLooks.map(look=><option key={look}>{look}</option>)}</select></label>}</div>
    <div className="button-group"><button type="button" className="square" aria-label="Move earlier" disabled={!at} onClick={()=>move(-1)}><ArrowLeft size={14}/></button><button type="button" className="square" aria-label="Move later" disabled={at===page.assets.length-1} onClick={()=>move(1)}><ArrowRight size={14}/></button><a className="button" href={picture?fileUrl(id):'/api/assets/'+id} target="_blank" rel="noreferrer">{picture?'See it full size':'Download'}<ExternalLink size={14}/></a></div>
    <div className="form-actions">{sure?<><span>Take it off this page? If nothing else uses it, the file goes too.</span><button type="button" className="danger" onClick={()=>{close();change({assets:page.assets.filter(item=>item!==id),data:{media:(page.data.media||[]).filter(item=>item.asset!==id)}});}}>Take it off</button><button type="button" className="button" onClick={()=>setSure(false)}>Leave it</button></>:<><button type="button" className="primary" onClick={close}>Done</button><button type="button" className="button plain danger-text" onClick={()=>setSure(true)}><Trash2 size={14}/>Take it off</button></>}</div></PopUp>;
}
/* Pictures that are already somewhere in the workspace. The page shows the same file, so nothing is copied. */
const sources=['memory','photostrip','trip','tripItem','vision','hobbyEntry','favorite','collage','garment','recipe'];
export function FromArchive({page,add,close}) {
  const {records}=useDesk(),[limit,setLimit]=useState(40),[text,setText]=useState('');
  const all=useMemo(()=>{const seen=new Set();return records.filter(entry=>sources.includes(entry.kind)&&!entry.data?.private).sort((a,b)=>(b.date||b.created||'').localeCompare(a.date||a.created||'')).flatMap(entry=>[...new Set([...(entry.assets||[]),entry.asset].filter(Boolean))].filter(id=>!seen.has(id)&&seen.add(id)).map(id=>({id,entry})));},[records]);
  const needle=text.trim().toLowerCase(),found=all.filter(({entry})=>!needle||(entry.title+' '+entry.category+' '+entry.date).toLowerCase().includes(needle));
  return <PopUp file="archive.folder" icon="archive" size="medium" title="Choose from the Archive" close={close}>{all.length?<><p className="muted">The page shows the same picture. Nothing is copied or moved.</p>{all.length>12&&<label>Search<input value={text} onChange={event=>setText(event.target.value)}/></label>}
    <ul className="archive-pick">{found.slice(0,limit).map(({id,entry})=><li key={id}><button type="button" aria-pressed={page.assets.includes(id)} disabled={page.assets.includes(id)} onClick={()=>add(id,{caption:entry.title,date:entry.date||undefined,look:entry.kind==='photostrip'?'Photobooth strip':'Photo'})}><img src={fileUrl(id)} alt="" loading="lazy" onError={event=>{event.currentTarget.closest('li').hidden=true;}}/><span>{entry.title}</span><small>{[kinds[entry.kind][0],shortDate(entry.date)].filter(Boolean).join(' · ')}</small></button></li>)}</ul>{found.length>limit&&<TextButton icon={Plus} onClick={()=>setLimit(limit+40)}>Show more</TextButton>}</>:<Empty>No pictures in the Archive yet. Memories and photo strips will be here.</Empty>}<button type="button" className="primary" onClick={close}>Done</button></PopUp>;
}
export async function storeFiles(files,add,look) {
  for(const file of files){
    const picture=/^image\/|\.hei[cf]$/i.test(file.type||file.name)&&file.type!=='image/gif';
    const saved=await uploadFile(picture?await preparePhoto(file):file,picture);
    add(saved.id,picture&&look?{look}:undefined);
  }
}
export const useStore=({add})=>{
  const [busy,setBusy]=useState(false),[error,setError]=useState(''),put=useRef();put.current=add;
  return {busy,error,store:async(files,look)=>{if(!files.length)return;setBusy(true);setError('');try{await storeFiles(files,(...args)=>put.current(...args),look);}catch(failure){setError(failure.message);}finally{setBusy(false);}}};
};
