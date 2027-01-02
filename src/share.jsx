import React,{ useEffect,useState } from 'react';
import { Copy,Link2 } from './glyphs.js';
import { api,kinds,plural,shortDate,uploadFile } from './model';
import { Empty } from './components';
import { Failure } from './forms';
import { outsideOrigin } from './twin';
import { useDesk } from './desk';

const lengths=[[7,'For a week'],[30,'For a month'],[365,'For a year'],[0,'Until I turn it off']];
// `items` are records the reader may see. `picture` makes one flattened image instead, for pages people arrange by hand.
export function ShareForm({title,items=[],picture}) {
  const {say}=useDesk();
  const allowed=items.filter(entry=>!entry.data?.private);
  const [name,setName]=useState(title);
  const [chosen,setChosen]=useState(()=>allowed.map(entry=>entry.id).slice(0,200));
  const [days,setDays]=useState(30);
  const [address,setAddress]=useState('');
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState('');
  const copy=async()=>{try{await navigator.clipboard.writeText(address);say('The link is copied.');}catch{setError('The link couldn’t be copied. Select it and copy it yourself.');}};
  async function create(event){
    event.preventDefault();setBusy(true);setError('');
    try{
      const asset=picture?(await uploadFile(new File([await picture()],'shared-page.png',{type:'image/png'}),true)).id:'';
      const made=await api('shares','POST',{title:name.trim(),items:picture?[]:chosen,asset,days});
      setAddress(outsideOrigin()+made.path);
    }catch(failure){setError(failure.message);}
    finally{setBusy(false);}
  }
  if(address)return <div className="form"><h2>Your page is ready</h2><p>Anyone with this link can open it{days?' until '+shortDate(new Date(Date.now()+days*86400000).toISOString().slice(0,10)):''}. Copy it now, because it won’t be shown again.</p>
    <div className="form-inline"><input readOnly aria-label="Shared link" value={address} onFocus={event=>event.target.select()}/><button type="button" className="primary" onClick={copy}><Copy size={14}/>Copy</button></div><Failure text={error}/>
    <div className="form-actions"><a className="button" href={address} target="_blank" rel="noreferrer">See what they’ll see</a></div><p className="muted">You can stop sharing from Settings, under Privacy and data.</p></div>;
  return <form className="form" onSubmit={create}><h2>Share a page</h2>
    <p>{picture?'This shares a picture of the page as it looks now. Later changes stay private.':'The page shows titles, covers or photos, and the people who made them. Your notes, ratings, dates and tags stay private.'} Your name isn’t shown.</p>
    <label>Title people will see<input required maxLength={200} value={name} onChange={event=>setName(event.target.value)}/></label>
    {!picture&&items.length>1&&<fieldset className="choice-field"><legend>{plural(chosen.length,'item')} to share</legend><div className="button-group"><button type="button" className="button" onClick={()=>setChosen(allowed.map(entry=>entry.id).slice(0,200))}>All</button><button type="button" className="button" onClick={()=>setChosen([])}>None</button></div><div className="dependency-list">{allowed.map(entry=><label className="inline" key={entry.id}><input type="checkbox" checked={chosen.includes(entry.id)} onChange={event=>setChosen(event.target.checked?[...chosen,entry.id]:chosen.filter(id=>id!==entry.id))}/>{entry.title}<small className="muted">{entry.creator||kinds[entry.kind][0]}</small></label>)}</div></fieldset>}
    <label>How long<select value={days} onChange={event=>setDays(Number(event.target.value))}>{lengths.map(([value,label])=><option key={value} value={value}>{label}</option>)}</select></label>
    <Failure text={error}/><button data-busy={busy||undefined} className="primary" disabled={busy||!picture&&!chosen.length}><Link2 size={15}/>{busy?'Making the page…':'Create the link'}</button></form>;
}
export function SharedPages() {
  const [pages,setPages]=useState(null);
  const [error,setError]=useState('');
  const load=()=>api('shares').then(setPages).catch(failure=>setError(failure.message));
  useEffect(()=>{load();},[]);
  return <><h3>Pages I’m sharing</h3><p className="muted">Nothing is shared unless you make a link for it. Share a photo strip, a board, a scrapbook page, a recipe or a shelf from the place it lives.</p>
    {pages?.map(page=>{const over=page.expires&&page.expires<Date.now();return <div className="trip-line" key={page.id}><strong>{page.title}</strong><small>{over?'Link expired':page.expires?'Until '+shortDate(new Date(page.expires).toISOString().slice(0,10)):'Until you turn it off'}</small><button type="button" className="button" aria-label={'Stop sharing '+page.title} onClick={async()=>{setError('');try{await api('shares/'+page.id,'DELETE');await load();}catch(failure){setError(failure.message);}}}>{over?'Remove':'Stop sharing'}</button></div>;})}
    {pages&&!pages.length&&<Empty>You aren’t sharing anything.</Empty>}<Failure text={error}/></>;
}
