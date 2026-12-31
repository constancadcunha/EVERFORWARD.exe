import React,{ useState } from 'react';
import { land } from './world';
import { plural } from './model';

// One unit is a degree. The outline in world.js uses the same numbers.
const spot=(lat,lon)=>[lon+180,84-lat];
export default function WorldMap({places,onPick}) {
  const [active,setActive]=useState('');
  const shown=places.map(place=>({...place,at:spot(place.lat,place.lon)})).filter(place=>place.at[1]>=0&&place.at[1]<=142);
  const visited=shown.filter(place=>place.visited).length;
  // Zooms to the places when they sit close together, so a map of one country is still readable.
  const xs=shown.map(place=>place.at[0]),ys=shown.map(place=>place.at[1]);
  const wide=Math.min(360,Math.max(90,(Math.max(...xs)-Math.min(...xs))*1.5,(Math.max(...ys)-Math.min(...ys))*1.5*360/142));
  const tall=wide*142/360;
  const left=Math.min(360-wide,Math.max(0,(Math.max(...xs)+Math.min(...xs)-wide)/2)),top=Math.min(142-tall,Math.max(0,(Math.max(...ys)+Math.min(...ys)-tall)/2));
  const size=wide/360;
  const name=shown.find(place=>place.id===active)?.title;
  return <figure className="world-map"><svg viewBox={[left,top,wide,tall].join(' ')} role="img" aria-label={'Map with '+plural(visited,'visited place')+(shown.length>visited?' and '+plural(shown.length-visited,'planned place'):'')+'. The same places are listed below.'}>
    <path className="land" d={land} strokeWidth={.5*size}/>
    {shown.map(place=><circle key={place.id} className={'place'+(place.visited?' visited':'')+(place.id===active?' lifted':'')} cx={place.at[0]} cy={place.at[1]} r={3.6*size} strokeWidth={1.2*size} onPointerEnter={()=>setActive(place.id)} onPointerLeave={()=>setActive('')} onClick={()=>onPick(place.id)}><title>{place.title}</title></circle>)}
  </svg><figcaption><span className="map-key"><i className="visited"/>Been there</span><span className="map-key"><i/>Planned</span><span>{name||''}</span></figcaption></figure>;
}
