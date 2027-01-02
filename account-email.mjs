import { randomBytes } from 'node:crypto';
import nodemailer from 'nodemailer';

export function accountEmail({query,hash,secure,problem,passwordDigest}) {
  const {EVERFORWARD_SMTP_URL:url,EVERFORWARD_MAIL_FROM:from,EVERFORWARD_ORIGIN:origin}=process.env;
  const enabled=Boolean(url&&from&&origin);
  const transport=enabled?nodemailer.createTransport({
    url,requireTLS:secure,connectionTimeout:7000,greetingTimeout:7000,
    socketTimeout:12000,disableFileAccess:true,disableUrlAccess:true,
  }):null;
  const life={verify:24*60*60*1000,recover:30*60*1000};
  function send(purpose,account) {
    if(!enabled)return;
    const token=randomBytes(32).toString('hex');
    const digest=hash(token);
    const now=Date.now();
    const previous=query('SELECT expires FROM account_links WHERE owner=? AND purpose=?').get(account.id,purpose);
    if(previous&&previous.expires>now+life[purpose]-60000)return;
    const link=new URL('/',origin);
    link.hash=purpose+'='+token;
    query('DELETE FROM account_links WHERE expires<=?').run(now);
    query('INSERT INTO account_links VALUES (?,?,?,?) ON CONFLICT(owner,purpose) DO UPDATE SET digest=excluded.digest,expires=excluded.expires').run(digest,account.id,purpose,now+life[purpose]);
    const verify=purpose==='verify';
    transport.sendMail({
      from,to:account.email,subject:verify?'Verify your EVERFORWARD.exe email':'Reset your EVERFORWARD.exe password',
      text:verify?`Open this link to verify your email. It expires in 24 hours.\n\n${link}`:`Open this link to choose a new password. It expires in 30 minutes.\n\n${link}\n\nIf you did not ask for a reset, you can ignore this message.`,
    }).catch(()=>{
      query('DELETE FROM account_links WHERE digest=?').run(digest);
      console.error('EVERFORWARD account email delivery failed.');
    });
  }
  function consume(token,purpose) {
    const link=query('DELETE FROM account_links WHERE digest=? AND purpose=? AND expires>? RETURNING owner').get(hash(token),purpose,Date.now());
    if(!link)throw problem(400,'This link is invalid or expired. Request a new one.');
    return link.owner;
  }
  function verify(token,transaction) {
    transaction(()=>{
      const owner=consume(token,'verify');
      query('UPDATE accounts SET verified=? WHERE id=?').run(Date.now(),owner);
    });
  }
  async function recover(token,password,transaction) {
    const pending=query("SELECT 1 FROM account_links WHERE digest=? AND purpose='recover' AND expires>?").get(hash(token),Date.now());
    if(!pending)throw problem(400,'This link is invalid or expired. Request a new one.');
    const salt=randomBytes(16).toString('hex');
    const passwordHash='argon2id:'+(await passwordDigest(password,salt)).toString('hex');
    transaction(()=>{
      const owner=consume(token,'recover');
      query('UPDATE accounts SET salt=?, password=? WHERE id=?').run(salt,passwordHash,owner);
      query('DELETE FROM sessions WHERE owner=?').run(owner);
      query('DELETE FROM twins WHERE owner=?').run(owner);
    });
  }
  return {enabled,send,verify,recover};
}
