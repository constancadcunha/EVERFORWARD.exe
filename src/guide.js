// The companion's guided replies. Each one is worked out on this device from records the person has allowed it to read,
// says what it couldn't see, and only ever proposes changes.
import { addDays,currentRegion,monthEnd,shortDate,weekStart } from './dates.js';
import { cents,dayEvents,goalProgress,habitSummary,isOpen,jarTotal,limitState,limitsFor,monthSummary,permitted,planDay,rankTasks,stepsTowardGoals,topics,upcomingBills,weekReview } from './engine.js';

const of=(records,kind)=>records.filter(entry=>entry.kind===kind);
const list=items=>items.length<2?items.join(''):items.slice(0,-1).join(', ')+' and '+items.at(-1);
const quote=text=>'“'+text+'”';
const many=(count,one,more=one+'s')=>count+' '+(count===1?one:more);
export const guidePrompts={plan:'Plan my day',next:'What should I do next?',overwhelm:'I’m overwhelmed',breakdown:'Break down a project',week:'Review my week',month:'Review my month',goals:'Check in on my goals',career:'Help with my career',routine:'Look at my routines',accountability:'What have I been putting off?',discuss:'Talk about a book or film',suggest:'What should I read or watch next?',budget:'Look at my budget',reflect:'Give me something to reflect on'};
const needs={plan:['tasks','schedule'],next:['tasks'],overwhelm:['tasks'],breakdown:['tasks'],week:['tasks'],month:['tasks'],goals:['goals'],career:['goals'],routine:['routines'],accountability:['tasks'],discuss:['library'],suggest:['library'],budget:['money'],reflect:[]};
const manners={
  gentle:{open:'',close:'Take it at your own pace.'},witty:{open:'',close:'The to-do list will survive if you stop for tea.'},scholarly:{open:'',close:'Montaigne revised his essays for twenty years. You have time.'},
  direct:{open:'',close:''},encouraging:{open:'',close:'You’ve got a good place to begin.'},quiet:{open:'',close:''},
};
const questions=['What gave you energy today, and what took it?','What did you change your mind about recently?','Which small thing from this week would you like to remember in a year?','What are you carrying that you could put down?','Where did you feel most like yourself lately?','What would make tomorrow a little kinder?','What have you learned about how you work best?'];
// Open questions for any story. The companion hasn't read or seen it, and says so.
const talks=['Which scene or idea has stayed with you, and why that one?','Whose choices did you find hardest to agree with?','What would you ask the person who made it?','Did it change how you see anything in your own life?','What did it understand well, and what did it miss?','Who would you give it to, and what would you hope they notice?','Would you have ended it differently?'];
const danger=/\b(kill(ing)? myself|suicid\w*|end my life|want to die|hurt(ing)? myself|self[- ]harm\w*)\b/i;

export function intentOf(text) {
  const phrase=text.toLowerCase();
  if(danger.test(phrase))return 'care';
  const rules=[['remember',/^(please )?remember( that)? /],['breakdown',/break (it |this |that |\w+ )*down|split .* (project|goal)/],['month',/\bmonth\b.*(review|recap)|(review|recap).*\bmonth\b/],['week',/\bweek\b.*(review|recap)|(review|recap).*\bweek\b|how was my week/],['plan',/plan (my|the|today|tomorrow)|schedule my day|organi[sz]e my day/],['next',/what (should|can|do) i (do|start|work)|next step|where do i start/],['overwhelm',/overwhelm|too much|stress|tired|exhaust|low energy|burn(ed|t)? out|anxious/],['accountability',/putting off|procrastinat|postpon|avoid|accountab/],['suggest',/(what|which|something).*\b(read|watch)\b|recommend/],['discuss',/\b(talk|chat|discuss|think)\b.*\b(book|novel|film|movie|series)\b|book club/],['budget',/budget|spending|money|afford|\bbills?\b/],['career',/career|job|interview|\bcv\b|portfolio|appl(y|ication)/],['goals',/goal|five.year|ambition|future/],['routine',/routine|habit/],['reflect',/reflect|feel|journal|sad|think about|prompt/]];
  return rules.find(([,rule])=>rule.test(phrase))?.[0]||'unknown';
}
export function guidedReply(intent,{records,today,clock,profile,text='',subject=''}) {
  if(intent==='care')return {text:'I’m really glad you said that, and I’m sorry it hurts this much. I’m only a small desktop companion, and you deserve a real person right now. If you might be in danger, please call your local emergency number. In Europe that’s 112, and in the US and Canada you can call or text 988. If you can, tell someone near you that you don’t want to be alone.',care:true};
  if(intent==='remember'){
    const fact=text.replace(/^(please )?remember( that)? /i,'').trim();
    return {text:'I can keep that. Check the wording, and it stays in a list you can edit or delete.',proposals:[{kind:'companionMemory',title:fact.slice(0,300)}]};
  }
  if(intent==='unknown')return {text:'I’m not sure how to help with that in guided mode. Choose one of the questions below, or tell me something to write down, like “I spent €12 on lunch”, “Remind me to call Ana tomorrow at 18:00” or “Schedule 1 hour for reading on Saturday at 10:00”.'};
  const allowed=profile?.companion?.topics||[];
  const missing=needs[intent].filter(topic=>!allowed.includes(topic));
  if(missing.length)return {text:'I can’t see your '+list(missing.map(topic=>topics[topic][0].toLowerCase()))+' yet. You can allow that in Settings, and take it back whenever you like.',permission:true};
  const seen=permitted(records,allowed,profile?.companion?.closedNotebooks);
  const can=topic=>allowed.includes(topic);
  const manner=manners[profile?.personality]||manners.gentle;
  const end=reply=>({...reply,text:[reply.text,manner.close].filter(Boolean).join(' '),used:[...new Set(needs[intent])].map(topic=>topics[topic][0])});
  if(intent==='plan'){
    const mode=profile?.dayMode?.date===today?profile.dayMode.mode:'standard';
    const plan=planDay(seen,today,{today,clock,from:profile?.workHours?.from,to:profile?.workHours?.to,mode});
    const events=dayEvents(seen,today);
    return end({text:[events.length?'You have '+many(events.length,'event')+' today: '+list(events.slice(0,4).map(entry=>entry.title+(entry.time?' at '+entry.time:'')))+'.':'Your calendar is clear today.',plan.conflicts.length?plan.conflicts[0][0].entry.title+' and '+plan.conflicts[0][1].entry.title+' overlap, so one may need to move.':'',plan.proposals.length?'There’s room for '+list(plan.proposals.slice(0,3).map(item=>item.task.title))+'. I left some time empty on purpose.':'I wouldn’t add anything else.'].filter(Boolean).join(' '),actions:[{label:'Open the day planner',open:'planDay'}]});
  }
  if(intent==='next'||intent==='overwhelm'){
    const ranked=rankTasks(seen,today,intent==='overwhelm'?{energy:'low',minutes:15}:{});
    if(!ranked.length)return end({text:'I can’t find an open task that’s ready to begin. That might mean you’re free.',actions:[{label:'Add a task',edit:'task',defaults:{date:today}}]});
    const [{task,reasons}]=ranked;
    if(intent==='overwhelm')return end({text:'Let’s make today smaller. You have '+many(ranked.length,'task')+' open, and only one needs you now. '+quote(task.title)+' looks like the kindest place to start'+(task.nextAction?': '+task.nextAction+'.':'. Five minutes counts.')+' The rest is written down, so you don’t have to hold it.',actions:[{label:'Help me get started',open:'getStarted'},{label:'Reset my day',open:'reset'}]});
    return end({text:'I’d begin with '+quote(task.title)+'. '+reasons.slice(0,2).join('. ')+'.'+(task.nextAction?' First move: '+task.nextAction+'.':''),actions:[{label:'Start a focus session',open:'focus',fields:{seed:{task:task.id,choice:task.title,project:task.project||''}}},{label:'Open the task',record:task.id}]});
  }
  if(intent==='breakdown'){
    const choices=[...of(seen,'project'),...of(seen,'goal'),...of(seen,'task')].filter(isOpen).slice(0,60).map(entry=>({id:entry.id,title:entry.title}));
    const chosen=seen.find(entry=>entry.id===subject);
    if(!chosen)return {text:choices.length?'Which one shall we take apart?':'Add a project or a goal first, and we’ll take it apart together.',choices,...(choices.length?{}:{actions:[{label:'Add a project',edit:'project'}]})};
    const link=chosen.kind==='project'?{project:chosen.id}:{parent:chosen.id};
    const already=seen.filter(entry=>isOpen(entry)&&(entry.project===chosen.id||entry.parent===chosen.id));
    const steps=[['Write down what finished looks like for '+chosen.title,15],['List what you already have and what’s missing',20],['Make a rough first version of the smallest part',45],['Show it to one person or read it again tomorrow',20],['Finish the open details and call it done',45]];
    return end({text:(already.length?'It already has '+many(already.length,'open step')+'. ':'')+'Here’s a plain first outline. Change the words so they fit the real thing, and drop what you don’t need.',proposals:steps.map(([title,estimate],index)=>({kind:'task',title:title.slice(0,300),estimate,state:'planned',date:index===0?today:'',...link}))});
  }
  if(intent==='week'||intent==='month'){
    const start=intent==='week'?weekStart(today):today.slice(0,8)+'01';
    const stop=intent==='week'?addDays(start,6):monthEnd(today);
    const review=weekReview(seen,start,stop);
    const parts=[review.finished.length?'You finished '+many(review.finished.length,'task')+', including '+list(review.finished.slice(0,3).map(entry=>quote(entry.title)))+'.':'No finished tasks are recorded for this '+intent+'.',
      review.focus?'You logged '+Math.round(review.focus/6)/10+' hours of focus.':'',can('goals')&&review.milestones.length?'You reached '+list(review.milestones.map(entry=>quote(entry.title)))+'.':'',
      can('routines')&&review.habits?'There were '+many(review.habits,'habit check-in')+'.':'',can('wellness')&&review.mood?'Your average mood was '+review.mood.toFixed(1)+' of 5 over '+many(review.checks,'check-in')+'.':'',
      review.enjoyed.length?'Something you enjoyed: '+quote(review.enjoyed[0].title)+'.':'',review.open.length?many(review.open.length,'task')+' from this '+intent+' '+(review.open.length===1?'is':'are')+' still open. Decide which ones still matter.':''];
    return end({text:parts.filter(Boolean).join(' '),actions:[{label:'Write the '+intent+'ly review',edit:'reflection',defaults:{title:(intent==='week'?'Weekly':'Monthly')+' review',date:today,data:{type:(intent==='week'?'Weekly':'Monthly')+' review'}}},...(review.open.length?[{label:'Sort what’s left',open:'reset'}]:[])]});
  }
  if(intent==='goals'){
    const goals=of(seen,'goal').filter(entry=>!entry.done);
    if(!goals.length)return end({text:'You haven’t added a goal yet. It can be as small as a feeling you’d like more of.',actions:[{label:'Add a goal',edit:'goal'}]});
    const steps=stepsTowardGoals(seen,today).slice(0,3);
    return end({text:steps.map(step=>{const {done,total,unit}=goalProgress(step.goal,seen);return quote(step.goal.title)+(total?' has '+done+' of '+total+' '+unit+'.':' has no steps yet.')+(step.title?' Next: '+step.title+'.':' It needs one small next action.');}).join(' '),proposals:steps.filter(step=>step.title&&!step.task).map(step=>({kind:'task',title:step.title.slice(0,300),parent:(step.under||step.goal).id,date:today,estimate:30}))});
  }
  if(intent==='career'){
    const skills=of(seen,'skill').filter(entry=>entry.target>entry.level).sort((a,b)=>(b.target-b.level)-(a.target-a.level));
    const waiting=of(seen,'careerItem').filter(isOpen).filter(entry=>entry.data?.followUp||entry.data?.due).sort((a,b)=>(a.data.followUp||a.data.due).localeCompare(b.data.followUp||b.data.due));
    if(!skills.length&&!waiting.length)return end({text:'I don’t see skills or applications to work from. Adding one target role and the skills it asks for would give us something concrete.',actions:[{label:'Add a target role',edit:'careerRole'},{label:'Add a skill',edit:'skill'}]});
    return end({text:[skills.length?'Your widest gap is '+quote(skills[0].title)+', at '+skills[0].level+' of the '+skills[0].target+' you’re aiming for.'+(skills[0].data?.practice?' You planned to practice by: '+skills[0].data.practice.slice(0,160)+'.':''):'',waiting.length?quote(waiting[0].title)+' has a date on '+(waiting[0].data.followUp||waiting[0].data.due)+'.':''].filter(Boolean).join(' '),proposals:[...(skills.length?[{kind:'task',title:'Practice '+skills[0].title+' for 30 minutes',estimate:30,date:today,...(skills[0].parent?{parent:skills[0].parent}:{})}]:[]),...(waiting.length?[{kind:'task',title:'Follow up: '+waiting[0].title.slice(0,280),estimate:15,date:[today,waiting[0].data.followUp||waiting[0].data.due].sort()[1]}]:[])]});
  }
  if(intent==='routine'){
    const habits=of(seen,'habit').filter(entry=>entry.state!=='archived').map(habit=>({habit,...habitSummary(habit,seen,today)})).filter(item=>item.rate!==null).sort((a,b)=>b.rate-a.rate);
    if(!habits.length)return end({text:'There isn’t enough logged to say anything useful about your routines yet.',actions:[{label:'Add a habit',edit:'habit'}]});
    const best=habits[0],least=habits.at(-1);
    return end({text:quote(best.habit.title)+' happened on '+best.done+' of '+best.planned+' planned days in the last four weeks.'+(least!==best&&least.rate<.4?' '+quote(least.habit.title)+' has been harder. You could plan it for fewer days, make it smaller, or let it rest for a season.':' Nothing here needs fixing.'),actions:[...(least!==best&&least.rate<.4?[{label:'Adjust '+least.habit.title,record:least.habit.id}]:[]),{label:'Rebuild my routine',open:'reset'}]});
  }
  if(intent==='accountability'){
    const moved=of(seen,'task').filter(entry=>isOpen(entry)&&((entry.data?.postponed||0)>=2||entry.date&&entry.date<addDays(today,-7)&&!entry.recurrence)).sort((a,b)=>(b.data?.postponed||0)-(a.data?.postponed||0));
    if(!moved.length)return end({text:'Nothing has been moved more than once lately.'});
    const task=moved[0];
    const direct=profile?.about?.accountability==='direct'||profile?.personality==='direct';
    return end({text:quote(task.title)+(task.data?.postponed>=2?' has moved '+many(task.data.postponed,'time')+'.':' has been waiting since '+shortDate(task.date)+'.')+(direct?' Do ten minutes today, hand it to someone, or let it go.':' That’s information, not a failing. Is it unclear, too big, or simply not important any more?')+(moved.length>1?' '+many(moved.length-1,'other task')+' '+(moved.length===2?'is':'are')+' in the same place.':''),actions:[{label:'Start with five minutes',open:'getStarted'},{label:'Change or let go',record:task.id}]});
  }
  if(intent==='discuss'){
    const finished=entry=>entry.done||['Reading','Watching','Read','Watched','Finished'].includes(entry.state);
    const choices=[...of(seen,'book'),...of(seen,'movie'),...of(seen,'series')].filter(finished).sort((a,b)=>(b.date||'').localeCompare(a.date||'')).slice(0,60);
    const chosen=choices.find(entry=>entry.id===subject);
    if(!chosen)return {text:choices.length?'Which one is on your mind?':'Your shelves don’t have anything finished or in progress yet. Add one and we’ll talk about it.',choices:choices.map(({id,title})=>({id,title})),about:'discuss',...(choices.length?{}:{actions:[{label:'Add a book',edit:'book',defaults:{state:'Reading'}}]})};
    const passages=of(seen,'passage').filter(entry=>entry.data?.book===chosen.id);
    const asked=talks[(Number(today.replaceAll('-',''))+chosen.title.length)%talks.length];
    const page=chosen.kind==='book'&&chosen.state==='Reading'&&chosen.data?.page;
    return end({text:['I only know '+quote(chosen.title)+' through what you’ve saved.',chosen.rating?'You gave it '+chosen.rating+' of 5.':'',page?'You’re on page '+page+(chosen.data.pages?' of '+chosen.data.pages:'')+', so I’ll stay away from the ending.':'',passages.length?'You kept this from it: '+quote((passages[0].notes||passages[0].title).slice(0,240)):'',asked].filter(Boolean).join(' '),actions:[{label:'Write about it',edit:'journal',defaults:{title:('On '+chosen.title).slice(0,200),date:today,links:[chosen.id]}},...(chosen.kind==='book'?[{label:'Keep a passage',edit:'passage',defaults:{data:{book:chosen.id}}}]:[]),{label:'Open '+chosen.title.slice(0,60),record:chosen.id}]});
  }
  if(intent==='suggest'){
    const waiting=[...of(seen,'book').filter(entry=>!entry.done&&(!entry.state||entry.state==='To read')),...[...of(seen,'movie'),...of(seen,'series')].filter(entry=>!entry.done&&(!entry.state||entry.state==='Watchlist'))];
    if(!waiting.length)return end({text:'Your reading list and watchlist are both empty, and I don’t want to invent a favorite for you. Add something a friend mentioned.',actions:[{label:'Add a book',edit:'book',defaults:{state:'To read'}},{label:'Add a film',edit:'movie',defaults:{state:'Watchlist'}}]});
    const loved=['book','movie','series'].flatMap(kind=>of(seen,kind)).filter(entry=>entry.rating>=4||entry.favorite);
    const same=(a,b)=>Boolean(a)&&a.toLowerCase()===(b||'').toLowerCase();
    const picks=waiting.map(entry=>{const maker=loved.find(item=>same(entry.creator,item.creator)),genre=loved.find(item=>same(entry.category,item.category));return {entry,score:(entry.pinned?4:0)+(maker?3:0)+(genre?2:0),why:entry.pinned?'you pinned it':maker?'you loved '+quote(maker.title)+' by the same person':genre?'you loved '+quote(genre.title)+', and it’s also '+entry.category.toLowerCase():'it’s been waiting since '+shortDate(entry.created?.slice(0,10)||today)};}).sort((a,b)=>b.score-a.score||(a.entry.created||'').localeCompare(b.entry.created||'')).slice(0,3);
    return end({text:'From your own lists: '+list(picks.map(({entry,why})=>quote(entry.title)+', because '+why))+'.',actions:picks.map(({entry})=>({label:'Open '+entry.title.slice(0,60),record:entry.id}))});
  }
  if(intent==='budget'){
    const currency=profile?.currency||'EUR',month=today.slice(0,7);
    const amount=value=>new Intl.NumberFormat(currentRegion(),{style:'currency',currency}).format(value/100);
    const state=monthSummary(seen,month,currency);
    const limits=limitsFor(seen,month,currency).map(limit=>({limit,...limitState(limit,seen,currency)}));
    const tight=limits.filter(item=>item.spent>=item.available*.8).sort((a,b)=>a.remaining-b.remaining)[0];
    const bills=upcomingBills(seen,today,30).filter(item=>!item.recorded&&item.entry.data?.type!=='Income'&&(item.entry.currency||currency)===currency&&item.date<=monthEnd(today));
    if(!state.rows.length&&!limits.length&&!bills.length)return end({text:'There’s nothing recorded for this month yet, so I can’t say much. One number is enough to begin.',actions:[{label:'Add a transaction',edit:'transaction',defaults:{date:today}},{label:'Set a budget',edit:'budgetLimit',defaults:{date:month+'-01'}}]});
    const jar=of(seen,'saving').filter(entry=>!entry.done&&entry.target>0).sort((a,b)=>jarTotal(b,seen)/b.target-jarTotal(a,seen)/a.target)[0];
    const due=bills.reduce((total,item)=>total+Math.abs(cents(item.entry.amount)),0);
    return end({text:['This month you’ve recorded '+amount(state.income)+' in and '+amount(state.expenses)+' out.',state.categories[0]?.cents>0?'The most went to '+state.categories[0].name+', '+amount(state.categories[0].cents)+'.':'',bills.length?many(bills.length,'bill')+' still to come this month, '+amount(due)+' together.':'',tight?quote(tight.limit.category)+(tight.remaining<0?' is '+amount(-tight.remaining)+' over the limit you set.':' has '+amount(tight.remaining)+' left of '+amount(tight.available)+'.'):limits.length?'Every budget you set still has room.':'You haven’t set a budget for any category.',jar?quote(jar.title)+' is '+Math.min(100,Math.floor(jarTotal(jar,seen)/cents(jar.target)*100))+'% full.':'','This only adds up what you’ve written down. It isn’t financial advice.'].filter(Boolean).join(' '),actions:[{label:'Add a transaction',edit:'transaction',defaults:{date:today}},{label:'Set a budget',edit:'budgetLimit',defaults:{date:month+'-01'}}]});
  }
  const question=questions[Number(today.replaceAll('-',''))%questions.length];
  return end({text:question,actions:[{label:'Write about it',edit:'journal',defaults:{title:question.slice(0,200),date:today}}]});
}
