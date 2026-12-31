// Writes a small PDF that places JPEG images at exact print sizes. Sizes are in inches.
export async function imagesToPdf(pages) {
  const encoder=new TextEncoder();
  const parts=[];const offsets=[];let length=0;
  const push=part=>{const bytes=typeof part==='string'?encoder.encode(part):part;parts.push(bytes);length+=bytes.length;};
  const object=(id,...body)=>{offsets[id]=length;push(id+' 0 obj\n');body.forEach(push);push('\nendobj\n');};
  push('%PDF-1.4\n%\u00e2\u00e3\n');
  const ids=pages.map((_,index)=>3+index*3);
  object(1,'<< /Type /Catalog /Pages 2 0 R >>');
  object(2,`<< /Type /Pages /Count ${pages.length} /Kids [${ids.map(id=>id+' 0 R').join(' ')}] >>`);
  for(const [index,page] of pages.entries()){
    const id=ids[index],w=Math.round(page.width*7200)/100,h=Math.round(page.height*7200)/100;
    const blob=await new Promise(resolve=>page.canvas.toBlob(resolve,'image/jpeg',.94));
    const image=new Uint8Array(await blob.arrayBuffer());
    const drawing=`q ${w} 0 0 ${h} 0 0 cm /Im0 Do Q`;
    object(id,`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${w} ${h}] /Resources << /XObject << /Im0 ${id+1} 0 R >> >> /Contents ${id+2} 0 R >>`);
    object(id+1,`<< /Type /XObject /Subtype /Image /Width ${page.canvas.width} /Height ${page.canvas.height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${image.length} >>\nstream\n`,image,'\nendstream');
    object(id+2,`<< /Length ${drawing.length} >>\nstream\n${drawing}\nendstream`);
  }
  const start=length;
  push(`xref\n0 ${offsets.length}\n0000000000 65535 f \n`+offsets.slice(1).map(offset=>String(offset).padStart(10,'0')+' 00000 n \n').join(''));
  push(`trailer\n<< /Size ${offsets.length} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`);
  return new Blob(parts,{type:'application/pdf'});
}
export async function shareImage(blob,name) {
  const file=new File([blob],name,{type:blob.type});
  if(!navigator.canShare?.({files:[file]}))return false;
  try{await navigator.share({files:[file]});}catch(error){if(error.name!=='AbortError')throw error;}
  return true;
}
export const canShareFiles=()=>{try{return Boolean(navigator.canShare?.({files:[new File([''],'a.png',{type:'image/png'})]}));}catch{return false;}};
