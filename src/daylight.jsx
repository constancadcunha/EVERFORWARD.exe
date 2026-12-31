import React,{ useSyncExternalStore } from 'react';
import { useDesk } from './desk';
import { places,skies } from './scenes';
import { ambienceStore } from './ambience';

export const weathers={'':'Whatever it’s doing',rain:'Rain',snow:'Snow',clear:'Clear'};
// The sky a room's window looks out on, from the hour alone. Nothing is looked up.
export const skyAt=clock=>clock>='08:00'&&clock<'17:30'?'day':clock>='06:00'&&clock<'20:30'?'dusk':'night';
const share=([x,y,w,h])=>({left:x/4.8+'%',top:y/2.7+'%',width:w/4.8+'%',height:h/2.7+'%'});
const steaming={gazette:'coffee',reset:'coffee'},lit={focus:'lamp',journal:'lamp',companion:'lamp'};
/* What makes a room feel lived in: the right sky in the window, curtains that move a little, a lamp after dark,
   rain while the rain is playing, and steam off the coffee. All of it is still when motion is turned off. */
export function Daylight({room,weather='',off}) {
  const {clock='12:00'}=useDesk();
  const sound=useSyncExternalStore(ambienceStore.subscribe,ambienceStore.read);
  const view=skies[room],sky=off?view?.sky:skyAt(clock),falling=weather||(sound==='rain'?'rain':'');
  const lamp=places[room]?.[lit[room]],cup=places[room]?.[steaming[room]];
  return <span className="daylight" data-sky={off?undefined:sky} aria-hidden="true">
    {view&&sky!==view.sky&&<span className="sky" style={{backgroundImage:`url(/rooms/sky/${room}-${sky}.png)`}}/>}
    {view&&['rain','snow'].includes(falling)&&<span className={'falling '+falling} style={share(view.box)}/>}
    {view?.sway&&<span className="sky sway" style={{backgroundImage:`url(/rooms/sky/${room}-sway.png)`}}/>}
    {view&&sky==='day'&&falling!=='rain'&&<span className="motes" style={share([view.box[0]-20,view.box[1]+20,view.box[2]+60,150])}><i/><i/><i/><i/><i/></span>}
    <span className="hour"/>
    {lamp&&sky!=='day'&&<span className="lamp-glow" style={share([lamp[0]-40,lamp[1]-30,lamp[2]+80,lamp[3]+60])}/>}
    {cup&&<span className="steam" style={share([cup[0],cup[1]-22,cup[2],22])}><i/><i/></span>}
  </span>;
}
