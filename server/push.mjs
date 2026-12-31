import { createPrivateKey, createPublicKey, generateKeyPairSync, sign } from 'node:crypto';
import { clockKey, dateKey } from '../src/dates.js';
import { dueNotices, quietNow } from '../src/engine.js';

const url64=value=>Buffer.from(value).toString('base64url');
const services=[/^fcm\.googleapis\.com$/,/^updates\.push\.services\.mozilla\.com$/,/\.push\.services\.mozilla\.com$/,/\.push\.apple\.com$/,/\.notify\.windows\.com$/];
export function pushEndpoint(address) {
  try{const url=new URL(address);return url.protocol==='https:'&&services.some(service=>service.test(url.hostname));}catch{return false;}
}
export function vapidToken(privateKey,audience,contact,now=Date.now()) {
  const body=url64(JSON.stringify({typ:'JWT',alg:'ES256'}))+'.'+url64(JSON.stringify({aud:audience,exp:Math.floor(now/1000)+12*3600,sub:contact}));
  return body+'.'+url64(sign('sha256',Buffer.from(body),{key:privateKey,dsaEncoding:'ieee-p1363'}));
}
// Pushes carry no content: the notification says only that something is waiting, so nothing private reaches a push service.
export function pushService({query,profile,records}) {
  let stored=query("SELECT value FROM settings WHERE name='vapid'").get()?.value;
  if(!stored){
    const {privateKey}=generateKeyPairSync('ec',{namedCurve:'P-256'});
    stored=privateKey.export({type:'pkcs8',format:'pem'});
    query("INSERT INTO settings VALUES ('vapid',?)").run(stored);
  }
  const key=createPrivateKey(stored);
  const {x,y}=createPublicKey(key).export({format:'jwk'});
  const publicKey=url64(Buffer.concat([Buffer.from([4]),Buffer.from(x,'base64url'),Buffer.from(y,'base64url')]));
  const contact=process.env.EVERFORWARD_ORIGIN?.startsWith('https:')?process.env.EVERFORWARD_ORIGIN:'mailto:notifications@example.com';
  async function deliver(row) {
    try{
      const response=await fetch(row.endpoint,{method:'POST',signal:AbortSignal.timeout(8000),redirect:'error',headers:{TTL:'3600',Urgency:'normal',Authorization:`vapid t=${vapidToken(key,new URL(row.endpoint).origin,contact)}, k=${publicKey}`}});
      if([404,410].includes(response.status))query('DELETE FROM push_subscriptions WHERE endpoint=?').run(row.endpoint);
      return response.ok;
    }catch{return false;}
  }
  async function tick(now=new Date()) {
    for(const {owner} of query('SELECT DISTINCT owner FROM push_subscriptions').all()){
      const settings=profile(owner);
      const today=dateKey(now,settings.timeZone);
      const clock=clockKey(now,settings.timeZone);
      if(quietNow(settings,today,clock))continue;
      const fresh=dueNotices(records(owner),today,clock,settings).filter(notice=>!query('SELECT 1 FROM push_sent WHERE owner=? AND notice=?').get(owner,notice.key));
      if(!fresh.length)continue;
      const results=await Promise.all(query('SELECT * FROM push_subscriptions WHERE owner=?').all(owner).map(deliver));
      if(results.some(Boolean))for(const notice of fresh)query('INSERT OR IGNORE INTO push_sent VALUES (?,?,?)').run(owner,notice.key,Date.now());
    }
    query('DELETE FROM push_sent WHERE created<?').run(now.getTime()-60*86400000);
  }
  return {publicKey,tick};
}
