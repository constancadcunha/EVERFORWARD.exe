// The same few calls Node offers, answered by the SQLite that comes with the phone.
const pack=value=>value===undefined?null:typeof value==='bigint'?Number(value):typeof value==='boolean'?Number(value):value instanceof Uint8Array?{bytes:Buffer.from(value).toString('base64')}:value;
const unpack=row=>{for(const key in row)if(row[key]&&typeof row[key]==='object')row[key]=new Uint8Array(Buffer.from(row[key].bytes,'base64'));return row;};
function ask(handle,sql,values,all) {
  const answer=JSON.parse(native.sql(handle,sql,JSON.stringify(values.map(pack)),all));
  if(answer.error)throw Object.assign(new Error(answer.error),{code:'ERR_SQLITE_ERROR'});
  return answer;
}
export class DatabaseSync {
  constructor(path){this.handle=native.openDatabase(path);if(this.handle<0)throw new Error('The database could not be opened.');}
  exec(sql){const error=native.runSql(this.handle,sql);if(error)throw Object.assign(new Error(error),{code:'ERR_SQLITE_ERROR'});}
  prepare(sql){return {get:(...values)=>{const {rows}=ask(this.handle,sql,values,false);return rows[0]&&unpack(rows[0]);},all:(...values)=>ask(this.handle,sql,values,true).rows.map(unpack),run:(...values)=>{const {changes,last}=ask(this.handle,sql,values,false);return {changes,lastInsertRowid:last};}};}
}
export const backup=()=>{throw new Error('Not on the phone.');};
