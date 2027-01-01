import React,{ useState } from 'react';
import { ArrowDownToLine,ArrowRight,Pin,Plus } from './glyphs.js';
import { useDesk } from './desk';
import { TextButton,pinnedFirst } from './components';
import { InkView } from './ink';

/* Small paper things: tickets, tags, envelopes, scraps. Each is one record, and each opens it. */
export function Slip({entry,as,className='',tag:Tag='article',children}) {
  return <Tag className={'slip slip-'+as+(entry?.done?' finished':'')+' '+className} data-record={entry?.id}>{children}</Tag>;
}
export function Name({entry,children}) {
  const {edit}=useDesk();
  return <button className="card-title" onClick={()=>edit(entry.kind,entry)}>{children||entry.title}{entry.favorite&&<span className="priority-mark" title="Favorite"> ★</span>}{entry.pinned&&<Pin size={12} className="pin-mark" aria-label="Pinned"/>}</button>;
}
// Everything else a record can carry: its words, its tags, its file and its link.
export function Extras({entry,notes=true,link='Open link'}) {
  return <>{notes&&entry.notes&&<p className="slip-notes">{entry.notes.length>400?entry.notes.slice(0,400)+'…':entry.notes}</p>}
    {entry.data?.ink&&<InkView ink={entry.data.ink} className="ink-scrap"/>}
    {!!entry.tags?.length&&<p className="tag-line">{entry.tags.map(tag=>'#'+tag).join(' ')}</p>}
    {entry.asset&&<a className="file-link" href={'/api/assets/'+entry.asset}><ArrowDownToLine size={14}/> Download file</a>}
    {link&&entry.url&&<a className="file-link" href={entry.url} target="_blank" rel="noreferrer">{link} <ArrowRight size={14}/></a>}</>;
}
export function usePile(entries,size=48) {
  const [shown,setShown]=useState(size);
  return [pinnedFirst(entries).slice(0,shown),entries.length>shown&&<TextButton icon={Plus} onClick={()=>setShown(shown+size)}>Show more ({entries.length-shown})</TextButton>];
}
export function Pile({entries,as,size,children,className=''}) {
  const [shown,more]=usePile(entries,size);
  return <><div className={'pile pile-'+as+' '+className}>{shown.map(children)}</div>{more}</>;
}
