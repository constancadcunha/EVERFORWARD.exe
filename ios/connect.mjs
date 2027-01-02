// The iPhone app carries the whole workspace. This lets it compare notes with the one on this computer, without opening the workspace to the rest of the Wi-Fi.
//   node ios/connect.mjs            opens the way, until it is stopped
//   node ios/connect.mjs --install  puts the workspace into the app, builds it for the connected phone and installs it
import {createHash,randomBytes,X509Certificate} from 'node:crypto';
import {execFileSync,spawnSync} from 'node:child_process';
import {chmodSync,existsSync,mkdirSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import http from 'node:http';
import https from 'node:https';
import {hostname} from 'node:os';
import {join} from 'node:path';

const keys=process.env.PHONE_KEYS||import.meta.dirname,folder=join(keys,'App','private'),computer=join(keys,'private');
const at=(...name)=>join(computer,...name);
const port=Number(process.env.PHONE_PORT||5443),target=Number(process.env.PORT||5173);
// Lowercase, because that is how the phone writes an address back.
const host=hostname().replace(/\.(local|lan|home)$/i,'').toLowerCase()+'.local';
const address=`https://${host}:${port}`;
const openssl=(...args)=>execFileSync('/usr/bin/openssl',args,{stdio:['ignore','pipe','pipe']});

// Two certificates that trust only each other: one for this computer, one for the phone. Neither leaves them.
function certificates() {
  if(existsSync(at('address'))&&readFileSync(at('address'),'utf8')===address&&['computer.key','computer.crt','phone.crt'].every(name=>existsSync(at(name)))&&existsSync(join(folder,'phone.p12')))return;
  for(const place of [computer,folder])mkdirSync(place,{recursive:true,mode:0o700});
  const make=(name,subject,use)=>{
    writeFileSync(at('request.cnf'),`[req]\ndistinguished_name=who\nx509_extensions=v3\nprompt=no\n[who]\nCN=${subject}\n[v3]\nbasicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature\nextendedKeyUsage=${use}\nsubjectAltName=DNS:${host}\n`);
    openssl('ecparam','-name','prime256v1','-genkey','-noout','-out',at(name+'.key'));
    chmodSync(at(name+'.key'),0o600);
    openssl('req','-x509','-new','-key',at(name+'.key'),'-sha256','-days','820','-config',at('request.cnf'),'-out',at(name+'.crt'));
  };
  make('computer',host,'serverAuth');make('phone','EVERFORWARD phone','clientAuth');
  const password=randomBytes(24).toString('hex');
  writeFileSync(at('password'),password,{mode:0o600});
  openssl('pkcs12','-export','-inkey',at('phone.key'),'-in',at('phone.crt'),'-out',join(folder,'phone.p12'),'-passout','file:'+at('password'));
  const fingerprint=createHash('sha256').update(new X509Certificate(readFileSync(at('computer.crt'))).raw).digest('hex');
  writeFileSync(join(folder,'connection.plist'),`<?xml version="1.0" encoding="UTF-8"?>\n<plist version="1.0"><dict><key>address</key><string>${address}</string><key>fingerprint</key><string>${fingerprint}</string><key>password</key><string>${password}</string></dict></plist>\n`,{mode:0o600});
  for(const name of ['phone.key','password','request.cnf'])rmSync(at(name));
  writeFileSync(at('address'),address);
}

function serve() {
  const local=`127.0.0.1:${target}`;
  const server=https.createServer({key:readFileSync(at('computer.key')),cert:readFileSync(at('computer.crt')),ca:readFileSync(at('phone.crt')),requestCert:true,rejectUnauthorized:true,minVersion:'TLSv1.2'},(request,response)=>{
    const headers={...request.headers,host:local};
    // Only this address is translated. A request from any other site keeps its origin, and the workspace refuses it.
    if(headers.origin===address)headers.origin='http://'+local;
    const onward=http.request({host:'127.0.0.1',port:target,method:request.method,path:request.url,headers},answer=>{
      const back={...answer.headers};
      if(back['set-cookie'])back['set-cookie']=back['set-cookie'].map(line=>/;\s*secure/i.test(line)?line:line+'; Secure');
      response.writeHead(answer.statusCode,back);answer.pipe(response);
      answer.on('error',()=>response.destroy());
    });
    onward.on('error',()=>{if(response.headersSent)return response.destroy();response.writeHead(502,{'Content-Type':'text/html; charset=utf-8'});response.end('<!doctype html><meta name=viewport content="width=device-width"><body style="font:18px/1.5 system-ui;background:#26394a;color:#fff;padding:3rem 1.5rem"><p>Your computer answered, but EVERFORWARD.exe isn’t running on it. Start it with <b>npm start</b>, then <a style="color:#fff" href="/">try again</a>.');});
    response.on('close',()=>onward.destroy());
    request.pipe(onward);
  });
  // PHONE_LOG=1 shows what arrives, for finding out why a phone can't connect. It never prints an address's details or anything you wrote.
  if(process.env.PHONE_LOG){server.on('request',(request,response)=>response.on('close',()=>console.log(request.method,request.url.split('?')[0],response.statusCode,response.writableFinished?'':'cut off')));server.on('tlsClientError',error=>console.log('refused:',error.code||error.message));}
  server.on('error',error=>{console.error(error.code==='EADDRINUSE'?`Port ${port} is already in use. Is npm run phone already running?`:error.message);process.exit(1);});
  server.listen(port,()=>console.log(`Your phone can reach the workspace at ${address}\nOnly the app installed from this computer is let in. Press Control-C to close the way.`));
}

async function install() {
  const env={...process.env,DEVELOPER_DIR:process.env.DEVELOPER_DIR||'/Applications/Xcode.app/Contents/Developer'};
  const run=(...args)=>{const done=spawnSync('xcrun',args,{env,cwd:import.meta.dirname,stdio:'inherit'});if(done.status)process.exit(done.status||1);};
  const list=at('devices.json');
  execFileSync('xcrun',['devicectl','list','devices','--json-output',list],{env,stdio:'ignore'});
  const phones=JSON.parse(readFileSync(list,'utf8')).result.devices.filter(device=>device.hardwareProperties?.reality==='physical'&&['iPhone','iPad'].includes(device.hardwareProperties.deviceType)&&device.connectionProperties?.pairingState==='paired');
  rmSync(list);
  const wanted=process.env.PHONE_ID;
  const phone=phones.find(device=>device.hardwareProperties.udid===wanted)||(!wanted&&phones.length===1&&phones[0]);
  if(!phone){console.error(phones.length?'More than one is connected. Set PHONE_ID to one of:\n'+phones.map(device=>`${device.hardwareProperties.udid}  ${device.hardwareProperties.marketingName}`).join('\n'):'Connect your iPhone or iPad with a cable, unlock it and trust this computer.');process.exit(1);}
  const id=phone.hardwareProperties.udid;
  const {build}=await import('./engine/build.mjs');
  await build();
  run('xcodebuild','-project','EverForward.xcodeproj','-scheme','EverForward','-configuration','Release','-destination','id='+id,'-derivedDataPath',at('build'),'-allowProvisioningUpdates','-allowProvisioningDeviceRegistration','-quiet','build');
  run('devicectl','device','install','app','--device',id,at('build','Build','Products','Release-iphoneos','EverForward.app'));
  console.log('Installed. Open EVERFORWARD on the phone and sign in once while npm start and npm run phone are running here. After that it works by itself, and the two are brought into step whenever both are on.');
}

certificates();
if(process.argv.includes('--install'))await install();
else if(!process.argv.includes('--prepare'))serve();
