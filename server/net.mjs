import http from 'node:http';
import https from 'node:https';
import { lookup as resolveHost } from 'node:dns';
import { BlockList, isIP } from 'node:net';
import { XMLParser } from 'fast-xml-parser';

// People can add their own feed, calendar and recipe addresses, so every outbound request goes through here.
// Addresses on this machine or its private network are refused at connection time, including after redirects.
const blocked=new BlockList();
for(const [address,bits] of [['0.0.0.0',8],['10.0.0.0',8],['100.64.0.0',10],['127.0.0.0',8],['169.254.0.0',16],['172.16.0.0',12],['192.0.0.0',24],['192.0.2.0',24],['192.168.0.0',16],['198.18.0.0',15],['198.51.100.0',24],['203.0.113.0',24],['224.0.0.0',4],['240.0.0.0',4]])blocked.addSubnet(address,bits,'ipv4');
for(const [address,bits] of [['::',96],['64:ff9b::',96],['100::',64],['2001:db8::',32],['2002::',16],['fc00::',7],['fe80::',10],['ff00::',8]])blocked.addSubnet(address,bits,'ipv6');
const allowPrivate=process.env.EVERFORWARD_ALLOW_PRIVATE_FETCH==='1';
export function isPrivate(address) {
  const mapped=address.toLowerCase().match(/^::ffff:(.+)$/)?.[1];
  if(mapped)return isIP(mapped)!==4||isPrivate(mapped);
  return blocked.check(address,isIP(address)===6?'ipv6':'ipv4');
}
function guardedLookup(hostname,options,callback) {
  resolveHost(hostname,{...options,all:true},(error,addresses)=>{
    if(error)return callback(error);
    if(!addresses.length||!allowPrivate&&addresses.some(item=>isPrivate(item.address)))return callback(new Error('Address not allowed'));
    if(options.all)callback(null,addresses);else callback(null,addresses[0].address,addresses[0].family);
  });
}
export async function fetchPublic(address,{limit=2*1024*1024,accept='*/*',hops=4,timeout=9000}={}) {
  const url=new URL(address);
  if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw new Error('Address not allowed');
  const host=url.hostname.replace(/^\[|\]$/g,'');
  if(!allowPrivate&&isIP(host)&&isPrivate(host))throw new Error('Address not allowed');
  const result=await new Promise((resolve,reject)=>{
    const request=(url.protocol==='https:'?https:http).get(url,{lookup:guardedLookup,signal:AbortSignal.timeout(timeout),headers:{'User-Agent':'PersonalOrganizer/0.2',Accept:accept,'Accept-Encoding':'identity'}},response=>{
      if([301,302,303,307,308].includes(response.statusCode)&&response.headers.location){response.resume();resolve({redirect:new URL(response.headers.location,url).href});return;}
      if(response.statusCode!==200){response.resume();reject(new Error('Source returned '+response.statusCode));return;}
      const chunks=[];let size=0;
      response.on('data',chunk=>{size+=chunk.length;if(size>limit)request.destroy(new Error('Source is too large'));else chunks.push(chunk);});
      response.on('end',()=>resolve({body:Buffer.concat(chunks),type:response.headers['content-type']||'',url:url.href}));
      response.on('error',reject);
    });
    request.on('error',reject);
  });
  if(!result.redirect)return result;
  if(hops<=0)throw new Error('Too many redirects');
  return fetchPublic(result.redirect,{limit,accept,hops:hops-1,timeout});
}
// One request with any method, for services a person signs in to. Redirects are handed back, so a password never follows one by itself.
export async function sendRequest(address,{method='GET',headers={},body,limit=8*1024*1024,timeout=15000}={}) {
  const url=new URL(address);
  if(!(url.protocol==='https:'||allowPrivate&&url.protocol==='http:')||url.username||url.password)throw new Error('Address not allowed');
  const host=url.hostname.replace(/^\[|\]$/g,'');
  if(!allowPrivate&&isIP(host)&&isPrivate(host))throw new Error('Address not allowed');
  return new Promise((resolve,reject)=>{
    const request=(url.protocol==='https:'?https:http).request(url,{method,lookup:guardedLookup,signal:AbortSignal.timeout(timeout),headers:{'User-Agent':'PersonalOrganizer/0.2','Accept-Encoding':'identity',...headers,...(body===undefined?{}:{'Content-Length':Buffer.byteLength(body)})}},response=>{
      const chunks=[];let size=0;
      response.on('data',chunk=>{size+=chunk.length;if(size>limit)request.destroy(new Error('Source is too large'));else chunks.push(chunk);});
      response.on('end',()=>resolve({status:response.statusCode,headers:response.headers,text:Buffer.concat(chunks).toString('utf8')}));
      response.on('error',reject);
    });
    request.on('error',reject);
    request.end(body);
  });
}
export async function fetchJson(address,options) {
  const read=async()=>JSON.parse((await fetchPublic(address,{accept:'application/json',...options})).body.toString('utf8'));
  // Open catalogs answer 503 when questions come too quickly, so wait a moment and ask once more.
  try{return await read();}
  catch(error){if(error.message!=='Source returned 503')throw error;await new Promise(resolve=>setTimeout(resolve,1200));return read();}
}

const entities={amp:'&',quot:'"',apos:"'",lt:'<',gt:'>',nbsp:' ',rsquo:'’',lsquo:'‘',ldquo:'“',rdquo:'”',ndash:'–',mdash:'—',hellip:'…',eacute:'é'};
export function plainText(value) {
  const decode=text=>text.replace(/&(#x?[0-9a-f]+|[a-z]+);/gi,(whole,code)=>{
    if(code[0]!=='#')return entities[code.toLowerCase()]??whole;
    const point=/^#x/i.test(code)?parseInt(code.slice(2),16):Number(code.slice(1));
    return point>31&&point<0x110000?String.fromCodePoint(point):'';
  });
  return decode(decode(String(value??'')).replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi,' ').replace(/<[^>]*>/g,' ')).replace(/\s+/g,' ').trim();
}
const parser=new XMLParser({ignoreAttributes:false,attributeNamePrefix:'@',processEntities:false,parseTagValue:false,maxNestedTags:60});
const list=value=>Array.isArray(value)?value:value===undefined||value===''?[]:[value];
const textOf=value=>plainText(typeof value==='object'?value?.['#text']:value);
export function parseFeed(xml,{limit=12}={}) {
  if(/<!DOCTYPE/i.test(xml.slice(0,2000)))throw new Error('Unsupported feed format');
  const root=parser.parse(xml);
  const channel=root?.rss?.channel||root?.['rdf:RDF'];
  const items=channel?list(channel.item||root['rdf:RDF']?.item):list(root?.feed?.entry);
  return {
    title:textOf(channel?.title||channel?.channel?.title||root?.feed?.title).slice(0,120),
    articles:items.flatMap(item=>{
      const links=list(item.link);
      const address=typeof links[0]==='string'?links[0]:(links.find(link=>link['@rel']==='alternate')||links[0])?.['@href']||links[0]?.['#text'];
      try{
        const link=new URL(plainText(address));
        if(!['http:','https:'].includes(link.protocol)||!textOf(item.title))return [];
        const published=Date.parse(textOf(item.pubDate||item.published||item.updated||item['dc:date']));
        return [{title:textOf(item.title).slice(0,300),url:link.href,summary:textOf(item.description||item.summary).slice(0,280),
          published:Number.isFinite(published)?new Date(published).toISOString():null}];
      }catch{return [];}
    }).slice(0,limit),
  };
}

// Publisher feeds offered in the Gazette. Each headline links to the original publication.
export const publishers=[
  ['bbc-world','BBC World','World','https://feeds.bbci.co.uk/news/world/rss.xml'],
  ['new-yorker','The New Yorker','Culture','https://www.newyorker.com/feed/latest/rss'],
  ['guardian-world','The Guardian · World','World','https://www.theguardian.com/world/rss'],
  ['guardian-politics','The Guardian · Politics','Politics','https://www.theguardian.com/politics/rss'],
  ['bbc-business','BBC Business','Business','https://feeds.bbci.co.uk/news/business/rss.xml'],
  ['guardian-economics','The Guardian · Economics','Economics','https://www.theguardian.com/business/economics/rss'],
  ['bbc-technology','BBC Technology','Technology','https://feeds.bbci.co.uk/news/technology/rss.xml'],
  ['ars-technica','Ars Technica','Technology','https://feeds.arstechnica.com/arstechnica/index'],
  ['bbc-science','BBC Science and environment','Science','https://feeds.bbci.co.uk/news/science_and_environment/rss.xml'],
  ['nature','Nature','Science','https://www.nature.com/nature.rss'],
  ['guardian-books','The Guardian · Books','Literature','https://www.theguardian.com/books/rss'],
  ['lithub','Literary Hub','Literature','https://lithub.com/feed/'],
  ['guardian-film','The Guardian · Film','Cinema','https://www.theguardian.com/film/rss'],
  ['guardian-art','The Guardian · Art and design','Arts','https://www.theguardian.com/artanddesign/rss'],
  ['guardian-architecture','The Guardian · Architecture','Architecture','https://www.theguardian.com/artanddesign/architecture/rss'],
  ['dezeen','Dezeen','Design','https://www.dezeen.com/feed/'],
  ['guardian-environment','The Guardian · Environment','Environment','https://www.theguardian.com/environment/rss'],
  ['guardian-careers','The Guardian · Work and careers','Career','https://www.theguardian.com/money/work-and-careers/rss'],
  ['guardian-opinion','The Guardian · Opinion','Culture','https://www.theguardian.com/commentisfree/rss',true],
].map(([id,name,topic,url,opinion=false])=>({id,name,topic,url,opinion}));
const editions=new Map();
export async function readFeed(url,maxAge=10*60*1000) {
  const kept=editions.get(url);
  if(kept&&Date.now()-kept.at<maxAge)return kept.pending;
  const pending=(async()=>{
    try{return {...parseFeed((await fetchPublic(url,{accept:'application/rss+xml, application/atom+xml, text/xml'})).body.toString('utf8')),retrieved:new Date().toISOString()};}
    catch{return {title:'',articles:[],error:true,retrieved:new Date().toISOString()};}
  })();
  if(editions.size>400)editions.delete(editions.keys().next().value);
  editions.set(url,{at:Date.now(),pending});
  const result=await pending;
  if(result.error)editions.set(url,{at:Date.now()-maxAge+60000,pending}); // Try a failed publisher again after a minute.
  return result;
}

const tmdb=process.env.EVERFORWARD_TMDB_KEY;
// Apple gives the year of the ebook edition, which is rarely the year of the book, so it is left out.
async function findBooks(query) {
  const {results=[]}=await fetchJson(`https://itunes.apple.com/search?media=ebook&entity=ebook&limit=6&term=${query}`);
  return results.filter(item=>item.trackName).map(item=>({title:item.trackName,creator:item.artistName||'',category:item.genres?.find(name=>name!=='Books')||'',url:item.trackViewUrl,cover:(item.artworkUrl100||'').replace('100x100bb','600x600bb')}));
}
// Its album dates can belong to a reissue, so those are left out too.
async function findAlbums(query) {
  const {results=[]}=await fetchJson(`https://itunes.apple.com/search?media=music&entity=album&limit=6&term=${query}`);
  return results.filter(item=>item.collectionName).map(item=>({title:item.collectionName,creator:item.artistName||'',category:item.primaryGenreName||'',url:item.collectionViewUrl,cover:(item.artworkUrl100||'').replace('100x100bb','600x600bb')}));
}
// A page’s own title, description and author, the same details it offers when someone shares it. Never its text.
export async function readPage(address) {
  const page=await fetchPublic(address,{accept:'text/html',limit:4*1024*1024});
  if(!/html/i.test(page.type))throw new Error('Not a page');
  const charset=/charset=["']?([\w-]+)/i.exec(page.type)?.[1]||/<meta[^>]+charset=["']?([\w-]+)/i.exec(page.body.subarray(0,3000).toString('latin1'))?.[1]||'utf-8';
  let html;try{html=new TextDecoder(charset).decode(page.body);}catch{html=page.body.toString('utf8');}
  html=html.split(/<\/head\s*>/i)[0].slice(0,600000).replace(/<(script|style)\b[\s\S]*?<\/\1\s*>/gi,'');
  const said=new Map();
  for(const [tag] of html.matchAll(/<meta\b[^>]*>/gi)){
    const part=name=>{const found=tag.match(new RegExp('\\s'+name+'\\s*=\\s*(?:"([^"]*)"|\'([^\']*)\')','i'));return found?.[1]??found?.[2]??'';};
    const name=(part('property')||part('name')).toLowerCase();
    if(name&&!said.has(name))said.set(name,plainText(part('content')));
  }
  const first=(...names)=>names.map(name=>said.get(name)).find(Boolean)||'';
  const author=first('author','article:author');
  return {url:page.url,title:(first('og:title','twitter:title')||plainText(html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1])).slice(0,300),description:first('og:description','description','twitter:description').slice(0,600),site:first('og:site_name').slice(0,80)||new URL(page.url).hostname.replace(/^www\./,''),author:/^https?:/.test(author)?'':author.slice(0,160)};
}
export const lookups={book:true,album:true,series:true,movie:true};
export async function lookupMedia(kind,text) {
  const query=encodeURIComponent(text);
  if(kind==='book'){
    let docs=[],failed=false;
    try{({docs=[]}=await fetchJson(`https://openlibrary.org/search.json?q=${query}&limit=6&fields=title,author_name,first_publish_year,number_of_pages_median,cover_i,isbn,subject,key`,{timeout:6000}));}catch{failed=true;}
    // Open Library knows more, but Apple’s book catalog answers when it is out of reach or has nothing.
    if(!docs.length){const books=await findBooks(query).catch(error=>{if(failed)throw error;return [];});if(books.length||failed)return {source:'Apple Books',results:books};}
    return {source:'Open Library',results:docs.map(item=>({title:item.title,creator:item.author_name?.[0]||'',year:item.first_publish_year,pages:item.number_of_pages_median,isbn:item.isbn?.[0],url:'https://openlibrary.org'+item.key,cover:item.cover_i?`https://covers.openlibrary.org/b/id/${item.cover_i}-L.jpg`:''}))};
  }
  if(kind==='album'){
    let groups=[],failed=false;
    try{({['release-groups']:groups=[]}=await fetchJson(`https://musicbrainz.org/ws/2/release-group?query=${query}&limit=6&fmt=json`,{timeout:6000}));}catch{failed=true;}
    if(!groups.length){const albums=await findAlbums(query).catch(error=>{if(failed)throw error;return [];});if(albums.length||failed)return {source:'Apple Music',results:albums};}
    return {source:'MusicBrainz',results:groups.map(item=>({title:item.title,creator:item['artist-credit']?.map(part=>part.name).join(', ')||'',year:Number(item['first-release-date']?.slice(0,4))||undefined,url:'https://musicbrainz.org/release-group/'+item.id,cover:`https://coverartarchive.org/release-group/${item.id}/front-500`}))};
  }
  if(kind==='series'){
    const found=await fetchJson(`https://api.tvmaze.com/search/shows?q=${query}`);
    return {source:'TVmaze',results:found.slice(0,6).map(({show})=>({title:show.name,creator:show.network?.name||show.webChannel?.name||'',category:show.genres?.[0]||'',synopsis:plainText(show.summary).slice(0,2000),year:Number(show.premiered?.slice(0,4))||undefined,url:show.url,cover:show.image?.original||show.image?.medium||''}))};
  }
  if(kind==='movie'){
    if(!tmdb)return {source:'Wikidata',results:await findFilms(text)};
    const {results=[]}=await fetchJson(`https://api.themoviedb.org/3/search/movie?query=${query}&api_key=${encodeURIComponent(tmdb)}`);
    return {source:'TMDB',results:results.slice(0,6).map(item=>({title:item.title,creator:'',synopsis:item.overview||'',year:Number(item.release_date?.slice(0,4))||undefined,url:'https://www.themoviedb.org/movie/'+item.id,cover:item.poster_path?'https://image.tmdb.org/t/p/w500'+item.poster_path:''}))};
  }
  return null;
}
// Film details from Wikidata, which needs no key. It holds facts, not posters.
const wikidata='https://www.wikidata.org/w/api.php?format=json&';
const claim=(item,property)=>(item.claims?.[property]||[]).filter(entry=>entry.rank!=='deprecated').map(entry=>entry.mainsnak?.datavalue?.value).filter(Boolean);
const yearsOf=item=>claim(item,'P577').map(value=>Number(value.time?.slice(1,5))).filter(Boolean);
async function readItems(ids,props) {
  if(!ids.length)return {};
  return (await fetchJson(wikidata+`action=wbgetentities&languages=en&props=${props}&ids=${ids.join('%7C')}`,{limit:12*1024*1024})).entities||{};
}
async function searchItems(text,classes) {
  const search=encodeURIComponent(text+' haswbstatement:'+classes.map(id=>'P31='+id).join('|'));
  const {query}=await fetchJson(wikidata+`action=query&list=search&srlimit=6&srsearch=${search}`);
  const ids=(query?.search||[]).map(item=>item.title).filter(id=>/^Q\d+$/.test(id));
  const items=await readItems(ids,'labels%7Cclaims%7Cdescriptions');
  return ids.map(id=>items[id]).filter(item=>item?.labels?.en);
}
const filmClasses=['Q11424','Q20650540','Q24869','Q202866','Q506240','Q24862','Q93204'];
const seriesClasses=['Q5398426','Q1259759','Q63952888','Q117467246','Q526877'];
async function findFilms(text) {
  const found=await searchItems(text,filmClasses);
  const linked=[...new Set(found.flatMap(item=>[...claim(item,'P57').slice(0,2),...claim(item,'P136').slice(0,1),...claim(item,'P161').slice(0,5)].map(value=>value.id)))].slice(0,50);
  const names=await readItems(linked,'labels');
  const name=value=>names[value.id]?.labels?.en?.value||'';
  return found.map(item=>({title:item.labels.en.value,creator:claim(item,'P57').slice(0,2).map(name).filter(Boolean).join(', '),year:yearsOf(item).sort()[0],minutes:Math.round(Number(claim(item,'P2047')[0]?.amount))||undefined,category:claim(item,'P136').slice(0,1).map(name).join('').replace(/ film$/,''),cast:claim(item,'P161').slice(0,5).map(name).filter(Boolean),url:'https://www.wikidata.org/wiki/'+item.id,cover:''}));
}
const videoId=/^[\w-]{11}$/;
const plainTitle=text=>text.toLowerCase().normalize('NFKD').replace(/[^\p{L}\p{N}]+/gu,' ').trim();
// YouTube says who published a video, so the person watching can judge the source.
export async function describeVideo(id) {
  if(!videoId.test(id))throw new Error('Unknown video');
  const video=await fetchJson('https://www.youtube.com/oembed?format=json&url='+encodeURIComponent('https://www.youtube.com/watch?v='+id));
  return {id,title:plainText(video.title).slice(0,200),channel:plainText(video.author_name).slice(0,100)};
}
export async function findTrailer({title,year,kind}) {
  let ids=[],source='Wikidata';
  if(tmdb){
    source='TMDB';const type=kind==='series'?'tv':'movie',key='api_key='+encodeURIComponent(tmdb);
    const {results=[]}=await fetchJson(`https://api.themoviedb.org/3/search/${type}?query=${encodeURIComponent(title)}${year?(type==='tv'?'&first_air_date_year=':'&year=')+year:''}&${key}`);
    if(results[0]){
      const {results:videos=[]}=await fetchJson(`https://api.themoviedb.org/3/${type}/${results[0].id}/videos?${key}`);
      ids=videos.filter(video=>video.site==='YouTube'&&video.type==='Trailer'&&video.official).map(video=>video.key);
    }
  }
  if(!ids.length){
    source='Wikidata';
    const wanted=plainTitle(title);
    const found=(await searchItems(title,kind==='series'?seriesClasses:filmClasses)).filter(item=>plainTitle(item.labels.en.value)===wanted&&(!year||!yearsOf(item).length||yearsOf(item).some(value=>Math.abs(value-year)<=1)));
    ids=found.flatMap(item=>claim(item,'P1651')).filter(id=>typeof id==='string');
  }
  const videos=(await Promise.all(ids.filter(id=>videoId.test(id)).slice(0,4).map(id=>describeVideo(id).catch(()=>null)))).filter(Boolean);
  // A linked video can be a clip or an interview, so anything that calls itself a trailer goes first.
  videos.sort((a,b)=>Number(/trailer|teaser/i.test(b.title))-Number(/trailer|teaser/i.test(a.title)));
  return {source,videos};
}
// Apple's public catalog offers a short official preview of each song. Whole songs stay in the service you use.
const previewHost=/^https:\/\/audio-ssl\.itunes\.apple\.com\//;
export async function findTracks({title,artist,id}) {
  let album=id;
  if(!album){
    const {results=[]}=await fetchJson('https://itunes.apple.com/search?media=music&entity=album&limit=10&term='+encodeURIComponent([artist,title].filter(Boolean).join(' ')));
    const wanted=plainTitle(title),singer=plainTitle(artist||'');
    const near=item=>plainTitle(item.collectionName||'').startsWith(wanted)&&(!singer||plainTitle(item.artistName||'').includes(singer)||singer.includes(plainTitle(item.artistName||'')));
    const match=results.find(item=>plainTitle(item.collectionName||'')===wanted&&near(item))||results.find(near);
    if(!match)return null;
    album=match.collectionId;
  }
  const {results=[]}=await fetchJson(`https://itunes.apple.com/lookup?entity=song&limit=80&id=${Number(album)}`);
  const about=results.find(item=>item.wrapperType==='collection');
  if(!about)return null;
  return {id:about.collectionId,title:about.collectionName,artist:about.artistName,genre:about.primaryGenreName||'',year:Number(about.releaseDate?.slice(0,4))||undefined,url:about.collectionViewUrl,cover:(about.artworkUrl100||'').replace('100x100bb','600x600bb'),source:'Apple Music',
    tracks:results.filter(item=>item.wrapperType==='track').map(item=>({title:item.trackName.slice(0,300),seconds:Math.round(item.trackTimeMillis/1000)||undefined,preview:previewHost.test(item.previewUrl||'')?item.previewUrl:''}))};
}
const coverHosts=['covers.openlibrary.org','coverartarchive.org','static.tvmaze.com','image.tmdb.org'];
const appleArt=/^is\d+-ssl\.mzstatic\.com$/;
export async function fetchCover(address) {
  const url=new URL(address);
  if(url.protocol!=='https:'||!coverHosts.includes(url.hostname)&&!appleArt.test(url.hostname))throw new Error('Address not allowed');
  return (await fetchPublic(url.href,{limit:8*1024*1024,accept:'image/*',timeout:15000})).body;
}
const conditions={0:'Clear',1:'Mostly clear',2:'Partly cloudy',3:'Overcast',45:'Fog',48:'Fog',51:'Light drizzle',53:'Drizzle',55:'Drizzle',61:'Light rain',63:'Rain',65:'Heavy rain',71:'Light snow',73:'Snow',75:'Heavy snow',80:'Showers',81:'Showers',82:'Heavy showers',95:'Thunderstorm',96:'Thunderstorm',99:'Thunderstorm'};
const forecasts=new Map();
export async function findPlaces(place,count=5) {
  // The service matches one name at a time, so the country only helps to choose between the answers.
  const [name,...rest]=place.split(',').map(part=>part.trim());
  const {results=[]}=await fetchJson(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(name)}&count=${rest.length?20:count}`);
  const hint=rest.join(' ').toLowerCase();
  const fits=spot=>[spot.country,spot.country_code,spot.admin1].some(part=>part&&hint.includes(part.toLowerCase()));
  return (hint?[...results.filter(fits),...results.filter(spot=>!fits(spot))]:results).slice(0,count);
}
export async function readWeather(place) {
  const key=place.trim().toLowerCase();
  const kept=forecasts.get(key);
  if(kept&&Date.now()-kept.at<30*60*1000)return kept.value;
  const spot=(await findPlaces(place,1))[0];
  if(!spot)return null;
  const data=await fetchJson(`https://api.open-meteo.com/v1/forecast?latitude=${spot.latitude}&longitude=${spot.longitude}&current=temperature_2m,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=auto&forecast_days=1`);
  const value={place:spot.name,country:spot.country||'',lat:spot.latitude,lon:spot.longitude,now:data.current?.temperature_2m,condition:conditions[data.current?.weather_code]||'',high:data.daily?.temperature_2m_max?.[0],low:data.daily?.temperature_2m_min?.[0],rain:data.daily?.precipitation_probability_max?.[0],source:'Open-Meteo'};
  if(forecasts.size>300)forecasts.clear();
  forecasts.set(key,{at:Date.now(),value});
  return value;
}
function findRecipe(node) {
  if(Array.isArray(node)){for(const item of node){const found=findRecipe(item);if(found)return found;}return null;}
  if(!node||typeof node!=='object')return null;
  if([].concat(node['@type']||[]).includes('Recipe'))return node;
  return node['@graph']?findRecipe(node['@graph']):null;
}
const isoMinutes=value=>{const match=String(value||'').match(/^P(?:(\d+)D)?T?(?:(\d+)H)?(?:(\d+)M)?/);return match?Number(match[1]||0)*1440+Number(match[2]||0)*60+Number(match[3]||0):0;};
export async function readRecipe(address) {
  const page=await fetchPublic(address,{accept:'text/html',limit:4*1024*1024});
  const html=page.body.toString('utf8');
  for(const [,source] of html.matchAll(/<script[^>]*application\/ld\+json[^>]*>([\s\S]*?)<\/script>/gi)){
    let recipe;
    try{recipe=findRecipe(JSON.parse(source));}catch{continue;}
    if(!recipe)continue;
    const steps=list(recipe.recipeInstructions).flatMap(step=>typeof step==='string'?[step]:list(step.itemListElement||step).map(item=>item.text||item.name||item));
    return {title:plainText(recipe.name).slice(0,300),url:page.url,servings:parseInt([].concat(recipe.recipeYield||[])[0])||undefined,
      prep:isoMinutes(recipe.prepTime)||undefined,cook:isoMinutes(recipe.cookTime)||undefined,
      ingredients:list(recipe.recipeIngredient).map(plainText).filter(Boolean).slice(0,100),steps:steps.map(plainText).filter(Boolean).join('\n').slice(0,19000)};
  }
  return null;
}
