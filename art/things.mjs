// The furniture and belongings that rooms share. Each takes the canvas first and its top-left corner next.
import { Art,countryside,ramp,seeded } from './kit.mjs';
const {wood,dark,pale,cream,blue,navy,sage,leaf,brick,butter,pink,stone,plum,black}=ramp;
export const spines=[navy,brick,sage,butter,blue,plum,dark,leaf,pink,cream,wood];

export function walls(c,{paper=blue,at=4,floor=196,pattern='stripe',panel=0,trim=cream,boards=wood}={}){
  // Someone may have chosen another color. Everything else in the room is drawn exactly as before.
  paper=c.paper||paper;const {w,h}=c;c.rect(0,0,w,floor,paper[at]);const soft=paper[at-1],light=paper[Math.min(5,at+1)];
  if(pattern==='stripe')for(let x=0;x<w;x+=16){c.rect(x,0,7,floor,light,.4);c.rect(x+11,0,1,floor,soft,.45);}
  if(pattern==='sprig')for(let y=6,j=0;y<floor;y+=17,j++)for(let x=j%2?14:4;x<w;x+=21){c.set(x,y,soft);c.set(x+1,y-1,soft);c.set(x-1,y-1,soft);c.set(x,y-2,light);c.set(x,y+1,soft);c.set(x+1,y+2,soft);}
  if(pattern==='check')for(let y=0;y<floor;y+=12)for(let x=0;x<w;x+=12){c.rect(x,y,6,6,light,.3);c.rect(x+6,y+6,6,6,soft,.22);}
  if(pattern==='star')for(let y=8,j=0;y<floor;y+=22,j++)for(let x=j%2?18:6;x<w;x+=26){c.set(x,y,light);c.set(x-1,y,light);c.set(x+1,y,light);c.set(x,y-1,light);c.set(x,y+1,light);}
  if(pattern==='brick')for(let y=0,j=0;y<floor;y+=7,j++)for(let x=j%2?-8:0;x<w;x+=16){c.rect(x,y,15,6,c.random()<.2?light:paper[at],.9);c.rect(x,y+6,16,1,soft);c.rect(x+15,y,1,7,soft);}
  if(panel){const y=floor-panel;c.rect(0,y,w,panel,trim[3]);c.rect(0,y,w,2,trim[5]);c.rect(0,y+2,w,1,trim[1]);for(let x=6;x<w;x+=42){c.rect(x,y+8,34,panel-20,trim[4]);c.rect(x,y+8,34,1,trim[1]);c.rect(x,y+8,1,panel-20,trim[1]);c.rect(x,y+panel-13,34,1,trim[5]);c.rect(x+33,y+8,1,panel-20,trim[5]);}}
  c.rect(0,floor-8,w,8,trim[4]);c.rect(0,floor-8,w,1,trim[5]);c.rect(0,floor-6,w,1,trim[2]);c.rect(0,floor-1,w,1,trim[0]);
  planks(c,floor,boards);
}
export function planks(c,floor,shades=wood){
  const {w,h}=c,rows=[];for(let y=floor,size=5;y<h;y+=size,size=Math.round(size*1.28))rows.push([y,Math.min(size,h-y)]);
  rows.forEach(([y,size],row)=>{const long=54+row*22;for(let x=-c.random.int(0,long);x<w;x+=long){const tone=c.random()<.25?2:c.random()<.3?4:3;c.rect(x,y,long,size,shades[tone]);for(let i=0;i<size/1.6;i++){const gx=x+c.random.int(2,long-4);c.rect(gx,y+c.random.int(1,Math.max(1,size-2)),c.random.int(6,28),1,shades[tone-1],.4);}c.rect(x,y,1,size,shades[1]);c.rect(x+1,y,1,size,shades[4],.5);}c.rect(0,y,w,1,shades[1],.75);c.rect(0,y+1,w,1,shades[5],.22);});
  for(let y=floor;y<floor+6;y++)c.rect(0,y,w,1,'#241a2a',.3-(y-floor)*.05);
}
export function rug(c,cx,y,w,h,shades=brick,second=cream){
  const slant=(j)=>w/2+(j/h)*w*.09;for(let j=0;j<h;j++){const half=Math.round(slant(j));for(let x=-half;x<=half;x++){const edge=Math.min(half-Math.abs(x),(j)*2.2,(h-1-j)*2.2);let color=shades[3];if(edge<3)color=shades[1];else if(edge<6)color=second[4];else if(edge<8)color=shades[2];else if(((x+half)>>3)+(j>>2)&1&&Math.abs(((x+half)&7)-3.5)+Math.abs((j&3)-1.5)<3)color=shades[4];else if(((x*3+j*7)%29+29)%29===0)color=second[3];c.set(cx+x,y+j,color);}if(j%2)for(const side of [-1,1])c.rect(side<0?cx-half-3:cx+half+1,y+j,3,1,second[3]);}
}
// Curtains open to either side of a window that looks out on the homepage countryside.
export function window(c,x,y,w,h,{sky='day',from=[230,6],curtain=cream,frame=cream,panes=[2,2],sill=true}={}){
  c.outside={box:[x,y,w,h],sky};sky=c.sky||sky; // A room can be drawn again with another sky, or with its curtains moving.
  const stars=seeded(x*31+w);
  c.rect(x-5,y-5,w+10,h+10,frame[1]);c.panel(x-5,y-5,w+10,h+10,frame,{at:4,grain:''});
  const scene=countryside().crop(from[0],from[1],w,h);
  if(sky==='night'||sky==='dusk')for(let j=0;j<h;j++)for(let i=0;i<w;i++){const at=(j*w+i)*4,d=scene.data,day=(d[at]*.3+d[at+1]*.55+d[at+2]*.15)/255;const night=sky==='night'?[22+day*62,34+day*72,66+day*86]:[150+day*105,104+day*96,104+day*62];for(let k=0;k<3;k++)d[at+k]=night[k];}
  c.paste(scene,x,y);
  if(sky==='night'){for(let i=0;i<w*h/160;i++)c.set(x+stars.int(1,w-2),y+stars.int(1,h/2|0),stars()<.4?'#fdf3d4':'#a9bbdd');c.oval(x+w-13,y+11,5,5,'#fdf3d4');c.oval(x+w-11,y+9,4,4,'#3a4d74');}
  for(let i=1;i<panes[0];i++){const at=x+Math.round(w*i/panes[0]);c.rect(at-1,y,3,h,frame[4]);c.rect(at+1,y,1,h,frame[2]);}
  for(let i=1;i<panes[1];i++){const at=y+Math.round(h*i/panes[1]);c.rect(x,at-1,w,3,frame[4]);c.rect(x,at+1,w,1,frame[2]);}
  c.rect(x,y,w,1,frame[0]);c.rect(x,y,1,h,frame[0]);for(let i=0;i<w;i++)for(let j=0;j<h;j++)if((i+j)%(w>>1)<3&&(i+j)%(w>>1)>0)c.set(x+i,y+j,'#ffffff',.16);
  if(sill){c.panel(x-9,y+h+4,w+18,5,frame,{at:4,grain:''});c.rect(x-7,y+h+9,w+14,2,'#241a2a',.18);}
  if(curtain){const wide=Math.max(12,w*.24|0);c.rect(x-wide-6,y-12,w+wide*2+12,2,dark[2]);c.oval(x-wide-7,y-11,2,2,butter[2]);c.oval(x+w+wide+6,y-11,2,2,butter[2]);for(const side of [0,1])for(let j=0;j<h+20;j++){const pinch=j>h*.62?Math.min(5,(j-h*.62)*.6)-Math.max(0,(j-h*.78)*.5):0,width=Math.max(5,Math.round(wide-Math.max(0,pinch)));for(let i=0;i<width;i++){const fold=(i*7/width+(c.sway?j/(h+20)*1.6:0)|0)%3,color=curtain[[4,3,2][fold]+(j<3?-1:0)],px=side?x+w+wide+3-i:x-wide-4+i;c.set(px,y-10+j,color);}if(j===Math.round(h*.7))c.rect(side?x+w+wide+4-width:x-wide-4,y-10+j,width,2,butter[2]);}}
}
export function frame(c,x,y,w,h,draw,shades=dark){c.rect(x+2,y+h,w,2,'#241a2a',.22);c.rect(x+w,y+2,2,h-1,'#241a2a',.18);c.panel(x,y,w,h,shades,{at:3,grain:''});c.rect(x+2,y+2,w-4,h-4,cream[5]);c.rect(x+2,y+2,w-4,1,cream[1]);const inner=new Art(w-8,h-8,x*7+y);draw?.(inner);c.paste(inner,x+4,y+4);}
export const pictures={
  hills:a=>a.paste(countryside().crop(250,10,a.w,a.h),0,0),village:a=>a.paste(countryside().crop(180,48,a.w,a.h),0,0),flowers:a=>a.paste(countryside().crop(300,95,Math.min(a.w,90),Math.min(a.h,36)),0,0),
  moon:a=>{a.rect(0,0,a.w,a.h,navy[2]);a.oval(a.w*.62|0,a.h*.36|0,a.w*.2|0,a.w*.2|0,butter[4]);a.oval((a.w*.62|0)+3,(a.h*.36|0)-2,a.w*.16|0,a.w*.16|0,navy[2]);for(let i=0;i<a.w*a.h/40;i++)a.set(a.random.int(0,a.w-1),a.random.int(0,a.h-1),blue[4]);a.poly([[0,a.h],[0,a.h*.8],[a.w*.4,a.h*.66],[a.w,a.h*.84],[a.w,a.h]],sage[0]);},
  abstract:a=>{a.rect(0,0,a.w,a.h,cream[3]);a.oval(a.w*.4|0,a.h*.4|0,a.w*.28|0,a.w*.28|0,brick[3]);a.rect(a.w*.5|0,a.h*.35|0,a.w*.36|0,a.h*.5|0,blue[2]);a.line(0,a.h*.8|0,a.w,a.h*.62|0,navy[2],1);},
  portrait:a=>{a.rect(0,0,a.w,a.h,dark[2]);a.poly([[a.w*.1,a.h],[a.w*.3,a.h*.62],[a.w*.7,a.h*.62],[a.w*.92,a.h]],navy[3]);a.ball(a.w/2|0,a.h*.4|0,a.w*.2|0,a.h*.22|0,['#8d5a47','#b37c60','#d6a181','#ecc4a3']);a.poly([[a.w*.26,a.h*.42],[a.w*.3,a.h*.14],[a.w*.7,a.h*.12],[a.w*.76,a.h*.44],[a.w*.64,a.h*.26],[a.w*.36,a.h*.28]],dark[0]);a.poly([[a.w*.42,a.h*.62],[a.w*.58,a.h*.62],[a.w*.5,a.h*.78]],cream[4]);},
  botanical:a=>{a.rect(0,0,a.w,a.h,cream[4]);const x=a.w/2|0;a.line(x,a.h-3,x,4,leaf[2]);for(let y=6;y<a.h-6;y+=5)for(const s of [-1,1])a.line(x,y+3,x+s*(3+(y*.18|0)),y,leaf[3],2);},
  notes:a=>{a.rect(0,0,a.w,a.h,cream[4]);for(let y=3;y<a.h;y+=3)a.rect(2,y,a.random.int(a.w*.5|0,a.w-4),1,navy[4],.5);},
  vinyl:a=>{a.rect(0,0,a.w,a.h,butter[3]);const r=Math.min(a.w,a.h)*.38|0;a.oval(a.w/2|0,a.h/2|0,r,r,black[1]);a.ring(a.w/2|0,a.h/2|0,r-3,r-3,black[3]);a.oval(a.w/2|0,a.h/2|0,r*.35|0,r*.35|0,brick[3]);a.set(a.w/2|0,a.h/2|0,cream[5]);},
  film:a=>{a.rect(0,0,a.w,a.h,brick[2]);a.rect(0,a.h*.7|0,a.w,a.h,navy[1]);a.oval(a.w*.5|0,a.h*.45|0,a.w*.3|0,a.w*.3|0,butter[3]);a.poly([[a.w*.35,a.h*.72],[a.w*.42,a.h*.4],[a.w*.55,a.h*.38],[a.w*.62,a.h*.72]],navy[1]);a.oval(a.w*.48|0,a.h*.33|0,3,3,navy[1]);a.rect(4,a.h-7,a.w-8,2,cream[4]);},
};
export function plant(c,x,y,kind='leafy',size=1,pot=brick){ // x is the middle, y the foot of the pot.
  const w=Math.round(12*size),h=Math.round(11*size),r=c.random;c.shadow(x,y,w*.8|0,2);
  const stem=(tx,ty,color=leaf[1])=>c.curve(x,y-h,x+(tx-x)*.2,ty+4,tx,ty,color);
  const blade=(px,py,dx,dy,long,wide,shades=leaf)=>{for(let i=0;i<long;i++){const t=i/long,half=Math.round(Math.sin(Math.PI*(t*.86+.1))*wide),cx=px+dx*i,cy=py+dy*i+t*t*long*.18;for(let k=-half;k<=half;k++){const ox=-dy*k,oy=dx*k;c.set(cx+ox,cy+oy,shades[k===0?1:(ox*-.5-oy*.8)>0?4-(t>.75?1:0):2+(i%3===0?1:0)]);}}};
  if(kind==='leafy')for(let i=0;i<9;i++){const a=-Math.PI*(.08+.84*i/8),long=(15+r.int(0,6))*size;const tx=x+Math.cos(a)*long*.62,ty=y-h-6*size+Math.sin(a)*long*.8;stem(tx|0,ty|0);blade(tx,ty,Math.cos(a)*.8,Math.sin(a)*.8,9*size,2.6*size);}
  if(kind==='palm')for(let i=0;i<8;i++){const a=-Math.PI*(.05+.9*i/7);for(let k=0;k<22*size;k++){const px=x+Math.cos(a)*k,py=y-h-8*size+Math.sin(a)*k*1.15+k*k*.022/size;c.set(px,py,leaf[2]);if(k>4&&k%2===0)for(const s of [-1,1])for(let m=1;m<5*size*(1-k/(26*size))+1;m++)c.set(px+Math.sin(a)*s*m*.6+Math.cos(a)*m*.5,py+Math.abs(Math.cos(a))*s*m*.9+m*.4,leaf[s<0?4:3]);}}
  if(kind==='snake')for(let i=-3;i<=3;i++){const tall=(24-Math.abs(i)*4+r.int(-2,2))*size;for(let k=0;k<tall;k++){const half=Math.max(0,Math.round(2*size*(1-(k/tall)**3)));for(let m=-half;m<=half;m++)c.set(x+i*2.4*size+m+i*k*.05,y-h-k,Math.abs(m)===half?butter[3]:leaf[(k%5<2?1:2)+(m<0?1:0)]);}}
  if(kind==='trail'){for(let i=0;i<8;i++){let px=x-w/2+i*w/7,py=y-h;for(let k=0;k<(10+r.int(4,18))*size;k++){px+=(r()-.5)*1.1+(i-3.5)*.05;py+=k<4?-.4:1;c.set(px,py,leaf[1]);if(k%3===0)c.oval(px|0,py|0,1.5,1,leaf[2+r.int(0,2)]);}}}
  if(kind==='flowers'){for(let i=0;i<7;i++){const tx=x+(i-3)*3.4*size,ty=y-h-(12+r.int(0,8))*size;stem(tx|0,ty|0);const shades=[pink,butter,blue][i%3];c.oval(tx|0,ty|0,2.4,2,shades[4]);c.oval((tx|0),(ty|0)+1,2,1,shades[2]);c.set(tx,ty,butter[2]);}for(let i=0;i<8;i++)blade(x+(i-4)*2,y-h,(i-4)*.13,-.9,7*size,1.5);}
  if(kind==='cactus'){c.drum(x-4*size,y-h-16*size,8*size|0,17*size|0,leaf);for(let i=0;i<10;i++)c.set(x+r.int(-3,3),y-h-r.int(1,15),cream[4]);c.drum(x+4*size,y-h-11*size,4,8*size|0,leaf);c.oval(x,y-h-17*size|0,2,1,pink[3]);}
  if(kind==='trail')c.shadow(x,y-h+1,w*.5|0,1,.1);
  for(let j=0;j<h;j++){const half=w/2-(j/h)*w*.16;for(let i=-Math.round(half);i<=half;i++)c.set(x+i,y-h+j,c.tone(pot,.72-(i/half+1)*.24-(j/h)*.1,x+i,y-h+j,.3));}c.rect(x-w/2-1|0,y-h-1,w+3,3,pot[4]);c.rect(x-w/2-1|0,y-h+2,w+3,1,pot[1]);
}
export function lamp(c,x,y,{tall=26,shade=butter,floor=false}={}){c.shadow(x,y,7,2);const top=y-tall;if(floor){c.oval(x,y-1,8,2,dark[1]);c.oval(x,y-2,7,2,dark[3]);c.rect(x-1,top+12,2,tall-14,dark[2]);c.rect(x-1,top+12,1,tall-14,dark[4]);}else{c.ball(x,y-7,6,6,blue);c.rect(x-4,y-1,9,2,dark[2]);c.rect(x-1,top+12,2,tall-24>0?tall-24:4,butter[1]);}for(let j=0;j<15;j++){const half=6+j*.5;for(let i=-Math.round(half);i<=half;i++)c.set(x+i,top+j,c.tone(shade,.98-Math.abs(i/half)*.42-(j/15)*.12,x+i,top+j,.5));}c.rect(x-13,top+15,27,1,shade[1]);}
export function glowLamp(c,x,y,tall=26,size=58){c.glow(x,y-tall+12,size,size*.8|0);}
export function books(c,x,y,w,h,{lean=true,seed=3,palette=spines}={}){ // y is the shelf the books stand on.
  const r=c.random;let at=x;while(at<x+w-3){const thick=Math.min(r.int(3,7),x+w-at),tall=Math.round(h*(.68+r()*.3)),shades=r.pick(palette);if(lean&&r()<.06&&at+tall*.35<x+w){at+=2;for(let j=0;j<tall;j++)for(let i=0;i<thick;i++)c.set(at+i+(tall-j)*.18,y-tall+j,shades[i===0?4:i===thick-1?1:3]);at+=thick+5;continue;}if(r()<.07){at+=r.int(3,8);continue;}
    c.rect(at,y-tall,thick,tall,shades[3]);c.rect(at,y-tall,1,tall,shades[4]);c.rect(at+thick-1,y-tall,1,tall,shades[1]);c.rect(at,y-tall,thick,1,shades[4]);if(thick>3){const band=r.int(0,2);if(band<2){c.rect(at+1,y-tall+3,thick-2,1,band?butter[3]:shades[5]);c.rect(at+1,y-4,thick-2,1,band?butter[3]:shades[5]);}if(band===2)c.rect(at+1,y-tall+5,thick-2,Math.max(3,tall*.3|0),cream[4]);}at+=thick;}
}
export function stack(c,x,y,count=4,w=20){const r=c.random;for(let i=0;i<count;i++){const shades=r.pick(spines),size=w-r.int(0,5),h=r.int(3,4),dx=r.int(-2,2);y-=h;c.rect(x+dx,y,size,h,shades[3]);c.rect(x+dx,y,size,1,shades[4]);c.rect(x+dx,y+h-1,size,1,shades[1]);c.rect(x+dx+size-3,y+1,3,h-2,cream[4]);c.rect(x+dx+3,y+1,2,h-2,shades[5]);}return y;}
// A case with open shelves. Returns the inside of each shelf, so real records can stand there.
export function shelves(c,x,y,w,h,rows,{shades=wood,back=dark,side=5,foot=5,top=true}={}){
  c.shadow(x+w/2|0,y+h,w/2+5|0,4);c.panel(x,y,w,h,shades,{at:2,grain:'v'});const inside=[],gap=(h-foot-side)/rows;
  for(let i=0;i<rows;i++){const sy=Math.round(y+side+i*gap),sh=Math.round(gap)-4;c.rect(x+side,sy,w-side*2,sh,back[1]);c.rect(x+side,sy,w-side*2,3,back[0]);c.rect(x+side,sy,2,sh,back[0]);for(let k=x+side+14;k<x+w-side;k+=17)c.rect(k,sy+3,1,sh-3,back[0],.5);c.panel(x+side-1,sy+sh,w-side*2+2,4,shades,{at:4,grain:'h'});c.rect(x+side,sy+sh+3,w-side*2,2,'#1d1830',.32);inside.push([x+side+2,sy+2,w-side*2-4,sh-2]);}
  if(top){c.panel(x-3,y-3,w+6,6,shades,{at:4});}c.panel(x-1,y+h-foot,w+2,foot,shades,{at:2});return inside;
}
export function cabinet(c,x,y,w,h,{shades=wood,doors=2,drawers=0,legs=4}={}){
  c.shadow(x+w/2|0,y+h,w/2+4|0,3);if(legs){c.rect(x+4,y+h-legs,4,legs,shades[1]);c.rect(x+w-8,y+h-legs,4,legs,shades[1]);}const body=h-legs;c.panel(x,y+4,w,body-4,shades,{at:3});c.panel(x-2,y,w+4,6,shades,{at:4});
  const cells=drawers||doors,wide=Math.floor((w-6)/(drawers?1:doors));for(let i=0;i<cells;i++){const bx=drawers?x+4:x+3+i*wide,by=drawers?y+8+i*Math.floor((body-12)/drawers):y+9,bw=drawers?w-8:wide-2,bh=drawers?Math.floor((body-12)/drawers)-2:body-16;c.panel(bx,by,bw,bh,shades,{at:3,grain:''});c.rect(bx+2,by+2,bw-4,1,shades[1],.5);if(drawers){c.rect(bx+bw/2-4|0,by+bh/2|0,9,2,butter[2]);c.rect(bx+bw/2-4|0,(by+bh/2|0)+2,9,1,shades[1]);}else c.oval(i%2?bx+4:bx+bw-5,by+bh/2|0,1,1,butter[3]);}
}
export function desk(c,x,y,w,h,{shades=wood,drawers=true}={}){c.shadow(x+w/2|0,y+h,w/2+3|0,4);c.rect(x+6,y+8,w-12,h*.34|0,shades[1]);c.panel(x+5,y+6,7,h-6,shades,{at:2,grain:'v'});c.panel(x+w-12,y+6,7,h-6,shades,{at:2,grain:'v'});if(drawers){c.panel(x+w-54,y+7,44,h*.62|0,shades,{at:3});for(let i=0;i<3;i++){const dy=y+10+i*Math.floor((h*.62-6)/3);c.panel(x+w-51,dy,38,Math.floor((h*.62-6)/3)-2,shades,{at:3,grain:''});c.rect(x+w-36,dy+4,8,2,butter[2]);}}c.panel(x,y,w,8,shades,{at:4});c.rect(x+1,y+1,w-2,2,shades[5],.6);}
export function sofa(c,x,y,w,shades=blue,{pillows=[butter,brick],throwRug=cream}={}){const h=46;c.shadow(x+w/2|0,y,w/2+6|0,4);c.rect(x+8,y-4,5,4,dark[1]);c.rect(x+w-13,y-4,5,4,dark[1]);c.soft(x+8,y-h,w-16,34,8,shades,.02);const seats=w>120?3:2,wide=Math.floor((w-28)/seats);for(let i=0;i<seats;i++)c.soft(x+14+i*wide,y-h+4,wide-1,24,5,shades,.1);c.soft(x+10,y-12,w-20,10,3,shades,-.12);for(let i=0;i<seats;i++)c.soft(x+14+i*wide,y-24,wide-1,14,5,shades,.18);c.soft(x,y-32,16,29,7,shades,.1);c.soft(x+w-16,y-32,16,29,7,shades,-.02);
  pillows.forEach((p,i)=>{const px=i?x+w-40:x+18;c.soft(px,y-39,20,18,5,p,.12);c.line(px+4,y-35,px+15,y-26,p[1],1,.35);});if(throwRug){for(let j=0;j<32;j++)for(let i=0;i<22;i++)c.set(x+w*.45+i-(j>16?1:0),y-h+2+j,throwRug[(j>>2)%2?4:3]);for(let i=0;i<22;i+=2)c.rect(x+w*.45+i-1,y-h+34,1,3,throwRug[4]);for(let j=0;j<32;j+=8)c.rect(x+w*.45,y-h+3+j,22,1,brick[3]);}}
export function armchair(c,x,y,shades=brick){c.shadow(x+28,y,32,4);c.rect(x+7,y-5,4,5,dark[1]);c.rect(x+45,y-5,4,5,dark[1]);c.soft(x+7,y-58,42,46,12,shades,.03);for(let j=0;j<3;j++)for(let i=0;i<3;i++)c.set(x+18+i*10+(j%2)*3,y-50+j*8,shades[1]);c.soft(x+10,y-27,36,14,5,shades,.2);c.soft(x+8,y-15,40,11,3,shades,-.08);c.soft(x,y-34,13,31,6,shades,.12);c.soft(x+43,y-34,13,31,6,shades);}
export function chair(c,x,y,shades=wood,seat=sage){c.shadow(x+13,y,15,3);c.panel(x+1,y-48,4,48,shades,{at:3,grain:''});c.panel(x+21,y-48,4,48,shades,{at:2,grain:''});c.panel(x+2,y-48,22,6,shades,{at:4,grain:''});c.panel(x+4,y-38,18,4,shades,{at:3,grain:''});c.soft(x-1,y-25,28,8,3,seat,.12);c.rect(x+1,y-17,4,17,shades[2]);c.rect(x+21,y-17,4,17,shades[2]);c.rect(x+3,y-9,20,2,shades[1]);}
export function bed(c,x,y,w,{quilt=blue,head=wood}={}){c.shadow(x+w/2|0,y+1,w/2+4|0,4);c.panel(x,y-58,8,58,head,{at:3,grain:'v'});c.panel(x+w-7,y-34,7,34,head,{at:3,grain:'v'});c.panel(x+5,y-14,w-10,9,head,{at:3});c.soft(x+7,y-31,w-13,19,4,cream,.1);c.soft(x+10,y-43,34,16,6,cream,.2);c.soft(x+17,y-39,30,13,5,pink,.22);for(let j=0;j<25;j++)for(let i=0;i<w-56;i++){const px=x+49+i,py=y-34+j;const patch=((i/11|0)+(j/9|0))%3;c.set(px,py,quilt[[3,4,2][patch]]);if(i%11===0||j%9===0)c.set(px,py,quilt[5],.5);if(j>21&&(i/3|0)%2)c.set(px,py,quilt[2]);}c.rect(x+49,y-35,w-56,2,quilt[5]);c.rect(x+46,y-35,5,25,cream[5]);c.rect(x+50,y-35,1,25,cream[2]);}
export function computer(c,x,y,{screen}={}){ // Beige, honest and slightly yellowed.
  c.shadow(x+27,y,33,3);c.panel(x+4,y-9,46,9,cream,{at:3,grain:''});c.rect(x+30,y-6,15,1,cream[0]);c.rect(x+30,y-4,10,1,cream[1]);c.set(x+9,y-5,leaf[4]);c.rect(x+12,y-6,6,2,cream[1]);c.rect(x+18,y-12,18,3,cream[1]);c.soft(x,y-52,54,41,4,cream,.12);c.panel(x+5,y-47,44,31,cream,{at:2,grain:''});c.rect(x+7,y-45,40,27,navy[1]);
  const inner=new Art(38,25,5);if(screen)screen(inner);else{inner.rect(0,0,38,25,blue[3]);inner.rect(0,0,38,4,navy[3]);inner.rect(2,7,16,12,cream[5]);inner.rect(2,7,16,2,brick[3]);inner.rect(4,11,10,1,navy[4]);inner.rect(4,13,8,1,navy[4]);inner.rect(20,10,14,11,butter[4]);inner.rect(20,10,14,2,navy[3]);}c.paste(inner,x+8,y-44);for(let i=0;i<9;i++)c.set(x+9+i,y-43+(i>>1),'#ffffff',.5);c.rect(x+42,y-14,4,1,leaf[3]);
}
export function keyboard(c,x,y,w=34){c.panel(x,y,w,7,cream,{at:3,grain:''});for(let j=0;j<2;j++)for(let i=2;i<w-3;i+=3)c.rect(x+i,y+2+j*2,2,1,cream[1]);}
export function mug(c,x,y,shades=brick,steam=true){c.shadow(x+5,y,7,1);c.drum(x,y-10,10,10,shades);c.oval(x+5,y-10,4.6,1.4,shades[5]);c.oval(x+5,y-10,3.4,.8,dark[1]);c.ring(x+11,y-5,2.6,3,shades[2]);if(steam)for(let i=0;i<9;i++){c.set(x+3+Math.sin(i*.8)*1.4,y-13-i,'#ffffff',.5-i*.04);c.set(x+7+Math.sin(i*.8+2)*1.4,y-14-i,'#ffffff',.4-i*.04);}}
export function clock(c,cx,cy,r=11,shades=wood){c.oval(cx+1,cy+2,r,r,'#241a2a',.2);c.oval(cx,cy,r,r,shades[2]);c.ring(cx,cy,r,r,shades[0]);c.oval(cx,cy,r-2,r-2,cream[5]);for(let i=0;i<12;i++)c.set(cx+Math.round(Math.cos(i*Math.PI/6)*(r-4)),cy+Math.round(Math.sin(i*Math.PI/6)*(r-4)),navy[2]);}
export function pencils(c,x,y,shades=sage){for(let i=0;i<5;i++){const p=[butter,brick,blue,leaf,pink][i];c.line(x+2+i*1.6,y-9,x+i*2.6-1,y-20+(i%3)*2,p[3],1);c.set(x+i*2.6-1,y-21+(i%3)*2,cream[4]);}c.drum(x,y-11,11,11,shades);c.oval(x+5,y-11,5,1,shades[1]);}
export function polaroid(c,x,y,draw,size=17){c.rect(x+1,y+size+5,size+1,1,'#241a2a',.2);c.rect(x,y,size,size+5,cream[5]);c.rect(x+size-1,y,1,size+5,cream[2]);c.rect(x,y+size+4,size,1,cream[2]);const inner=new Art(size-4,size-4,x+y);draw(inner);c.paste(inner,x+2,y+2);}
export function garland(c,x0,y0,x1,y1,sag=12,lights=true){let last=null;for(let i=0;i<=60;i++){const t=i/60,x=x0+(x1-x0)*t,y=y0+(y1-y0)*t+Math.sin(Math.PI*t)*sag;if(last)c.line(last[0],last[1],x,y,dark[1]);if(lights&&i%5===2){c.rect(x|0,(y|0)+1,2,3,butter[4]);c.set(x|0,(y|0)+4,butter[2]);}last=[x,y];}}
export function glowGarland(c,x0,y0,x1,y1,sag=12){for(let i=2;i<=60;i+=5){const t=i/60;c.glow(x0+(x1-x0)*t|0,y0+(y1-y0)*t+Math.sin(Math.PI*t)*sag+2|0,9,9,'#ffe19a',.42,3);}}
export function basket(c,x,y,w=26,h=17,fill){fill?.(x+3,y-h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){if((i<2||i>w-3)&&(j<1||j>h-3))continue;c.set(x+i,y-h+j,pale[((i>>1)+(j>>1))%2?3:1+(i<w/2?1:0)]);}c.rect(x,y-h,w,2,pale[4]);}
export function globe(c,x,y){c.shadow(x,y,10,2);c.rect(x-7,y-2,14,2,dark[2]);c.rect(x-1,y-7,3,6,dark[3]);c.ball(x,y-19,11,11,blue);for(const [a,b,w,h] of [[-6,-24,6,5],[1,-26,6,4],[-2,-18,5,8],[4,-17,4,5],[-8,-15,3,4]])for(let j=0;j<h;j++)for(let i=0;i<w;i++)if((i+j)%7&&((x+a+i-x)**2+(y+b+j-(y-19))**2)<112)c.set(x+a+i,y+b+j,sage[2+(i<2?1:0)]);c.ring(x,y-19,13,13,butter[1]);}
export function boxFile(c,x,y,w,h,shades,label=true){c.panel(x,y-h,w,h,shades,{at:3,grain:''});c.panel(x-1,y-h-3,w+2,6,shades,{at:4,grain:''});if(label){c.rect(x+w/2-6|0,y-h*.55|0,12,5,cream[5]);c.rect(x+w/2-4|0,(y-h*.55|0)+2,8,1,navy[4]);}}
export function speaker(c,x,y,w=30,h=56){c.shadow(x+w/2|0,y,w/2+3|0,3);c.panel(x,y-h,w,h,wood,{at:2,grain:'v'});c.rect(x+3,y-h+3,w-6,h-8,black[1]);c.ring(x+w/2|0,y-h+15,7,7,black[4]);c.oval(x+w/2|0,y-h+15,5,5,black[2]);c.oval((x+w/2|0)-1,y-h+14,2,2,black[4]);c.oval(x+w/2|0,y-h+37,11,11,black[3]);c.ring(x+w/2|0,y-h+37,11,11,black[5]);c.oval(x+w/2|0,y-h+37,8,8,black[1]);c.oval(x+w/2|0,y-h+37,4,4,black[3]);c.oval((x+w/2|0)-1,y-h+36,1,1,black[5]);c.rect(x+5,y-4,8,2,butter[2]);}
export const candle=(c,x,y)=>{c.drum(x,y-9,7,9,cream);c.rect(x+3,y-12,1,3,dark[0]);c.oval(x+3,y-14,1.4,2,butter[4]);c.set(x+3,y-13,brick[4]);};
export function letterStack(c,x,y){for(let i=0;i<4;i++){c.rect(x+i%2,y-3-i*3,22,3,cream[4]);c.rect(x+i%2,y-1-i*3,22,1,cream[1]);}c.rect(x+10,y-13,3,13,brick[3]);c.oval(x+11,y-14,3,1,brick[4]);}
