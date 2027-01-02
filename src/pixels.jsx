import React from 'react';
import { poses } from './scenes';
import { placeIn } from './icons';

// Original pixel art, written as text so it stays sharp, small and easy to edit. Each letter is a color.
const ink={k:'#3b332f',n:'#26394a',b:'#6f97b3',l:'#afc7d9',i:'#dfebf1',w:'#fff8e8',c:'#f0e2c4',y:'#f2cf7c',o:'#d99864',r:'#a56151',p:'#e6b0ac',g:'#5f7d58',G:'#a3b889',t:'#8a6449',T:'#bd9572',s:'#8f979b',S:'#c9cfd1',v:'#9a86b5',V:'#d3c6e2',e:'#25211f'};
const art={
  cat:['..k......k..','.kwk....kwk.','.kkkkkkkkkk.','.kkkkkkkkkk.','.kwekkkkewk.','.kkkkppkkkk.','.kkwwwwwwkk.','..kkwwwwkk..','.kkkwwwwkkkk','.kkkwwwwkkkk','.kkkwwwwkk.k','.kww.kk.wwk.'],
  owl:['.t........t.','.tt......tt.','.tttttttttt.','.twwttttwwt.','.twewttwewt.','.twwttttwwt.','.tttttyyttt.','.ttcccccctt.','.ttcTcTcctt.','.ttccTcTctt.','..ttcccctt..','...yy..yy...'],
  fox:['.o........o.','.oo......oo.','.oro....oro.','.oooooooooo.','.ooeooooeoo.','.owwoooowwo.','..owwkkwwo..','...owwwwo...','..oooooooo..','.ooowwwwoooo','.ooowwwwoowo','..kk....kkw.'],
  ghost:['...wwwwww...','..wwwwwwww..','.wwwwwwwwww.','.wwnwwwwnww.','.wwnwwwwnww.','.wpwwwwwwpw.','.wwwwnnwwww.','.wwwwwwwwww.','.wwwwwwwwww.','.wwwwwwwwww.','.wwwwwwwwww.','.ww.www.www.'],
  moth:['..y......y..','...y....y...','VV..vvvv..VV','VvVVvvvvVVvV','VvyVevveVyvV','VvvVvvvvVvvV','.VVVvyyvVVV.','..VVvvvvVV..','.VvVvyyvVvV.','.VvVvvvvVvV.','..VV.vv.VV..','............'],
  turtle:['............','............','....gggg....','..ggGggGgg..','.ggGGggGGgg.','.gGggGGggGg.','ggggggggggg.','.TTTTTTTTTTT','.cccccccccTT','.TT.....TTeT','.TT.....TT..','............'],
  computer:['.cccccccccc.','.cnnnnnnnnc.','.cnnnnnnnnc.','.cnlnnnnlnc.','.cnlnnnnlnc.','.cnnnnnnnnc.','.cnnllllnnc.','.cnnnnnnnnc.','.cccccccccc.','...cSSSSc...','..cccccccc..','.ccrcccccyc.'],
  plant:['....G..G....','..GG.GG.GG..','.GggGggGggG.','..GgggggggG.','.GGgegggegG.','..Ggggggg...','...GgppgG...','....gggg....','..rrrrrrrr..','..rorrrrrr..','...rrrrrr...','...rrrrrr...'],
};
const objects={
  heart:['.rr..rr.','rprrrrrr','rprrrrrr','rrrrrrrr','.rrrrrr.','..rrrr..','...rr...'],
  star:['....y....','....y....','...yyy...','yyyywyyyy','.yyyyyyy.','..yyyyy..','..yyyyy..','.yy...yy.'],
  sparkle:['...y...','...y...','.y.w.y.','yywwwyy','.y.w.y.','...y...','...y...'],
  flower:['..pp.pp..','.pppppp..','..ppyypp.','.pppyyppp','..pppppp.','..pp.pp..','....g....','.GG.g....','..GGg.GG.','....gGG..','....g....'],
  daisy:['..w.w.w..','.wwwwwww.','..wyyyw..','.wwyyyww.','..wyyyw..','.wwwwwww.','..w.w.w..'],
  tulip:['.r.r.r.','.rrrrr.','.rprrr.','..rrr..','...g...','.G.g.G.','.GGgGG.','..GgG..','...g...'],
  leaf:['.....GG.','...GGGg.','..GGGgG.','.GGGgGG.','.GGgGG..','.GgGG...','.g......','g.......'],
  cloud:['....www.....','..wwwwwww...','.wwwwwwwwww.','wwwwwwwwwwww','iiiiiiiiiiii'],
  moon:['..yyyy..','.yyy....','yyy.....','yyy.....','yyy.....','.yyy...y','..yyyyy.'],
  sun:['...y...y...','....yyy....','.y.yyyyy.y.','..yyyyyyy..','yyyyywyyyyy','..yyyyyyy..','.y.yyyyy.y.','....yyy....','...y...y...'],
  butterfly:['vv..k..vv','vVvkkkvVv','vVVvkvVVv','.vvvkvvv.','..Vvkv V.','.VVvkvVV.','.VV.k.VV.'],
  mug:['..s..s....','...s..s...','..........','wwwwwwww..','wttttttwww','wwwwwwww.w','wbbwwbbw.w','wwwwwwwwww','.wwwwww...'],
  cassette:['nnnnnnnnnnnn','nccccccccccn','ncrrrrrrrrcn','nccccccccccn','ncnnccccnncn','ncnwnccnwncn','ncnnccccnncn','nccccccccccn','nnnssssssnnn'],
  camera:['...nnnn.....','.nnnnnnnnnn.','nccccccccccn','nccnnnncccyn','ncnbbbbnccsn','ncnblibncccn','ncnbbbbncccn','nccnnnnccccn','.nnnnnnnnnn.'],
  envelope:['wwwwwwwwwwww','wTwwwwwwwwTw','wwTwwwwwwTww','wwwTwwwwTwww','wwwwTrrTwwww','wwwwwrrwwwww','wwwwwwwwwwww','wwwwwwwwwwww'],
  stamp:['w.w.w.w.w','wwwwwwwww','.wbbbbbw.','wwblgbbww','.wbgggbw.','wwgggggww','.wwwwwww.','wwrrwwwww','w.w.w.w.w'],
  suitcase:['....tttt....','....t..t....','tttttttttttt','tTTyTTTTyTTt','tTTyTTTTyTTt','tTTTTTTTTTTt','tTTTTTTTTTTt','tttttttttttt'],
  house:['.....rr.....','....rrrr.t..','...rrrrrrt..','..rrrrrrrr..','.rrrrrrrrrr.','..wwwwwwww..','..wbwwwwbw..','..wbwttwbw..','..wwwttwww..','GGGGGttGGGGG'],
  ticket:['yyyyyyyyyyyyy','y.yyyyyyyyy.y','yyrrryrrryyyy','yyyyyyyyyyy.y','yyrrrrrryyyyy','y.yyyyyyyyy.y','yyyyyyyyyyyyy'],
  bow:['rr.....rr','rprr.rrpr','rprrrrrpr','rrr.r.rrr','..rr.rr..','.rr...rr.'],
  mushroom:['...rrrr...','.rrwrrrwr.','rrrrrwrrrr','rwrrrrrrwr','..cccccc..','..ckcckc..','..cccccc..','...cccc...'],
  bookshelf:['tttttttttttt','tTTTTTTTTTTt','trbyGrvbTorT'.slice(0,11)+'t','trbyGrvbTort','trbyGrvbTort','tttttttttttt','tTTTTTTTTTTt','tGvrbyTTppbt','tGvrbyTgpbbt','tGvrbyTrpbbt','tttttttttttt','tTTTTTTTTTTt','tbbyyrrvTcct','tbbyyrrvTcct','tttttttttttt'],
  books:['..rrrrrrr.','..rwwwwwr.','..rrrrrrr.','.bbbbbbbb.','.bwwwwwwb.','.bbbbbbbb.','GGGGGGGGG.','GwwwwwwwG.','GGGGGGGGG.'],
  lamp:['...yyyy...','..yyyyyy..','.yyyyyyyy.','.cccccccc.','....tt....','....tt....','....tt....','....tt....','....tt....','..tttttt..'],
  desk:['...cccccc.......','...cnnnnc.......','...cnlnnc....w..','...cnnnnc...wwc.','...cccccc...ww..','TTTTTTTTTTTTTTTT','tttttttttttttttt','.tt..........tt.','.tt..........tt.','.tt..........tt.'],
  armchair:['..bbbbbbbb..','.bbbbbbbbbb.','.blbbbbbblb.','bbblllllLbbb'.replace('L','l'),'bbbllllllbbb','bbbbbbbbbbbb','bbbbbbbbbbbb','bbbbbbbbbbbb','.tt......tt.'],
  cushion:['.pppppppp.','pppppppppp','ppprpprppp','pppppppppp','.pppppppp.'],
  fern:['.G..g..G.','G.G.g.G.G','.G.GgG.G.','G..GgG..G','.GGGgGGG.','...GgG...','..rrrrr..','..rorrr..','...rrr...'],
  cactus:['....g....','...ggg...','.g.gGg...','.g.ggg.g.','.gggGg.g.','...ggggg.','...gGg...','..rrrrr..','..rrrrr..','...rrr...'],
  poster:['tttttttttt','twwwwwwwwt','twlllllLwt'.replace('L','l'),'twllyyllwt','twlgyyglwt','twgggGggwt','twGGgGGGwt','twwwwwwwwt','tttttttttt'],
  posterMoon:['nnnnnnnnnn','nvvvvvvvvn','nvvyyvvwvn','nvyyvvvvvn','nvyyvvwvvn','nvvyyvvvvn','nwvvvvvwvn','nnnnnnnnnn'],
  clock:['..tttttt..','.twwnwwwt.','twwwnwwwwt','twwwnwwwwt','twwwnnnwwt','twwwwwwwwt','.twwwwwwt.','..tttttt..'],
  globe:['..bbbb...','.bGGbbb..','bbGGGbbt.','bbbGbGbt.','bbbbbGbt.','.bGbbb.t.','..bbbbt..','....t....','..ttttt..'],
  window:['tttttttttttt','tllllttllllt','tlwwlttlllLt'.replace('L','l'),'tllllttllwlt','tttttttttttt','tllllttllllt','tlGGlttGGGlt','tGGGGttGGGGt','tttttttttttt'],
  radio:['.......s..','......s...','.....s....','rrrrrrrrrr','rcccrwwwwr','rcncrwrwwr','rcccrwwwwr','rrrrrrrrrr'],
  teapot:['....bb.....','...bbbb....','bb.bbbbbb..','.bbblbbbb.b','.bbblbbbbbb','..bbbbbbb.b','..bbbbbbbb.','...bbbbb...'],
  can:['...bbbb....','..b....b...','bb.bbbbbb..','.bbblbbbbb.','..bblbbbb.b','...bbbbbbb.','...bbbbbb..'],
  jar:['.ssssss.','.SSSSSS.','iiiiiiii','i......i','i......i','i......i','i......i','i......i','iiiiiiii'],
  rug:['.rrrrrrrrrrrrrr.','rcrcrcrcrcrcrcrr','rrcrcrcrcrcrcrcr','.rrrrrrrrrrrrrr.'],
  bed:['t..............t','t..............t','twwwwbbbbbbbbbbt','twwwwbbblbbblbbt','twwwwbbbbbbbbbbt','tttttttttttttttt','t..............t'],
  trophy:['yyyyyyyyy','y.yywyy.y','y.yywyy.y','.yyyyyyy.','...yyy...','....y....','..ttttt..'],
  piggy:['..p...p....','.ppppppppp.','.ppppsspppp','ppeppppppp.','ppppppppppp','ppppppppppp','.ppppppppp.','.pp....pp..'],
  penguin:['..nnnn..','.nnnnnn.','.nwnnwn.','.nnyynn.','.nwwwwn.','nnwwwwnn','nnwwwwnn','.nwwwwn.','..yy.yy.'],
};
export const stickers=['heart','star','sparkle','flower','daisy','tulip','leaf','cloud','moon','sun','butterfly','mug','cassette','camera','envelope','stamp','suitcase','house','ticket','bow','mushroom','cat','books','teapot','penguin'];
export const furniture={
  furniture:['desk','bookshelf','armchair','bed','lamp','rug','window','cushion'],
  plants:['fern','cactus','flower','tulip','mushroom'],
  decorations:['poster','posterMoon','clock','globe','books','radio','teapot','can','camera','cassette','suitcase','trophy','penguin'],
};
export const spriteNames={desk:'Computer desk',bookshelf:'Bookshelf',armchair:'Armchair',bed:'Bed',lamp:'Lamp',rug:'Rug',window:'Window',cushion:'Cushion',fern:'Fern',cactus:'Cactus',poster:'Landscape poster',posterMoon:'Night sky poster',clock:'Clock',globe:'Globe',books:'Books',radio:'Radio',teapot:'Teapot',can:'Watering can',trophy:'Little trophy',penguin:'Penguin friend'};
export const nameOf=(sprite)=>spriteNames[sprite]||sprite[0].toUpperCase()+sprite.slice(1);
export const mascots={cat:'Inkwell the cat',owl:'Owl',fox:'Fox',ghost:'Ghost',moth:'Moth',turtle:'Turtle',computer:'Tiny computer',plant:'Botanical creature'};
// What an empty page shows: the folder, the sheet and the calendar that are waiting to be used.
const drawings={emptyFolder:['..........................','..........................','.ttttttttttt..............','.tTTSSSSSSSSSSSSSSSSS.....','.tTTSwwwwwwwwwwwwwwwS.....','.tttSwwSSSSSSSSSSSwwStttt.','.tTTSwwwwwwwwwwwwwwwSTTTt.','.tTTSwwSSSSSSSSwwwwwSTTTt.','.tTTSwwwwwwwwwwwwwwwSTTTt.','tttttttttttttttttttttttttt','twwwwwwwwwwwwwwwwwwwwwwwwt','tyyyyyyyyyyyyyyyyyyyyyyyyt','tyyyyyyyyyyyyyyyyyyyyyyyyt','tyyyyyyyyyyyyyyTTTTTTTyyyt','tyyyyyyyyyyyyyyTwwwwwTyyyt','tyyyyyyyyyyyyyyTTTTTTTyyyt','tyyyyyyyyyyyyyyyyyyyyyyyyt','tyyyyyyyyyyyyyyyyyyyyyyyyt','toooooooooooooooooooooooot','tttttttttttttttttttttttttt','..........................'],blankSheet:['..................','.nnnnnnnnnnn......','.nwwwwwwwwwnS.....','.nwwwwwwwwwnSS....','.nwwwwwwwwwnSSS...','.nwwwwwwwwwnnnnn..','.nwwwwwwwwwwwwwn..','.nwwpwwwwwwwwwwn..','.nwlplllllllllwn..','.nwwpwwwwwwwwwwn..','.nwwpwwwwwwwwwwn..','.nwlplllllllllwn..','.nwwpwwwwwwwwwwn..','.nwwpwwwwwwwwwwn..','.nwlplllllllllwn..','.nwwpwwwwwwwwwwn..','.nwwpwwwwwwwwwwn..','.nwlplllllllllwn..','.nwwpwwwwwwwwwwn..','.nnnnnnnnnnnnnnn..','..................'],openCalendar:['.....n....n....n......','.....S....S....S......','.nnnnnnnnnnnnnnnnnnnn.','.nrrrnrrrrnrrrrnrrrrn.','.nrrrnrrrrnrrrrnrrrrn.','.nrrrrrrrrrrrrrrrrrrn.','.nrrrrrrrrrrrrrrrrrrn.','.nwwwwwwwwwwwwwwwwwwn.','.nwwwwwwwwwwwwwwwwwwn.','.nwwwwwwwSSwSSwSSwSSn.','.nwwwwwwwSSwSSwSSwSSn.','.nwwwwwwwwwwwwwwwwwwn.','.nwSSwSSwSSyySwSSwSSn.','.nwSSwSSwSSyySwSSwSSn.','.nwwwwwwwwwwwwwwwwwwn.','.nwSSwSSwSSwSSwwwwwwn.','.nwSSwSSwSSwSSwwwwwwn.','.nwwwwwwwwwwwwwwwwwwn.','.nnnnnnnnnnnnnnnnnnnn.','......................']};
export const spriteRows=(name)=>drawings[name]||objects[name]||art[name]||objects.heart;
export function drawSprite(context,name,x,y,width) {
  const rows=spriteRows(name),size=width/rows[0].length;
  rows.forEach((row,j)=>[...row].forEach((letter,i)=>{if(ink[letter]){context.fillStyle=ink[letter];context.fillRect(x+i*size,y+j*size,size+.6,size+.6);}}));
}
export const spriteRatio=(name)=>spriteRows(name).length/spriteRows(name)[0].length;
export function Pixel({name,size=40,className='',title}) {
  const rows=spriteRows(name),width=rows[0].length;
  return <svg className={'pixel '+className} width={size} height={Number(size)?size*rows.length/width:undefined} viewBox={`0 0 ${width} ${rows.length}`} shapeRendering="crispEdges" role={title?'img':undefined} aria-label={title} aria-hidden={title?undefined:true}>
    {rows.flatMap((row,y)=>[...row].map((letter,x)=>ink[letter]?<rect key={x+'-'+y} x={x} y={y} width="1.03" height="1.03" fill={ink[letter]}/>:null))}
  </svg>;
}

export const moods={idle:'Keeping you company',sleeping:'Sleeping',reading:'Reading',studying:'Studying with you',typing:'Typing',tea:'Having tea',watering:'Watering the plants',celebrating:'Celebrating',window:'Looking out the window',thinking:'Thinking'};
const poseOf={idle:'sit',sleeping:'sleep',reading:'read',studying:'read',typing:'type',thinking:'think',celebrating:'cheer',tea:'tea',watering:'water',window:'window'};
// The companion. Each picture sheet holds nine things to do, with two frames for each.
// Something to wear, on the same 40 by 40 grid as the companion. Every companion has its head and neck in the same place.
export const outfits={none:'Nothing extra',scarf:'Knitted scarf',bow:'Bow tie',glasses:'Reading glasses',beret:'Beret',flower:'Flower',headphones:'Headphones'};
const outfitArt={
  scarf:[['#8f4434',11,22,19,1],['#b9604c',11,23,19,2],['#e7c98f',14,23,2,2],['#e7c98f',20,23,2,2],['#e7c98f',26,23,2,2],['#8f4434',12,25,17,1],['#b9604c',24,26,4,6],['#e7c98f',24,28,4,1],['#8f4434',24,32,1,1],['#8f4434',26,32,1,1]],
  bow:[['#26394a',15,22,4,1],['#26394a',22,22,4,1],['#3f5f7c',14,23,6,3],['#3f5f7c',21,23,6,3],['#26394a',15,26,4,1],['#26394a',22,26,4,1],['#f2dfb2',19,23,3,3]],
  glasses:[['#6b4530',11,11,8,1],['#6b4530',11,17,8,1],['#6b4530',10,12,1,5],['#6b4530',19,12,1,5],['#6b4530',22,11,8,1],['#6b4530',22,17,8,1],['#6b4530',21,12,1,5],['#6b4530',30,12,1,5],['#6b4530',20,13,1,1],['#ffffff66',12,12,2,1],['#ffffff66',23,12,2,1]],
  beret:[['#7c2f3a',20,1,2,2],['#a2434f',12,3,17,1],['#a2434f',10,4,21,3],['#bb5f68',13,4,8,1],['#7c2f3a',11,7,19,1]],
  flower:[['#d99aa2',27,3,2,2],['#d99aa2',27,7,2,2],['#d99aa2',25,5,2,2],['#d99aa2',29,5,2,2],['#f3d27c',27,5,2,2],['#6f8a5c',24,8,2,1],['#6f8a5c',30,8,2,1]],
  headphones:[['#33424d',12,3,17,2],['#33424d',10,5,2,6],['#33424d',29,5,2,6],['#a56151',8,10,4,7],['#a56151',29,10,4,7],['#7c4437',8,16,4,1],['#7c4437',29,16,4,1]],
};
function Outfit({wears,pose}) {
  const parts=outfitArt[wears];
  // Asleep, the head rests low and to the left. Seen from behind, a face and a bow can't be seen.
  if(!parts||pose==='sleep'&&wears!=='flower'||pose==='window'&&['glasses','bow'].includes(wears))return null;
  return <svg viewBox="0 0 40 40" shapeRendering="crispEdges" className="outfit" aria-hidden="true"><g transform={pose==='sleep'?'translate(-15 17)':undefined}>{parts.map(([fill,x,y,width,height],index)=><rect key={index} {...{fill,x,y,width,height}}/>)}</g></svg>;
}
export function Friend({kind='cat',mood='idle',size,wears}) {
  const pose=Math.max(0,poses.indexOf(poseOf[mood]||'sit'));
  return <span className={'friend mood-'+mood} aria-hidden="true" style={{width:size,height:size,backgroundImage:`url(/rooms/friend-${mascots[kind]?kind:'cat'}.png)`,backgroundPositionX:pose*100/(poses.length-1)+'%'}}><Outfit wears={wears} pose={poses[pose]}/></span>;
}
export const Mascot=({kind='cat',mood='idle',size=68,wears})=><span className="mascot" aria-hidden="true"><Friend kind={kind} mood={mood} wears={wears} size={size*1.35}/></span>;
export function PixelIcon({name,size=24}) {
  const {drawn,flat,many,flatMany}=placeIn(name);
  return <span className="pixel-icon" data-icon={name} aria-hidden="true" style={{width:size,height:size,'--many':many*100+'%','--drawn':drawn*100/(many-1)+'%','--flat':flat*100/(flatMany-1)+'%'}}/>;
}
export const defaultRoom=[{id:'window',sprite:'window',x:14,y:12},{id:'poster',sprite:'poster',x:72,y:10},{id:'fern',sprite:'fern',x:86,y:52},{id:'rug',sprite:'rug',x:40,y:84}];
const widths={desk:74,bookshelf:58,armchair:60,bed:80,rug:92,window:54,lamp:36,poster:42,posterMoon:42,clock:28};
export const spriteWidth=(sprite)=>widths[sprite]||34;
// Someone who never decorated gets the painted room. A room arranged piece by piece stays exactly as it was left.
export const isPainted=room=>!room||room.wall==='painted'||room.wall==='cream'&&(room.floor||'wood')==='wood'&&!room.items?.length;
export function Room({profile,mood='idle',height=118,children,size=62}) {
  const room=profile?.room||{},painted=isPainted(profile?.room);
  const items=room.items?.length||painted?room.items||[]:defaultRoom;
  return <span className={'pixel-room'+(painted?' painted':'')} data-wall={room.wall||'cream'} data-floor={room.floor||'wood'} style={{height}}>
    {items.map(item=><span key={item.id} className={'room-item'+(['fern','flower','tulip'].includes(item.sprite)?' sways':'')} style={{left:item.x+'%',top:item.y+'%',zIndex:item.sprite==='rug'?0:1}}><Pixel name={item.sprite} size={spriteWidth(item.sprite)}/></span>)}
    <Mascot kind={profile?.mascotKind} wears={profile?.mascotWears} mood={mood} size={size}/>{children}
  </span>;
}
