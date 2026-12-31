import { preparePhoto } from './model';

/* Reads printed text out of pictures and scanned pages. It runs in this browser: the engine and its
   English and Portuguese word lists come from your own server, and the picture never leaves the device. */
const pageLimit=20;
async function engine(report) {
  const {createWorker}=(await import('tesseract.js/dist/tesseract.esm.min.js')).default;
  return createWorker(['eng','por'],1,{workerPath:'/ocr/worker.min.js',corePath:'/ocr/core',langPath:'/ocr/lang',workerBlobURL:false,cacheMethod:'none',logger:({status,progress})=>status==='recognizing text'&&report(progress)});
}
const toBlob=canvas=>new Promise((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error('This page could not be drawn.')),'image/jpeg',.9));
async function* pagesOf(file) {
  if(!/\.pdf$/i.test(file.name)){yield {blob:await preparePhoto(file),total:1};return;}
  const {openPdf}=await import('./documents');
  const pdf=await openPdf(await file.arrayBuffer());
  try{
    for(let number=1;number<=Math.min(pdf.numPages,pageLimit);number++){
      const page=await pdf.getPage(number);
      const base=page.getViewport({scale:1});
      const viewport=page.getViewport({scale:Math.min(3,2200/Math.max(base.width,base.height))});
      const canvas=document.createElement('canvas');
      canvas.width=Math.round(viewport.width);canvas.height=Math.round(viewport.height);
      await page.render({canvas,viewport}).promise;
      yield {blob:await toBlob(canvas),total:pdf.numPages};
      page.cleanup();canvas.width=0;
    }
  }finally{await pdf.loadingTask.destroy();}
}
export async function readScan(file,report=()=>{}) {
  const pages=[],text=[],doubts=[];
  let worker,total=1;
  try{
    for await(const page of pagesOf(file)){
      total=page.total;
      const place=total>1?'Reading page '+(pages.length+1)+' of '+Math.min(total,pageLimit):'Reading the picture';
      report(place+'…');
      worker??=await engine(progress=>report(place+'… '+Math.round(progress*100)+'%')).catch(()=>{throw new Error('The text reader could not start. Check your connection, or type the text in yourself.');});
      const {data}=await worker.recognize(page.blob,{},{text:true,blocks:true});
      pages.push(page.blob);text.push(data.text.trim());
      for(const block of data.blocks||[])for(const paragraph of block.paragraphs)for(const line of paragraph.lines)for(const word of line.words)if(word.confidence<65&&/[\p{L}\p{N}]/u.test(word.text))doubts.push(word.text);
    }
  }finally{await worker?.terminate();}
  return {text:text.join('\n\n').trim(),pages,doubts:[...new Set(doubts)],unread:Math.max(0,total-pageLimit)};
}
// Shrinks pages for the optional AI reading of handwriting.
export async function forProvider(pages) {
  return Promise.all(pages.slice(0,4).map(async blob=>{
    const small=await preparePhoto(new File([blob],'page.jpg',{type:'image/jpeg'}),1600);
    return new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(new Error('This picture could not be prepared.'));reader.readAsDataURL(small);});
  }));
}
