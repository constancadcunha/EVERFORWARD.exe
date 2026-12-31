import { Unzip,UnzipInflate } from 'fflate';

// Reads an Apple Health export in pieces, because years of data can be larger than memory allows.
const field=(tag,name)=>tag.match(new RegExp('\\s'+name+'="([^"]*)"'))?.[1]||'';
const stamp=text=>{const part=text.match(/^(\d{4}-\d{2}-\d{2}) (\d{2}):(\d{2})/);return part?{day:part[1],time:part[2]+':'+part[3],at:Date.parse(text.replace(/^(\S+) (\S+) ([+-]\d{2})(\d{2})$/,'$1T$2$3:$4'))}:null;};
const activity={Running:'Running',Walking:'Walking',Hiking:'Walking',Cycling:'Cycling',Swimming:'Swimming',Yoga:'Yoga',Pilates:'Pilates',Dance:'Dance',Flexibility:'Stretching'};
export function healthReader() {
  const sleep=new Map(),water=new Map(),workouts=[];
  let rest='';
  function take(tag) {
    const start=stamp(field(tag,'startDate')),end=stamp(field(tag,'endDate'));
    if(!start||!end||!Number.isFinite(start.at)||!Number.isFinite(end.at))return;
    if(tag.startsWith('<Workout')){
      const kind=field(tag,'workoutActivityType').replace('HKWorkoutActivityType','').replace(/([a-z])([A-Z])/g,'$1 $2');
      const size=Number(field(tag,'duration'))*({min:1,hr:60,s:1/60}[field(tag,'durationUnit')]||1);
      const minutes=Math.round(size||(end.at-start.at)/60000);
      if(minutes>0)workouts.push({kind:'workout',title:kind||'Workout',date:start.day,amount:minutes,done:true,state:'Completed',data:{activity:/strength/i.test(kind)?'Strength':activity[kind]||'Other'}});
      return;
    }
    const type=field(tag,'type');
    if(type==='HKQuantityTypeIdentifierDietaryWater'){
      const amount=Number(field(tag,'value'))*({mL:1,L:1000,fl_oz_us:29.5735}[field(tag,'unit')]||0);
      if(amount>0)water.set(start.day,(water.get(start.day)||0)+amount);
    }
    if(type==='HKCategoryTypeIdentifierSleepAnalysis'&&/Asleep/.test(field(tag,'value'))&&end.at>start.at)sleep.set(end.day,[...sleep.get(end.day)||[],{start,end}]);
  }
  return {
    push(text) {
      rest+=text;
      const last=rest.lastIndexOf('>');
      if(last<0)return;
      for(const [tag] of rest.slice(0,last+1).matchAll(/<(?:Record|Workout)\s[^>]*>/g))take(tag);
      rest=rest.slice(last+1);
    },
    result(serving=250) {
      const nights=[...sleep].map(([date,parts])=>{
        // A phone and a watch often record the same night, so overlapping stretches count once.
        parts.sort((a,b)=>a.start.at-b.start.at);
        let total=0,until=0;
        for(const {start,end} of parts){total+=Math.max(0,end.at-Math.max(start.at,until));until=Math.max(until,end.at);}
        const last=parts.reduce((best,part)=>part.end.at>best.end.at?part:best);
        return {kind:'sleep',title:'Sleep log',date,amount:Math.round(total/360000)/10,data:{bedtime:parts[0].start.time,wake:last.end.time}};
      }).filter(row=>row.amount>0&&row.amount<=24);
      const drinks=[...water].map(([date,ml])=>({kind:'water',title:'Water log',date,amount:Math.round(ml/serving*100)/100,data:{ml:Math.min(10000,Math.round(ml))}}));
      return [...nights,...workouts,...drinks].sort((a,b)=>b.date.localeCompare(a.date));
    },
  };
}
export async function readHealth(file,serving) {
  const reader=healthReader(),decoder=new TextDecoder();
  let found=false,failure=null;
  const stream=file.stream().getReader();
  const zip=/\.zip$/i.test(file.name)?new Unzip(entry=>{
    if(!/(^|\/)export\.xml$/i.test(entry.name))return;
    found=true;
    entry.ondata=(error,data,final)=>{if(error)failure=error;else reader.push(decoder.decode(data,{stream:!final}));};
    entry.start();
  }):null;
  zip?.register(UnzipInflate);
  let first=true;
  for(;;){
    const {done,value}=await stream.read();
    if(zip)zip.push(value||new Uint8Array(),done);
    else if(value){
      const text=decoder.decode(value,{stream:true});
      if(first&&!text.includes('HealthData'))throw new Error('This file is not an Apple Health export.');
      first=false;reader.push(text);
    }
    if(failure)throw new Error('This export could not be opened. Export it again from the Health app.');
    if(done)break;
  }
  if(zip&&!found)throw new Error('This ZIP file has no Apple Health export inside.');
  return reader.result(serving);
}
