import React,{ useState } from 'react';
import { ArrowDownToLine,Bookmark,CalendarDays,Check,Gift,House,Lightbulb,Pencil,Plus,Shirt,ShoppingBasket,Sparkles,UserRound,Archive } from 'lucide-react';
import { downloadTable,fullDate,kinds,localDate,money,plural,shortDate } from './model';
import { Photo,RecordList,TextButton,Window,useTab,Waiting } from './components';
import { Extras,Garment,Name,Pile,Slip } from './slips';
import { AdminRoom } from './rooms';
import { useDesk } from './desk';
import { addDays,daysBetween } from './dates';
import { choreDue,occasions } from './engine';

const of=(records,...wanted)=>records.filter(entry=>wanted.includes(entry.kind));
const flat=entry=>Object.fromEntries([['title',entry.title],['date',entry.date],['category',entry.category],['link',entry.url],['done',entry.done?'yes':''],['notes',entry.notes],...Object.entries(entry.data||{}).filter(([,value])=>['string','number','boolean'].includes(typeof value)||Array.isArray(value)&&value.every(item=>typeof item==='string'))].filter(([,value])=>value!==undefined&&value!==''));
function Shelf({title,icon,kind,name,entries,children,note,defaults,drawer}) {
  const {records,edit}=useDesk();
  const list=entries||of(records,kind);
  return <Window title={title} icon={icon} collapsible={false} fold={drawer?name+(list.length?' ('+list.length+')':''):undefined}><div className="window-body"><div className="widget-heading"><h3>{name}</h3><div className="button-group">{!!list.length&&<button className="square" title="Download as CSV" aria-label={'Download '+name+' as CSV'} onClick={()=>downloadTable(list.map(flat),kind+'.csv')}><ArrowDownToLine size={14}/></button>}{drawer&&<TextButton icon={Plus} onClick={()=>edit(kind,null,defaults)}>{kinds[kind][0]}</TextButton>}</div></div>{note&&<p className="muted">{note}</p>}{children||<RecordList entries={list} empty="Nothing here yet."/>}</div></Window>;
}
function CheckLine({entry,detail}) {
  const {edit,save}=useDesk();
  return <div className={'trip-line'+(entry.done?' complete':'')}><button className="checkbox" aria-pressed={entry.done} aria-label={(entry.done?'Reopen ':'Check off ')+entry.title} onClick={()=>save({...entry,done:!entry.done},true)}>{entry.done&&<Check size={14}/>}</button><button className="card-title" onClick={()=>edit(entry.kind,entry)}>{entry.title}</button><small>{detail}</small></div>;
}
// The address book opens at a letter. Everyone is one card, with a word on when you last spoke.
function AddressBook({people,waiting}) {
  const {today,edit,save}=useDesk(),initial=person=>(person.title.normalize('NFD')[0]||'#').toUpperCase(),letters=[...new Set(people.map(initial))],[letter,setLetter]=useState(''),chosen=letters.includes(letter)?letter:'';
  return <div className="address-book"><nav aria-label="Letters">{['',...letters].map(item=><button type="button" key={item||'all'} aria-pressed={chosen===item} onClick={()=>setLetter(item)}>{item||'All'}</button>)}</nav><div className="address-page">{people.filter(person=>!chosen||initial(person)===chosen).map(person=><article key={person.id} data-record={person.id}>{person.assets?.length?<Photo entry={person}/>:<span className="monogram" aria-hidden="true">{person.title.split(/\s+/).slice(0,2).map(word=>word[0]).join('')}</span>}<div><button className="card-title" onClick={()=>edit('contact',person)}>{person.title}</button><small>{[person.data?.relationship,person.data?.lastContact&&'last in touch '+shortDate(person.data.lastContact)].filter(Boolean).join(' · ')}</small>{waiting(person)&&<small className="think-of">You wanted to think of them around now.</small>}</div><button className={waiting(person)?'primary':'button'} onClick={()=>save({...person,data:{...person.data,lastContact:today}},true)}>We talked</button></article>)}{!people.length&&<Waiting as="index">Add the people you’d like to keep close.</Waiting>}</div></div>;
}
function Leaf({date}) {
  const day=localDate(date);
  return <span className="day-leaf" aria-hidden="true"><b>{fullDate(day,undefined,{month:'short'})}</b>{day.getDate()}</span>;
}
function People() {
  const {records,today,edit,save,profile}=useDesk();
  const people=of(records,'contact').sort((a,b)=>a.title.localeCompare(b.title));
  const dates=occasions(records,today,90);
  const gifts=of(records,'gift');
  const waiting=person=>person.data?.keepInTouch&&(!person.data.lastContact||addDays(person.data.lastContact,person.data.keepInTouch)<=today);
  return <><div className="two-windows">
    <Shelf title="people.vcf" icon={UserRound} kind="contact" name="People"><AddressBook {...{people,waiting}}/></Shelf>
    <Shelf drawer title="dates_to_remember.cal" icon={CalendarDays} kind="importantDate" name="Coming up" entries={of(records,'importantDate')} note="Birthdays, anniversaries and renewals in the next three months.">{dates.length?<ul className="leaves">{dates.map(item=><li key={item.entry.id+item.date}><Leaf date={item.date}/><div><button className="card-title" onClick={()=>edit(item.entry.kind,item.entry)}>{item.title}</button><small>{item.date===today?'Today':'in '+plural(daysBetween(today,item.date),'day')}</small></div></li>)}</ul>:<Waiting as="leaves">No dates in the next three months.</Waiting>}<details><summary>All important dates</summary><RecordList entries={of(records,'importantDate')} empty="None saved."/></details></Shelf></div>
    <Shelf drawer title="gift_ideas.list" icon={Gift} kind="gift" name="Gift ideas"><Pile entries={gifts} as="tags">{gift=><Slip key={gift.id} entry={gift} as="tag"><CheckLine entry={gift} detail={[people.find(person=>person.id===gift.data?.contact)?.title,gift.data?.occasion,gift.data?.price&&money(gift.data.price,profile?.currency)].filter(Boolean).join(' · ')}/><Extras entry={gift}/></Slip>}</Pile>{!gifts.length&&<Waiting as="tags">Write ideas down when someone mentions something they’d love.</Waiting>}</Shelf></>;
}
/* The fridge door. Chores are held up by magnets, and each shop has its own strip of till paper. */
function Home() {
  const {records,today,save,profile}=useDesk();
  const chores=of(records,'chore').sort((a,b)=>choreDue(a,today).localeCompare(choreDue(b,today)));
  const shopping=of(records,'shopping');
  const stores=[...new Set(shopping.map(entry=>entry.category||'Anywhere'))];
  return <div className="two-windows">
    <Shelf title="home_care.txt" icon={House} kind="chore" name="Home and cleaning"><Pile entries={chores} as="magnets">{chore=>{const due=chore.data?.every?choreDue(chore,today):'';return <Slip key={chore.id} entry={chore} as="magnet">{chore.data?.room&&<small className="slip-label">{chore.data.room}</small>}<Name entry={chore}/><small>{[chore.data?.last?'last done '+shortDate(chore.data.last):'not logged yet',due&&due>today&&'next around '+shortDate(due)].filter(Boolean).join(' · ')}</small><Extras entry={chore}/><button className={due&&due<=today?'primary':'button'} disabled={chore.data?.last===today} onClick={()=>save({...chore,data:{...chore.data,last:today}},true)}>{chore.data?.last===today?'Done today':'Done'}</button></Slip>;}}</Pile>{!chores.length&&<Waiting as="notes">Add the things your home needs now and then.</Waiting>}</Shelf>
    <Shelf drawer title="shopping.list" icon={ShoppingBasket} kind="shopping" name="Shopping lists" note="Groceries live in Wellness, next to your meals."><div className="till">{stores.map(store=>{const list=shopping.filter(entry=>(entry.category||'Anywhere')===store).sort((a,b)=>Number(a.done)-Number(b.done)),prices=list.filter(entry=>entry.data?.price);return <section className="slip slip-receipt" key={store}><h4>{store}</h4>{list.map(entry=><CheckLine key={entry.id} entry={entry} detail={[entry.data?.quantity,entry.data?.price&&money(entry.data.price,profile?.currency)].filter(Boolean).join(' · ')}/>)}{prices.length>1&&<p className="till-sum"><span>{prices.length<list.length?'Priced items':'Together'}</span><b>{money(prices.reduce((sum,entry)=>sum+entry.data.price,0),profile?.currency)}</b></p>}</section>;})}</div>{!shopping.length&&<Waiting as="receipts">The list is empty.</Waiting>}</Shelf></div>;
}
const folded=['Shoes','Accessory','Other'];
const Worn=({entry})=>entry.assets?.length?<Photo entry={entry}/>:<Garment entry={entry}/>;
function Wardrobe() {
  const {records,edit,save,today}=useDesk();
  const [type,setType]=useState('');
  const garments=of(records,'garment');
  const outfits=of(records,'outfit');
  async function wear(outfit){
    for(const id of outfit.data?.pieces||[]){const piece=garments.find(entry=>entry.id===id);if(piece)await save({...piece,data:{...piece.data,worn:(piece.data?.worn||0)+1}},true,true);}
    await save({...outfit,date:today},true);
  }
  return <><Shelf title="wardrobe.inventory" icon={Shirt} kind="garment" name="Wardrobe"><label className="compact">Show<select value={type} onChange={event=>setType(event.target.value)}><option value="">Everything</option>{[...new Set(garments.map(entry=>entry.data?.type).filter(Boolean))].map(value=><option key={value}>{value}</option>)}</select></label>{[['rail',entry=>!folded.includes(entry.data?.type)],['shelf',entry=>folded.includes(entry.data?.type)]].map(([place,belongs])=>{const list=garments.filter(entry=>belongs(entry)&&(!type||entry.data?.type===type));return !!list.length&&<Pile key={place} entries={list} as={place}>{piece=><button className="hanging" key={piece.id} data-record={piece.id} onClick={()=>edit('garment',piece)}><Worn entry={piece}/><strong>{piece.title}</strong><small>{[piece.data?.type,piece.data?.colors?.join(', '),piece.data?.worn&&'worn '+plural(piece.data.worn,'time')].filter(Boolean).join(' · ')}</small></button>}</Pile>;})}{!garments.length&&<Waiting as="hangers">Photograph a favorite piece to begin.</Waiting>}</Shelf>
    <Shelf drawer title="outfits.lookbook" icon={Shirt} kind="outfit" name="Outfits"><div className="memory-grid lookbook">{outfits.map(outfit=><article className="memory-card" key={outfit.id} data-record={outfit.id}><button className="outfit-pieces" onClick={()=>edit('outfit',outfit)}>{outfit.assets?.length?<Photo entry={outfit}/>:(outfit.data?.pieces||[]).map(id=>garments.find(entry=>entry.id===id)).filter(Boolean).map(piece=><span className="plain-piece" key={piece.id}><Worn entry={piece}/>{piece.title}</span>)}<span className="visually-hidden">Open {outfit.title}</span></button><strong>{outfit.title}</strong><small>{[outfit.data?.occasion,outfit.date&&(outfit.date>today?'planned for ':'worn ')+shortDate(outfit.date)].filter(Boolean).join(' · ')}</small><button className="button" disabled={outfit.date===today} onClick={()=>wear(outfit)}>{outfit.date===today?'Wearing today':'Wear today'}</button></article>)}</div>{!outfits.length&&<Waiting as="cards">Add a few garments, then put them together.</Waiting>}</Shelf></>;
}
function Paperwork() {
  const {records,today,profile}=useDesk();
  const papers=of(records,'document').sort((a,b)=>(a.data?.expires||'9').localeCompare(b.data?.expires||'9'));
  const belongings=of(records,'belonging');
  const worth=belongings.reduce((sum,entry)=>sum+(entry.data?.value||0),0);
  const soon=papers.filter(entry=>entry.data?.expires&&entry.data.expires>=today&&entry.data.expires<=addDays(today,60));
  return <><Shelf title="documents.cabinet" icon={Archive} kind="document" name="Documents" entries={papers} note={soon.length?soon.map(entry=>entry.title+' expires '+shortDate(entry.data.expires)).join('. ')+'.':'Keep copies here and note where the originals live.'}>
      <Pile entries={papers} as="folders">{paper=>{const ends=paper.data?.expires;return <Slip key={paper.id} entry={paper} as="folder"><small className="slip-label">{paper.category||'Document'}</small><Name entry={paper}/>{paper.data?.where&&<small>Original: {paper.data.where}</small>}{ends&&<span className={'ink-stamp'+(ends<=addDays(today,60)?' soon':'')}>{ends<today?'Expired':'Valid until'} {shortDate(ends)}</span>}<Extras entry={paper}/></Slip>;}}</Pile>{!papers.length&&<Waiting as="folders">A passport, a lease, a warranty. Nothing is filed yet.</Waiting>}</Shelf>
    <Shelf drawer title="belongings.inventory" icon={Archive} kind="belonging" name="Belongings" note={worth?'Recorded value: '+money(worth,profile?.currency)+' across the items that have one.':''}>
      <Pile entries={belongings} as="tags">{thing=><Slip key={thing.id} entry={thing} as="tag"><Photo entry={thing}/><Name entry={thing}/><small>{[thing.data?.where||thing.category,thing.data?.bought&&'since '+shortDate(thing.data.bought)].filter(Boolean).join(' · ')}</small>{!!thing.data?.value&&<b className="tag-price">{money(thing.data.value,profile?.currency)}</b>}{thing.data?.warranty&&<small>Warranty {thing.data.warranty<today?'ended':'until'} {shortDate(thing.data.warranty)}</small>}<Extras entry={thing}/></Slip>}</Pile>{!belongings.length&&<Waiting as="tags">Tie a tag to the things you’d want a record of.</Waiting>}</Shelf></>;
}
/* A decision is a page with two halves: what you thought then, and what happened. */
function Decision({entry}) {
  const {today,edit}=useDesk(),{options,choice,reason,expect,reviewOn,result}=entry.data||{};
  const part=(label,text)=>text&&<><dt>{label}</dt><dd>{text}</dd></>;
  return <Slip entry={entry} as="decision"><div><small className="slip-label">Then{entry.date&&' · '+shortDate(entry.date)}</small><Name entry={entry}/><dl>{part('Options',options)}{part('I chose',choice)}{part('Because',reason)}{part('I expected',expect)}</dl><Extras entry={entry}/></div>
    <div><small className="slip-label">Now</small>{result?<p className="handwritten">{result}</p>:<><p className="muted">{reviewOn>today?'Look back on '+shortDate(reviewOn)+'.':'Nothing written yet.'}</p><button className={reviewOn&&reviewOn<=today?'primary':'button'} onClick={()=>edit('decision',entry)}>Write what happened</button></>}</div></Slip>;
}
function Decisions() {
  const {records,today,edit}=useDesk();
  const all=of(records,'decision'),ideas=of(records,'idea');
  const ready=all.filter(entry=>entry.data?.reviewOn&&entry.data.reviewOn<=today&&!entry.data.result);
  const order=[...ready,...all.filter(entry=>!ready.includes(entry)).sort((a,b)=>(b.date||'').localeCompare(a.date||''))];
  return <><Shelf title="decisions.log" icon={Lightbulb} kind="decision" name="Decision log" defaults={{date:today,data:{reviewOn:addDays(today,90)}}} note="Write down what you expected, then see what happened.">{!!ready.length&&<p className="look-back">Some time has passed. How did these turn out? <b>{ready.map(entry=>entry.title).join(', ')}</b></p>}<Pile entries={order} as="decisions" size={20}>{entry=><Decision key={entry.id} entry={entry}/>}</Pile>{!all.length&&<Waiting as="spread">The next time you’re torn, write both sides here.</Waiting>}</Shelf>
    <Shelf drawer title="ideas.txt" icon={Lightbulb} kind="idea" name="Ideas" defaults={{date:today}}><Pile entries={ideas} as="scraps">{idea=><Slip key={idea.id} entry={idea} as="scrap"><Name entry={idea}/><Extras entry={idea}/><small>{[idea.data?.type,idea.date&&shortDate(idea.date)].filter(Boolean).join(' · ')}</small>{!idea.project&&<TextButton icon={Plus} onClick={()=>edit('project',null,{title:idea.title,notes:idea.notes,links:[idea.id]})}>Make it a project</TextButton>}</Slip>}</Pile>{!ideas.length&&<Waiting as="scraps">Half an idea is enough. Catch it before it goes.</Waiting>}</Shelf></>;
}
/* Tickets to somewhere. The stub is torn when you have been. */
function Bucket() {
  const {records,today,edit,save}=useDesk();
  const all=of(records,'bucket').sort((a,b)=>Number(a.done)-Number(b.done)||(b.date||'').localeCompare(a.date||''));
  return <Shelf title="bucket_list.txt" icon={Sparkles} kind="bucket" name="Bucket list" note={all.some(entry=>entry.done)?all.filter(entry=>entry.done).length+' of '+all.length+' done':''}><Pile entries={all} as="tickets">{entry=><Slip key={entry.id} entry={entry} as="ticket"><div className="ticket-end"><button className="checkbox" aria-pressed={entry.done} aria-label={(entry.done?'Reopen ':'Check off ')+entry.title} onClick={()=>save({...entry,done:!entry.done,date:entry.done?'':today},true)}>{entry.done&&<Check size={14}/>}</button><small>{entry.done?'Been':'Admit one'}</small></div><div className="ticket-face"><small className="slip-label">{entry.data?.area||'Someday'}</small><Name entry={entry}/>{!!entry.data?.with?.length&&<small>with {entry.data.with.join(', ')}</small>}<Extras entry={entry}/>{entry.done&&entry.date&&<span className="ink-stamp">{shortDate(entry.date)}</span>}{entry.done?<TextButton onClick={()=>edit('memory',null,{title:entry.title,date:entry.date,links:[entry.id]})}>Save the memory</TextButton>:<TextButton onClick={()=>edit('goal',null,{title:entry.title,links:[entry.id]})}>Make it a goal</TextButton>}</div></Slip>}</Pile>{!all.length&&<Waiting as="tickets">What would you love to do one day?</Waiting>}</Shelf>;
}
const host=url=>{try{return new URL(url).hostname.replace(/^www\./,'');}catch{return '';}};
function LinkRow({entry}) {
  const {edit}=useDesk();
  return <li data-record={entry.id}>{entry.url?<a href={entry.url} target="_blank" rel="noreferrer">{entry.title}</a>:<Name entry={entry}/>}{entry.url&&<button className="square" aria-label={'Edit '+entry.title} title="Edit" onClick={()=>edit(entry.kind,entry)}><Pencil size={12}/></button>}<small>{[host(entry.url),entry.category].filter(Boolean).join(' · ')}</small>{entry.notes&&<p>{entry.notes.slice(0,240)}</p>}{!!entry.tags?.length&&<p className="tag-line">{entry.tags.map(tag=>'#'+tag).join(' ')}</p>}</li>;
}
/* A links page, the way personal sites used to keep one. */
function Links() {
  const {records}=useDesk();
  const [query,setQuery]=useState('');
  const match=entry=>[entry.title,entry.url,entry.category,entry.data?.folder,entry.data?.topic,...entry.tags||[]].some(value=>value?.toLowerCase().includes(query.trim().toLowerCase()));
  const every=of(records,'bookmark'),bookmarks=every.filter(match),library=of(records,'resource'),resources=library.filter(match);
  const folders=[...new Set(bookmarks.map(entry=>entry.data?.folder||''))].sort(),topics=[...new Set(resources.map(entry=>entry.data?.topic||''))].sort();
  return <><Shelf title="bookmarks.html" icon={Bookmark} kind="bookmark" name="Bookmarks" entries={bookmarks}><input className="address-line" aria-label="Filter bookmarks" placeholder="Filter bookmarks and resources" value={query} onChange={event=>setQuery(event.target.value)}/><div className="links-page">{folders.map(folder=>{const list=bookmarks.filter(entry=>(entry.data?.folder||'')===folder);return <details key={folder} open={folders.length<9||Boolean(query)}><summary>{folder||'Unsorted'} ({list.length})</summary><ul>{list.map(entry=><LinkRow key={entry.id} entry={entry}/>)}</ul></details>;})}</div>{!bookmarks.length&&<Waiting as="links">{every.length?'No bookmarks match that.':'Import your browser’s bookmark file or add a link.'}</Waiting>}</Shelf>
    <Shelf drawer title="resources.folder" icon={Bookmark} kind="resource" name="Resource library" entries={resources}><div className="links-page">{topics.map(topic=><section key={topic}><h4>{topic||'General'}</h4><ul>{resources.filter(entry=>(entry.data?.topic||'')===topic).map(entry=><LinkRow key={entry.id} entry={entry}/>)}</ul></section>)}</div>{!resources.length&&<Waiting as="links">{library.length?'No resources match that.':'Guides, tools and references you go back to.'}</Waiting>}</Shelf></>;
}
export function Admin() {
  const [tab,setTab]=useTab('admin');
  const Room={room:AdminRoom,people:People,home:Home,wardrobe:Wardrobe,papers:Paperwork,decisions:Decisions,bucket:Bucket,links:Links}[tab];
  return <div className="workbench"><Room go={setTab}/></div>;
}
