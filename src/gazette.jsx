import React,{ useEffect,useMemo,useState } from 'react';
import { Skeleton } from './motion';
import { BookOpen,Moon,Newspaper,Plus,RefreshCw,Settings } from './glyphs.js';
import { api,calendarEntries,datedTasks,fullDate,localDate,plural,shortDate } from './model';
import { Empty,Fold,RecordList,Tabs,TextButton,Waiting,Window,useLayout,useTab } from './components';
import { Failure } from './forms';
import { TagInput } from './fields';
import { GazetteRoom } from './rooms';
import { Extras,Name,Pile,Slip } from './slips';
import { useDesk } from './desk';
import { onThisDay,rankTasks } from './engine';
import { newsTopics } from './catalogue';
import { addDays } from './dates';
import { Mascot } from './pixels';
import { editionStories } from './news';

const historyKey=scope=>'everforward-read:'+scope;
function useReading(scope) {
  const [items,setItems]=useState(()=>{try{return JSON.parse(localStorage.getItem(historyKey(scope)))||[];}catch{return [];}});
  const keep=next=>{setItems(next);try{localStorage.setItem(historyKey(scope),JSON.stringify(next));}catch{}};
  return [items,article=>keep([{title:article.title,url:article.url,source:article.source,at:new Date().toISOString()},...items.filter(item=>item.url!==article.url)].slice(0,200)),()=>keep([])];
}
function Story({group,read,visit,lead}) {
  const {records,edit,today}=useDesk();
  const {lead:article,others}=group;
  const saved=records.find(entry=>entry.kind==='article'&&entry.url===article.url);
  return <article className={'story'+(lead?' lead-story':'')+(read(article.url)?' already-read':'')}><p className="news-meta">{article.topic}{article.opinion?' · Opinion':''}</p><a href={article.url} target="_blank" rel="noreferrer" onClick={()=>visit(article)}>{article.title}</a>
    {article.summary&&article.summary.replace(/\W+$/,'')!==article.title.replace(/\W+$/,'')&&<p>{article.summary}</p>}
    <div className="news-meta"><span>{article.source}{article.published&&<> · <time dateTime={article.published}>{fullDate(new Date(article.published),undefined,{day:'numeric',month:'short'})}</time></>}{read(article.url)?' · Read':''}</span><TextButton icon={saved?BookOpen:Plus} onClick={()=>edit('article',saved,saved?undefined:{title:article.title,url:article.url,category:article.source,date:article.published?.slice(0,10)||today,data:{topic:article.topic}})}>{saved?'Annotate':'Save'}</TextButton></div>
    {!!others.length&&<details><summary>Also covered by {plural(others.length,'story','stories')}</summary>{others.map(item=><a className="headline" key={item.url} href={item.url} target="_blank" rel="noreferrer" onClick={()=>visit(item)}>{item.title}<small>{item.source}</small></a>)}</details>}</article>;
}
export const degrees=(celsius,unit)=>Math.round(unit==='F'?celsius*9/5+32:celsius)+'°';
const prompts=['What was the best ten minutes of today?','What can wait until tomorrow without any harm?','Who or what made today easier?','What did you notice today that you’d like to keep?','What would you do again?','What are you glad is finished?','Where did today surprise you?'];
function EveningEdition({groups,visit,read}) {
  const {records,today,profile,edit,open}=useDesk();
  const tomorrow=addDays(today,1);
  const finished=datedTasks(records,today,today).filter(entry=>entry.done).slice(0,6);
  const habits=records.filter(entry=>entry.kind==='habitLog'&&entry.date===today&&!['Rest day','Skipped'].includes(entry.data?.status));
  const kept=records.filter(entry=>['memory','journal','photostrip'].includes(entry.kind)&&entry.date===today&&!entry.data?.private);
  const next=calendarEntries(records,tomorrow,tomorrow).slice(0,5);
  const first=rankTasks(records,tomorrow).filter(item=>item.task.date===tomorrow)[0];
  const slow=groups.find(group=>['Culture','Literature','Cinema','Arts','Architecture','Design','Science'].includes(group.lead.topic)&&!read(group.lead.url));
  const waiting=records.find(entry=>entry.kind==='article'&&!entry.data?.readOn);
  const passages=records.filter(entry=>entry.kind==='passage');
  const number=Number(today.replaceAll('-',''));
  const passage=passages[number%Math.max(1,passages.length)];
  const question=prompts[number%prompts.length];
  return <Window title="evening_edition.press" icon={Moon} collapsible={false}><div className="newspaper morning"><div className="newspaper-masthead"><span>{fullDate(localDate(today))}</span><h2>The Evening Edition</h2><span>{'Put together for '+(profile?.name||'you')}</span></div>
    <div className="morning-columns"><section><h3>Today, in print</h3>{finished.map(entry=><p key={entry.id+(entry.occurrence||'')}><button className="card-title" onClick={()=>edit('task',entry)}>{entry.title}</button></p>)}{habits.length>0&&<p>{plural(habits.length,'habit check-in')}.</p>}{kept.map(entry=><p key={entry.id}><button className="card-title" onClick={()=>edit(entry.kind,entry)}>{entry.title}</button></p>)}{!finished.length&&!habits.length&&!kept.length&&<Empty>Nothing was written down today, and that’s allowed.</Empty>}<h3>A question before bed</h3><p>{question}</p><TextButton onClick={()=>edit('journal',null,{title:question,date:today,data:{format:'Evening reflection'}})}>Write a few lines</TextButton></section>
      <section><h3>Something slow to read</h3>{slow?<Story lead group={slow} {...{visit,read}}/>:<Empty>No slower stories tonight.</Empty>}{waiting&&<><h3>From your clippings</h3><button className="card-title" onClick={()=>edit('article',waiting)}>{waiting.title}</button></>}</section>
      <section><h3>Tomorrow</h3>{next.map(entry=><p className="plan-line" key={entry.id}><small>{entry.time||'All day'}</small><button className="card-title" onClick={()=>edit('event',entry)}>{entry.title}</button></p>)}{!next.length&&<p className="muted">Nothing on the calendar.</p>}{first&&<p>Begin with <button className="card-title" onClick={()=>edit('task',first.task)}>{first.task.title}</button></p>}<TextButton onClick={()=>open('planDay',{day:tomorrow})}>Plan tomorrow</TextButton>{passage&&<blockquote>{(passage.notes||passage.title).slice(0,280)}</blockquote>}<div className="companion-line"><Mascot kind={profile?.mascotKind} wears={profile?.mascotWears} mood="sleeping" size={48}/><p>The rest can wait. Have a good night’s sleep.</p></div></section></div></div></Window>;
}
function MorningEdition({groups,visit,read}) {
  const {records,today,profile,edit,open}=useDesk();
  const place=profile?.news?.weatherPlace;
  const [weather,setWeather]=useState(null);
  useEffect(()=>{let active=true;setWeather(null);if(place)api('weather?'+new URLSearchParams({place})).then(value=>{if(active)setWeather(value);}).catch(()=>{if(active)setWeather({failed:true});});return()=>{active=false;};},[place]);
  const events=calendarEntries(records,today,today);
  const priorities=rankTasks(records,today).filter(item=>!item.task.date||item.task.date<=today).slice(0,3);
  const memory=profile?.resurfacing===false?null:onThisDay(records,today)[0];
  const culture=groups.find(group=>['Culture','Literature','Cinema','Arts','Architecture','Design'].includes(group.lead.topic));
  const lead=groups.find(group=>group!==culture);
  const waiting=records.find(entry=>entry.kind==='article'&&!entry.data?.readOn);
  const line=events.length>=4?'A full day. Leave a little air between things.':priorities.length?'One good hour on the first priority would be plenty.':events.length?'A few things to be there for, and the rest is yours.':'Nothing is asking for you yet. Enjoy your coffee.';
  return <Window title="morning_edition.press" icon={Newspaper} collapsible={false}><div className="newspaper morning"><div className="newspaper-masthead"><span>{fullDate(localDate(today))}</span><h2>The Morning Edition</h2><span>{weather?.failed?'Weather unavailable':weather?`${weather.place}: ${degrees(weather.now,profile.temperature)}, ${weather.condition.toLowerCase()} · ${degrees(weather.low,profile.temperature)} to ${degrees(weather.high,profile.temperature)} · Open-Meteo`:place?'Checking the weather…':'Prepared for '+(profile?.name||'you')}</span></div>
    <div className="morning-columns"><section><h3>On your calendar</h3>{events.map(entry=><p className="plan-line" key={entry.id}><small>{entry.time||'All day'}</small><button className="card-title" onClick={()=>edit('event',entry)}>{entry.title}</button></p>)}{!events.length&&<Empty>No events today.</Empty>}<h3>What matters today</h3>{priorities.map(({task,reasons})=><p key={task.id}><button className="card-title" onClick={()=>edit('task',task)}>{task.title}</button><small className="muted"> {reasons[0]}</small></p>)}{!priorities.length&&<Empty>No open tasks for today.</Empty>}<TextButton onClick={()=>open('planDay')}>Plan the day</TextButton></section>
      <section>{lead?<Story lead group={lead} {...{visit,read}}/>:<Empty>Headlines are unavailable right now.</Empty>}</section>
      <section>{culture&&<><h3>Something beautiful</h3><Story group={culture} {...{visit,read}}/></>}{waiting&&<><h3>From your clippings</h3><button className="card-title" onClick={()=>edit('article',waiting)}>{waiting.title}</button></>}{memory&&<><h3>On this day</h3><button className="card-title" onClick={()=>edit(memory.kind,memory)}>{memory.title}</button><small className="muted"> {memory.date.slice(0,4)}</small></>}<div className="companion-line"><Mascot kind={profile?.mascotKind} wears={profile?.mascotWears} mood="tea" size={48}/><p>{line}</p></div></section></div></div></Window>;
}
function NewsSettings({edition}) {
  const {profile,saveSettings,records,edit}=useDesk();
  const [publishers,setPublishers]=useState([]);
  const [place,setPlace]=useState(profile?.news?.weatherPlace||'');
  useEffect(()=>{api('services').then(result=>setPublishers(result.publishers)).catch(()=>{});},[]);
  if(!profile)return <Empty>Sign in to choose your sources.</Empty>;
  const news=profile.news;
  const set=values=>saveSettings({news:{...news,...values}});
  const flip=(list,id)=>list.includes(id)?list.filter(item=>item!==id):[...list,id];
  const feeds=records.filter(entry=>entry.kind==='feedSource');
  return <Window title="delivery_preferences.ini" icon={Settings} collapsible={false}><div className="window-body form">
    <Fold label="Publishers" note={news.sources.length+' chosen'} open><fieldset className="choice-field"><legend className="visually-hidden">Publishers</legend>{publishers.map(source=><label className="inline" key={source.id}><input type="checkbox" checked={news.sources.includes(source.id)} onChange={()=>set({sources:flip(news.sources,source.id).slice(0,24)})}/>{source.name}<small className="muted">{source.topic}</small></label>)}</fieldset></Fold>
    <Fold label="Only show these sections" note={news.topics.length?news.topics.length+' chosen':'Everything'}><fieldset className="choice-field"><legend className="visually-hidden">Only show these sections</legend><p className="muted">Leave them all clear to see everything from your publishers.</p>{newsTopics.map(topic=><label className="inline" key={topic}><input type="checkbox" checked={news.topics.includes(topic)} onChange={()=>set({topics:flip(news.topics,topic)})}/>{topic}</label>)}</fieldset></Fold>
    <TagInput label="Mute words and names" value={news.muted} hint="Stories that mention these stay out of your paper" onChange={muted=>set({muted:muted.map(word=>word.slice(0,40)).slice(0,40)})}/>
    <div><div className="widget-heading"><h3>Your own feeds</h3><TextButton icon={Plus} onClick={()=>edit('feedSource')}>Add an RSS feed</TextButton></div><RecordList entries={feeds} empty="Add any public RSS or Atom address, such as a local paper or a favorite blog."/>{edition?.sources.filter(source=>source.custom&&source.error).map(source=><p role="status" key={source.id}>{source.name} could not be read. Check its address.</p>)}</div>
    <form className="form-inline" onSubmit={event=>{event.preventDefault();set({weatherPlace:place.trim()});}}><label>City for the weather (optional)<input maxLength={80} value={place} onChange={event=>setPlace(event.target.value)}/></label><button className="button">Save</button></form>
    <p className="muted">Only the city name is sent to Open-Meteo. Leave it empty to turn the weather off.</p></div></Window>;
}
function Cutting({entry}) {
  const {today,save}=useDesk();
  return <Slip entry={entry} as="cutting"><small className="slip-label">{[entry.category,entry.data?.topic].filter(Boolean).join(' · ')||'Kept'}</small><Name entry={entry}/><Extras entry={entry} link="Read"/>{entry.data?.annotation&&<p className="handwritten">{entry.data.annotation}</p>}{entry.data?.readOn?<small>Read on {shortDate(entry.data.readOn)}</small>:<button className="button" onClick={()=>save({...entry,data:{...entry.data,readOn:today}},true)}>I read it</button>}</Slip>;
}
export function Gazette() {
  const {records,today,clock,edit,save,profile,scope}=useDesk();
  // The paper opens on whichever edition suits the hour.
  const [tab,setTab]=useTab('gazette'),{panels}=useLayout();
  const [edition,setEdition]=useState(null);
  const [error,setError]=useState('');
  const [busy,setBusy]=useState(false);
  const [topic,setTopic]=useState(''),[more,setMore]=useState(panels==='open');
  const [history,visit,forget]=useReading(scope||'guest');
  async function load(){
    setBusy(true);setError('');
    try{setEdition(await api('gazette'));}catch(failure){setError(failure.message);}finally{setBusy(false);}
  }
  const feeds=records.filter(entry=>entry.kind==='feedSource').map(entry=>entry.id+entry.version).join();
  useEffect(()=>{load();},[profile?.news?.sources.join(),feeds]);
  const {groups,hidden}=useMemo(()=>editionStories(edition,profile?.news),[edition,profile?.news]);
  const read=url=>history.some(item=>item.url===url);
  const topics=[...new Set(groups.map(group=>group.lead.topic))];
  const shown=groups.filter(group=>!topic||group.lead.topic===topic);
  const saved=records.filter(entry=>entry.kind==='article');
  const failed=edition?.sources.filter(source=>source.error)||[];
  return <div className="workbench"><Failure text={error}/>
    {tab==='room'&&<GazetteRoom go={setTab} headline={groups[0]?.lead.title} edition={clock>='17:00'?'evening':'morning'} read={history.length}/>}
    {tab==='morning'&&(edition||error?<MorningEdition {...{groups,visit,read}}/>:<Skeleton lines={6}>Unfolding the paper…</Skeleton>)}
    {tab==='evening'&&(edition||error?<EveningEdition {...{groups,visit,read}}/>:<Empty>Setting the type…</Empty>)}
    {tab==='news'&&<Window title="gazette.press" icon={Newspaper} collapsible={false}><div className="newspaper"><div className="newspaper-masthead"><span>{edition?'Updated '+fullDate(new Date(edition.retrieved),profile?.timeZone,{hour:'2-digit',minute:'2-digit'}):fullDate(localDate(today))}</span><h2>The Everforward Gazette</h2><button data-busy={busy||undefined} className="button" disabled={busy} onClick={load}><RefreshCw size={14}/>{busy?'Loading edition…':'Refresh edition'}</button></div>
      {topics.length>1&&<Tabs className="news-sections" most={7} items={[['','Front page'],...topics.map(name=>[name,name])]} value={topic} onChange={name=>{setTopic(name);setMore(false);}} label="Sections"/>}
      <div className="news-columns">{shown.slice(0,more?40:7).map((group,index)=><Story key={group.lead.url} group={group} lead={index===0} {...{read,visit}}/>)}</div>{shown.length>7&&<div className="paper-foot"><span>{more?'That’s the whole paper.':'That’s today’s front page.'}</span><button className="button" onClick={()=>setMore(!more)}>{more?'Back to the front page':'Turn the page ('+(Math.min(40,shown.length)-7)+' more)'}</button></div>}{edition&&!shown.length&&<Empty>No stories to show. Try more sources or sections.</Empty>}
      {(!!failed.length||hidden>0)&&<p className="muted">{failed.length?'Unavailable right now: '+failed.map(source=>source.name).join(', ')+'. ':''}{hidden>0?plural(hidden,'story','stories')+' hidden by your muted words.':''}</p>}
      <p className="muted">Headlines and summaries come from each publisher’s public feed. Full articles open on the publisher’s site, where a subscription may apply.</p></div></Window>}
    {tab==='saved'&&<Window title="reading_clippings.folder" icon={BookOpen} collapsible={false}><div className="window-body"><Pile entries={saved.filter(entry=>!entry.data?.readOn)} as="cuttings">{entry=><Cutting key={entry.id} entry={entry}/>}</Pile>{!saved.length&&<Waiting as="cuttings">Cut something out of the paper, or save a link from anywhere.</Waiting>}{saved.some(entry=>entry.data?.readOn)&&<details open={!saved.some(entry=>!entry.data?.readOn)}><summary>Read and annotated</summary><Pile entries={saved.filter(entry=>entry.data?.readOn)} as="cuttings">{entry=><Cutting key={entry.id} entry={entry}/>}</Pile></details>}</div></Window>}
    {tab==='history'&&<Window title="reading_history.log" icon={BookOpen} collapsible={false}><div className="window-body"><p className="muted">Stories you opened, kept only on this device.</p>{!!history.length&&<div className="date-card"><header><b>Date read</b><b>Story</b></header>{history.map((item,index)=>{const day=shortDate(item.at.slice(0,10)),again=index&&history[index-1].at.slice(0,10)===item.at.slice(0,10);return <div key={item.url}><span className={again?'same-day':'ink-stamp'}>{day}</span><a href={item.url} target="_blank" rel="noreferrer">{item.title}<small>{item.source}</small></a></div>;})}</div>}{history.length?<button className="button" onClick={forget}>Clear this history</button>:<Waiting as="cards">Nothing opened yet.</Waiting>}</div></Window>}
    {tab==='sources'&&<NewsSettings edition={edition}/>}
  </div>;
}
