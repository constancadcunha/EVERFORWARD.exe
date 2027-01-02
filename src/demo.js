import { addDays } from './dates.js';

/* A made-up workspace for looking around without an account. It lives in this tab only: nothing here is
   sent to the server, and none of it can reach anyone's real records. */
const blank={notes:'',date:'',time:'',done:false,priority:false,amount:0,parent:'',url:'',asset:'',project:'',trip:'',category:'',creator:'',state:'',target:0,rating:0,energy:0,reply:'',success:'',nextAction:'',dependencies:[],estimate:0,actual:0,intensity:'',importance:'',urgent:false,important:false,company:'',skill:'',level:0,recurrence:'',recurrenceEnd:'',duration:0,data:{},tags:[],favorite:false,pinned:false,assets:[],links:[]};
export function newId() {
  const bytes=crypto.getRandomValues(new Uint8Array(16));
  bytes[6]=bytes[6]&15|64;bytes[8]=bytes[8]&63|128;
  const hex=[...bytes].map(byte=>byte.toString(16).padStart(2,'0')).join('');
  return [hex.slice(0,8),hex.slice(8,12),hex.slice(12,16),hex.slice(16,20),hex.slice(20)].join('-');
}
export function keep(entry) {
  const now=new Date().toISOString();
  return {...blank,...entry,id:entry.id||newId(),version:(entry.version||0)+1,created:entry.created||now,updated:now};
}
const profile={name:'Marlow',sign:'pisces',theme:'dear',chapter:'A slower year, with more making in it.',ambition:'',mascot:'Biscuit',currency:'EUR',waterTarget:8,motion:true,desktopWidgets:['quick','today','calendar','rituals'],widgetSizes:{},desk:{},viewWidgets:{},shortcuts:null,scenery:'countryside',layouts:[],quickActions:['task','water','transaction','journal','event','focus'],hiddenSpaces:[],iconImage:'',region:'en-GB',temperature:'C',pinnedSpaces:[],breakAfter:50,accent:'',wallpaper:'',avatar:'',icon:'',sounds:false,mascotKind:'cat',mascotWears:'scarf',personality:'gentle',room:{wall:'cream',floor:'wood',items:[]},rooms:{},about:{birthday:'',occupation:'',interests:'',difficulties:'',routines:'',motivation:'',accountability:''},workHours:{from:'09:00',to:'18:00'},dayMode:{date:'',mode:'standard'},waterServing:250,waterUnit:'glasses',notices:{off:[],morning:'09:00',quietStart:'',quietEnd:'',pausedUntil:'',digest:'',nudges:{}},lockMinutes:0,companion:{topics:[],history:false,retentionDays:0,memory:false},insights:['productivity','mood','sleep','habits','hobbies','goals'],resurfacing:true,news:{sources:['bbc-world','new-yorker'],topics:[],muted:[],weatherPlace:''},lifeAreas:[],dietary:'',allergies:'',onboarded:true,labels:{}};

export function demoWorkspace(today,timeZone) {
  const records=[];
  const day=step=>addDays(today,step);
  const year=Number(today.slice(0,4));
  const add=(kind,title,fields={})=>{const entry=keep({kind,title,...fields});records.unshift(entry);return entry.id;};

  /* Future and Planner */
  const studio=add('goal','Run a small printmaking studio',{goalPeriod:'five-year',year:year+4,notes:'Two presses, a big window, and a door that stays open on Saturdays.'});
  add('goal','Show work with other people',{goalPeriod:'annual',year:year+1,parent:studio});
  const series=add('goal','Finish the harbour series',{goalPeriod:'annual',year,parent:studio,nextAction:'Proof the third plate'});
  ['Draw all six plates','Proof the third plate','Print the edition'].forEach((title,index)=>add('milestone',title,{parent:series,done:index===0}));
  const harbour=add('project','Harbour prints',{date:day(-24),parent:series,data:{start:day(-24),due:day(38)}});
  add('task','Proof the third plate',{date:today,priority:true,estimate:60,parent:series,project:harbour,nextAction:'Mix a small amount of blue'});
  add('task','Order cotton paper',{date:today,priority:true,estimate:15,project:harbour});
  add('task','Reply to Inês about Saturday',{date:today,estimate:10});
  add('task','Return the library books',{date:today});
  add('task','Sharpen the gouges',{date:day(-1),done:true,estimate:20,actual:25,project:harbour});
  add('task','Find a frame for the kitchen',{state:'inbox'});
  add('task','Water the ferns',{date:day(-6),recurrence:'weekly'});
  add('event','Open studio evening',{date:day(3),time:'18:30',duration:120});
  add('event','Dentist',{date:day(6),time:'10:00',duration:45});
  add('event','Lunch with Inês',{date:today,time:'13:00',duration:75});
  add('vision','Morning light on the press',{category:'Career'});add('vision','Two presses and a big window',{notes:'A door that stays open on Saturdays.',data:{goal:studio}});add('vision','Work with my hands every day');add('vision','A table long enough for ten',{url:''});add('vision','Learn to say no kindly',{notes:'Fewer things, better paper.'});add('vision','To finish what the harbour started',{category:'The year '+year,year,notes:'To finish what the harbour started, and to let one good thing take its time.',data:{statement:true}});add('vision','Bread on Sundays',{category:'Home'});
  add('affirmation','I can begin before I am ready',{data:{type:'Affirmation',step:'Ink one plate'}});
  add('evidence','Someone asked where to buy the lemon print',{date:day(-9)});
  const carving=add('skill','Linocut',{level:6,target:9,parent:series});
  add('careerItem','Group show at the ferry terminal',{category:'Portfolio',skill:carving});

  /* Two weeks of small daily entries, with gaps, because real weeks have them */
  const pages=add('habit','Read ten pages',{data:{measure:'Quantity',target:10,unit:'pages'}});
  const stretch=add('habit','Stretch before coffee');
  const water=[5,7,6,8,3,7,0,6,8,5,7,4,6,8],sleep=[7.5,6.5,0,8,7,6,8.5,7,0,7.5,6.5,8,7,7.5],mood=[4,3,0,4,5,2,4,0,4,3,5,4,3,4];
  water.forEach((glasses,index)=>{
    const date=day(-index);
    if(glasses)add('water','Water log',{date,amount:index?glasses:4});
    if(sleep[index]){const wake=7*60+index%3*20,bed=(wake-sleep[index]*60+1440)%1440,clock=value=>String(Math.floor(value/60)).padStart(2,'0')+':'+String(Math.round(value%60)).padStart(2,'0');add('sleep','Sleep log',{date,amount:sleep[index],...(index%5?{data:{bedtime:clock(bed),wake:clock(wake),quality:Math.min(5,Math.max(2,Math.round(sleep[index])-3)),morningEnergy:3+index%2}}:{})});};
    if(index&&mood[index])add('checkin','Mood check-in',{date,rating:mood[index],energy:Math.max(1,mood[index]-index%2),data:{activities:index%3?['reading']:['outside'],emotions:['calm']}});
    if(index%3!==1)add('habitLog','Read ten pages',{parent:pages,date,amount:8+index%5*3});
    if(index%2)add('habitLog','Stretch before coffee',{parent:stretch,date,amount:1});
    if(index%4!==2)add('focus','Focus',{date,amount:25+index%3*15,project:harbour,data:{startedAt:index%2?'09:30':'15:00'}});
  });
  add('workout','Long swim',{date:day(-2),amount:45,state:'Completed',done:true,data:{activity:'Swimming'}});
  const soup=add('recipe','Roast tomato soup',{data:{servings:4,ingredients:[{item:'tomatoes',quantity:1,unit:'kg'},{item:'garlic',quantity:4,unit:'cloves'},{item:'bread',quantity:4,unit:'slices'}],prep:10,cook:45,steps:'Halve the tomatoes and lay them cut side up.\nTuck the garlic in, still in its skin.\nRoast until the edges go dark.\nBlend with a little hot water.\nToast the bread last.'}});
  add('meal','Roast tomato soup',{date:day(1),state:'Planned',data:{type:'Dinner',recipe:soup,servings:4}});
  add('grocery','Tomatoes');add('grocery','Sourdough');
  add('challenge','Draw every day in a small book',{state:'Active',date:day(-12),data:{measure:'manual',target:30,current:11}});

  /* Journal */
  add('journal','The ferry was late',{date:day(-1),notes:'So I drew the ropes. Forty minutes, four pages, and nobody looked twice. The best drawings happen when the day has been cancelled.',tags:['drawing'],data:{notebook:'Trips'}});
  add('journal','First warm evening',{date:day(-7),notes:'Ate on the steps with the door open. Biscuit found the only patch of sun left on the street.'});
  add('journal','On starting again',{date:day(-19),notes:'Ruined a plate today and was oddly relieved. The second one is better already.',data:{notebook:'Studio'}});
  add('letter','For when the studio opens',{date:day(-30),notes:'I hope there are crumbs on the good table.',data:{type:'Letter to future me',opens:day(200),sealed:day(-30),color:'sage',stamp:'star'}});
  add('letter','Open this after the first exhibition',{date:day(-210),notes:'Did you sleep the night before? I hope somebody brought flowers, and that you let them.',data:{type:'Letter to future me',opens:day(-3),sealed:day(-210),color:'rose',stamp:'heart'}});
  add('letter','To who I was the first winter',{date:day(-44),notes:'You were right to keep the small press. Buy better boots.',data:{type:'Letter to past me',color:'blue'}});
  add('letter','Thank you, Mr. Pires',{date:day(-6),notes:'You lent me the key and never asked when I would bring it back.',data:{type:'A letter I won’t send',draft:true,color:'butter'}});
  add('reflection','A slow week',{date:day(-4),data:{type:'Weekly review',proud:'Asked for help with the press'}});

  /* Library */
  const reading=add('book','To the Lighthouse',{creator:'Virginia Woolf',state:'Reading',data:{pages:209,page:118}});
  for(const [title,creator,rating] of [['The Summer Book','Tove Jansson',5],['Invisible Cities','Italo Calvino',4.5],['The Remains of the Day','Kazuo Ishiguro',5],['Jane Eyre','Charlotte Brontë',4],['Bluets','Maggie Nelson',4]])add('book',title,{creator,state:'Read',done:true,rating,date:day(-20-title.length*3),favorite:rating===5});
  for(const [title,creator] of [['Middlemarch','George Eliot'],['The Book of Disquiet','Fernando Pessoa'],['Piranesi','Susanna Clarke'],['Orlando','Virginia Woolf'],['The Hour of the Star','Clarice Lispector']])add('book',title,{creator,state:'To read'});
  add('readingSession','Evening',{date:day(-1),data:{book:reading,fromPage:96,toPage:118,minutes:45}});
  for(const [title,creator,made,rating] of [['Paterson','Jim Jarmusch',2016,5],['My Neighbour Totoro','Hayao Miyazaki',1988,5],['Cleo from 5 to 7','Agnès Varda',1962,4.5]])add('movie',title,{creator,state:'Watched',done:true,rating,date:day(-made%40),data:{year:made}});
  for(const [title,creator,made] of [['In the Mood for Love','Wong Kar-wai',2000],['Amélie','Jean-Pierre Jeunet',2001],['Wings of Desire','Wim Wenders',1987]])add('movie',title,{creator,state:'Watchlist',data:{year:made}});
  add('series','Detectorists',{state:'Watching'});
  for(const [title,creator,favorite] of [['Blue','Joni Mitchell',true],['Kind of Blue','Miles Davis',true],['Pink Moon','Nick Drake'],['Getz/Gilberto','Stan Getz & João Gilberto'],['Vespertine','Björk'],['Carrie & Lowell','Sufjan Stevens'],['Rumours','Fleetwood Mac']])add('album',title,{creator,favorite:Boolean(favorite)});
  const lino=add('hobby','Printmaking',{data:{why:'The moment the paper lifts'}});
  add('hobbyEntry','Lemon print, second colour',{date:day(-5),data:{hobby:lino,minutes:110}});
  for(const [topic,title] of [['Song','Clair de Lune'],['Food','Tomatoes on toast'],['Place','The end of the pier'],['Movie','Paterson'],['Current obsession','Old ferry timetables']])add('favorite',title,{data:{topic}});

  /* Budget */
  for(const [title,amount,category,ago] of [['Studio wages',1840,'Salary',2],['Rent',-690,'Home',2],['Market',-38.4,'Food',1],['Paper and ink',-64,'Studio',3],['Coffee with Inês',-7.8,'Food',4]])add('transaction',title,{date:day(-Math.min(ago,Number(today.slice(8))-1)),amount,category,currency:'EUR'});
  for(const [category,amount,data] of [['Salary',1840,{plan:'Income'}],['Home',720,{cost:'Fixed'}],['Food',240],['Studio',90]])add('budgetLimit',category,{date:today.slice(0,8)+'01',amount,category,currency:'EUR',data:data||{}});
  const press=add('saving','A press of my own',{amount:1000,target:2400,currency:'EUR',data:{style:'Jam jar'}});for(const ago of [64,33])add('contribution','A press of my own',{date:day(-ago),amount:75,data:{jar:press}});
  add('saving','Train to the coast',{amount:140,target:300,currency:'EUR',data:{style:'Suitcase'}});
  add('recurring','Studio share',{date:day(9),amount:120,currency:'EUR',recurrence:'monthly',data:{type:'Bill'}});

  /* Archive, Study, Life admin, Who I Am */
  add('memory','Everyone sang on the last ferry',{date:(year-1)+today.slice(4).replace('02-29','02-28'),notes:'Nobody knew the second verse.',data:{type:'Small happy moment'}});
  add('memory','The first print that worked',{date:day(-48),data:{type:'Achievement'}});add('memory','Rain, and nowhere to be',{date:day(-15),data:{type:'Small happy moment'}});add('memory','Inês laughing at the map',{date:day(-70)});
  add('trip','A long weekend in Ghent',{date:day(-120),done:true,state:'Completed',data:{ends:day(-117),city:'Ghent',country:'Belgium',lat:51.05,lon:3.72}});
  const trip=add('trip','Two nights in Porto',{date:day(18),state:'Booked',data:{ends:day(20),city:'Porto',country:'Portugal',lat:41.15,lon:-8.61}});
  add('tripItem','Sketchbook',{trip,data:{type:'Packing'}});
  const subject=add('subject','Colour and pigment');
  add('assignment','Chart of six blues',{date:day(8),data:{subject}});add('flashcard','ultramarine',{data:{deck:'Pigments',answer:'Once ground from lapis lazuli'}});add('studyNote','Notes on transparency',{date:day(-3),data:{subject}});
  add('contact','Inês',{data:{relationship:'Friend'}});add('chore','Oil the press',{data:{room:'Studio',every:30,last:day(-26)}});
  const teach=add('subject','Bookbinding',{data:{term:'Winter',teacher:'Evening school',objective:'Bind one book well enough to give away'}});
  add('course','Bookbinding for beginners',{state:'In progress',data:{subject:teach,provider:'Evening school',units:['Paper and grain','Folding and sewing','The cover','Finishing'].map((title,index)=>({title,...(index<2?{done:true}:{})}))}});add('course','Colour for printmakers',{state:'In progress',data:{subject,certificate:true,progress:35}});add('course','Portuguese, step by step',{state:'Planned',data:{provider:'Library group'}});
  add('assignment','Sew a five-section notebook',{date:day(3),data:{subject:teach}});add('exam','Show and tell',{date:day(19),data:{subject:teach}});
  add('studyNote','Why grain direction matters',{date:day(-2),notes:'Paper bends one way and argues the other. Fold with the grain, always along the spine.',data:{subject:teach,type:'Lecture'}});add('studyNote','What makes a blue feel warm?',{date:day(-9),notes:'A little red, or whatever sits beside it. Test on the grey card.',data:{subject,type:'Question',source:'Six blues exercise'}});
  add('skill','Portuguese',{level:3,target:7,data:{type:'Language'}});for(const [front,back] of [['ochre','Clay coloured by iron'],['vermilion','A red once made from cinnabar']])add('flashcard',front,{data:{deck:'Pigments',answer:back}});
  for(const [title,creator,type,idea,source] of [['On walking slowly','A radio essay','Podcast','You see the second thing only after you have stopped looking at the first.','Sunday morning'],['Room 4','','Museum','The small paintings were better. They asked you to come closer.','City museum'],['What is a tool?','','Philosophy','A tool is a question you can hold.','Notebook'],['A film about lighthouse keepers','','Documentary','','Late night television'],['Rooms remember','','Interesting idea','Leave one thing out on the table and tomorrow already knows where to start.','']])add('culture',title,{creator,date:day(-title.length),data:{type,idea,source}});
  for(const [title,date,time,topic,recurrence] of [['Take the bread out',0,'18:15','Home'],['Send Inês the sketch',1,'10:00','Personal'],['Stand up and look far away',0,'15:30','Health','daily'],['Ring the paper shop',4,'11:00','Work']])add('reminder',title,{date:day(date),time,recurrence:recurrence||'',data:{topic}});
  for(const weekdayName of ['Monday','Tuesday','Thursday'])add('idealBlock','Studio',{data:{day:weekdayName,start:'09:30',minutes:180,area:'Creative'}});
  for(const [title,name,start,minutes,area] of [['Swim','Wednesday','08:00',60,'Exercise'],['Paperwork','Wednesday','10:00',90,'Work'],['Long lunch','Friday','13:00',120,'Social'],['Bookbinding','Tuesday','18:30',120,'Study'],['Market','Saturday','09:00',90,'Home'],['Nothing at all','Sunday','10:00',240,'Rest'],['Evening reading','Thursday','20:00',90,'Rest'],['Client work','Monday','14:00',150,'Work'],['Client work','Friday','09:30',150,'Work']])add('idealBlock',title,{data:{day:name,start,minutes,area}});
  add('planNote','Weekly plan',{category:'Weekly',date:day(-2),data:{intention:'One plate, done properly.',priorities:'Proof the third plate\nAnswer the gallery\nRest on Sunday'}});add('planNote','Things in my head',{category:'Daily',date:today,data:{brainDump:'frames, bread, call Dulce'},notes:'Frames. Bread. Call Dulce. Is the blue too green?'});
  add('task','Look up the old harbour map',{state:'inbox'});add('task','Ask about the Saturday market',{state:'inbox'});add('task','New apron?',{state:'inbox'});
  add('reset','A gentler Monday',{date:day(-16),notes:'Too much on the list. I kept three things.',resetChanges:[{id:newId(),title:'Sort every drawer',date:day(-25),state:'planned'}]});
  const everyday=add('account','Everyday',{amount:900,currency:'EUR',data:{type:'Current account',opened:day(-90)}});const kept=add('account','For the press',{amount:1000,currency:'EUR',data:{type:'Savings account',opened:day(-90)}});add('account','Tin on the shelf',{amount:46,currency:'EUR',data:{type:'Cash',opened:day(-30)}});
  add('transaction','Lemon prints, two',{date:today,amount:70,category:'Studio',currency:'EUR',data:{account:everyday}});add('transaction','Stamps',{date:today,amount:-12.6,category:'Studio',currency:'EUR',data:{account:everyday}});
  for(const ago of [64,33])add('transfer','For the press',{date:day(-ago),amount:75,currency:'EUR',data:{from:everyday,to:kept}});
  add('wish','A lamp with a green shade',{amount:58,currency:'EUR',data:{waitUntil:day(20),priority:'Someday'}});add('wish','New walking shoes',{amount:95,currency:'EUR',data:{priority:'Soon'}});
  add('calm','Breathing',{date:day(-1),data:{type:'Breathing',minutes:5}});add('calm','A bath with the radio on',{date:day(-4),data:{type:'Self-care',minutes:40}});add('intention','Go slowly with the good paper',{date:today});
  const loan=add('debt','Press, from Rui',{amount:400,currency:'EUR',date:day(-200),data:{lender:'Rui',minimum:50}});add('debtPayment','Press, from Rui',{date:day(-30),amount:150,data:{debt:loan}});
  for(const [title,ahead,amount,type,category] of [['Phone',5,14,'Bill','Home'],['Film club',12,9,'Subscription','Culture'],['Studio insurance',23,31,'Bill','Studio']])add('recurring',title,{date:day(ahead),amount,category,currency:'EUR',recurrence:'monthly',data:{type}});
  for(const [title,category,annotation,read] of [['The last paper mill in the valley','Culture','Ask if they sell offcuts'],['How cities learn to lower their voices','Architecture',''],['A second life for old signs','Design','The letter R on page two!',day(-6)]])add('article',title,{category,url:'https://example.com/'+title.length,data:{annotation,...(read?{readOn:read}:{})}});
  add('reflection','What the autumn was',{date:day(-31),data:{type:'Quarterly review',proud:'Six plates, and I asked for help twice.',learned:'Mornings are for making. Everything else can wait until two.',attention:'Seeing people before I miss them.'}});
  const kind=newId(),liked=newId(),pots=add('collection','Tea I have tried',{notes:'So I stop buying the smoky one.',fields:[{id:kind,name:'Kind',type:'choice',choices:['Black','Green','Herbal']},{id:liked,name:'Liked it',type:'rating',choices:[]}]});
  for(const [title,sort,score,ago] of [['Lemon verbena','Herbal',5,3],['Gunpowder','Green',4,11],['Lapsang','Black',1,17]])add('collectionEntry',title,{parent:pots,date:day(-ago),values:{[kind]:sort,[liked]:score}});
  add('workoutPlan','A gentle week',{data:{days:[['Monday','Shoulders','Wall press',2,10],['Wednesday','Swimming','Slow lengths'],['Friday','Balance','One-leg stand',3,5],['Sunday','A long walk','Along the river']].map(([day,focus,exercise,sets,reps])=>({day,focus,exercise,...(sets?{sets,reps}:{minutes:45})}))}});
  add('identity','I say yes too quickly',{category:'Challenges',date:day(-58),notes:'Then I resent the calendar I made myself.',data:{changed:'I now ask for a day to think.'}});add('identity','Handmade before perfect',{category:'Personal values',date:day(-4)});add('identity','Rain on the studio roof',{category:'Things that make me happy',date:day(-21)});add('identity','I used to want a bigger life',{category:'Things I changed my mind about',date:day(-400),notes:'Now I want a well-lit one.'});
  const ines=add('contact','Aunt Dulce',{data:{relationship:'Family',keepInTouch:30,lastContact:day(-34)}});
  add('gift','A proper bread knife',{data:{contact:ines,occasion:'Birthday',price:32}});add('gift','The ferry print, framed',{data:{occasion:'New house',price:45}});
  add('importantDate','Studio lease renewal',{date:day(26),data:{type:'Renewal'}});add('importantDate','Dulce and Rui’s anniversary',{date:day(11),data:{type:'Anniversary'}});
  add('chore','Descale the kettle',{data:{room:'Kitchen',every:60,last:day(-61)}});add('chore','Wash the big windows',{data:{room:'Living room',every:90,last:day(-20)}});add('chore','Turn the mattress',{data:{room:'Bedroom'}});
  for(const [title,category,price,quantity] of [['Brayer, 10 cm','Art shop',14.5],['Newsprint','Art shop',6,2],['Lightbulbs','Hardware shop',8,3],['Picture hooks','Hardware shop',3.2]])add('shopping',title,{category,done:title==='Newsprint',data:{price,quantity}});
  for(const start of [-83,-54,-26])for(const [after,phase,flow] of [[0,'Period started','Medium'],[1,'Period','Heavy'],[2,'Period','Medium'],[3,'Period','Light'],[4,'Period ended','Light']])add('cycleLog','Cycle note',{date:day(start+after),data:{phase,flow,symptoms:after===0?['Cramps','Tired']:[]}});
  add('document','Passport',{category:'Identity',data:{where:'Top drawer, blue folder',expires:day(47)}});add('document','Studio lease',{category:'Home and studio',data:{where:'With the landlord’s letters'}});add('document','Press warranty',{category:'Warranties',data:{where:'Inside the press manual',expires:day(410)}});
  add('belonging','Tabletop press',{data:{where:'Studio',bought:day(-300),value:620,warranty:day(410)}});add('belonging','Grandmother’s radio',{data:{where:'Kitchen shelf'}});add('belonging','Bicycle',{data:{where:'Hallway',bought:day(-900),value:180}});
  add('decision','Share a studio or keep the kitchen table',{date:day(-120),data:{options:'Share with two others\nKeep printing at home',choice:'Share the studio',reason:'Better light, and company on slow days',expect:'More finished work by winter',reviewOn:day(-20),result:'Six plates since August. I also like the walk.'}});
  add('decision','Print the series on cotton paper',{date:day(-95),data:{choice:'Cotton, for all six',expect:'Slower, softer, and worth the cost',reviewOn:day(-2)}});
  add('idea','A map of every bench with a good view',{date:day(-3),data:{type:'Creative'}});add('idea','Postcards printed from offcuts',{date:day(-8),notes:'One a week. Send them to whoever comes to mind.',data:{type:'Project'}});add('idea','A tiny library by the studio door',{date:day(-16),data:{type:'Home'}});
  for(const [title,area,done,company] of [['See the northern lights','Adventure','',['Inês']],['Print a book from beginning to end','Creativity',''],['Sleep in a lighthouse','Adventure',''],['Swim in the sea in winter','Wellness',day(-210)],['Learn one song on the accordion','Personal growth','']])add('bucket',title,{done:Boolean(done),date:done||'',data:{area,...(company?{with:company}:{})}});
  for(const [title,folder,url,notes] of [['A field guide to wood type','Printmaking','https://example.com/wood-type','The page on spacing is the good one.'],['Ink mixing charts','Printmaking','https://example.com/ink'],['Old ferry timetables, scanned','Rabbit holes','https://example.com/ferries'],['A museum of small signs','Rabbit holes','https://example.com/signs'],['Tide tables','Useful','https://example.com/tides']])add('bookmark',title,{url,notes:notes||'',data:{folder}});
  add('resource','How to clean a brayer',{url:'https://example.com/brayer',data:{topic:'Studio care'}});add('resource','Paper weights, explained',{url:'https://example.com/paper',data:{topic:'Paper'}});
  add('identity','I think better with ink on my hands',{category:'Things that energize me',date:day(-11)});add('identity','Mornings belong to me',{category:'Boundaries',date:day(-33)});
  for(const [name,level] of [['Creativity',8],['Rest',5],['Home',7],['Relationships',8],['Finances',4]])add('lifeArea',name,{category:name,level,date:day(-6)});
  return {profile:{...profile,timeZone},records,draftScope:'example',demo:true};
}
