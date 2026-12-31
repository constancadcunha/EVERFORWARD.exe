// The icons of the desktop: flat, 32 by 32, a small palette and a black outline, like the ones old computers had.
import { Art } from './kit.mjs';
const k='#1b1b22',w='#ffffff',g='#c9c6c0',d='#8e8b86',n='#23418f',b='#5b86d6',l='#b5cdf0',p='#ec9db1',q='#f9d3dc',r='#d2404f',y='#f2c94c',Y='#fbe9a4',o='#e08a3c',t='#a9683a',T='#d9a066',e='#4a9a5c',E='#a5d69a',v='#8a6cc0',V='#d3c4ec';
const R=(c,x,y0,ww,h,a)=>c.rect(x,y0,ww,h,a);
// A sheet of paper with a folded corner, which most files are.
const sheet=(c,x=6,y0=3,ww=20,h=26,body=w)=>{R(c,x,y0,ww-6,h,body);R(c,x,y0+6,ww,h-6,body);for(let i=0;i<6;i++)R(c,x+ww-6,y0+i,i+1,1,g);R(c,x+ww-7,y0,1,7,k);R(c,x+ww-6,y0+6,6,1,k);R(c,x+ww-1,y0+7,1,h-7,g);R(c,x,y0+h-1,ww,1,g);};
const lines=(c,x,y0,ww,count,step=3,color=d)=>{for(let i=0;i<count;i++)R(c,x,y0+i*step,i===count-1?ww*.6|0:ww,1,color);};
const heart=(c,x,y0,s=1,a=p,hi=q)=>{['.aa..aa.','ahaaaaaa','ahaaaaaa','aaaaaaaa','.aaaaaa.','..aaaa..','...aa...'].forEach((row,j)=>[...row].forEach((m,i)=>m!=='.'&&R(c,x+i*s,y0+j*s,s,s,m==='h'?hi:a)));};
const star=(c,x,y0,a=y)=>['....a....','....a....','...aaa...','aaaaaaaaa','.aaaaaaa.','..aaaaa..','..aaaaa..','.aaa.aaa.','.a.....a.'].forEach((row,j)=>[...row].forEach((m,i)=>m!=='.'&&R(c,x+i,y0+j,1,1,a)));
const book=(c,x,y0,ww,h,a,hi)=>{R(c,x,y0,ww,h,a);R(c,x,y0,3,h,hi);R(c,x+3,y0,1,h,k);R(c,x+ww-1,y0+1,1,h-2,w);R(c,x+4,y0+h-3,ww-4,2,w);};
const folder=(c,a=y,hi=Y)=>{R(c,3,6,11,4,a);R(c,3,9,26,18,a);R(c,4,7,9,1,hi);R(c,3,12,26,15,a);R(c,4,12,24,1,hi);R(c,4,13,1,13,hi);R(c,3,11,26,1,k);R(c,4,26,25,1,d);};
const grid=(c,x,y0,cols,rows,a=d,s=2,gap=2)=>{for(let j=0;j<rows;j++)for(let i=0;i<cols;i++)R(c,x+i*(s+gap),y0+j*(s+gap),s,s,a);};
export const desktop={
  home:c=>{c.poly([[16,3],[30,16],[2,16]],r);R(c,22,5,4,8,t);R(c,6,15,20,13,w);R(c,6,27,20,1,g);R(c,13,19,6,9,n);R(c,17,23,1,1,Y);R(c,8,18,3,4,l);R(c,21,18,3,4,l);},
  computer:c=>{R(c,4,3,24,19,g);R(c,5,4,22,1,w);R(c,7,6,18,13,k);R(c,8,7,16,11,l);R(c,12,10,1,2,k);R(c,19,10,1,2,k);R(c,13,14,6,1,k);R(c,12,13,1,1,k);R(c,19,13,1,1,k);R(c,24,20,2,1,e);R(c,12,22,8,2,d);R(c,3,24,26,5,g);R(c,4,25,24,1,w);R(c,18,27,8,1,k);},
  planner:c=>{R(c,3,5,26,24,w);R(c,3,5,26,7,n);R(c,8,2,2,6,g);R(c,22,2,2,6,g);grid(c,6,15,5,3,d,2,3);R(c,16,20,2,2,r);R(c,15,19,4,1,r);R(c,15,22,4,1,r);R(c,15,20,1,2,r);R(c,18,20,1,2,r);},
  calendar:c=>{desktop.planner(c);R(c,3,5,26,7,p);R(c,8,2,2,6,g);R(c,22,2,2,6,g);},
  journal:c=>{book(c,6,3,20,26,p,'#d9798f');heart(c,12,10,1,w,w);R(c,22,3,2,10,r);},
  wellness:c=>{heart(c,4,5,3,r,q);R(c,8,15,4,1,w);R(c,12,12,1,4,w);R(c,13,11,1,2,w);R(c,14,12,1,7,w);R(c,15,18,1,2,w);R(c,16,14,1,5,w);R(c,17,14,6,1,w);},
  budget:c=>{R(c,3,8,26,19,e);R(c,4,9,24,1,E);R(c,20,14,9,7,E);R(c,20,14,1,7,k);R(c,20,13,9,1,k);R(c,20,21,9,1,k);R(c,23,17,2,2,k);R(c,6,5,18,3,'#3b7d4b');},
  future:c=>{folder(c);star(c,12,14,r);},
  study:c=>{c.poly([[16,5],[31,12],[16,19],[1,12]],n);R(c,8,15,16,7,n);R(c,8,22,16,1,b);R(c,27,12,1,10,y);R(c,26,21,3,5,y);R(c,15,11,3,1,b);},
  admin:c=>{R(c,5,3,22,26,g);R(c,6,4,20,1,w);for(const at of [5,13,21]){R(c,7,at,18,7,'#dedbd5');R(c,7,at+7,18,1,d);R(c,13,at+2,6,2,k);}},
  library:c=>{R(c,4,5,6,23,n);R(c,5,8,4,2,Y);R(c,10,8,6,20,r);R(c,11,11,4,2,w);R(c,16,4,6,24,e);R(c,17,7,4,3,w);R(c,22,9,6,19,y);R(c,23,12,4,1,k);for(const x of [10,16,22])R(c,x,5,1,23,k);R(c,3,28,26,1,t);},
  archive:c=>{R(c,3,10,26,18,T);R(c,3,10,26,1,'#efc592');R(c,2,5,28,6,t);R(c,3,6,26,1,T);R(c,11,15,10,5,w);R(c,13,17,6,1,d);R(c,2,11,28,1,k);},
  gazette:c=>{R(c,3,5,23,23,w);R(c,26,9,4,19,g);R(c,25,9,1,19,k);R(c,6,8,16,3,k);R(c,6,13,8,8,l);R(c,6,13,8,1,k);R(c,6,20,8,1,k);lines(c,16,13,7,3);lines(c,6,23,16,2,2);},
  identity:c=>{R(c,2,7,28,19,l);R(c,2,7,28,4,n);R(c,5,13,8,10,w);R(c,7,14,4,4,T);R(c,6,19,6,4,p);lines(c,16,14,11,3,3,n);R(c,14,4,4,4,g);},
  stats:c=>{R(c,3,3,26,26,w);R(c,3,3,26,1,g);R(c,7,16,4,10,b);R(c,13,10,4,16,p);R(c,19,6,4,20,y);R(c,5,26,22,1,k);R(c,5,6,1,20,k);},
  settings:c=>{R(c,3,4,26,24,g);R(c,4,5,24,1,w);for(const [x,at,a] of [[8,18,r],[15,9,b],[22,15,y]]){R(c,x,7,2,18,k);R(c,x-2,at,6,4,a);R(c,x-2,at,6,1,w);}},
  reset:c=>{c.poly([[7,9],[25,9],[23,29],[9,29]],g);R(c,6,6,20,3,g);R(c,7,7,18,1,w);R(c,13,4,6,2,d);for(const x of [11,15,19])R(c,x+1,12,1,14,d);R(c,13,16,6,2,e);R(c,12,18,2,4,e);R(c,18,18,2,4,e);R(c,13,22,6,2,e);},
  install:c=>{R(c,4,4,24,24,n);R(c,9,4,14,9,g);R(c,18,5,3,7,k);R(c,8,16,16,12,w);lines(c,10,19,12,3);R(c,5,26,1,1,k);},
  folder:c=>folder(c),pinkfolder:c=>{folder(c,p,q);heart(c,18,17,1,r,w);},bluefolder:c=>{folder(c,b,l);},
  text:c=>{sheet(c);lines(c,9,13,13,5);},
  list:c=>{sheet(c);for(const at of [12,17,22]){R(c,9,at,3,3,at===22?w:e);R(c,9,at,3,1,k);R(c,9,at+2,3,1,k);R(c,9,at,1,3,k);R(c,11,at,1,3,k);R(c,14,at+1,8,1,d);}},
  letter:c=>{R(c,2,7,28,19,w);R(c,2,25,28,1,g);c.line(3,8,15,17,d);c.line(28,8,16,17,d);heart(c,12,15,1,r,q);},
  note:c=>{R(c,4,4,24,20,Y);R(c,4,24,18,4,Y);c.poly([[22,24],[28,24],[22,29]],y);lines(c,8,10,15,4);R(c,4,4,24,3,y);},
  board:c=>{R(c,2,4,28,22,t);R(c,4,6,24,18,T);R(c,7,9,8,6,w);R(c,17,8,8,8,Y);R(c,9,17,9,5,l);R(c,10,8,2,2,r);R(c,20,7,2,2,n);R(c,12,16,2,2,r);},
  picture:c=>{R(c,2,5,28,22,p);R(c,5,8,22,16,n);c.oval(11,13,3,3,Y);c.oval(13,12,2,2,n);R(c,20,11,1,1,w);R(c,24,14,1,1,w);R(c,17,15,1,1,w);R(c,5,21,22,3,l);R(c,9,19,7,3,w);R(c,18,20,6,2,w);},
  clock:c=>{c.oval(16,16,13,13,n);c.oval(16,16,10,10,w);R(c,16,9,1,8,k);R(c,16,16,6,1,k);for(const [x,at] of [[16,7],[16,24],[7,16],[24,16]])R(c,x,at,1,2,r);},
  jar:c=>{R(c,9,3,14,4,r);R(c,7,7,18,22,l);R(c,8,9,2,17,w);heart(c,12,19,1,r,q);R(c,17,13,5,4,Y);R(c,11,13,4,4,p);R(c,19,22,4,4,E);},
  glass:c=>{c.poly([[7,4],[25,4],[23,29],[9,29]],w);c.poly([[8,13],[24,13],[23,28],[9,28]],b);R(c,8,13,17,2,l);R(c,10,17,1,8,l);},
  disc:c=>{c.oval(16,16,13,13,g);c.poly([[16,16],[28,8],[29,16]],q);c.poly([[16,16],[4,24],[3,16]],l);c.poly([[16,16],[9,5],[16,3]],w);c.oval(16,16,5,5,w);c.oval(16,16,2,2,k);},
  cassette:c=>{R(c,2,7,28,19,n);R(c,5,9,22,8,w);R(c,5,9,22,2,p);R(c,8,18,16,5,l);c.oval(11,20,2,2,w);c.oval(21,20,2,2,w);R(c,10,20,2,1,k);R(c,20,20,2,1,k);R(c,9,24,14,2,b);},
  film:c=>{R(c,3,6,26,20,'#55555e');for(let x=5;x<28;x+=4){R(c,x,8,2,2,w);R(c,x,22,2,2,w);}R(c,5,12,22,8,d);c.poly([[13,12],[21,16],[13,20]],p);},
  music:c=>{sheet(c);R(c,13,13,2,10,r);R(c,19,11,2,9,r);R(c,13,11,8,3,r);c.oval(12,23,2,2,r);c.oval(18,20,2,2,r);},
  map:c=>{R(c,3,6,9,20,E);R(c,12,8,8,20,Y);R(c,20,6,9,20,E);R(c,11,6,1,20,d);R(c,20,8,1,19,d);c.line(6,21,14,14,r);c.line(14,14,23,18,r);R(c,22,9,4,4,r);R(c,23,13,2,3,r);},
  suitcase:c=>{R(c,11,5,10,5,t);R(c,13,7,6,3,w);R(c,3,9,26,19,T);R(c,4,10,24,1,'#efc592');R(c,8,9,3,19,t);R(c,21,9,3,19,t);R(c,14,16,4,4,y);},
  phone:c=>{R(c,4,14,24,14,p);R(c,5,15,22,1,q);R(c,3,5,26,7,p);R(c,3,12,7,3,p);R(c,22,12,7,3,p);R(c,10,16,12,10,w);grid(c,12,17,3,3,k,2,1);},
  basket:c=>{c.poly([[3,13],[29,13],[26,28],[6,28]],T);R(c,2,11,28,3,t);c.line(7,11,13,4,t,2);c.line(24,11,18,4,t,2);for(const x of [9,14,19,24])R(c,x-1,16,1,10,t);R(c,6,20,20,1,t);},
  tray:c=>{c.poly([[7,6],[25,6],[30,18],[2,18]],w);lines(c,9,9,14,3);R(c,2,17,28,11,g);R(c,3,18,26,1,w);R(c,11,17,10,4,d);},
  pen:c=>{c.line(6,25,22,9,y,4);c.line(7,25,22,10,Y,1);R(c,21,7,5,5,p);R(c,20,9,2,3,g);R(c,4,26,4,3,T);R(c,4,28,2,2,k);},
  globe:c=>{c.oval(16,16,13,13,b);R(c,9,7,7,5,e);R(c,7,10,7,5,e);R(c,12,15,4,5,e);R(c,19,14,7,8,e);R(c,21,22,3,3,e);R(c,18,6,5,3,e);R(c,9,5,4,1,l);},
  camera:c=>{R(c,3,9,26,18,g);R(c,3,9,26,4,d);R(c,10,5,11,4,g);c.oval(16,18,6,6,k);c.oval(16,18,4,4,b);R(c,14,15,2,2,w);R(c,24,11,3,2,r);R(c,5,6,4,3,r);},
  moon:c=>{R(c,3,3,26,26,n);c.oval(15,16,8,8,Y);c.oval(19,13,7,7,n);for(const [x,at] of [[23,8],[25,20],[7,7],[21,24]])R(c,x,at,2,2,w);},
  dumbbell:c=>{R(c,9,14,14,4,g);R(c,5,8,5,16,n);R(c,22,8,5,16,n);R(c,2,11,3,10,b);R(c,27,11,3,10,b);R(c,6,9,1,14,b);R(c,23,9,1,14,b);},
  plant:c=>{c.poly([[8,19],[24,19],[22,29],[10,29]],o);R(c,7,17,18,3,t);R(c,15,9,2,9,e);c.oval(10,9,5,4,E);c.oval(22,8,5,4,E);R(c,9,9,6,1,e);R(c,17,8,6,1,e);R(c,12,24,2,1,k);R(c,18,24,2,1,k);R(c,14,25,4,1,k);},
  meal:c=>{book(c,6,3,20,26,r,'#a22f3c');R(c,13,8,1,6,w);R(c,11,8,1,4,w);R(c,15,8,1,4,w);R(c,11,12,5,1,w);R(c,13,12,1,11,w);R(c,19,8,2,7,w);R(c,20,8,1,15,w);},
  safe:c=>{R(c,3,4,26,22,d);R(c,5,6,22,18,g);R(c,5,6,22,1,w);c.oval(14,15,5,5,w);R(c,14,11,1,9,k);R(c,10,15,9,1,k);R(c,22,12,2,7,k);R(c,5,26,5,2,k);R(c,22,26,5,2,k);},
  coins:c=>{for(const [x,at] of [[4,20],[4,16],[4,12],[16,20],[16,16]]){R(c,x,at,12,5,y);R(c,x,at,12,1,Y);R(c,x,at+4,12,1,k);}R(c,16,24,12,1,y);R(c,4,24,12,1,y);R(c,20,17,4,1,o);},
  shirt:c=>{c.poly([[10,5],[22,5],[30,11],[26,17],[23,15],[23,28],[9,28],[9,15],[6,17],[2,11]],b);R(c,13,5,6,3,w);R(c,10,16,13,2,l);R(c,10,20,13,2,l);},
  radio:c=>{c.line(22,2,16,9,k,1);R(c,2,9,28,18,r);R(c,3,10,26,1,p);R(c,5,13,11,11,k);grid(c,6,14,4,4,d,2,1);R(c,19,13,8,4,Y);R(c,22,13,1,4,r);c.oval(21,22,2,2,w);R(c,25,20,2,4,w);},
  star:c=>{star(c,4,5);const small=new Art(32,32);star(small,4,5);c.data.fill(0);for(let j=0;j<9;j++)for(let i=0;i<9;i++){const at=((j+5)*32+i+4)*4;if(small.data[at+3])R(c,3+i*3,3+j*3,3,3,y);}R(c,15,6,2,5,Y);R(c,8,13,7,2,Y);},
  heart:c=>heart(c,4,6,3,p,q),
  key:c=>{c.oval(10,11,7,7,y);c.oval(10,11,3,3,k);c.line(14,15,26,27,y,3);R(c,24,20,4,3,y);R(c,20,24,3,3,y);},
  palette:c=>{c.oval(16,16,13,11,T);c.oval(21,21,3,3,k);for(const [x,at,a] of [[9,12,r],[15,9,y],[22,12,b],[8,19,e]])c.oval(x,at,2,2,a);},
  ticket:c=>{R(c,2,9,28,15,y);c.oval(2,16,2,2,k);c.oval(29,16,2,2,k);R(c,21,10,1,2,k);R(c,21,14,1,2,k);R(c,21,18,1,2,k);R(c,21,22,1,1,k);star(c,7,12,r);},
  gift:c=>{R(c,3,10,26,6,p);R(c,5,16,22,13,q);R(c,14,10,4,19,r);R(c,5,16,22,1,k);R(c,8,4,7,5,r);R(c,17,4,7,5,r);R(c,10,6,3,2,q);R(c,19,6,3,2,q);},
  cards:c=>{R(c,9,3,19,22,l);R(c,10,4,17,1,w);R(c,4,8,19,21,w);R(c,3,7,21,1,k);R(c,24,8,1,18,k);R(c,7,12,13,1,r);lines(c,7,16,13,4);},
  help:c=>{R(c,3,3,26,20,Y);c.poly([[9,22],[16,22],[9,29]],Y);R(c,12,7,8,2,k);R(c,19,8,2,5,k);R(c,15,12,5,2,k);R(c,15,13,2,4,k);R(c,15,18,2,2,k);R(c,11,8,2,3,k);},
};
export function desktopSheet(){const names=Object.keys(desktop),c=new Art(names.length*32,32);names.forEach((name,i)=>{const one=new Art(32,32,i+3);desktop[name](one);one.rim(k);c.paste(one,i*32,0);});return c;}
// The app's own icon: a small window with the computer in it. 64 squares, so 192, 512 and 1024 are all whole steps.
export function appIcon(){const c=new Art(64,64),one=new Art(32,32,9);R(c,0,0,64,64,'#8fb0e4');for(let i=0;i<64;i+=4)for(let j=0;j<64;j+=4)R(c,i+(j%8?2:0),j,1,1,'#a5c1ec');
  R(c,11,12,46,46,'#5f7fb8');R(c,8,9,46,46,k);R(c,9,10,44,44,g);R(c,9,10,43,1,w);R(c,9,10,1,43,w);R(c,11,12,40,7,n);R(c,44,13,5,5,g);R(c,45,14,3,3,k);R(c,46,15,1,1,g);R(c,13,14,12,1,w);R(c,13,16,8,1,l);R(c,11,20,40,32,'#fffdf6');desktop.computer(one);one.rim(k);c.paste(one,15,20);return c;}
