// A small pixel-art studio. Every room is drawn with these brushes at 480 × 270 and saved four times larger, so the
// clusters stay the size of those in the homepage painting. Run `npm run art` after changing a room (needs ffmpeg).
import { execFileSync } from 'node:child_process';
import { mkdirSync,writeFileSync } from 'node:fs';
import { crc32,deflateSync } from 'node:zlib';

export const ramp={ // Dark to light.
  wood:['#4a2f2a','#6b4434','#8a5a40','#a87350','#c49268','#ddb48a'],dark:['#2a2026','#42302f','#5b4138','#765443','#926e50','#b08c68'],
  pale:['#8f7357','#ab8d6b','#c6a983','#dcc39d','#ecdab8','#f7ecd3'],cream:['#a8957d','#c6b498','#ddcfb3','#ede2ca','#f7f1e5','#fffaf0'],
  blue:['#3f5d78','#5c7f9b','#7fa1b9','#9fbdd1','#bdd4e2','#d8e7ee'],navy:['#141d29','#1f2f3e','#26394a','#36516a','#4d6d8a','#7391aa'],
  sage:['#4b5a43','#66775a','#849575','#a3b091','#bfc8ac','#d8dec6'],leaf:['#24402f','#35583c','#4c764b','#6b945a','#93b26f','#bdd08f'],
  brick:['#4f2829','#733a35','#965044','#b56957','#cf8b73','#e5b29b'],butter:['#8d6434','#b88a48','#d9b064','#efcd86','#f7e2ae','#fdf3d4'],
  pink:['#8a4f5b','#ad6d76','#cb8f94','#e0b0af','#efcfc9','#faeae3'],stone:['#474d57','#666e77','#8a9298','#aeb5b8','#ced3d2','#ebece7'],
  plum:['#2d2438','#443650','#5f4e6d','#7f6b8c','#a48fae','#cbbad0'],black:['#0f1116','#1b1e26','#2a2e38','#3b414d','#565e6b','#7d8691'],
};
const known=new Map();
const rgb=color=>{if(Array.isArray(color))return color;let value=known.get(color);if(!value)known.set(color,value=[1,3,5].map(at=>parseInt(color.slice(at,at+2),16)));return value;};
export function seeded(seed){let state=seed>>>0||1;const next=()=>{state=Math.imul(state^state>>>15,2246822507)>>>0;state=(state+0x6d2b79f5)>>>0;let t=Math.imul(state^state>>>14,state|1);t^=t+Math.imul(t^t>>>7,t|61);return((t^t>>>14)>>>0)/4294967296;};next.int=(from,to)=>from+Math.floor(next()*(to-from+1));next.pick=list=>list[Math.floor(next()*list.length)];return next;}
const bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5].map(value=>(value+.5)/16);
const threshold=(x,y)=>bayer[(y&3)*4+(x&3)];
const R=Math.round;

// Repeated rows cost almost nothing with the "up" filter, so a sharp enlargement stays small.
function png(data,w,h,scale){
  let clear=false;for(let i=3;i<data.length;i+=4)if(data[i]<255){clear=true;break;}
  const deep=clear?4:3,W=w*scale,H=h*scale,row=new Uint8Array(W*deep),raw=Buffer.alloc((W*deep+1)*H);let last=new Uint8Array(W*deep);
  for(let y=0;y<H;y++){const from=Math.floor(y/scale)*w*4;for(let x=0;x<W;x++){const at=from+Math.floor(x/scale)*4;for(let k=0;k<deep;k++)row[x*deep+k]=data[at+k];}
    const to=y*(W*deep+1);raw[to]=y%scale?2:1;for(let i=0;i<row.length;i++)raw[to+1+i]=y%scale?row[i]-last[i]:row[i]-(i>=deep?row[i-deep]:0);last=row.slice();}
  const part=(name,body)=>{const head=Buffer.alloc(8);head.writeUInt32BE(body.length);head.write(name,4,'latin1');const sum=Buffer.alloc(4);sum.writeUInt32BE(crc32(body,crc32(head.subarray(4))));return Buffer.concat([head,body,sum]);};
  const info=Buffer.alloc(13);info.writeUInt32BE(W);info.writeUInt32BE(H,4);info[8]=8;info[9]=clear?6:2;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),part('IHDR',info),part('IDAT',deflateSync(raw,{level:9})),part('IEND',Buffer.alloc(0))]);
}

export class Art {
  constructor(width,height,seed=7){this.w=width;this.h=height;this.data=new Uint8ClampedArray(width*height*4);this.random=seeded(seed);this.clip=null;}
  set(x,y,color,alpha=1){
    x|=0;y=(y|0)+(this.down||0);if(x<0||y<0||x>=this.w||y>=this.h||this.clip&&!this.clip(x,y))return;
    const at=(y*this.w+x)*4,[r,g,b]=rgb(color),d=this.data;
    if(alpha>=1){d[at]=r;d[at+1]=g;d[at+2]=b;d[at+3]=255;return;}
    const under=d[at+3]/255,out=alpha+under*(1-alpha);if(!out)return;
    d[at]=(r*alpha+d[at]*under*(1-alpha))/out;d[at+1]=(g*alpha+d[at+1]*under*(1-alpha))/out;d[at+2]=(b*alpha+d[at+2]*under*(1-alpha))/out;d[at+3]=out*255;
  }
  rect(x,y,w,h,color,alpha){for(let j=0;j<h;j++)for(let i=0;i<w;i++)this.set(x+i,y+j,color,alpha);return this;}
  line(x0,y0,x1,y1,color,size=1,alpha){const n=Math.max(Math.abs(x1-x0),Math.abs(y1-y0),1);for(let i=0;i<=n;i++){const x=R(x0+(x1-x0)*i/n),y=R(y0+(y1-y0)*i/n);this.rect(x,y,size,size,color,alpha);}return this;}
  curve(x0,y0,cx,cy,x1,y1,color,size=1){let px=x0,py=y0;for(let i=1;i<=24;i++){const t=i/24,x=(1-t)**2*x0+2*(1-t)*t*cx+t*t*x1,y=(1-t)**2*y0+2*(1-t)*t*cy+t*t*y1;this.line(px,py,x,y,color,size);px=x;py=y;}return this;}
  poly(points,color,alpha){
    const ys=points.map(p=>p[1]),top=Math.floor(Math.min(...ys)),bottom=Math.ceil(Math.max(...ys));
    for(let y=top;y<bottom;y++){const cuts=[];for(let i=0;i<points.length;i++){const [ax,ay]=points[i],[bx,by]=points[(i+1)%points.length];if((ay<=y+.5)!==(by<=y+.5))cuts.push(ax+(y+.5-ay)/(by-ay)*(bx-ax));}cuts.sort((a,b)=>a-b);
      for(let i=0;i+1<cuts.length;i+=2)for(let x=R(cuts[i]);x<R(cuts[i+1]);x++)this.set(x,y,typeof color==='function'?color(x,y):color,alpha);}
    return this;
  }
  oval(cx,cy,rx,ry,color,alpha){for(let y=-Math.ceil(ry);y<=ry;y++)for(let x=-Math.ceil(rx);x<=rx;x++)if((x/(rx+.35))**2+(y/(ry+.35))**2<=1)this.set(cx+x,cy+y,typeof color==='function'?color(x,y):color,alpha);return this;}
  ring(cx,cy,rx,ry,color,size=1){for(let y=-Math.ceil(ry);y<=ry;y++)for(let x=-Math.ceil(rx);x<=rx;x++){const outer=(x/(rx+.35))**2+(y/(ry+.35))**2<=1,inner=rx>size&&ry>size&&(x/(rx-size+.35))**2+(y/(ry-size+.35))**2<=1;if(outer&&!inner)this.set(cx+x,cy+y,color);}return this;}
  // Picks a step of a ramp for a brightness of 0 to 1, with a little dithering between steps.
  tone(shades,value,x,y,soft=.7){const at=Math.max(0,Math.min(.999,value))*(shades.length-1),low=Math.floor(at);return shades[Math.min(shades.length-1,low+(at-low>.5+(threshold(x,y)-.5)*soft?1:0))];}
  ball(cx,cy,rx,ry,shades,lift=0){return this.oval(cx,cy,rx,ry,(x,y)=>{const nx=x/(rx+.5),ny=y/(ry+.5),nz=Math.sqrt(Math.max(0,1-nx*nx-ny*ny));return this.tone(shades,.16+lift+.72*Math.max(0,-nx*.45-ny*.6+nz*.66),cx+x,cy+y);});}
  drum(x,y,w,h,shades,lift=0){for(let i=0;i<w;i++){const n=(i+.5)/w*2-1,b=.3+lift+.6*Math.max(0,-n*.5+Math.sqrt(1-n*n)*.6);for(let j=0;j<h;j++)this.set(x+i,y+j,this.tone(shades,b,x+i,y+j,.4));}return this;}
  soft(x,y,w,h,radius,shades,lift=0){ // An upholstered shape: rounded corners, light from the upper left.
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){const dx=Math.max(radius-i-.5,i+.5-(w-radius),0),dy=Math.max(radius-j-.5,j+.5-(h-radius),0);if(dx*dx+dy*dy>radius*radius)continue;const edge=Math.min(i,j,w-1-i,h-1-j);let b=.62+lift-.3*(j/h)-.1*(i/w);if(edge<1)b-=.28;else if(j<3)b+=.14;else if(h-j<4)b-=.12;this.set(x+i,y+j,this.tone(shades,b,x+i,y+j,.5));}
    return this;
  }
  // A flat piece of something, usually wood: colored outline, lit top edge, grain.
  panel(x,y,w,h,shades,{at=3,grain='h',outline=true}={}){
    this.rect(x,y,w,h,shades[at]);const r=this.random;
    if(grain)for(let i=0;i<w*h/46;i++){const gx=x+r.int(1,w-2),gy=y+r.int(1,h-2),length=r.int(3,grain==='v'?h/3|0||3:Math.min(26,w/3|0)||3),shade=shades[at+(r()<.68?-1:1)]||shades[at];for(let k=0;k<length;k++){const px=grain==='h'?gx+k:gx,py=grain==='h'?gy:gy+k;if(px<x+w-1&&py<y+h-1)this.set(px,py,shade,.55);}}
    if(w>3&&h>3){this.rect(x+1,y+1,w-2,1,shades[at+1]||shades[at]);this.rect(x+1,y+h-2,w-2,1,shades[at-1]||shades[at]);this.rect(x+w-2,y+1,1,h-2,shades[at-1]||shades[at]);}
    if(outline){this.rect(x,y,w,1,shades[Math.max(0,at-2)]);this.rect(x,y+h-1,w,1,shades[Math.max(0,at-3)]);this.rect(x,y,1,h,shades[Math.max(0,at-2)]);this.rect(x+w-1,y,1,h,shades[Math.max(0,at-3)]);}
    return this;
  }
  shadow(cx,cy,rx,ry,alpha=.28){for(let y=-ry;y<=ry;y++)for(let x=-rx;x<=rx;x++){const d=(x/rx)**2+(y/ry)**2;if(d<1&&(d<.62||threshold(cx+x,cy+y)>.5))this.set(cx+x,cy+y,'#1d1830',alpha);}return this;}
  // Light and shade are laid over a finished drawing in a few flat steps, the way a painter would block them in.
  glow(cx,cy,rx,ry,color='#ffd68a',power=.34,steps=4){const [lr,lg,lb]=rgb(color);for(let y=-ry;y<=ry;y++)for(let x=-rx;x<=rx;x++){const px=cx+x,py=cy+y+(this.down||0);if(px<0||py<0||px>=this.w||py>=this.h)continue;const d=Math.sqrt((x/rx)**2+(y/ry)**2);if(d>=1)continue;const step=Math.floor((1-d)*steps+threshold(px,py)*.8)/steps*power;const at=(py*this.w+px)*4,p=this.data;if(!p[at+3])continue;p[at]+=(255-p[at])*step*lr/255;p[at+1]+=(255-p[at+1])*step*lg/255*.9;p[at+2]+=(255-p[at+2])*step*lb/255*.62;}return this;}
  veil(test,color,alpha){const [r,g,b]=rgb(color);for(let y=0;y<this.h;y++)for(let x=0;x<this.w;x++){const power=test(x,y);if(!power)continue;const at=(y*this.w+x)*4,p=this.data;if(!p[at+3])continue;const a=alpha*Math.floor(power*4+threshold(x,y))/4;p[at]*=1-a*(1-r/255);p[at+1]*=1-a*(1-g/255);p[at+2]*=1-a*(1-b/255);}return this;}
  dim(alpha=.42,color='#4a4468'){const {w,h}=this;return this.veil((x,y)=>Math.max(0,Math.hypot((x-w/2)/(w*.62),(y-h*.46)/(h*.72))-.55)*1.5,color,alpha);}
  beam(points,color='#fff1c4',alpha=.16){return this.poly(points,color,alpha);}
  paste(other,x,y,{flip=false,scale=1}={}){for(let j=0;j<other.h*scale;j++)for(let i=0;i<other.w*scale;i++){const sx=Math.floor((flip?other.w*scale-1-i:i)/scale),at=(Math.floor(j/scale)*other.w+sx)*4;if(other.data[at+3])this.set(x+i,y+j,[other.data[at],other.data[at+1],other.data[at+2]],other.data[at+3]/255);}return this;}
  crop(x,y,w,h){const out=new Art(w,h);for(let j=0;j<h;j++)for(let i=0;i<w;i++){const from=((y+j)*this.w+x+i)*4,to=(j*w+i)*4;for(let k=0;k<4;k++)out.data[to+k]=this.data[from+k];}return out;}
  // A darker rim around a transparent sprite, so it reads against any background.
  rim(color='#2a2430'){const {w,h}=this,copy=this.data.slice(),solid=(x,y)=>x>=0&&y>=0&&x<w&&y<h&&copy[(y*w+x)*4+3]>120;for(let y=0;y<h;y++)for(let x=0;x<w;x++)if(!solid(x,y)&&(solid(x-1,y)||solid(x+1,y)||solid(x,y-1)||solid(x,y+1)))this.set(x,y,color);return this;}
  save(path,scale=4){
    mkdirSync(path.replace(/[^/]+$/,''),{recursive:true});
writeFileSync(path,png(this.data,this.w,this.h,scale));
  }
}
// The homepage countryside, at its own pixel size, is what these windows look out on.
let hills;
export function countryside(){
  if(hills)return hills;const w=396,h=132;hills=new Art(w,h);
  hills.data.set(execFileSync('ffmpeg',['-v','error','-i',new URL('../public/countryside.jpg',import.meta.url).pathname,'-vf',`scale=${w}:${h}:flags=area`,'-f','rawvideo','-pix_fmt','rgba','-'],{maxBuffer:1e7}));return hills;
}
