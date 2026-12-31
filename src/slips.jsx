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

/* Clothes, drawn in the colour they were given. o is the outline, a the cloth, b its shade, h its light, m metal. */
const cuts={
  Top:['...oooo..oooo...','..oahhoooohhao..','.oaahaaaaaahaao.','oaaahaaaaaahaaao','oaaoaaaaaaaaoaao','oaaoaaaaaaaaoaao','.oooaaaaaaaaooo.','...oaaaaaaabo...','...oaaaaaaabo...','...oaaaaaaabo...','...oaaaaaaabo...','...oaaaaaabbo...','...obbbbbbbbo...','...oooooooooo...'],
  Outerwear:['.....oooooo.....','...oohbbbbhoo...','..oahabooabahao.','.oaahaaooaahaaao','.oaaaaamoaaaaaao','oaaoaaaooaaaoaao','oaaoaaamoaaaobao','oaaoaaaooaaaobao','oaaobbamobbaobao','oaaobbaoobbaobao','obbooaamoaaooobo','.oooaaaooaaaooo.','...oaaaooaabo...','...oaaaooaabo...','...obbbooabbo...','...oooooooooo...'],
  Bottom:['....oooooooo....','....obbmmbbo....','....ohaaaabo....','...ohaaaaaabo...','...ohaaooaabo...','...ohaaooaabo...','...ohaaooaabo...','...ohaaooaabo...','...ohaaooaabo...','...ohaaooaabo...','...ohaaooaabo...','...ohaaooaabo...','...obbbooabbo...','...oooo..oooo...'],
  Dress:['.....o....o.....','.....oo..oo.....','.....ohaaao.....','.....ohaaao.....','......ohao......','.....obbbbo.....','....ohaaaaao....','....ohaaaaao....','...ohhaaaaabo...','...ohaaaaaabo...','..ohhaaaaaabbo..','..ohaaaaaaaabo..','.ohhaaaaaaaabbo.','.obbbbbbbbbbbbo.','.oooooooooooooo.'],
  Shoes:['................','...ooo....ooo...','..oaabo..oaabo..','..oaabo..oaabo..','..ohabo..ohabo..','..oaabo..oaabo..','..oaaaoo.oaaaoo.','.oahaaao oahaaao','.obbbbbo obbbbbo','.ooooooo ooooooo'],
  Accessory:['.....oooooo.....','....oahhaaao....','...oahaaaaabo...','...oaaaaaaabo...','...obbbbbbbbo...','.oooaaaaaaaaooo.','oahhaaaaaaaaaabo','obbbbbbbbbbbbbbo','.oooooooooooooo.'],
  Other:['......oooo......','.....o....o.....','.....o....o.....','..oooooooooooo..','..ohaaaaaaaabo..','..ohaaaaaaaabo..','..ohaaaaaaaabo..','..ohaaaaaaaabo..','..ohaaaaaaaabo..','..ohaaaaaaaabo..','..obbbbbbbbbbo..','..oooooooooooo..'],
};
const dyes={navy:'#34506e',beige:'#d8c3a0',cream:'#f1e4c6',camel:'#c39a64',denim:'#5f7f9f',khaki:'#a59a6b',mustard:'#d9a93f',burgundy:'#7d3440',rust:'#b0603c',yellow:'#e3b94c',red:'#b8483f',blue:'#6f93b3',green:'#6f8d62',black:'#3b3c42',white:'#f3efe4',grey:'#9aa1a3',gray:'#9aa1a3',brown:'#80573b',pink:'#dca49d',purple:'#8d7ba6',orange:'#d28a4b',amarelo:'#e3b94c',azul:'#6f93b3',verde:'#6f8d62',vermelho:'#b8483f',preto:'#3b3c42',branco:'#f3efe4',castanho:'#80573b',rosa:'#dca49d',cinzento:'#9aa1a3',roxo:'#8d7ba6',laranja:'#d28a4b'};
const undyed=['#8fa3a0','#c08d74','#a9b48c','#7d95ab','#cdb17c'];
function dye(entry) {
  for(const name of entry.data?.colors||[]){const word=name.trim().toLowerCase(),known=dyes[word]||word.split(/\s+/).map(part=>dyes[part]).find(Boolean);if(known)return known;if(globalThis.CSS?.supports?.('color',word))return word;}
  return undyed[[...entry.title].reduce((sum,letter)=>sum+letter.charCodeAt(0),0)%undyed.length];
}
export function Garment({entry}) {
  const rows=cuts[entry.data?.type]||cuts.Other,cloth=dye(entry);
  const inks={o:`color-mix(in srgb,${cloth},#2a1d18 68%)`,a:cloth,b:`color-mix(in srgb,${cloth},#2a1d18 24%)`,h:`color-mix(in srgb,${cloth},#fffaf0 38%)`,m:'#d8b765'};
  return <svg className="garment" viewBox={'0 0 16 '+rows.length} shapeRendering="crispEdges" aria-hidden="true">{rows.flatMap((row,y)=>[...row].map((dot,x)=>inks[dot]&&<rect key={x+'-'+y} x={x} y={y} width="1.03" height="1.03" style={{fill:inks[dot]}}/>))}</svg>;
}
