/* What stands on the Home desktop and where. Nothing here touches the page, so it can be tested on its own. */

export const calmDesktop=['quick','today','calendar','rituals'];
// The two starting desktops from before. Anyone who never changed theirs gets the calm one.
const earlier=[['today','wellness','future','journal','calendar','companion','habits'],['quick','today','calendar','wellness','habits']].map(list=>list.join());
export const untouchedDesktop=(ids,sizes={})=>earlier.includes(ids?.join())&&Object.entries(sizes).every(([id,size])=>id==='today'&&size==='small');

// The desktops everyone starts with. Each has its own windows and its own arrangement.
export const views={morning:['Morning',['morning','horoscope','rituals','news']],work:['Focused Work',['today','focus','projects','schedule','inbox']],evening:['Evening',['evening','daymemory','rituals']],personal:['Personal',['favorites','shelf','random','ahead']]};
// The window each desktop is about, and the ones that are as wide as it is and stand underneath.
const wideFirst={mine:['today','rituals'],morning:['morning','horoscope'],work:['today','projects'],evening:['evening','rituals'],personal:['favorites','shelf']},leads={mine:'today',morning:'morning',work:'today',evening:'evening',personal:'favorites'};
export const deskSizes=(key,sizes={})=>({...Object.fromEntries((wideFirst[key]||[]).map(id=>[id,'wide'])),...sizes});
export const leadOf=(key,ids,wide=()=>false)=>ids.includes(leads[key])?leads[key]:ids.find(wide)||ids[0];
// The names a desktop may go by: one of these, or one someone made.
export const deskKey=/^(?:mine|morning|work|evening|personal|my-[a-z0-9]{1,12})$/;
export const mostDesktops=8;
export const desktopsOf=profile=>[{key:'mine',name:'My Desktop'},...Object.entries(views).map(([key,[name]])=>({key,name})),...(profile?.desktops||[]).map(({id,name})=>({key:id,name,own:true}))].map(item=>({...item,name:profile?.deskNames?.[item.key]||item.name}));
// What a desktop starts with, and goes back to when it is reset.
export const firstWindows=key=>key==='mine'?calmDesktop:views[key]?.[1]||['today','calendar'];
// The desktop that suits the hour, for anyone who asked for that.
export function deskForHour(clock,today) {
  const weekday=new Date(today+'T12:00:00Z').getUTCDay();
  return clock>='05:00'&&clock<'11:00'?'morning':clock>='18:00'||clock<'02:00'?'evening':clock>='11:00'&&weekday%6?'work':'mine';
}

export const sceneries={countryside:'Countryside, following the hour',day:'Countryside by day',dusk:'Countryside at dusk',night:'Countryside at night',clouds:'Clouds',stars:'Little stars',library:'The library',travel:'The map room'};

export const lights={hour:'Follows the hour',day:'Daylight',dusk:'Golden evening',night:'Moonlight'};

// Places a shortcut can lead to: its name, its drawing, its flat drawing for the old computer, and where it goes.
export const places={
  journal:['Journal','envelope','journal','journal/entries'],focus:['Focus Room','lamp','clock','planner/focus'],photobooth:['Photobooth','camera','camera','!photobooth'],music:['Records','cassette','cassette','library/music'],cinema:['Cinema','ticket','ticket','library/screen'],books:['Books','books','library','library/books'],jar:['Memory Jar','jar','jar','archive/jar'],vision:['Vision Board','star','star','future/board'],page:['My Personal Page','house','heart','library/favorites'],
  planner:['Today’s page','clock','planner','planner/today'],month:['Month','stamp','calendar','planner/month'],tasks:['Tasks','poster','list','planner/tasks'],roadmap:['Roadmap','trophy','future','future/roadmap'],budget:['Budget','piggy','budget','budget/month'],habits:['Habits','fern','plant','wellness/habits'],sleep:['Sleep','moon','moon','wellness/sleep'],study:['Study desk','desk','study','study/desk'],news:['Gazette','mug','gazette','gazette/morning'],travel:['Travel','suitcase','suitcase','archive/trips'],scrapbook:['Scrapbook','flower','picture','archive/scrapbook'],hobbies:['Hobbies','teapot','palette','library/hobbies'],letters:['Letters','heart','letter','journal/letters'],
};
// Any other page can be pinned too. It goes by its address, and wears the drawing of its folder.
export const pinnedPage=/^[a-z]{2,20}\/[a-z]{2,20}$/;
const folderArt={planner:['clock','planner'],future:['star','future'],journal:['envelope','journal'],wellness:['fern','plant'],budget:['piggy','budget'],library:['books','library'],archive:['flower','picture'],study:['desk','study'],admin:['house','heart'],gazette:['mug','gazette'],identity:['heart','heart'],stats:['trophy','future']};
export const placeOf=(id,pages={})=>{if(places[id])return places[id];const [space,page]=id.split('/'),name=pages[space]?.pages?.[page]?.[0];return name&&folderArt[space]?[name,...folderArt[space],id]:null;};
export const firstShortcuts=['journal','focus','photobooth','music','cinema','books','jar','vision','page'];
export const shortcutsOf=(profile,pages)=>(profile?.shortcuts||firstShortcuts.map(id=>({id,name:''}))).filter(item=>placeOf(item.id,pages));
export const launchers={bar:'Quick Launch bar',icons:'Icons on the desktop',hidden:'Hidden'};

export function greetingFor(name,clock) {
  const hour=Number(clock.slice(0,2)),who=name?', '+name:'';
  if(hour<5)return 'It’s quiet out'+who+'.';
  return 'Good '+(hour<12?'morning':hour<18?'afternoon':'evening')+who+'.';
}

/* A line the companion may say when someone arrives. It never mentions anything missed. The calendar is only
   read when its owner has allowed that, in Settings. */
export function littleNote({profile,clock,today,upcoming=[]}) {
  const next=profile?.companion?.topics?.includes('schedule')&&upcoming.find(entry=>entry.occurrence===today&&entry.time>clock);
  if(next)return next.title+' is at '+next.time+'. I’ll keep you company until then.';
  const hour=Number(clock.slice(0,2)),turn=Number(today.slice(8))%2;
  if(hour<5||hour>=22)return ['No hurry. The moon and I are both up.','The lamp’s on, if you’d like to write a line.'][turn];
  if(hour<12)return ['I put the kettle on.','There’s a good light over the hills today.'][turn];
  if(hour<18)return ['The meadow’s lovely this afternoon.','A glass of water, and then whatever’s next.'][turn];
  return ['It’s getting golden out there.','One line about today? Only if you feel like it.'][turn];
}

/* Where everything stands, in pixels. Nothing may cover anything else or leave the desktop, so a desktop never
   scrolls. A window someone placed goes back to that place, or to the nearest free one. The others stand together in
   columns: the wide ones first, the smaller ones beside them, and the rest of the countryside stays in view. Whatever
   the columns can't hold finds an empty spot. A window that is too tall for what is left gets shorter and scrolls
   inside. If there is no room even then, it waits in the drawer. */
const limit=(value,low,high)=>Math.max(low,Math.min(high,value));
export const gap=14,snap=16,narrowest=224,shortest=110,cell=[96,80];
export const windowSizes={compact:232,standard:300,expanded:460};
// Standard and expanded windows grow with the screen. Compact ones stay as they are.
export const widthOf=(size,width)=>Math.round(size==='expanded'?limit(width*.42,400,600):size==='standard'?limit(width*.27,264,350):windowSizes.compact);
const spacious=['favorites','morning','evening'],rightward=['calendar','daymemory','schedule','ahead'];
export const sizeOf=(id,spot,sizes={})=>spot?.size||{wide:'expanded',small:'standard',compact:'compact'}[sizes[id]]||(spacious.includes(id)?'expanded':'standard');
const apart=(one,two,space=gap)=>one.x+one.w+space<=two.x||two.x+two.w+space<=one.x||one.y+one.h+space<=two.y||two.y+two.h+space<=one.y;
// To the grid, unless that would leave a sliver at the edge.
export const snapTo=(value,most)=>{const near=Math.round(value/snap)*snap;return near<=0?0:near>most-snap/2?Math.max(0,most):near;};
export function arrangeWindows({ids,width,height,spots={},heights={},sizes={},blocked=[],kept={},first='',slim=[]}) {
  const boxes={},waiting=[],narrow=new Set(slim),all=()=>[...blocked,...Object.values(boxes)];
  const clear=(box)=>box.x>=0&&box.y>=0&&box.x+box.w<=width&&box.y+box.h<=height&&all().every(other=>apart(box,other));
  const places=(w,h)=>{const others=all();return [[0,width-w,...others.flatMap(box=>[box.x+box.w+gap,box.x-w-gap])].filter(x=>x>=0&&x<=width-w),[0,...others.flatMap(box=>[box.y+box.h+gap,box.y-h-gap]),height-h].filter(y=>y>=0&&y<=height-h).sort((a,b)=>a-b)];};
  const nearest=(x,y,w,h)=>{const wanted={x:limit(x,0,width-w),y:limit(y,0,height-h),w,h};if(clear(wanted))return wanted;
    const [xs,ys]=places(w,h);return [...xs,wanted.x].flatMap(x=>[...ys,wanted.y].map(y=>({x,y,w,h}))).filter(clear).sort((a,b)=>Math.hypot(a.x-wanted.x,a.y-wanted.y)-Math.hypot(b.x-wanted.x,b.y-wanted.y))[0];};
  // Two windows to a column before the next one begins, so they spread out instead of piling up at the edge.
  const empty=(id,w,h)=>{const ys=places(w,h)[1],up=[...new Set([0,width-w,...all().filter(box=>!box.soft).flatMap(box=>[box.x,box.x+box.w+gap])])].filter(x=>x<=width-w).sort((a,b)=>a-b),xs=rightward.includes(id)?[...up].reverse():up,above=x=>Object.values(boxes).filter(box=>box.x<x+w&&x<box.x+box.w).length;
    for(const most of [2,99])for(const x of xs)if(above(x)<most)for(const y of ys)if(clear({x,y,w,h}))return {x,y,w,h};};
  const sized=id=>narrow.has(id)?'standard':sizeOf(id,spots[id],sizes),wide=id=>sized(id)==='expanded',loose=ids.filter(id=>!spots[id]?.placed&&!kept[id]&&id!==first),start=[0,...blocked.map(box=>box.x+box.w+gap)].sort((a,b)=>a-b).find(x=>clear({x,y:0,w:windowSizes.compact,h:Math.min(height,300)}))||0;
  const broad=id=>Math.min(spots[id]?.w||widthOf(sized(id),width-start),width),high=id=>Math.min(!spots[id]?.min&&spots[id]?.h||wide(id)&&!spots[id]?.min&&heights['wide '+id]||heights[id]||200,height);
  // The ones that were never moved, in columns. A second wide one stands under the first. Without room for that it
  // joins the smaller ones, unless someone chose its size.
  const columns=()=>{let edge=start,under=0;for(const id of loose.filter(wide)){const h=under&&!spots[id]?.min?heights['wide '+id]||120:high(id);if(under&&!spots[id]?.size&&!spots[id]?.w&&under+h>height)narrow.add(id);else under+=h+gap;}
    for(const group of [loose.filter(wide),loose.filter(id=>!wide(id))]){let x=edge,y=0;
    for(const id of group){const w=broad(id),h=high(id);if(y&&!clear({x,y,w,h})){x=edge;y=0;}if(!clear({x,y,w,h}))continue;boxes[id]={x,y,w,h};y+=h+gap;edge=Math.max(edge,x+w+gap);}}};
  const rest=ids.filter(id=>id!==first),line=[...ids.filter(id=>id===first),...rest.filter(id=>spots[id]?.placed),...rest.filter(id=>!spots[id]?.placed)];
  let begun=false;
  for(const id of line){
    if(!begun&&loose.includes(id)){begun=true;columns();}
    if(boxes[id])continue;
    const spot=spots[id],w=broad(id),whole=high(id);
    let box;
    for(const h of [whole,...[240,180,140,116].filter(h=>h<whole&&!spot?.min)]){box=spot?.placed?nearest(spot.x*(width-w),spot.y,w,h):kept[id]&&nearest(kept[id].x,kept[id].y,w,h)||empty(id,w,h);if(box)break;}
    if(box)boxes[id]=Object.fromEntries(Object.entries(box).map(([key,value])=>[key,Math.round(value)]));else waiting.push(id);
  }
  return {boxes,waiting:ids.filter(id=>waiting.includes(id)),narrow:[...narrow]};
}
// Icons stand in cells of their own, in columns from the left. One that was moved keeps its cell if the screen has it.
export function arrangeIcons(items,width,height) {
  const columns=Math.max(1,Math.floor(width/cell[0])),rows=Math.max(1,Math.floor(height/cell[1])),taken=new Set(),cells={};
  const moved=items.filter(item=>item.c!==undefined),free=()=>{for(let c=0;c<columns;c++)for(let r=0;r<rows;r++)if(!taken.has(c+':'+r)&&!(c===columns-1&&r===rows-1))return [c,r];return null;};
  const put=(id,at)=>{if(!at)return;taken.add(at.join(':'));cells[id]={c:at[0],r:at[1],x:at[0]*cell[0],y:at[1]*cell[1],w:cell[0]-gap,h:cell[1]-gap/2};};
  for(const item of moved)if(item.c<columns&&item.r<rows&&!taken.has(item.c+':'+item.r)&&!(item.c===columns-1&&item.r===rows-1))put(item.id,[item.c,item.r]);
  for(const item of items)if(!cells[item.id])put(item.id,free());
  return cells;
}
// The other way round: what to remember about a window that stands at these pixels.
export const spotOf=(box,width,more={})=>({x:width>box.w?limit(box.x/(width-box.w),0,1):0,y:Math.round(limit(box.y,0,4000)),w:0,h:0,min:false,...more,placed:true});
