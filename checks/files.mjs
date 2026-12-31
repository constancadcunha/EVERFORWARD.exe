// Small files made on the spot, so the checks carry no one's photographs.
import { crc32,deflateSync } from 'node:zlib';
export const pixel=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==','base64');
// A plain gradient, large enough to be cropped and filtered.
export function image(width=320,height=240,tint=[190,120,80]) {
  const rows=Buffer.alloc((width*3+1)*height);
  for(let y=0;y<height;y++)for(let x=0;x<width;x++)for(let c=0;c<3;c++)rows[y*(width*3+1)+1+x*3+c]=Math.round(tint[c]*(.5+.5*x/width)+(y*40/height));
  const chunk=(type,data)=>{const body=Buffer.concat([Buffer.from(type),data]),out=Buffer.alloc(body.length+8);out.writeUInt32BE(data.length);body.copy(out,4);out.writeUInt32BE(crc32(body),body.length+4);return out;};
  const head=Buffer.alloc(13);head.writeUInt32BE(width);head.writeUInt32BE(height,4);head.set([8,2,0,0,0],8);
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',head),chunk('IDAT',deflateSync(rows)),chunk('IEND',Buffer.alloc(0))]);
}
export const picture=(name,...size)=>({name,mimeType:'image/png',buffer:image(...size)});
export const text=(name,content,mimeType='text/plain')=>({name,mimeType,buffer:Buffer.from(content)});
// One second of a quiet tone.
export function tone(seconds=1,rate=8000) {
  const data=Buffer.alloc(seconds*rate*2);for(let i=0;i<seconds*rate;i++)data.writeInt16LE(Math.round(Math.sin(i*440*2*Math.PI/rate)*3000),i*2);
  const head=Buffer.alloc(44);head.write('RIFF');head.writeUInt32LE(36+data.length,4);head.write('WAVEfmt ',8);head.writeUInt32LE(16,16);head.writeUInt16LE(1,20);head.writeUInt16LE(1,22);head.writeUInt32LE(rate,24);head.writeUInt32LE(rate*2,28);head.writeUInt16LE(2,32);head.writeUInt16LE(16,34);head.write('data',36);head.writeUInt32LE(data.length,40);
  return Buffer.concat([head,data]);
}
