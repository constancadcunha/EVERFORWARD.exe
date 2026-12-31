import { randomBytes, randomUUID } from 'node:crypto';
import { z } from 'zod';

// Only these kinds can be shared, and only the parts listed in `partsOf`. Notes, tags, moods, dates of private things and
// links to other records never leave the workspace.
export const shareable=['photostrip','vision','collage','book','movie','series','album','article','recipe','favorite'];
const photo=/^image\/(png|jpeg|webp|gif)$/;
const escape=text=>String(text??'').replace(/[&<>"']/g,letter=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[letter]);
const webLink=address=>/^https?:\/\//.test(address||'')?address:'';
function partsOf(record) {
  const picture=['photostrip','vision'].includes(record.kind)?record.asset:record.assets?.[0]||'';
  const base={title:record.title,picture};
  if(record.kind==='recipe'){
    const {servings,ingredients=[],steps=''}=record.data||{};
    return {...base,detail:servings?'Serves '+servings:'',ingredients:ingredients.map(row=>[row.quantity,row.unit,row.item].filter(Boolean).join(' ')).filter(Boolean),steps:steps.split('\n').map(step=>step.trim()).filter(Boolean)};
  }
  if(record.kind==='article')return {...base,detail:record.creator||'',link:webLink(record.url)};
  if(['book','movie','series','album','favorite'].includes(record.kind))return {...base,detail:record.creator||''};
  return base;
}
const page=(title,body)=>`<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex,nofollow,noarchive"><title>${escape(title)}</title><style>
*{box-sizing:border-box}body{margin:0;padding:clamp(12px,4vw,48px);background:#cbdbe5;color:#26394a;font:17px/1.55 Georgia,"Times New Roman",serif}
main{max-width:980px;margin:auto;background:#fbf6ea;border:2px solid #26394a}header{padding:9px 14px;background:#26394a;color:#fff;font:13px ui-monospace,Menlo,Consolas,monospace}
h1{margin:0;padding:26px 24px 4px;font-weight:500;font-size:clamp(28px,6vw,44px);line-height:1.15;overflow-wrap:anywhere}.items{display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:22px;padding:22px 24px 28px}.items.one{grid-template-columns:1fr}
article{min-width:0}img{display:block;width:100%;height:auto;border:1px solid #a0afb4;background:#fff}.one img{max-width:760px;max-height:82vh;width:auto;max-width:100%;margin:auto}h2{margin:10px 0 0;font-size:18px;line-height:1.3;overflow-wrap:anywhere}.one h2{font-size:22px}p{margin:2px 0}a{color:#294d6b}footer{padding:12px 24px;border-top:1px solid #a0afb4;font-size:14px}
</style></head><body><main><header>shared_page.txt</header>${body}<footer>Someone shared this page with you from EVERFORWARD.exe.</footer></main></body></html>`;

// Pages someone chose to share. The address holds a random token, and only its digest is stored.
export function shareService({app,query,hash,problem,files,records,needAccount,photoTypes,dropUnused}) {
  const rows=owner=>query('SELECT id,title,items,asset,created,expires FROM shares WHERE owner=? ORDER BY created DESC').all(owner).map(row=>({...row,items:JSON.parse(row.items)}));
  const visible=(owner,ids)=>{const found=new Map(records(owner).map(record=>[record.id,record]));return ids.map(id=>found.get(id)).filter(record=>record&&shareable.includes(record.kind)&&!record.data?.private);};
  app.get('/api/shares',needAccount,(req,res)=>res.json(rows(req.owner)));
  app.post('/api/shares',needAccount,(req,res)=>{
    const {title,items,asset,days}=z.object({title:z.string().trim().min(1).max(200),items:z.array(z.uuid()).max(200).default([]),asset:z.uuid().or(z.literal('')).default(''),days:z.number().int().min(0).max(365).default(30)}).parse(req.body);
    if(!items.length&&!asset)throw problem(400,'Choose something to share.');
    if(visible(req.owner,items).length!==new Set(items).size)throw problem(400,'One of these can’t be shared. Private entries always stay private.');
    if(asset&&!photoTypes.includes(files.find(req.owner,asset)?.type))throw problem(400,'That image is unavailable.');
    if(rows(req.owner).length>=100)throw problem(409,'You have 100 shared pages. Stop sharing one before adding another.');
    const token=randomBytes(32).toString('hex'),id=randomUUID();
    query('INSERT INTO shares (id,owner,digest,title,items,asset,created,expires) VALUES (?,?,?,?,?,?,?,?)').run(id,req.owner,hash(token),title,JSON.stringify([...new Set(items)]),asset,Date.now(),days?Date.now()+days*86400000:null);
    res.status(201).json({id,path:'/shared/'+token});
  });
  app.delete('/api/shares/:id',needAccount,(req,res)=>{
    const row=query('SELECT asset FROM shares WHERE owner=? AND id=?').get(req.owner,req.params.id);
    if(!row)throw problem(404,'This page is no longer shared.');
    query('DELETE FROM shares WHERE owner=? AND id=?').run(req.owner,req.params.id);
    if(row.asset)dropUnused(req.owner,[row.asset]);
    res.json({});
  });
  function open(token) {
    const row=/^[a-f0-9]{64}$/.test(token)&&query('SELECT owner,title,items,asset FROM shares WHERE digest=? AND (expires IS NULL OR expires>?)').get(hash(token),Date.now());
    if(!row)return null;
    const items=visible(row.owner,JSON.parse(row.items)).map(partsOf);
    return items.length||row.asset?{...row,items,pictures:new Set([row.asset,...items.map(item=>item.picture)].filter(Boolean))}:null;
  }
  const guard=res=>res.set({'Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow, noarchive','Content-Security-Policy':"default-src 'none'; img-src 'self'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'"});
  app.get('/shared/:token',(req,res)=>{
    guard(res);
    const share=open(req.params.token);
    if(!share)return res.status(404).send(page('Page unavailable','<h1>This page isn’t shared any more.</h1><p style="padding:0 24px 24px">The link may have expired, or the person who made it turned it off.</p>'));
    const image=(id,alt)=>`<img src="/shared/${req.params.token}/${id}" alt="${escape(alt)}">`;
    const cards=[...(share.asset?[`<article>${image(share.asset,share.title)}</article>`]:[]),...share.items.map(item=>`<article>${item.picture?image(item.picture,item.title):''}<h2>${item.link?`<a href="${escape(item.link)}" rel="noopener noreferrer">${escape(item.title)}</a>`:escape(item.title)}</h2>${item.detail?`<p>${escape(item.detail)}</p>`:''}${item.ingredients?.length?`<ul>${item.ingredients.map(line=>`<li>${escape(line)}</li>`).join('')}</ul>`:''}${item.steps?.length?`<ol>${item.steps.map(line=>`<li>${escape(line)}</li>`).join('')}</ol>`:''}</article>`)];
    res.send(page(share.title,`<h1>${escape(share.title)}</h1><div class="items${cards.length===1?' one':''}">${cards.join('')}</div>`));
  });
  app.get('/shared/:token/:file',(req,res)=>{
    guard(res);
    const share=open(req.params.token);
    const asset=share?.pictures.has(req.params.file)&&files.find(share.owner,req.params.file);
    if(!asset||!photo.test(asset.type))return res.status(404).type('text/plain').send('Image unavailable.');
    files.send(share.owner,{...asset,name:'photo'},req,res,true);
  });
  return {holds:(owner,id)=>Boolean(query('SELECT 1 FROM shares WHERE owner=? AND asset=?').get(owner,id)),sweep:()=>query('DELETE FROM shares WHERE expires IS NOT NULL AND expires<?').run(Date.now())};
}
