const bytes=value=>typeof value==='string'?Buffer.from(value):Buffer.from(value);
const whole=value=>{const copy=new Uint8Array(bytes(value));return copy.buffer.byteLength===copy.length?copy.buffer:copy.slice().buffer;};
export const randomBytes=size=>Buffer.from(native.randomBytes(size));
export const randomUUID=()=>{const part=randomBytes(16);part[6]=part[6]&15|64;part[8]=part[8]&63|128;const hex=part.toString('hex');return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');};
export function createHash(name) {
  if(name!=='sha256')throw new Error('Only sha256 is available.');
  const parts=[];
  return {update(value){parts.push(bytes(value));return this;},digest(encoding){const result=Buffer.from(native.sha256(whole(Buffer.concat(parts))));return encoding?result.toString(encoding):result;}};
}
export function timingSafeEqual(a,b) {
  if(a.length!==b.length)throw new RangeError('Input buffers must have the same byte length');
  let difference=0;for(let index=0;index<a.length;index++)difference|=a[index]^b[index];
  return difference===0;
}
export function argon2(_kind,{message,nonce,memory,passes,parallelism,tagLength},done) {
  if(parallelism!==1)return done(new Error('One lane only.'));
  native.argon2(whole(message),whole(nonce),memory,passes,tagLength,result=>result?done(null,Buffer.from(result)):done(new Error('The password could not be checked.')));
}
// Passwords kept by the very first version. They only ever exist on a computer.
export const scrypt=(_password,_salt,_length,done)=>done(new Error('Not on the phone.'));
const none=()=>{throw new Error('Not on the phone.');};
export const createCipheriv=none,createDecipheriv=none,createPrivateKey=none,createPublicKey=none,generateKeyPairSync=none,sign=none;
