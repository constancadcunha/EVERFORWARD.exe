import { randomBytes } from 'node:crypto';
import express from 'express';
import { z } from 'zod';
import { dateKey } from '../src/dates.js';

// A private address a phone can send health readings to, for example from Apple’s Shortcuts app. It can only add readings, never read anything.
const day=z.iso.date();
const number=(max)=>z.preprocess(value=>typeof value==='string'&&value.trim()?Number(value.trim().replace(',','.')):value===''||value===null?undefined:value,z.number().finite().positive().max(max).optional());
const clock=z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/).or(z.literal('')).optional();
const reading=z.object({
  date:day.or(z.literal('')).optional(),sleepHours:number(24),bedtime:clock,wake:clock,waterMl:number(10000),
  workouts:z.array(z.object({name:z.string().trim().min(1).max(100),minutes:number(1440)}).refine(item=>item.minutes,'Give each workout its minutes.')).max(20).default([]),
});
const activity={running:'Running',walking:'Walking',hiking:'Walking',cycling:'Cycling',swimming:'Swimming',yoga:'Yoga',pilates:'Pilates',dance:'Dance',stretching:'Stretching',flexibility:'Stretching'};
export function readingService({app,query,transaction,hash,problem,profile,records,saveEntry,needAccount,limitCalls}) {
  app.get('/api/reading-link',needAccount,(req,res)=>{const row=query('SELECT received FROM reading_links WHERE owner=?').get(req.owner);res.json({active:Boolean(row),received:row?.received||null});});
  app.post('/api/reading-link',needAccount,(req,res)=>{
    const token=randomBytes(32).toString('hex');
    query('INSERT INTO reading_links VALUES (?,?,?,NULL) ON CONFLICT(owner) DO UPDATE SET digest=excluded.digest,created=excluded.created').run(req.owner,hash(token),Date.now());
    res.status(201).json({path:'/readings/'+token});
  });
  app.delete('/api/reading-link',needAccount,(req,res)=>{query('DELETE FROM reading_links WHERE owner=?').run(req.owner);res.json({});});
  app.post('/readings/:token',(req,_res,next)=>{
    req.owner=/^[a-f0-9]{64}$/.test(req.params.token)&&query('SELECT owner FROM reading_links WHERE digest=?').get(hash(req.params.token))?.owner;
    if(!req.owner)throw problem(404,'This address is not in use.');
    next();
  },limitCalls,express.json({limit:'100kb',type:()=>true}),(req,res)=>{
    const days=z.array(reading).min(1).max(60).parse(Array.isArray(req.body)?req.body:[req.body]);
    const owner=req.owner,today=dateKey(new Date(),profile(owner).timeZone||'UTC'),serving=profile(owner).waterServing||250;
    const count={added:0,updated:0,kept:0};
    transaction(()=>{
      const all=records(owner),byId=new Map(all.map(entry=>[entry.id,entry]));
      // A reading replaces its own earlier value. Anything a person wrote or corrected stays as it is.
      const take=(name,entry,mine)=>{
        const before=query('SELECT record_id,version FROM reading_items WHERE owner=? AND name=?').get(owner,name),record=before&&byId.get(before.record_id);
        if(before&&(!record||record.version!==before.version)||!before&&mine){count.kept++;return;}
        if(record&&record.amount===entry.amount&&JSON.stringify(record.data)===JSON.stringify({...record.data,...entry.data}))return;
        const saved=saveEntry(owner,record?{...record,...entry,data:{...record.data,...entry.data}}:entry);
        query('INSERT INTO reading_items VALUES (?,?,?,?) ON CONFLICT(owner,name) DO UPDATE SET version=excluded.version').run(owner,name,saved.id,saved.version);
        byId.set(saved.id,saved);count[record?'updated':'added']++;
      };
      const written=(kind,date)=>all.some(entry=>entry.kind===kind&&entry.date===date&&!(kind==='sleep'&&entry.data?.nap));
      for(const item of days){
        const date=item.date||today;
        if(item.sleepHours)take('sleep '+date,{kind:'sleep',title:'Sleep log',date,amount:Math.round(item.sleepHours*10)/10,data:{...(item.bedtime?{bedtime:item.bedtime}:{}),...(item.wake?{wake:item.wake}:{})}},written('sleep',date));
        if(item.waterMl)take('water '+date,{kind:'water',title:'Water log',date,amount:Math.min(40,Math.max(.01,Math.round(item.waterMl/serving*100)/100)),data:{ml:Math.round(item.waterMl)}},written('water',date));
        for(const [index,{name,minutes}] of item.workouts.entries()){
          const title=name[0].toUpperCase()+name.slice(1),amount=Math.max(1,Math.round(minutes));
          const twin=item.workouts.slice(0,index).filter(other=>other.name.toLowerCase()===name.toLowerCase()&&Math.max(1,Math.round(other.minutes))===amount).length;
          take(['workout',date,name.toLowerCase(),amount,twin].join(' '),{kind:'workout',title,date,amount,done:true,state:'Completed',data:{activity:/strength/i.test(name)?'Strength':activity[name.toLowerCase().split(' ').at(-1)]||'Other'}},all.some(entry=>entry.kind==='workout'&&entry.date===date&&entry.title.toLowerCase()===name.toLowerCase()&&entry.amount===amount));
        }
      }
      query('UPDATE reading_links SET received=? WHERE owner=?').run(Date.now(),owner);
    });
    res.json(count);
  });
}
