// The shared description of structured fields. The server validates against it and the record editor renders from it,
// so adding a field here is enough to store, edit, import, search and export it.
import { z } from 'zod';
import { inkRoom,inkSize,strokeShape } from './strokes.js';

// The page's security policy forbids building code from text, so the browser checks records without that shortcut.
if(typeof window!=='undefined')z.config({jitless:true});

const f = (id,label,type='text',extra={}) => ({id,label,type,...extra});
const pick = (id,label,options,extra={}) => f(id,label,'choice',{options,...extra});
const ref = (id,label,of,extra={}) => f(id,label,'ref',{of,...extra});
const rows = (id,label,columns,extra={}) => f(id,label,'rows',{columns,...extra});

export const activities=['Strength','Pilates','Yoga','Walking','Running','Cycling','Swimming','Dance','Stretching','Sport','Other'];
export const weekdays=['Monday','Tuesday','Wednesday','Thursday','Friday','Saturday','Sunday'];
export const mealTypes=['Breakfast','Lunch','Dinner','Snack'];
export const journalFormats=['Free writing','Morning pages','Evening reflection','Gratitude','Dream journal','Emotional reflection','Brain dump','Creative writing','Private letter','Future self'];
export const reviewTypes=['Morning check-in','Evening reflection','Weekly review','Monthly review','Quarterly review','Annual review','Birthday reflection','Five-year reflection','Goal completion','Project completion','Financial review','Trip reflection','Reset reflection','Self-discovery','Mood reflection','Gratitude','Relationships','Personal growth','Career and goals','A difficult time','Creative prompt','Philosophical question'];
// What a picture on a journal page is, and the kinds of letter that can be written.
export const mediaLooks=['Photo','Polaroid','Photobooth strip','Ticket','Screenshot','Scanned note','Illustration'];
export const letterTypes=['Letter to future me','Letter to past me','A letter I won’t send','Letter to someone','Annual time capsule','Letter to next year’s self'];
export const favoriteTopics=['Song','Book','Movie','Album','Food','Drink','Outfit','Place','Quotation','Game','Current obsession','Aesthetic','Hobby','Something to look forward to','Photo','Note to self'];
export const cultureTypes=['Essay','Article','Podcast','Documentary','Philosophy','Art','Artist','Museum','Cultural event','Research','Interesting idea','Commonplace note'];
// Rooms that can be decorated. Each has a picture in public/rooms.
export const roomNames=['planner','focus','future','journal','wellness','budget','library','cinema','music','hobbies','archive','travel','study','admin','identity','stats','gazette','companion','favorites'];
export const accountTypes=['Current account','Savings account','Cash','Credit card','Joint account','Investment','Property','Other asset','Other debt'];
// A place to begin, for someone who would like one. None of these has to be used, and any other word works as well.
export const moneyCategories=['Housing','Groceries','Eating out','Transport','Education','Health','Entertainment','Shopping','Travel','Subscriptions','Gifts','Hobbies','Personal care','Savings','Miscellaneous'];
export const moneyPictures=['house','groceries','meals','bike','study','health','ticket','gift','trips','calendar','palette','calm','piggy','box','people','library','music','coins','letters','star'];
export const tripItemTypes=['Itinerary','Reservation','Packing','Restaurant','Attraction','Museum','Map or link','Souvenir'];
export const challengeMeasures={manual:'I update it myself',book:'Books finished',movie:'Movies watched',workout:'Workouts completed',checkins:'Days I check in',task:'Tasks finished',calm:'Calm moments',journal:'Journal entries',habitLog:'Days with a chosen habit',focus:'Focus minutes',saving:'Savings contributed',water:'Glasses of water',hobbyEntry:'Hobby sessions'};
const exerciseColumns=[f('exercise','Exercise'),f('sets','Sets','int'),f('reps','Reps','int'),f('weight','Weight (kg)','number'),f('minutes','Minutes','number'),f('distance','Distance (km)','number'),f('note','Note')];
const ingredientColumns=[f('item','Ingredient'),f('quantity','Quantity','number'),f('unit','Unit')];

// Structured details for each record type, stored under `data`.
export const details={
  task:[pick('remind','Remind me',['At its time','10 minutes before','30 minutes before','1 hour before']),pick('context','Batch or context',['Deep work','Admin','Errands','Calls and messages','Creative','Reading','Home','Computer']),f('due','Deadline','date'),pick('outcome','If it won’t be done by you',['Canceled','Delegated']),f('delegate','Delegated to'),f('postponed','Times postponed','int',{hidden:true}),pick('lifeArea','Life area','lifeAreas')],
  event:[pick('type','Type',['Appointment','Class','Work','Social','Birthday','Anniversary','Travel','Break','Personal time','Other']),f('flexible','Flexible, it can move','check'),f('place','Place'),f('countdown','Show a countdown on Home','check')],
  goal:[pick('lifeArea','Life area','lifeAreas'),f('metric','What you measure'),f('metricNow','Current value','number'),f('metricTarget','Target value','number'),f('habits','Habits that support it','refs',{of:'habit'}),f('resources','Resources','longtext')],
  vision:[f('statement','Vision statement for the year','check',{hidden:true}),f('look','Card','text',{hidden:true}),f('pin','Pin color','text',{hidden:true}),f('tilt','Tilt','number',{hidden:true}),f('top','Lifted','number',{hidden:true}),ref('goal','Goal it stands for','goal'),f('cost','What it might cost','number'),ref('jar','Savings goal','saving')],
  milestone:[f('evidence','Evidence that it happened','longtext')],
  project:[f('start','Start date','date'),f('due','Deadline','date'),f('purpose','Purpose','longtext'),f('outcome','Desired outcome','longtext'),pick('type','Type',['Personal','Professional','Academic','Creative','Portfolio']),f('resources','Resources','longtext'),f('finalReflection','Final reflection','longtext')],
  focus:[ref('task','Task','task'),ref('subject','Subject','subject'),ref('skill','Skill practiced','skill'),f('planned','Planned minutes','int'),rows('distractions','Distractions',[f('text','What pulled you away')]),f('startedAt','Started at','time'),f('rating','How focused did it feel? (1 to 5)','int',{max:5})],
  planNote:[f('intention','Intention','longtext'),f('priorities','Main priorities','longtext'),f('brainDump','Brain dump','longtext'),f('evening','How it went','longtext')],
  idealBlock:[pick('day','Day',weekdays,{required:true}),f('start','Starts','time',{required:true}),f('minutes','Length in minutes','int',{required:true,min:15,max:1440}),pick('area','Kind of time',['Deep work','Study','Work','Rest','Exercise','Social','Home','Creative','Sleep','Other'])],
  calendarFeed:[f('url','Private calendar address (ICS)','url',{required:true}),f('color','Label')],
  reminder:[pick('topic','Category',['Personal','Health','Water','Sleep','Home','Work','Study','Money','Relationships']),f('snoozed','Snoozed times','int',{hidden:true})],

  careerRole:[f('requirements','Skills the role asks for','tags'),f('location','Location'),f('salary','Compensation notes'),pick('stage','Interest',['Dream','Strong fit','Exploring','Not for me']),f('why','What draws you to it','longtext')],
  careerItem:[f('organization','Organization'),f('person','Person or contact'),pick('stage','Stage',['Researching','To apply','Applied','Interviewing','Offer','Accepted','Declined','Closed','In progress','Completed']),f('due','Deadline','date'),f('followUp','Follow up on','date'),rows('questions','Interview questions and answers',[f('question','Question'),f('answer','Your example')]),f('evidence','Evidence and results','longtext'),f('skillLevel','Skill level this brings you to (0 to 10)','int',{max:10}),ref('role','Target role','careerRole')],
  skill:[pick('type','Type',['Technical','Soft skill','Language','Creative','Tool','Domain knowledge']),f('practice','How you will practice','longtext'),rows('evidence','Evidence',[f('text','What shows it'),f('when','Date','date')])],
  affirmation:[f('collection','Collection'),pick('type','Type',['Affirmation','Gratitude','Future-self script','Visualization','Reframe','Personal intention']),f('oldThought','The thought you’re reframing','longtext'),ref('goal','Connected goal','goal'),f('step','A practical next step')],
  evidence:[ref('goal','Goal it supports','goal'),f('meaning','What it tells you','longtext')],

  subject:[f('teacher','Teacher or institution'),f('term','Term'),f('objective','Academic objective','longtext'),ref('goal','Career or learning goal','goal')],
  course:[ref('subject','Subject','subject'),f('provider','Provider'),f('certificate','Awards a certificate','check'),f('progress','Progress (%)','int',{max:100}),ref('skill','Skill it develops','skill'),f('skillLevel','Skill level when finished (0 to 10)','int',{max:10}),rows('units','Units or modules',[f('title','Unit'),f('done','Finished','check')])],
  assignment:[ref('subject','Subject','subject'),ref('course','Course','course'),f('grade','Grade'),f('weight','Weight (%)','number'),f('estimate','Estimated minutes','int')],
  exam:[ref('subject','Subject','subject'),f('place','Place'),f('topics','Topics to review','tags'),f('grade','Result')],
  studyNote:[ref('subject','Subject','subject'),pick('type','Type',['Lecture','Reading','Research','Summary','Question']),f('source','Source'),f('recall','What can you explain without looking?','longtext')],
  flashcard:[f('deck','Deck or language',undefined,{required:true}),f('answer','Answer or translation','longtext',{required:true}),f('example','Example sentence'),ref('subject','Subject','subject'),f('due','Next review','date',{hidden:true}),f('interval','Interval','int',{hidden:true}),f('ease','Ease','number',{hidden:true}),f('reviews','Reviews','int',{hidden:true}),f('lapses','Lapses','int',{hidden:true})],

  journal:[pick('format','Kind of entry',journalFormats),f('html','Formatted text','html',{hidden:true}),f('paper','Paper','text',{hidden:true}),f('hand','Handwriting','text',{hidden:true}),f('stickers','Stickers','elements',{hidden:true}),f('stress','Stress (1 to 5)','int',{max:5}),f('motivation','Motivation (1 to 5)','int',{max:5}),f('emotions','Emotions','tags'),
    f('notebook','Notebook','text',{hidden:true}),f('media','Captions','rows',{hidden:true,columns:[f('asset','Picture'),f('caption','Caption'),f('date','Date','date'),f('look','What it is')]}),f('layout','Layout','text',{hidden:true}),f('archived','Put away','check',{hidden:true}),f('jar','In the memory jar','check',{hidden:true}),f('private','Keep away from the companion','check',{hidden:true})],
  // A letter is a draft, sealed until a date, ready, or opened. One without a date can be opened whenever its writer likes.
  letter:[f('opens','Opens on','date'),pick('type','Type',letterTypes),f('to','To'),f('opened','Opened','date',{hidden:true}),f('draft','Draft','check',{hidden:true}),f('sealed','Sealed on','date',{hidden:true}),f('early','Opened early','check',{hidden:true}),f('stamp','Stamp','text',{hidden:true}),f('color','Envelope','text',{hidden:true}),f('html','Formatted text','html',{hidden:true})],
  reflection:[pick('type','Reflection',reviewTypes),f('proud','What are you proud of?','longtext'),f('difficult','What was difficult?','longtext'),f('learned','What did you learn?','longtext'),f('attention','What deserves more attention?','longtext'),ref('about','About a goal','goal'),f('answers','Questions and answers','rows',{hidden:true,columns:[f('q','Question'),f('a','Answer','longtext')]}),f('private','Keep away from the companion','check',{hidden:true})],
  checkin:[f('stress','Stress (1 to 5)','int',{max:5}),f('motivation','Motivation (1 to 5)','int',{max:5}),f('emotions','Emotions','tags'),f('activities','What was part of it?','tags',{hint:'outside, reading, friends'}),f('helped','What helped','longtext'),f('difficult','What was difficult','longtext'),f('needs','What you need','longtext'),f('at','At','time')],
  identity:[f('changed','What changed since last time?','longtext')],

  water:[f('ml','Milliliters','int',{max:10000}),f('at','At','time')],
  sleep:[f('bedtime','Bedtime','time'),f('wake','Wake-up time','time'),f('quality','Sleep quality (1 to 5)','int',{max:5}),f('morningEnergy','Morning energy (1 to 5)','int',{max:5}),f('nap','This was a nap','check'),f('zone','Time zone','text',{hidden:true})],
  habit:[pick('frequency','How often',['Every day','Chosen days','Times per week','Every few days']),f('days','On these days','weekdays'),f('times','Times per week','int',{max:7}),f('every','Every how many days','int',{max:60}),pick('measure','Measured by',['Done or not','Quantity','Minutes']),f('target','Target per check-in','number'),f('unit','Unit'),f('remindAt','Remind me at (optional)','time'),pick('routine','Part of a routine',['Morning','Evening','Anytime']),f('steps','Routine steps','longtext',{hint:'One step per line'}),f('order','Place in its routine','int',{hidden:true}),f('icon','Picture','text',{hidden:true}),f('color','Color','text',{hidden:true}),f('pausedUntil','Paused until','date',{hidden:true})],
  habitLog:[pick('status','Status',['Done','Rest day','Skipped'])],
  workoutPlan:[rows('days','Weekly training plan',[pick('day','Day',weekdays),f('focus','Focus'),...exerciseColumns])],
  exercise:[pick('activity','Activity',activities),f('muscles','Muscles or focus','tags'),pick('equipment','Where',['Gym','Home','Outdoors','Anywhere']),f('how','How to do it','longtext')],
  collection:[f('remindAt','Remind me at (optional)','time'),f('icon','Picture','text',{hidden:true}),f('color','Color','text',{hidden:true}),f('shape','Shown as','text',{hidden:true}),pick('frequency','How often',['Every day','Chosen days','Times per week','Every few days'],{hidden:true}),f('days','On these days','weekdays',{hidden:true}),f('times','Times per week','int',{max:7,hidden:true}),f('every','Every how many days','int',{max:60,hidden:true}),f('onToday','On Wellness Today','check',{hidden:true}),f('onHome','On Home','check',{hidden:true}),f('private','Private','check',{hidden:true})],
  workout:[pick('activity','Activity',activities),ref('plan','From plan','workoutPlan'),rows('exercises','Exercises',exerciseColumns),f('effort','Effort (1 to 5)','int',{max:5}),f('distance','Distance (km)','number'),f('restDay','Recovery day','check'),f('recovery','Recovery notes','longtext'),ref('habit','Counts toward a habit','habit')],
  recipe:[f('servings','Servings','number'),f('prep','Preparation minutes','int'),f('cook','Cooking minutes','int'),rows('ingredients','Ingredients',ingredientColumns),f('steps','Preparation','longtext',{hint:'One step per line'}),f('dietary','Dietary labels','tags'),f('allergens','Contains','tags')],
  meal:[pick('type','Meal',mealTypes),ref('recipe','Recipe','recipe'),f('servings','Servings','number'),f('prepDate','Prepare on','date'),f('cost','Cost to add to your budget','number')],
  pantry:[f('quantity','Quantity','number'),f('unit','Unit'),f('expires','Use by','date'),f('low','Running low','check')],
  grocery:[f('quantity','Quantity','number'),f('unit','Unit'),f('aisle','Section'),f('price','Price','number'),ref('meal','For meal','meal')],
  cycleLog:[pick('phase','What are you noting?',['Period started','Period','Period ended','Spotting','Symptoms','Other']),f('symptoms','Symptoms','tags'),pick('flow','Flow',['Light','Medium','Heavy'])],
  healthNote:[pick('type','Type',['Symptom','Medication note','Appointment','Result','Question for a professional','Other']),f('at','At','time'),f('where','Where, or with whom'),f('questions','Questions to ask','longtext',{hint:'One on each line'}),f('symptoms','Symptoms','tags'),ref('event','On the calendar','event',{hidden:true})],
  screenTime:[f('minutes','Minutes','int',{required:true,max:1440}),f('app','App or purpose'),pick('feeling','Afterwards you felt',['Better','Same','Worse'])],
  calm:[pick('type','Practice',['Meditation','Breathing','Grounding','A timer','Reflection','Self-care']),f('minutes','Minutes','number',{required:true})],
  challenge:[pick('measure','Count progress from',Object.keys(challengeMeasures),{labels:challengeMeasures}),f('target','Target','number'),f('current','Progress so far','number'),f('until','Ends','date'),ref('habit','Habit to count','habit'),f('per','Times a week I’d like to take part','int',{max:7}),rows('milestones','Milestones',[f('at','At','number'),f('name','What it marks')]),f('checkins','Check-ins','rows',{hidden:true,columns:[f('when','Date','date'),f('note','Note','longtext'),f('photo','Photo','ref')]}),f('icon','Picture','text',{hidden:true})],

  account:[pick('type','Type',accountTypes),f('opened','Balance as of','date'),f('color','Color','text',{hidden:true}),f('place','Bank or place')],
  transaction:[ref('account','Account','account'),f('merchant','Merchant'),pick('cost','Cost type',['Variable','Fixed']),f('refund','This is a refund','check'),f('repaid','Someone paid me back','check'),rows('splits','Split between categories',[f('category','Category'),f('amount','Amount','number')]),ref('jar','For a savings goal','saving'),ref('bill','From a recurring payment','recurring'),ref('meal','For a meal','meal')],
  transfer:[ref('from','From account','account',{required:true}),ref('to','To account','account',{required:true}),f('received','Amount received, if currencies differ','number')],
  recurring:[pick('type','Type',['Subscription','Bill','Income']),f('every','Every how many (3 with “Monthly” is every quarter)','int',{min:1,max:60}),ref('account','Account','account'),pick('cost','Cost type',['Fixed','Variable']),f('remindDays','Remind me this many days before','int',{max:60}),f('silent','Don’t remind me','check'),f('cancelUrl','Where to manage it','url'),pick('standing','If it isn’t running',['Paused','Canceled']),f('settled','Paid without a transaction','rows',{hidden:true,columns:[f('when','Date','date')]})],
  budgetLimit:[pick('plan','What this line is',['Spending','Income','Savings'],{hidden:true}),f('rollover','Carry unused budget into next month','check'),pick('cost','Cost type',['Fixed','Variable'])],
  saving:[pick('style','Jar',['Jam jar','Piggy bank','Suitcase','Little house']),f('until','Target date','date'),f('label','Words on the label'),ref('goal','A goal it pays for','goal'),f('icon','Picture','text',{hidden:true})],
  contribution:[ref('jar','Savings goal','saving',{required:true}),ref('account','From account','account'),ref('transfer','Moved with','transfer',{hidden:true})],
  wish:[pick('priority','How much you want it',['Someday','Soon','Next']),f('waitUntil','Think about it until','date'),f('why','Why you’d like it','longtext'),ref('jar','Savings goal','saving'),ref('bought','Bought with','transaction',{hidden:true}),f('letGo','Changed my mind','check',{hidden:true})],
  debt:[f('lender','Owed to'),f('rate','Interest rate (%)','number'),f('minimum','Usual payment','number'),f('dueDay','Usually paid on day (1 to 31)','int',{min:1,max:31})],
  debtPayment:[ref('debt','Debt','debt',{required:true}),f('interest','Interest portion','number'),ref('account','From account','account')],

  book:[f('pages','Pages','int'),f('page','Current page','int'),f('started','Started','date'),f('isbn','ISBN'),pick('format','Format',['Print','E-book','Audiobook']),f('collection','Shelf or collection'),f('summary','What it’s about, in your words','longtext')],
  readingSession:[ref('book','Book','book',{required:true}),f('minutes','Minutes','int'),f('fromPage','From page','int'),f('toPage','To page','int')],
  passage:[ref('book','Book','book'),f('page','Page'),f('thoughts','Why it stayed with you','longtext')],
  mediaGoal:[pick('measure','Count',['Books','Pages','Movies','Episodes']),f('year','Year','int')],
  movie:[f('year','Release year','int'),f('minutes','Length in minutes','int'),rows('rewatches','Watched again on',[f('when','Date','date'),f('note','Note')]),f('collection','Collection or challenge'),f('cast','Cast','tags'),f('synopsis','Synopsis','longtext'),f('trailer','Trailer link (YouTube)','url')],
  series:[f('seasons','Seasons','int'),f('season','Current season','int'),f('episode','Last episode watched','int'),rows('watched','Episode log',[f('season','Season','int'),f('episode','Episode','int'),f('when','Date','date'),f('note','Note')]),f('year','First aired','int'),f('collection','Collection'),f('cast','Cast','tags'),f('synopsis','Synopsis','longtext'),f('trailer','Trailer link (YouTube)','url')],
  album:[f('year','Release year','int'),f('songs','Favorite tracks','tags'),f('mood','Moods','tags'),f('collection','Shelf or collection'),f('obsession','Current listening obsession','check'),f('apple','Apple catalog number','number',{hidden:true}),f('tracks','Tracks','rows',{hidden:true,columns:[f('title','Track'),f('seconds','Seconds','int'),f('preview','Preview','url')]}),rows('listens','Listened on',[f('when','Date','date'),f('note','Note')])],
  song:[f('album','Album'),f('obsession','Current listening obsession','check')],
  artist:[f('songs','Where to start','tags')],
  playlist:[f('mood','Mood')],
  concert:[f('venue','Venue'),f('people','With','tags'),f('setlist','Songs to remember','longtext')],
  culture:[pick('type','Collection',cultureTypes),f('source','Source or place'),f('idea','The idea worth keeping','longtext'),ref('subject','Learning subject','subject')],
  favorite:[pick('topic','Favorite',favoriteTopics),f('until','Stopped being a favorite on','date')],
  hobby:[f('why','What you enjoy about it','longtext'),f('goal','Optional goal'),f('resources','Resources','longtext'),pick('mode','How you want to keep it',['Purely for fun','Learning','Making something'])],
  hobbyEntry:[ref('hobby','Hobby','hobby',{required:true}),pick('type','Type',['Activity','Project','Resource','Photograph','Note','Progress']),f('minutes','Minutes','int')],

  memory:[f('place','Place'),f('people','People','tags'),pick('type','Type',['Best memory','Small happy moment','Achievement','Trip','Ticket or keepsake','Unexpected','Never forget','Discovery','Meaningful change']),f('private','Leave out of resurfacing','check')],
  collage:[f('surface','Surface','text',{hidden:true}),f('paper','Paper','text',{hidden:true}),f('ratio','Shape','text',{hidden:true}),f('elements','Elements','elements',{hidden:true})],
  yearbook:[f('year','Year','int',{hidden:true}),f('pages','Pages','elements',{hidden:true}),f('letter','A letter to next year’s self','longtext')],
  trip:[f('ends','Return date','date'),f('country','Country'),f('city','City'),f('budget','Budget','number'),f('lat','Latitude','number'),f('lon','Longitude','number'),f('reflection','What stayed with you','longtext')],
  tripItem:[pick('type','Type',tripItemTypes,{required:true}),f('ends','Until','date'),f('place','Place or address'),f('reference','Booking reference'),f('cost','Expected cost','number')],
  article:[f('topic','Topic'),f('readOn','Read on','date'),ref('subject','Learning subject','subject'),f('annotation','Your annotations','longtext')],
  feedSource:[pick('topic','Section','newsTopics'),f('opinion','Mostly opinion','check')],

  contact:[pick('relationship','Relationship',['Family','Friend','Partner','Colleague','Mentor','Professional','Other']),f('email','Email'),f('phone','Phone'),f('birthday','Birthday','date'),f('keepInTouch','Stay in touch every (days)','int',{max:730}),f('lastContact','Last in touch','date'),f('likes','Things they like','tags')],
  importantDate:[pick('type','Type',['Birthday','Anniversary','Deadline','Renewal','Celebration','Other']),ref('contact','Person','contact'),f('yearly','Repeats every year','check')],
  gift:[ref('contact','For','contact'),f('occasion','Occasion'),f('price','Price','number')],
  chore:[pick('room','Room',['Kitchen','Bathroom','Bedroom','Living room','Office','Outside','Whole home']),f('every','Every (days)','int',{max:730}),f('last','Last done','date')],
  garment:[pick('type','Type',['Top','Bottom','Dress','Outerwear','Shoes','Accessory','Other']),f('colors','Colors','tags'),pick('season','Season',['All year','Spring','Summer','Autumn','Winter']),f('worn','Times worn','int')],
  outfit:[f('pieces','Pieces','refs',{of:'garment'}),f('occasion','Occasion')],
  belonging:[f('where','Where it is'),f('bought','Bought on','date'),f('value','Value','number'),f('warranty','Warranty until','date')],
  document:[f('where','Where the original is'),f('expires','Expires','date')],
  bookmark:[f('folder','Folder')],
  decision:[f('options','Options','longtext'),f('choice','What you decided'),f('reason','Why','longtext'),f('expect','What you expect to happen','longtext'),f('reviewOn','Look back on','date'),f('result','What happened','longtext')],
  bucket:[pick('area','Life area','lifeAreas'),f('with','With whom','tags')],
  idea:[pick('type','Type',['Creative','Business','Project','Writing','Home','Other'])],
  resource:[f('topic','Topic')],

  companionMemory:[pick('type','Type',['Preference','Fact about me','Routine','Goal','Boundary'])],
  insightNote:[f('insight','Insight','text',{hidden:true}),pick('response','Response',['Dismissed','Corrected'])],
};
export const newsTopics=['World','Local','Politics','Business','Economics','Technology','Science','Culture','Literature','Cinema','Arts','Architecture','Design','Environment','Career','My interests'];

// Presentation and shared-field rules for record types added through the catalogue.
// date: label or null · amount: label · states: choices that end with a completed state in `closed`.
export const forms={
  idealBlock:{},calendarFeed:{},
  affirmation:{date:'Date'},evidence:{date:'Date',required:true},
  subject:{},course:{date:'Start date',url:true,states:['Planned','In progress','Paused','Completed'],closed:['Completed'],goal:true},
  assignment:{date:'Due date',states:['To do','In progress','Submitted'],closed:['Submitted'],project:true},exam:{date:'Exam date',time:true,states:['Upcoming','Taken'],closed:['Taken']},
  studyNote:{date:'Date',url:true,project:true},flashcard:{title:'Question or word'},
  letter:{date:'Written on'},
  workoutPlan:{},exercise:{url:true},recipe:{url:true,rating:true,category:'Category'},pantry:{},grocery:{check:'In the basket'},cycleLog:{date:'Date',required:true},healthNote:{date:'Date'},screenTime:{date:'Date',required:true,category:'Category'},calm:{date:'Date',required:true},
  account:{amount:'Starting balance',currency:true,check:'Closed'},transfer:{date:'Date',required:true,amount:'Amount sent',currency:true},
  recurring:{date:'Next or first payment',required:true,amount:'Amount',currency:true,repeat:true,category:'Category',check:'Paused or canceled'},
  contribution:{date:'Date',required:true,amount:'Amount (negative to withdraw)'},wish:{amount:'Expected price',currency:true,url:true,category:'Category',check:'Bought'},
  debt:{date:'Start date',amount:'Original amount owed',currency:true,check:'Paid off'},debtPayment:{date:'Date',required:true,amount:'Payment'},
  readingSession:{date:'Date',required:true},passage:{notes:'Passage'},mediaGoal:{target:'How many',category:'Theme'},
  series:{creator:'Creator or network',category:'Genre',url:true,rating:true,date:'Last watched',states:['Watchlist','Watching','Finished','Paused','Did not finish'],closed:['Finished']},
  album:{creator:'Artist',category:'Genre',url:true,rating:true,date:'Date'},song:{creator:'Artist',category:'Genre',url:true,rating:true},artist:{category:'Genre',url:true,rating:true},playlist:{url:true},concert:{creator:'Artist',date:'Date',rating:true},
  culture:{creator:'Author or maker',url:true,rating:true,date:'Date',states:['Saved','In progress','Finished'],closed:['Finished'],goal:true,project:true},
  hobbyEntry:{date:'Date',url:true},
  collage:{},yearbook:{},
  tripItem:{trip:true,date:'Date',time:true,url:true,check:'Done or packed'},
  feedSource:{url:true},
  contact:{},importantDate:{date:'Date',required:true},gift:{url:true,check:'Given'},chore:{},shopping:{check:'Bought',category:'Store or list'},
  garment:{category:'Brand',url:true},outfit:{date:'Wear on'},belonging:{category:'Room'},document:{category:'Category'},bookmark:{url:true,category:'Topic'},
  decision:{date:'Decided on'},bucket:{date:'Done on',check:'Done'},idea:{date:'Date',project:true},resource:{url:true},
  insightNote:{date:'Date'},
};
details.shopping=[f('quantity','Quantity','number'),f('price','Price','number')];

// Kinds of record that can be written by hand. The strokes stay out of search, lists and anything a companion reads.
export const handwritten=['journal','letter','reflection','affirmation','evidence','studyNote','passage','culture','memory','decision','idea','planNote'];
for(const kind of handwritten)details[kind]=[...details[kind]||[],f('ink','Handwriting','ink',{hidden:true})];

const date=z.iso.date().or(z.literal(''));
const time=z.string().regex(/^(?:[01]\d|2[0-3]):[0-5]\d$/).or(z.literal(''));
const id=z.uuid().or(z.literal(''));
const element=z.object({
  id:z.string().max(40),type:z.string().max(20),x:z.number().min(-200).max(300),y:z.number().min(-200).max(600),w:z.number().min(1).max(300),h:z.number().min(1).max(600).optional(),
  r:z.number().min(-360).max(360).optional(),text:z.string().max(4000).optional(),asset:id.optional(),sticker:z.string().max(40).optional(),frame:z.string().max(40).optional(),color:z.string().max(40).optional(),size:z.number().min(1).max(200).optional(),font:z.string().max(20).optional(),goal:id.optional(),title:z.string().max(300).optional(),ids:z.array(z.uuid()).max(300).optional(),hide:z.boolean().optional(),
});
function fieldSchema(field) {
  const base={
    longtext:z.string().max(20000),html:z.string().max(200000),number:z.number().finite().min(-1e12).max(1e12),
    int:z.number().int().min(field.min??0).max(field.max??1000000),date,time,check:z.boolean(),url:z.url({protocol:/^https?$/}).or(z.literal('')),
    choice:z.string().max(80),ref:id,refs:z.array(z.uuid()).max(100),tags:z.array(z.string().trim().min(1).max(60)).max(60),
    weekdays:z.array(z.number().int().min(0).max(6)).max(7),elements:z.array(element).max(400),
    ink:z.object({v:z.literal(1),strokes:z.array(z.string().max(60100).regex(strokeShape)).max(20000)}).refine(ink=>inkSize(ink.strokes)<=inkRoom,'This page is full. Start a new one to keep writing.'),
    rows:z.array(z.object(Object.fromEntries((field.columns||[]).map(column=>[column.id,fieldSchema(column)])))).max(400),
  }[field.type]||z.string().max(1000);
  return base.nullish().transform(value=>value??undefined);
}
const schemas=Object.fromEntries(Object.entries(details).map(([kind,fields])=>[kind,z.object(Object.fromEntries(fields.map(field=>[field.id,fieldSchema(field)])))]));
export class DetailError extends Error {}
export function cleanDetails(kind,value) {
  if(!schemas[kind])return {};
  const parsed=schemas[kind].safeParse(value||{});
  if(!parsed.success){
    const issue=parsed.error.issues[0];
    const field=details[kind].find(item=>item.id===issue.path[0]);
    throw new DetailError('Check “'+(field?.label||issue.path[0])+'”. '+issue.message);
  }
  const data=Object.fromEntries(Object.entries(parsed.data).filter(([,item])=>item!==undefined&&item!==''));
  const missing=details[kind].find(field=>field.required&&data[field.id]===undefined);
  if(missing)throw new DetailError('Fill in “'+missing.label+'”.');
  return data;
}
export const referenceFields=(kind)=>(details[kind]||[]).filter(field=>['ref','refs'].includes(field.type));
// Every stored file a record depends on, so files are only removed once nothing uses them.
export function assetIds(record) {
  const used=new Set([record.asset,...record.assets||[],...[record.data?.elements,record.data?.pages].filter(Array.isArray).flat().map(item=>item.asset)]);
  for(const [,found] of (record.data?.html||'').matchAll(/\/api\/assets\/([0-9a-f-]{36})/g))used.add(found);
  // Custom trackers store photos and files as `file:<id>`.
  for(const value of Object.values(record.values||{})){const found=typeof value==='string'&&value.match(/^file:([0-9a-f-]{36})$/);if(found)used.add(found[1]);}
  used.delete('');used.delete(undefined);
  return [...used];
}
export const catalogueKinds=Object.keys(forms);
