// Transparent pieces that move, fill or open on top of the rooms.
import { more } from './icons.mjs';
import { Art,ramp } from './kit.mjs';
import * as t from './things.mjs';
const {wood,dark,pale,cream,blue,navy,sage,leaf,brick,butter,pink,stone,plum,black}=ramp;
const make=(w,h,draw,rim)=>{const c=new Art(w,h,w*31+h);draw(c);if(rim)c.rim(rim);return c;};
const glass=(c,x,y,alpha)=>c.set(x,y,'#e9f6fb',alpha);
const deck=c=>{c.panel(0,12,70,14,wood,{at:3});c.poly([[6,6],[64,6],[69,14],[1,14]],cream[3]);c.oval(30,11,24,5,black[3]);c.oval(30,10,24,5,black[4]);c.oval(58,7,4,2,stone[4]);c.line(58,7,62,13,stone[3],2);c.rect(8,19,5,2,leaf[4]);c.rect(16,19,5,2,brick[4]);c.rect(4,26,8,2,dark[0]);c.rect(58,26,8,2,dark[0]);};
export const sprites={
  // Seen from above, for the player that comes to the front.
  // A pocket cassette player lying on its back, tape inside. The screen is left dark for the real title.
  walkman:()=>make(190,112,c=>{
    c.rect(5,107,182,5,'#1d1830',.28);c.soft(0,8,190,100,7,blue,.06);c.rect(6,12,178,1,blue[5]);c.panel(8,16,174,8,stone,{at:3,grain:''});
    for(let i=0;i<4;i++){const x=16+i*20,shades=i===1?brick:stone;c.panel(x,2,17,9,shades,{at:4,grain:''});c.rect(x+1,9,15,1,shades[1]);}c.poly([[41,4],[41,9],[47,6]],cream[5]);c.rect(21,4,2,5,navy[1]);c.rect(25,4,2,5,navy[1]);c.poly([[61,4],[61,9],[65,6]],navy[1]);c.poly([[65,4],[65,9],[69,6]],navy[1]);c.rect(82,4,5,5,navy[1]);
    c.panel(108,3,34,7,stone,{at:2,grain:''});for(let i=0;i<8;i++)c.rect(111+i*4,5,2,3,stone[5]);c.oval(166,7,6,5,black[3]);c.oval(166,6,5,4,stone[4]);c.rect(165,2,2,4,brick[3]);
    c.panel(14,30,126,70,navy,{at:1,grain:''});c.rect(17,33,120,64,navy[0]);
    c.panel(22,36,110,58,cream,{at:4,grain:''});c.rect(24,38,106,7,brick[3]);c.rect(24,45,106,2,butter[3]);c.rect(28,39,34,1,cream[5]);c.rect(28,42,22,1,cream[5]);for(let i=0;i<3;i++)c.rect(28,50+i*4,98,1,cream[2]);
    c.panel(38,60,78,22,navy,{at:2,grain:''});c.rect(60,64,34,14,'#8a5a40');c.rect(60,64,34,1,'#a87350');c.oval(60,71,14,9,dark[1]);c.oval(94,71,9,8,dark[1]);
    for(const x of [54,99]){c.oval(x,71,7,7,stone[1]);c.oval(x,70,6,6,cream[5]);for(let a=0;a<6;a++)c.rect(Math.round(x+Math.cos(a*Math.PI/3)*4)-1,Math.round(70+Math.sin(a*Math.PI/3)*4)-1,2,2,navy[2]);c.oval(x,70,1,1,navy[1]);}
    c.poly([[34,94],[40,86],[114,86],[120,94]],cream[2]);for(const x of [46,62,92,108])c.oval(x,90,1,1,navy[1]);for(const [x,y] of [[25,39],[128,39],[25,90],[128,90]])c.set(x,y,stone[1]);
    c.beam([[30,33],[62,33],[34,97],[17,97],[17,62]],'#ffffff',.13);c.line(17,33,17,96,blue[4]);
    c.panel(148,30,34,30,stone,{at:3,grain:''});for(let j=0;j<5;j++)for(let i=0;i<6;i++)c.rect(151+i*5,34+j*5,2,2,stone[0]);
    c.panel(148,66,34,12,cream,{at:4,grain:''});c.rect(152,70,14,2,brick[3]);c.rect(152,73,20,1,navy[3]);c.oval(155,90,5,5,butter[1]);c.ball(155,89,4,4,butter);c.oval(172,90,4,4,leaf[0]);c.oval(172,90,2,2,leaf[2]);}),
  // Seen from above, lid open enough to show the disc.
  discman:()=>make(150,138,c=>{
    c.oval(76,74,72,63,(x,y)=>'#1d1830',.22);c.ball(74,68,72,64,stone,.12);c.oval(74,66,66,58,stone[4]);c.ring(74,66,66,58,stone[2]);c.oval(74,65,58,51,navy[1]);
    c.oval(74,64,54,47,(x,y)=>{const a=(Math.atan2(y/47,x/54)/Math.PI+1)*6,k=Math.floor(a+.02*x+12);return c.tone([['#c3cdd4','#e6ebee'],['#cfd9dd','#f0f3f3'],['#e3cfda','#f3e4ea'],['#c5dbe6','#e2eff4'],['#cfddc6','#eaf1e2'],['#f1e2b8','#fbf2d6']][k%6],.25+.5*Math.abs(Math.sin(a*1.6)),74+x,64+y,1);});
    for(const [rx,ry] of [[50,43],[38,33],[27,23]])c.ring(74,64,rx,ry,'#b4c0c9');c.oval(74,64,18,16,cream[5]);c.ring(74,64,18,16,stone[2]);c.oval(74,64,7,6,navy[1]);c.oval(74,63,4,4,stone[3]);c.set(73,62,'#ffffff');
    c.beam([[34,30],[54,19],[78,60],[70,66]],'#ffffff',.3);c.panel(50,116,48,14,stone,{at:2,grain:''});c.panel(53,118,20,9,leaf,{at:1,grain:''});c.rect(56,121,3,4,leaf[5]);c.rect(61,121,3,4,leaf[5]);c.rect(66,121,4,1,leaf[5]);
    for(let i=0;i<3;i++)c.ball(80+i*7,123,2,2,i?stone:brick,.1);c.rect(118,104,12,5,black[2]);c.rect(120,105,8,2,black[4]);}),
  turntable:()=>make(220,150,c=>{c.rect(4,142,212,6,'#1d1830',.3);c.panel(0,4,220,140,wood,{at:2});c.panel(6,10,208,128,cream,{at:3,grain:''});c.oval(86,74,62,62,cream[1]);c.oval(86,73,60,60,black[2]);for(let a=0;a<72;a++)c.set(86+Math.cos(a/72*Math.PI*2)*58,73+Math.sin(a/72*Math.PI*2)*58,a%2?stone[4]:black[4]);c.oval(86,73,55,55,black[3]);c.ring(86,73,48,48,black[2]);c.oval(86,73,2,2,stone[5]);c.panel(170,98,30,30,stone,{at:3,grain:''});c.rect(184,102,2,22,black[2]);c.panel(178,110,14,7,black,{at:3,grain:''});c.oval(180,30,17,17,cream[1]);c.ball(180,29,15,15,stone);c.oval(18,126,6,6,brick[1]);c.ball(18,125,5,5,brick);c.oval(32,127,3,3,leaf[3]);c.rect(12,14,20,3,cream[2]);c.rect(12,19,12,2,cream[2]);}),
  // The same player seen from across the room, empty and with a record on.
  deck:()=>make(70,28,c=>deck(c)),deckOn:()=>make(70,28,c=>{deck(c);c.oval(30,11,22,5,black[0]);c.oval(30,10,22,5,black[1]);c.ring(30,10,16,3,black[3]);c.oval(30,10,7,2,brick[4]);c.set(30,10,cream[5]);c.line(58,7,44,12,stone[4],2);c.rect(42,12,4,2,black[3]);}),
  tonearm:()=>make(48,112,c=>{c.oval(31,16,9,9,black[4]);c.ball(31,16,7,7,stone);c.panel(25,0,13,9,black,{at:3,grain:''});c.line(31,20,31,72,stone[1],4);c.line(31,20,31,72,stone[4],2);c.line(31,72,16,96,stone[1],4);c.line(31,72,16,96,stone[4],2);c.poly([[8,94],[19,97],[15,111],[4,107]],black[3]);c.poly([[9,95],[14,96],[10,108],[5,106]],black[4]);c.oval(31,16,3,3,stone[5]);}),
  disc:()=>make(110,110,c=>{c.oval(55,55,54,54,black[0]);c.oval(55,55,53,53,black[1]);for(const r of [50,46,43,39,36,32,28,25])c.ring(55,55,r,r,black[2]);for(let r=24;r<52;r+=1)for(const base of [-.95,2.2])for(let a=0;a<.5;a+=.012)if((r+(a*60|0))%3)c.set(55+Math.cos(base+a)*r,55+Math.sin(base+a)*r,black[a>.14&&a<.36?5:4],.62);c.oval(55,55,20,20,cream[4]);c.ring(55,55,19,19,brick[2]);c.oval(55,55,2,2,black[0]);}),
  dvd:()=>make(70,70,c=>{const tint=[blue[4],pink[4],butter[4],leaf[5],plum[5]];c.oval(35,35,34,34,(x,y)=>{const a=(Math.atan2(y,x)/Math.PI*5+10)%5|0;return c.tone([stone[3],stone[4],tint[a],'#ffffff'],.3+.6*Math.abs(Math.sin(Math.atan2(y,x)*2+.6)),x+35,y+35);});c.ring(35,35,34,34,stone[1]);c.ring(35,35,31,31,stone[3]);c.oval(35,35,11,11,stone[3]);c.oval(35,35,9,9,stone[5]);c.oval(35,35,4,4,stone[1]);c.oval(35,35,3,3,black[1]);}),
  player:()=>make(200,44,c=>{c.rect(6,40,188,3,'#1d1830',.35);c.panel(0,2,200,38,black,{at:3,grain:''});c.rect(4,5,192,1,black[5]);c.rect(28,16,100,5,black[0]);c.rect(28,15,100,1,black[4]);c.rect(138,12,38,13,black[0]);for(let i=0;i<4;i++){c.rect(142+i*8+(i>1?2:0),15,5,7,leaf[3]);c.rect(143+i*8+(i>1?2:0),17,3,3,black[0]);}c.oval(187,18,5,5,black[5]);c.oval(187,18,3,3,stone[2]);for(let i=0;i<5;i++)c.rect(138+i*8,30,5,3,black[5]);c.rect(10,17,8,4,brick[3]);c.rect(28,30,34,2,stone[1]);}),
  television:()=>make(300,214,c=>{c.rect(20,206,260,6,'#1d1830',.4);c.rect(48,196,24,12,dark[1]);c.rect(228,196,24,12,dark[1]);c.panel(0,0,300,200,dark,{at:2});c.panel(5,5,290,190,wood,{at:2});c.rect(12,12,228,176,black[0]);for(let j=0;j<168;j++)for(let i=0;i<220;i++)c.data[((16+j)*c.w+16+i)*4+3]=0;c.panel(246,12,44,176,dark,{at:1,grain:''});c.oval(268,34,14,14,butter[1]);c.oval(268,34,11,11,cream[3]);c.rect(267,24,3,10,dark[0]);for(let i=0;i<10;i++)c.set(268+Math.cos(i*.63)*13,34+Math.sin(i*.63)*13,cream[5]);c.oval(268,72,10,10,cream[2]);c.rect(267,64,2,8,dark[0]);for(let i=0;i<14;i++)c.rect(252,94+i*5,32,2,dark[3]);c.rect(254,174,8,8,brick[4]);c.rect(268,174,14,8,cream[3]);}),
  book:()=>make(300,196,c=>{c.rect(10,186,280,8,'#1d1830',.35);c.panel(2,6,146,182,brick,{at:2,grain:''});c.panel(152,6,146,182,brick,{at:2,grain:''});c.rect(144,4,12,186,brick[1]);for(let s=0;s<2;s++)for(let k=0;k<4;k++){const x=s?150:8-k+2;c.rect(s?150:7+k,10-0+k*0,s?142-k:143-k,172-k,k%2?cream[2]:cream[3]);}c.rect(11,9,139,169,cream[5]);c.rect(150,9,139,169,cream[5]);for(let i=0;i<20;i++){c.rect(149-i,9,1,169,cream[i<4?2:i<10?3:4],.9-i*.04);c.rect(150+i,9,1,169,cream[i<3?1:i<10?3:4],.9-i*.04);}for(let i=0;i<3;i++){c.rect(11,179+i*2,139,1,cream[2]);c.rect(150,179+i*2,139,1,cream[2]);}c.rect(277,2,9,46,butter[2]);c.rect(277,2,2,46,butter[3]);c.poly([[277,48],[286,48],[286,57],[281,52],[277,57]],butter[2]);}),
  diary:()=>make(110,140,c=>{c.rect(8,134,98,5,'#1d1830',.3);c.panel(10,8,94,126,cream,{at:3,grain:''});for(let i=0;i<4;i++)c.rect(100,14+i*2,3,114,cream[i%2?2:4]);c.panel(4,4,94,128,brick,{at:3,grain:''});c.rect(4,4,10,128,brick[1]);c.rect(16,12,76,112,brick[2]);c.rect(18,14,72,108,brick[3]);for(const [x,y] of [[20,16],[84,16],[20,116],[84,116]]){c.rect(x,y,4,4,butter[3]);}c.oval(54,58,20,20,butter[2]);c.oval(54,57,18,18,cream[4]);c.panel(88,62,16,18,butter,{at:2,grain:''});c.oval(95,70,2,2,dark[0]);c.rect(94,71,2,5,dark[0]);c.rect(36,96,36,2,butter[3]);}),
  // The jar is drawn in two halves, so real notes and coins can sit between them.
  jarBack:()=>make(90,120,c=>{c.oval(45,113,38,6,'#1d1830',.28);for(let y=22;y<113;y++){const half=y<34?24+(y-22)*1.15:y>104?38-(y-104)*.7:38;for(let x=-Math.round(half);x<=half;x++)c.set(45+x,y,blue[5],.34);}c.oval(45,22,23,4,blue[4],.5);}),
  jarFront:()=>make(90,120,c=>{for(let y=22;y<113;y++){const half=Math.round(y<34?24+(y-22)*1.15:y>104?38-(y-104)*.7:38);for(const s of [-1,1]){c.set(45+s*half,y,blue[1],.85);c.set(45+s*(half-1),y,blue[4],.7);c.set(45+s*(half-2),y,'#ffffff',.3);}if(y>36&&y<96)for(let i=0;i<5;i++)glass(c,45-half+6+i,y,.6-i*.1);if(y>44&&y<64)glass(c,45+half-7,y,.6);}c.oval(45,109,35,4,blue[2],.4);c.panel(17,4,56,15,wood,{at:4});c.rect(17,16,56,3,wood[1]);c.oval(45,4,28,3,wood[4]);c.oval(45,4,24,2,wood[5]);c.rect(20,20,50,3,blue[4],.8);for(let i=0;i<50;i++)c.set(20+i,24,butter[i%3?2:4]);c.poly([[42,24],[34,31],[38,34],[45,27]],butter[2]);c.poly([[46,24],[56,32],[51,35],[45,27]],butter[3]);}),
  note1:()=>make(18,14,c=>{c.poly([[1,3],[15,1],[17,11],[3,13]],cream[5]);c.line(4,5,13,4,blue[2]);c.line(4,8,11,7,blue[2]);},'#8a7a68'),note2:()=>make(16,16,c=>{c.poly([[2,1],[14,3],[12,15],[0,12]],pink[4]);c.line(4,5,10,6,pink[0]);c.line(4,9,9,10,pink[0]);},'#8a4f5b'),
  note3:()=>make(14,11,c=>{c.rect(1,1,12,9,butter[4]);c.line(1,1,6,5,butter[1]);c.line(12,1,7,5,butter[1]);c.set(6,6,brick[3]);c.set(7,6,brick[3]);},'#8d6434'),note4:()=>make(12,14,c=>{c.drum(1,3,10,8,blue);c.rect(1,5,10,1,brick[3]);c.oval(6,3,4,1,blue[5]);},'#3f5d78'),
  coin:()=>make(12,8,c=>{c.oval(6,4,5,2.6,butter[1]);c.oval(6,3,5,2.4,butter[3]);c.oval(6,3,3,1,butter[4]);}),
  piggyBack:()=>make(120,100,c=>{c.oval(60,93,44,5,'#1d1830',.25);c.oval(60,52,46,34,pink[4],.5);}),
  piggyFront:()=>make(120,100,c=>{const body=(x,y)=>(x/46)**2+(y/34)**2<=1;for(let y=-34;y<=34;y++)for(let x=-46;x<=46;x++)if(body(x,y)&&!body(x*1.09,y*1.12))c.set(60+x,52+y,pink[y>12?1:x<0&&y<0?4:2]);for(const x of [30,42,74,86])c.panel(x,80,11,13,pink,{at:2,grain:''});c.soft(99,40,17,24,6,pink,.1);c.rect(108,46,3,5,pink[0]);c.rect(108,54,3,5,pink[0]);c.poly([[74,24],[92,8],[94,30]],pink[2]);c.poly([[80,23],[89,14],[90,28]],pink[3]);c.oval(88,42,3,3,dark[0]);c.set(87,41,'#ffffff');c.rect(48,17,20,4,pink[0]);c.curve(14,44,4,30,12,30,pink[1],3);for(let i=0;i<16;i++)c.rect(24+i,34-(i*.7|0),3,3,'#ffffff',.5);}),
  caseBack:()=>make(120,100,c=>{c.oval(60,94,52,5,'#1d1830',.25);c.rect(8,28,104,62,wood[4],.5);}),
  caseFront:()=>make(120,100,c=>{c.panel(42,12,36,5,dark,{at:3,grain:''});c.rect(42,12,5,14,dark[2]);c.rect(73,12,5,14,dark[2]);for(let k=0;k<5;k++){c.rect(6+k,24+k,108-k*2,1,wood[[0,2,3,3,1][k]]);c.rect(6+k,92-k,108-k*2,1,wood[[0,1,2,2,1][k]]);c.rect(6+k,24+k,1,68-k*2,wood[[0,2,3,3,1][k]]);c.rect(113-k,24+k,1,68-k*2,wood[[0,1,2,2,1][k]]);}for(const x of [22,90]){c.rect(x,24,8,68,wood[2]);c.rect(x+1,24,2,68,wood[4]);c.rect(x+1,54,6,8,butter[3]);}for(const [x,y] of [[6,24],[104,24],[6,83],[104,83]])c.panel(x,y,10,10,butter,{at:2,grain:''});}),
  houseBack:()=>make(120,110,c=>{c.oval(60,104,50,5,'#1d1830',.25);c.rect(18,46,84,56,cream[4],.55);}),
  houseFront:()=>make(120,110,c=>{c.poly([[60,2],[116,46],[4,46]],brick[2]);for(let y=8;y<46;y+=6){const half=(y-2)*1.27;for(let x=-half;x<half;x+=8)c.rect(60+x,y,7,5,brick[((x/8|0)+(y/6|0))%3?3:4]);}c.rect(2,44,116,4,brick[1]);c.panel(82,8,13,24,brick,{at:2,grain:''});c.rect(48,24,24,5,dark[0]);for(let k=0;k<4;k++){c.rect(18+k,48,1,56,cream[k?3:0]);c.rect(101-k,48,1,56,cream[k?2:0]);c.rect(18,103-k,84,1,cream[k?2:0]);}c.panel(51,74,18,30,leaf,{at:2,grain:''});c.oval(65,90,1,1,butter[4]);for(const x of [27,77]){for(let k=0;k<2;k++){c.rect(x+k,60+k,16-k*2,1,wood[1]);c.rect(x+k,77-k,16-k*2,1,wood[1]);c.rect(x+k,60+k,1,18-k*2,wood[1]);c.rect(x+15-k,60+k,1,18-k*2,wood[1]);}c.rect(x+7,60,2,18,wood[2]);c.rect(x,68,16,2,wood[2]);}}),
  glassBack:()=>make(76,120,c=>{c.oval(38,113,28,5,'#1d1830',.25);for(let y=8;y<112;y++){const half=33-(y-8)*.085;for(let x=-Math.round(half);x<=half;x++)c.set(38+x,y,blue[5],.36);}c.oval(38,8,33,5,blue[4],.5);}),
  glassFront:()=>make(76,120,c=>{for(let y=8;y<112;y++){const half=Math.round(33-(y-8)*.085);for(const s of [-1,1]){c.set(38+s*half,y,blue[1],.85);c.set(38+s*(half-1),y,'#ffffff',.55);}if(y>16&&y<100)for(let i=0;i<4;i++)glass(c,38-half+6+i,y,.62-i*.12);if(y>24&&y<52)glass(c,38+half-6,y,.6);}c.rect(13,108,50,5,blue[4],.75);c.rect(13,112,50,1,blue[1]);c.ring(38,8,33,5,blue[2]);}),
  // The photobooth printer. The strip comes out of the slot between the two halves.
  printer:()=>make(170,150,c=>{c.oval(85,144,76,5,'#1d1830',.3);c.rect(20,134,14,10,black[3]);c.rect(136,134,14,10,black[3]);c.soft(6,34,158,104,10,blue,.1);c.soft(12,20,146,30,8,cream,.14);c.panel(20,10,130,14,cream,{at:4,grain:''});for(let i=0;i<13;i++)c.oval(27+i*10,17,2.4,2.4,[brick,butter,sage][i%3][4]);c.panel(18,58,56,42,cream,{at:4,grain:''});c.panel(22,62,48,30,navy,{at:1,grain:''});c.rect(25,65,42,1,navy[4]);c.oval(39,76,2,3,blue[5]);c.oval(53,76,2,3,blue[5]);c.curve(41,83,46,88,51,83,blue[5],1);c.set(34,81,pink[3]);c.set(35,81,pink[3]);c.set(57,81,pink[3]);c.set(58,81,pink[3]);
    c.oval(96,66,5,5,black[3]);c.ball(96,65,4,4,brick);c.oval(112,66,5,5,black[3]);c.ball(112,65,4,4,butter);c.oval(128,66,5,5,black[3]);c.ball(128,65,4,4,leaf);c.panel(88,78,62,10,cream,{at:3,grain:''});for(let i=0;i<8;i++)c.rect(92+i*7,81,4,4,cream[i%3?1:0]);c.rect(20,106,130,20,blue[1]);c.rect(20,106,130,2,blue[0]);c.rect(24,110,122,12,black[0]);c.rect(24,121,122,2,blue[4]);for(let i=0;i<3;i++){c.oval(146,38+i*5,1,1,cream[4]);}c.oval(22,42,3,3,pink[4]);c.set(21,41,'#ffffff');c.oval(148,130,4,3,butter[3]);},null),
  printerLip:()=>make(170,30,c=>{c.rect(20,0,130,4,blue[4]);c.rect(20,4,130,6,blue[3]);c.rect(20,9,130,2,blue[1]);c.rect(20,0,130,1,cream[5]);}),
  curtain:()=>make(150,190,c=>{for(let i=0;i<150;i++){const fold=[1,2,3,4,3,2][(i/5|0)%6];for(let j=0;j<190;j++)c.set(i,j,j<4?brick[1]:c.tone(brick,(fold+.5)/6-(j/190)*.08,i,j,.4));}for(let i=0;i<150;i+=5)c.rect(i,186,3,4,butter[2]);c.rect(0,181,150,3,butter[3]);c.rect(0,181,150,1,butter[4]);}),
};
// Animals and friends, 40 × 40, two frames for each thing they do.
export const poses=['sit','sleep','read','type','think','cheer','tea','water','window'];
export const friends={cat:black,owl:wood,fox:brick,ghost:cream,moth:plum,turtle:leaf,computer:pale,plant:sage};
function friend(kind,pose,step){
  const c=new Art(40,40,3),s=friends[kind],coat=kind==='cat'?['#0f1116','#1d1c26','#2f2c3a','#413c4c','#5a5366','#7a7386']:s,belly=kind==='ghost'?cream[5]:kind==='cat'?cream[4]:kind==='turtle'?butter[4]:cream[4];
  const bob=step&&!['sleep','window'].includes(pose)?1:0,back=pose==='window';
  if(pose==='sleep'){
    c.shadow(20,36,16,3,.25);c.ball(21,29,14,8+step*.6,coat);if(kind==='turtle'){c.ball(23,26,11,8,leaf);for(const [x,y] of [[18,24],[25,22],[29,27]])c.oval(x,y,2,2,leaf[1]);}c.ball(10,30,7,6,coat);if(['cat','fox'].includes(kind)){c.poly([[4,27],[5,20],[10,25]],coat[2]);c.poly([[10,25],[14,20],[15,27]],coat[2]);}if(kind==='fox')c.ball(31,32,6,3,cream);if(kind==='owl'){c.set(5,23,coat[3]);c.set(14,23,coat[3]);}if(kind==='plant')leaves(c,14,23);if(kind==='moth'){c.ball(26,26,10,6,plum);c.oval(28,26,3,2,butter[3]);}if(kind==='computer')c.rect(5,26,11,7,navy[1]);
    c.rect(6,31,3,1,kind==='computer'?blue[4]:kind==='cat'?cream[3]:dark[0]);c.rect(12,31,3,1,kind==='computer'?blue[4]:kind==='cat'?cream[3]:dark[0]);const zy=step?6:9;c.rect(18,zy+4,4,1,navy[3]);c.set(20,zy+5,navy[3]);c.set(19,zy+6,navy[3]);c.rect(18,zy+7,4,1,navy[3]);c.rect(25,zy-2,5,1,navy[3]);c.set(28,zy-1,navy[3]);c.set(27,zy,navy[3]);c.set(26,zy+1,navy[3]);c.rect(25,zy+2,5,1,navy[3]);return c;
  }
  const y=bob;c.shadow(20,37,13,2,.25);
  if(kind==='moth'){c.ball(8,20+y-(pose==='cheer'?3:0),8,10,plum);c.ball(32,20+y-(pose==='cheer'?3:0),8,10,plum);c.oval(8,20+y,3,3,butter[3]);c.oval(32,20+y,3,3,butter[3]);c.oval(8,20+y,1,1,plum[0]);c.oval(32,20+y,1,1,plum[0]);}
  if(kind==='cat'){c.curve(28,34,38,32,35,22+step*2,coat[2],3);}if(kind==='fox'){c.ball(32,29+step,6,7,coat);c.ball(34,24+step,3,3,cream);}
  c.ball(20,28+y,10,9,coat);if(!back)c.oval(20,30+y,6,6,belly);if(kind==='turtle'){c.ball(20,27+y,12,10,leaf);if(!back)c.oval(20,29+y,7,7,butter[4]);else for(const [a,b] of [[15,24],[24,23],[20,30]])c.oval(a,b,3,3,leaf[1]);}
  if(kind!=='ghost'){c.oval(14,36,3,2,coat[2]);c.oval(26,36,3,2,coat[2]);}else for(let i=0;i<5;i++)c.oval(12+i*4,36+(i%2),2,2,cream[i%2?3:4]);
  const hy=14+y+(back?step:0);
  if(kind==='computer'){const up=y+(back?step:0);c.soft(8,4+up,24,20,3,pale,.12);c.rect(11,7+up,18,13,navy[1]);c.rect(12,22+up,5,1,pale[1]);c.set(28,22+up,leaf[4]);}
  else if(kind==='ghost'){c.ball(20,hy+4,11,13,cream,.12);}
  else c.ball(20,hy,11,kind==='owl'?10:9,coat);
  if(['cat','fox'].includes(kind)){for(const side of [-1,1]){c.poly([[20+side*10,hy-3],[20+side*9,hy-13],[20+side*2,hy-7]],coat[2]);if(!back)c.poly([[20+side*8,hy-6],[20+side*8,hy-10],[20+side*5,hy-7]],pink[3]);}}
  if(kind==='owl')for(const side of [-1,1])c.poly([[20+side*10,hy-4],[20+side*10,hy-12],[20+side*4,hy-8]],coat[2]);
  if(kind==='moth')for(const side of [-1,1]){c.curve(20+side*3,hy-7,20+side*6,hy-13,20+side*9,hy-13,plum[1]);c.oval(20+side*9,hy-13,1,1,butter[3]);}
  if(kind==='plant')leaves(c,20,hy-7);
  if(!back){
    const eye=kind==='computer'?blue[5]:dark[0],down=['read','type'].includes(pose)?1:0;
    if(kind==='owl'){c.oval(15,hy,4,4,cream[5]);c.oval(25,hy,4,4,cream[5]);}
    if(kind==='fox'||kind==='cat'){c.oval(20,hy+4,5,3,cream[4]);}
    if(kind==='cat')for(const x of [15,25])c.oval(x,hy-1,2,2,butter[4]);
    if(pose==='cheer')for(const x of [15,25]){c.set(x-1,hy,eye);c.set(x,hy-1,eye);c.set(x+1,hy,eye);}
    else for(const x of [15,25]){c.rect(x-1,hy-1+down,2,step&&pose==='sit'?1:3-down,eye);if(kind!=='computer'&&!(step&&pose==='sit'))c.set(x-1,hy-1+down,'#ffffff');}
    if(kind==='owl')c.poly([[18,hy+2],[23,hy+2],[20.5,hy+6]],butter[2]);else if(kind!=='computer'){c.rect(19,hy+3,2,1,kind==='ghost'?pink[2]:dark[1]);c.set(20,hy+4,dark[1]);}else c.rect(17,16+y,6,1,eye);
    for(const x of [11,28])c.rect(x,hy+2,2,1,pink[3],kind==='cat'?.6:.9);
  }
  if(pose==='read'){c.poly([[8,27+y],[20,30+y],[20,38+y],[8,35+y]],brick[3]);c.poly([[32,27+y],[20,30+y],[20,38+y],[32,35+y]],brick[2]);c.poly([[9,26+y],[20,29+y],[20,31+y],[9,28+y]],cream[5]);c.poly([[31,26+y],[20,29+y],[20,31+y],[31,28+y]],cream[4]);if(step)c.line(20,29,26,24,cream[5]);}
  if(pose==='type'){c.panel(9,28,22,9,stone,{at:3,grain:''});c.oval(20,32,2,2,stone[5]);c.rect(7,37,26,2,stone[1]);c.oval(step?12:14,28,2,2,coat[3]);c.oval(step?28:26,28,2,2,coat[3]);}
  if(pose==='think'){c.oval(26,24+y,2,3,coat[3]);c.oval(31,8,1,1,cream[5]);c.oval(34,5-step,2,2,cream[5]);c.ring(34,5-step,2,2,blue[2]);}
  if(pose==='cheer'){c.line(12,26+y,5,17-step*2,coat[2],3);c.line(27,26+y,33,17-step*2,coat[2],3);for(const [x,q] of [[3,6],[36,5],[20,1],[8,2],[31,11]])c.rect(x,q+step*2,2,2,[brick,butter,blue,pink,leaf][x%5][3]);}
  if(pose==='tea'){c.drum(16,27+y,9,8,blue);c.oval(20,27+y,4,1,wood[1]);c.oval(14,31+y,2,2,coat[3]);c.oval(26,31+y,2,2,coat[3]);for(let i=0;i<5;i++)c.set(18+Math.sin(i+step*2),25-i+y,'#ffffff',.7);c.set(23,23-step,'#ffffff',.6);}
  if(pose==='water'){c.drum(28,25+y,8,8,blue);c.line(27,28+y,22,24+y,blue[2],2);c.ring(36,29+y,2,3,blue[1]);for(let i=0;i<3;i++)c.set(19-i,27+i*3+step*2,blue[3]);t.plant(c,9,38,'leafy',.42,brick);}
  return c;
  function leaves(a,x,q){for(const [dx,dy] of [[-6,-3],[-3,-6],[0,-7],[3,-6],[6,-3]]){a.line(x,q,x+dx,q+dy,leaf[2]);a.oval(x+dx,q+dy,2,2,leaf[3]);}a.oval(x,q-6,1.6,1.6,pink[3]);}
}
export function friendSheet(kind){const c=new Art(poses.length*40,80);poses.forEach((pose,i)=>{c.paste(friend(kind,pose,0).rim('#2a2430'),i*40,0);c.paste(friend(kind,pose,1).rim('#2a2430'),i*40,40);});return c;}
// Things that stand on a shelf while there is still room for more records. Every one is 40 × 36 with its foot on the last row.
const ornaments=[
  c=>t.plant(c,20,35,'trail',.8,cream),
  c=>t.globe(c,20,35),
  c=>{t.stack(c,8,35,5,24);t.mug(c,15,17,blue,false);},
  c=>{t.boxFile(c,3,35,16,17,sage);t.boxFile(c,21,35,16,13,brick);},
  c=>t.plant(c,20,35,'cactus',.75,brick),
  c=>{t.candle(c,6,35);t.candle(c,16,35);t.candle(c,26,35);},
  c=>{c.rect(8,11,24,24,dark[1]);c.panel(8,10,24,24,wood,{at:3,grain:''});c.rect(11,13,18,18,blue[4]);c.oval(25,17,2,2,butter[4]);c.oval(15,31,8,5,sage[2]);c.oval(25,32,7,5,sage[3]);c.rect(11,31,18,3,sage[2]);c.rect(8,31,24,3,wood[2]);},
  c=>{c.ball(20,25,10,10,plum);c.oval(16,20,2,2,'#ffffff');c.rect(13,34,14,2,dark[2]);},
];
ornaments.forEach((make,index)=>{sprites['ornament'+(index+1)]=()=>{const c=new Art(40,36,index+5);make(c);return c;};});
// Small pictures for the folders in the sidebar and for page headings, 24 × 24.
export const icons={
  home:c=>{c.poly([[12,2],[23,12],[1,12]],brick[3]);c.line(12,2,2,11,brick[4]);c.rect(4,12,16,10,cream[4]);c.rect(4,20,16,2,cream[1]);c.rect(10,14,5,8,leaf[2]);c.rect(6,14,3,3,blue[3]);c.rect(16,14,3,3,blue[3]);c.rect(17,3,3,6,brick[2]);},
  planner:c=>{c.panel(2,3,20,19,cream,{at:4,grain:''});c.rect(3,4,18,5,brick[3]);c.rect(6,1,2,5,stone[1]);c.rect(16,1,2,5,stone[1]);for(let j=0;j<3;j++)for(let i=0;i<4;i++)c.rect(5+i*4,11+j*3,2,2,j===1&&i===2?brick[3]:blue[2]);},
  future:c=>{c.rect(3,5,9,4,butter[2]);c.panel(2,7,20,14,butter,{at:3,grain:''});c.rect(3,10,18,1,butter[4]);c.oval(12,15,1,4,cream[5]);c.oval(12,15,4,1,cream[5]);c.set(18,4,brick[3]);c.rect(19,1,1,5,brick[3]);c.rect(17,3,5,1,brick[3]);},
  journal:c=>{c.panel(4,2,16,20,brick,{at:3,grain:''});c.rect(4,2,3,20,brick[1]);c.rect(9,6,8,6,cream[4]);c.rect(10,8,6,1,brick[1]);c.rect(20,5,2,4,blue[3]);c.rect(20,11,2,4,butter[3]);c.line(17,21,22,12,cream[3]);},
  wellness:c=>{const rows=['..xxxx....xxxx..','.xxxxxx..xxxxxx.','xxxxxxxxxxxxxxxx','xxxxxxxxxxxxxxxx','xxxxxxxxxxxxxxxx','xxxxxxxxxxxxxxxx','.xxxxxxxxxxxxxx.','..xxxxxxxxxxxx..','...xxxxxxxxxx...','....xxxxxxxx....','.....xxxxxx.....','......xxxx......','.......xx.......'];rows.forEach((row,y)=>[...row].forEach((dot,x)=>dot==='x'&&c.rect(4+x,5+y,1,1,x+y>19||y>10?brick[2]:brick[3])));c.rect(6,7,3,1,brick[5]);c.rect(5,8,2,3,brick[5]);},
  budget:c=>{c.rect(6,2,12,4,wood[3]);c.soft(4,6,16,16,4,blue,.3);c.rect(6,14,12,6,butter[3]);for(let i=0;i<5;i++)c.oval(7+i*2.3,14+(i%2)*3,1.5,1,butter[i%2?1:4]);c.rect(6,8,1,9,'#ffffff');},
  library:c=>{for(const [x,h,s] of [[2,17,navy],[7,20,brick],[12,15,butter]]){c.panel(x,22-h,5,h,s,{at:3,grain:''});c.rect(x+1,22-h+3,3,1,s[5]);}c.poly([[17,7],[21,5],[24,21],[20,22]],sage[2]);c.line(18,8,21,21,sage[4]);c.rect(1,21,22,2,wood[2]);},
  archive:c=>{c.panel(2,5,20,16,wood,{at:3});c.rect(2,5,20,5,wood[4]);c.rect(2,10,20,1,wood[1]);c.rect(5,5,2,16,butter[2]);c.rect(17,5,2,16,butter[2]);c.rect(10,9,4,4,butter[3]);c.rect(8,2,8,3,cream[5]);c.rect(9,3,6,2,blue[3]);},
  study:c=>{c.poly([[12,3],[24,9],[12,14],[0,9]],navy[3]);c.line(12,3,1,9,navy[5]);c.poly([[5,11],[19,11],[18,18],[12,20],[6,18]],navy[2]);c.line(21,9,21,17,butter[2]);c.rect(20,17,3,4,butter[3]);},
  admin:c=>{c.panel(2,3,20,19,pale,{at:3,grain:''});for(let i=0;i<3;i++){c.panel(4,5+i*6,16,5,pale,{at:4,grain:''});c.rect(10,7+i*6,4,1,brick[2]);}},
  gazette:c=>{c.rect(4,4,18,18,cream[1]);c.rect(2,2,18,18,cream[5]);c.rect(4,4,14,3,navy[2]);c.rect(4,9,6,6,blue[3]);for(let i=0;i<4;i++)c.rect(12,9+i*2,6,1,stone[1]);c.rect(4,17,14,1,stone[1]);},
  identity:c=>{c.oval(12,11,9,10,butter[1]);c.oval(12,11,8,9,butter[3]);c.oval(12,11,6,7,blue[4]);c.ball(12,9,3,3,['#8d5a47','#b37c60','#d6a181','#ecc4a3']);c.poly([[7,17],[9,13],[15,13],[17,17]],brick[3]);c.rect(9,21,7,2,butter[1]);},
  stats:c=>{c.oval(12,11,10,10,navy[2]);c.set(5,8,cream[5]);c.set(9,4,cream[5]);c.set(17,6,cream[5]);c.set(15,3,butter[4]);c.line(4,16,9,11,butter[3]);c.line(9,11,13,14,butter[3]);c.line(13,14,19,7,butter[3]);for(const [x,y] of [[4,16],[9,11],[13,14],[19,7]])c.rect(x-1,y-1,3,3,cream[5]);c.rect(8,21,9,2,wood[2]);},
  settings:c=>{const teeth=[[12,1],[20,4],[23,12],[20,20],[12,23],[4,20],[1,12],[4,4]];for(const [x,y] of teeth)c.rect(Math.min(20,Math.max(1,x-2)),Math.min(20,Math.max(1,y-2)),4,4,stone[1]);c.oval(12,12,9,9,stone[1]);c.oval(12,12,8,8,stone[3]);c.oval(12,12,3,3,stone[0]);c.oval(12,12,2,2,cream[4]);c.rect(8,6,3,1,stone[5]);c.rect(6,8,1,3,stone[5]);},
  reset:c=>{c.oval(12,13,6,6,butter[3]);c.rect(1,14,22,9,sage[2]);c.rect(1,14,22,1,sage[4]);for(const [x,y] of [[12,3],[4,6],[20,6],[2,11],[22,11]])c.rect(x-1,y,2,2,butter[2]);},
  install:c=>{c.panel(2,3,20,14,cream,{at:3,grain:''});c.rect(4,5,16,9,navy[2]);c.rect(9,17,6,3,cream[1]);c.rect(6,20,12,2,cream[2]);c.rect(11,6,2,5,butter[3]);c.poly([[8,9],[16,9],[12,13]],butter[3]);},
  ...more,
};
export function iconSheet(){const names=Object.keys(icons),c=new Art(names.length*24,24);names.forEach((name,i)=>{const one=new Art(24,24,i+3);icons[name](one);c.paste(one,i*24,0);});return c;}
