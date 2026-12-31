import React,{ useState } from 'react';
import { ArrowRight,Search } from 'lucide-react';
import { Empty } from './components';
import { hiddenFromSearch,kinds,shortDate } from './model';

// Finds records and also runs commands, so everything can be reached from the keyboard.
export function SearchBox({query,setQuery,records,edit,commands}) {
  const [filter,setFilter]=useState({kind:'',tag:'',category:'',from:'',to:''});
  const needle=query.trim().toLowerCase();
  const searchable=records.filter(entry=>!hiddenFromSearch.includes(entry.kind)&&kinds[entry.kind]);
  const narrowed=Object.values(filter).some(Boolean);
  const fits=entry=>(!filter.kind||entry.kind===filter.kind)&&(!filter.tag||entry.tags?.includes(filter.tag))&&(!filter.category||entry.category===filter.category)&&(!filter.from||entry.date>=filter.from)&&(!filter.to||entry.date&&entry.date<=filter.to);
  const matches=needle||narrowed?searchable.filter(entry=>fits(entry)&&(!needle||[entry.title,entry.notes,kinds[entry.kind][0],entry.date,entry.creator,entry.category,...entry.tags||[],...Object.values(entry.data||{})].some(value=>typeof value==='string'&&value.toLowerCase().includes(needle)))):[];
  // A page called what was typed comes before the records that only mention it.
  const places=needle.length>1&&!narrowed?commands.filter(action=>action.page?.toLowerCase().startsWith(needle.replace(/^(> *)?(open +)?/,'')||' ')).slice(0,4):[];
  const actions=narrowed?[]:commands.filter(action=>needle?action.label.toLowerCase().includes(needle.replace(/^>\s*/,'')):action.first).filter(action=>!places.includes(action)).slice(0,needle?6:8);
  const command=action=><button type="button" className="search-result" key={action.label+(action.inside||'')} onClick={action.run}><span>{action.label}</span>{action.inside?<small>{action.inside}</small>:<ArrowRight size={14}/>}</button>;
  const list=values=>[...new Set(values.filter(Boolean))].sort((a,b)=>a.localeCompare(b));
  const choice=(id,label,values,name=value=>value)=>values.length>0&&<label>{label}<select value={filter[id]} onChange={event=>setFilter({...filter,[id]:event.target.value})}><option value="">Any</option>{values.map(value=><option key={value} value={value}>{name(value)}</option>)}</select></label>;
  const move=event=>{
    if(!['ArrowDown','ArrowUp'].includes(event.key)||event.target.tagName==='SELECT'||event.target.type==='date')return;
    const items=[...event.currentTarget.querySelectorAll('.search-field input,.search-result')],at=items.indexOf(document.activeElement);
    event.preventDefault();items[Math.max(0,Math.min(items.length-1,at+(event.key==='ArrowDown'?1:-1)))]?.focus();
  };
  return <form onKeyDown={move} onSubmit={event=>{event.preventDefault();if(places[0]?.page.toLowerCase()===needle)places[0].run();else if(matches[0])edit(matches[0].kind,matches[0]);else [...places,...actions][0]?.run();}}>
    <label className="search-field"><Search size={18}/><input autoFocus aria-label="Search your workspace" placeholder="Find a record, or type where you want to go…" value={query} onChange={event=>setQuery(event.target.value)}/></label>
    {searchable.length>0&&<details className="search-filters"><summary>Filter{narrowed?' · on':''}</summary><div className="toolbar-fields">{choice('kind','Type',list(searchable.map(entry=>entry.kind)),kind=>kinds[kind][0])}{choice('tag','Tag',list(searchable.flatMap(entry=>entry.tags||[])))}{choice('category','Category',list(searchable.map(entry=>entry.category)))}<label>From<input type="date" value={filter.from} onChange={event=>setFilter({...filter,from:event.target.value})}/></label><label>To<input type="date" value={filter.to} onChange={event=>setFilter({...filter,to:event.target.value})}/></label></div></details>}
    {places.length>0&&<div className="record-list" role="group" aria-label="Pages">{places.map(command)}</div>}
    {matches.length>0&&<div className="record-list">{matches.slice(0,40).map(entry=><button type="button" className="search-result" key={entry.id} onClick={()=>edit(entry.kind,entry)}><span>{entry.title}</span><small>{[kinds[entry.kind][0],shortDate(entry.date)].filter(Boolean).join(' · ')}</small></button>)}{matches.length>40&&<small className="muted">Showing 40 of {matches.length}. Add a word or a filter to narrow it down.</small>}</div>}
    {actions.length>0&&<div className="record-list" role="group" aria-label="Commands">{actions.map(command)}</div>}
    {!matches.length&&!actions.length&&!places.length&&<Empty>No matching records.</Empty>}
  </form>;
}
