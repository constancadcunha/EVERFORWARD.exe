/* Handwriting. A stroke is kept as one short line of text: tool, colour, size, then its points.
   Points are shares of the page's width, so a page written on an iPad looks the same on a phone. */
export const pageWide=4000;           // How many steps there are across a page.
export const inkRoom=600000;          // The most one page holds, well inside what the server accepts.
export const inkColors={ink:'Ink',blue:'Blue',red:'Red',green:'Green',purple:'Purple',yellow:'Yellow',pink:'Pink'};
// The same colours as numbers, for words, pictures and lists. Midnight paper has lighter ones.
export const inkHex={ink:'#1b1b22',blue:'#1f4fa8',red:'#b3202c',green:'#1f6b3b',purple:'#6a3596',yellow:'#f2c200',pink:'#ee5b9b'};
export const nightHex={ink:'#f5f0df',blue:'#9cc2ff',red:'#ff9c98',green:'#9fdcb0',purple:'#d6b4ff',yellow:'#f2c200',pink:'#ee5b9b'};
export const inkTools={pen:'Pen',marker:'Highlighter',eraser:'Eraser'};
export const strokeShape=/^[pm] (?:[a-z]{2,8}|#[0-9a-f]{6}) \d{1,3} [A-Za-z0-9_-]{3,60000}$/;
const letters='ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const places=Object.fromEntries([...letters].map((letter,index)=>[letter,index]));

// Small steps take one letter, larger ones two or three. Each letter carries five bits, and a sixth says whether more follow.
function write(value) {
  let rest=value<0?-value*2-1:value*2,text='';
  while(rest>=32){text+=letters[32+rest%32];rest=Math.floor(rest/32);}
  return text+letters[rest];
}
export function pack({tool='pen',color='ink',size=10,points}) {
  let x=0,y=0,press=0,text='';
  for(const point of points){
    const next=[Math.round(point[0]),Math.round(point[1]),Math.max(0,Math.min(15,Math.round(point[2]*15)))];
    text+=write(next[0]-x)+write(next[1]-y)+write(next[2]-press);[x,y,press]=next;
  }
  return (tool==='marker'?'m':'p')+' '+color+' '+size+' '+text;
}
export function unpack(line) {
  if(typeof line!=='string'||!strokeShape.test(line))return null;
  const [tool,color,size,text]=line.split(' '),numbers=[];
  let value=0,scale=1;
  for(const letter of text){
    const part=places[letter];value+=part%32*scale;scale*=32;
    if(part<32){numbers.push(value%2?-(value+1)/2:value/2);value=0;scale=1;}
  }
  const points=[];let x=0,y=0,press=0;
  for(let index=0;index+2<numbers.length;index+=3){x+=numbers[index];y+=numbers[index+1];press+=numbers[index+2];points.push([x,y,Math.max(0,Math.min(1,press/15))]);}
  return points.length?{tool:tool==='m'?'marker':'pen',color,size:Number(size),points}:null;
}
// Leaves out points that a straight line between their neighbours already covers.
export function thin(points,slack=1.6) {
  if(points.length<3)return points;
  const keep=new Uint8Array(points.length),wait=[[0,points.length-1]];keep[0]=keep[points.length-1]=1;
  while(wait.length){
    const [from,to]=wait.pop(),[ax,ay,ap]=points[from],[bx,by,bp]=points[to],dx=bx-ax,dy=by-ay,long=dx*dx+dy*dy;
    let far=slack,at=0;
    for(let index=from+1;index<to;index++){
      const [x,y,press]=points[index],share=long?Math.max(0,Math.min(1,((x-ax)*dx+(y-ay)*dy)/long)):0;
      const off=Math.max(Math.hypot(x-ax-share*dx,y-ay-share*dy),Math.abs(press-ap-share*(bp-ap))*8);
      if(off>far){far=off;at=index;}
    }
    if(at){keep[at]=1;wait.push([from,at],[at,to]);}
  }
  return points.filter((_,index)=>keep[index]);
}
const round=value=>Math.round(value*10)/10;
export const reach=({tool,size},press)=>tool==='marker'?size/2:size*(.28+press*.5);
/* The outline of a stroke, wide where the pen was pressed. Sharp corners start a new piece, so they stay full. */
export function outline(stroke) {
  const points=stroke.points.filter((point,index,all)=>!index||point[0]!==all[index-1][0]||point[1]!==all[index-1][1]);
  const dot=([x,y,press])=>{const r=round(Math.max(reach(stroke,press),stroke.size*.4));return `M${round(x-r)} ${round(y)}a${r} ${r} 0 1 1 ${round(2*r)} 0a${r} ${r} 0 1 1 ${round(-2*r)} 0z`;};
  if(points.length<2)return dot(stroke.points[0]);
  const pieces=[];let piece=[points[0]];
  for(let index=1;index<points.length;index++){
    piece.push(points[index]);
    const next=points[index+1];
    if(next){const a=points[index-1],b=points[index],ux=b[0]-a[0],uy=b[1]-a[1],vx=next[0]-b[0],vy=next[1]-b[1];if((ux*vx+uy*vy)/(Math.hypot(ux,uy)*Math.hypot(vx,vy))<.25){pieces.push(piece);piece=[b];}}
  }
  pieces.push(piece);
  const smooth=side=>{let text='';for(let index=1;index<side.length-1;index++){const [x,y]=side[index],[nx,ny]=side[index+1];text+=index===side.length-2?`Q${round(x)} ${round(y)} ${round(nx)} ${round(ny)}`:`Q${round(x)} ${round(y)} ${round((x+nx)/2)} ${round((y+ny)/2)}`;}return side.length===2?`L${round(side[1][0])} ${round(side[1][1])}`:text;};
  return pieces.map(line=>{
    const left=[],right=[];
    line.forEach(([x,y,press],index)=>{
      const before=line[Math.max(0,index-1)],after=line[Math.min(line.length-1,index+1)],dx=after[0]-before[0],dy=after[1]-before[1],long=Math.hypot(dx,dy)||1,r=reach(stroke,press);
      left.push([x+dy/long*r,y-dx/long*r]);right.unshift([x-dy/long*r,y+dx/long*r]);
    });
    const end=round(reach(stroke,line.at(-1)[2])),start=round(reach(stroke,line[0][2]));
    return `M${round(left[0][0])} ${round(left[0][1])}${smooth(left)}A${end} ${end} 0 0 1 ${round(right[0][0])} ${round(right[0][1])}${smooth(right)}A${start} ${start} 0 0 1 ${round(left[0][0])} ${round(left[0][1])}z`;
  }).join('');
}
// Whether an eraser moving from one place to another touches a stroke.
export function touches(stroke,[ax,ay],[bx,by],radius) {
  const near=(px,py,qx,qy,rx,ry)=>{const dx=rx-qx,dy=ry-qy,long=dx*dx+dy*dy,share=long?Math.max(0,Math.min(1,((px-qx)*dx+(py-qy)*dy)/long)):0;return Math.hypot(px-qx-share*dx,py-qy-share*dy);};
  const cross=(px,py,qx,qy)=>{const side=(x1,y1,x2,y2,x,y)=>Math.sign((x2-x1)*(y-y1)-(y2-y1)*(x-x1));return side(ax,ay,bx,by,px,py)!==side(ax,ay,bx,by,qx,qy)&&side(px,py,qx,qy,ax,ay)!==side(px,py,qx,qy,bx,by);};
  const limit=radius+stroke.size/2;
  return stroke.points.some(([x,y],index)=>{
    if(near(x,y,ax,ay,bx,by)<=limit)return true;
    const next=stroke.points[index+1];
    return Boolean(next)&&(near(ax,ay,x,y,next[0],next[1])<=limit||near(bx,by,x,y,next[0],next[1])<=limit||cross(x,y,next[0],next[1]));
  });
}
export const linesOf=ink=>Array.isArray(ink?.strokes)?ink.strokes:[];
export const hasInk=ink=>linesOf(ink).length>0;
export const inkSize=lines=>lines.reduce((sum,line)=>sum+line.length+3,0);
// How far down the page the writing goes, in the same steps.
export const depth=strokes=>strokes.reduce((low,stroke)=>stroke.points.reduce((most,point)=>Math.max(most,point[1]+stroke.size),low),0);
