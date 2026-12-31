import { route } from './model';

/* Every page of a section is an object that lives in a painted room. `pages` gives its name, what it is made of,
   the thing in the room it opens from, and a few words about it. `groups` are the drawers it is filed in. */
export const worlds={
  planner:{room:'the planning desk',pages:{
    room:['The desk'],day:['Day','agenda','planner','Your agenda, open at the day'],week:['Week','spread','planner','Seven days across two pages'],month:['Month','wall','calendar','The calendar on the wall'],year:['Year','wall','calendar','The whole year, pinned up'],agenda:['Agenda','cards','notebooks','What is coming, card by card'],
    tasks:['Tasks','clipboard','board','The list on the clipboard'],inbox:['Inbox','tray','inbox','Loose papers, waiting to be sorted'],projects:['Projects','folder','folders','One folder for each thing you’re making'],focus:['Focus','desk','clock','Lamp on, door closed'],
    ideal:['Ideal week','grid','board','A pattern to lean on, in pencil'],notes:['Notes','notebook','notebooks','Brain dumps and intentions'],reminders:['Reminders','sticky','board','Little notes stuck where you’ll see them'],calendars:['Calendars','screen','computer','Calendars you follow'],resets:['Resets','letter','window','Every time you began again']},
    groups:{Plan:['day','week','month','year','agenda'],Do:['tasks','inbox','projects','focus'],Shape:['ideal','notes','reminders','calendars','resets']}},
  future:{room:'the drawing table',pages:{
    room:['The room'],roadmap:['Five-year roadmap','map','desk','The road from here'],hierarchy:['Goal hierarchy','grid','desk','From the long view down to today'],career:['Career desk','folder','career','Roles, skills, people and proof'],
    board:['Vision board','cork','board','Pictures and words on the wall'],collages:['Collages','cork','picture','Pages you’ve cut and pasted'],intentions:['Intentions','letter','drawers','Words to live by, and what bears them out']}},
  journal:{room:'the writing desk',pages:{
    room:['The room'],entries:['Entries','notebook','diary','Your own pages'],calendar:['Calendar and pixels','wall','window','A year of days'],letters:['Letters','letter','letters','To someone, or to a later you'],reflections:['Reflections','notebook','drawers','Looking back, on purpose'],intentions:['Intentions','letter','candle','Words to keep near the candle']}},
  wellness:{room:'the wellness room',pages:{
    room:['The room'],habits:['Habits','stamps','habits','A stamp for each time'],water:['Water','water','glass','One glass at a time'],sleep:['Sleep','night','bed','Nights, as they were'],mood:['Mood','mirror','mirror','A look in the mirror'],movement:['Movement','clipboard','mat','What your body did'],
    meals:['Meals','recipe','meals','The recipe book on the counter'],calm:['Calm','calm','plant','A minute by the plants'],challenges:['Challenges','cards','weights','Cards to collect'],body:['Body and screens','notebook','basket','Private notes'],trackers:['My trackers','jars','jars','Anything else you keep an eye on']},
    groups:{Daily:['habits','water','sleep','mood'],Body:['movement','meals','body'],More:['calm','challenges','trackers']}},
  budget:{room:'the counting house',pages:{
    room:['The room'],month:['This month','ledger','ledger','The ledger, open at this month'],accounts:['Accounts','ledger','safe','What’s in the safe'],bills:['Bills and subscriptions','envelope','envelopes','Envelopes, by date'],savings:['Savings and wishes','jars','jars','The savings shelf'],year:['Yearly summary','printout','chart','The year, printed out']}},
  library:{room:'the shelves',pages:{
    books:['Books','catalogue','shelf1','The card catalogue'],screen:['Films and TV','catalogue','shelf1','The card catalogue'],music:['Music','catalogue','shelf1','The card catalogue'],hobbies:['Hobbies','folder','books','Projects and sessions'],ideas:['Culture and ideas','notebook','table','A commonplace book'],favorites:['My favorites right now','web','computer','A page of your own']}},
  archive:{room:'the archive',pages:{
    room:['The room'],memories:['Memories','album','albums','The photo albums'],jar:['Memory jar','jars','jar','Reach in'],scrapbook:['Scrapbook','kraft','boxes','Paper, scissors, glue'],photobooth:['Photobooth','booth','booth','Every strip so far'],trips:['Travel','map','suitcase','Where you’ve been and where you’re going'],yearbook:['Yearbook','album','trunk','A year, bound'],files:['Files','drawer','drawers','The filing drawers']}},
  study:{room:'the study',pages:{
    room:['The room'],desk:['Study desk','chalk','board','What’s on the chalkboard'],cards:['Flashcards','cards','cards','One question at a time'],notes:['Notes','notebook','folders','Lectures, readings and questions'],subjects:['Subjects and skills','folder','subjects','What you’re learning']}},
  admin:{room:'the hallway',pages:{
    room:['The room'],people:['People and dates','address','phone','The address book'],home:['Home and shopping','fridge','cleaning','The list on the fridge'],wardrobe:['Wardrobe','closet','wardrobe','What’s on the hangers'],papers:['Documents and things','drawer','drawers','The filing cabinet'],decisions:['Decisions and ideas','notebook','keys','Thinking it through'],bucket:['Bucket list','cards','shelf','Someday, and why'],links:['Bookmarks','screen','books','Places on the internet worth keeping']},
    groups:{House:['home','wardrobe'],Life:['people','papers','decisions'],Wishes:['bucket','links']}},
  gazette:{room:'the breakfast table',pages:{
    room:['The breakfast table'],morning:['Morning Edition','newspaper','paper','Today’s paper'],evening:['Evening Edition','newspaper','paper','This evening’s paper'],news:['All stories','newspaper','stack','Every headline, by topic'],saved:['Clippings','kraft','basket','Cut out and kept'],history:['Reading history','notebook','stack','What you’ve read here'],sources:['Sources and topics','radio','radio','Who you hear from']}},
  identity:{room:'your room',pages:{
    room:['My room'],topics:['Personal encyclopedia','notebook','books','You, from A to Z'],wheel:['Life Wheel','grid','chair','How each part of life feels'],insights:['Patterns','printout','computer','What your own records show'],timeline:['How I’ve changed','album','gallery','Your own words, over time']}},
  stats:{room:'the observatory',pages:{}},
};
const kept=(key,fallback='')=>{try{return localStorage.getItem(key)??fallback;}catch{return fallback;}};
export const isCompact=()=>kept('everforward-compact')==='on';
export function setCompact(on) {
  try{localStorage.setItem('everforward-compact',on?'on':'off');}catch{/* Storage may be turned off. */}
}
export function tabsOf(space,clock='') {
  const names=Object.entries(worlds[space]?.pages||{}).map(([id,[name]])=>[id,name]);
  if(space==='gazette'&&clock>='17:00'){const [room,morning,evening,...rest]=names;return Object.fromEntries([room,evening,morning,...rest]);}
  return Object.fromEntries(names);
}
// The page a section opens on: its room, unless someone would rather start from the lists.
export function currentTab(space=route()) {
  const ids=Object.keys(worlds[space]?.pages||{}),part=location.hash.split('/')[1];
  if(ids.includes(part))return part;
  return ids[0]==='room'&&(isCompact()||kept('everforward-start')==='list')?ids[1]:ids[0]||'';
}
// Each of these pages is a room and a list of the same things.
export const doubles=['library/books','library/screen','library/music','library/hobbies','archive/trips'];
export const viewOf=id=>kept('everforward-view:'+id,isCompact()?'list':'room');
// A page knows it is showing a whole room because the room says so when it appears.
let roomsOpen=0;const watching=new Set();
export const roomStore={subscribe:tell=>{watching.add(tell);return()=>watching.delete(tell);},read:()=>roomsOpen>0};
export function enterRoom() {roomsOpen++;watching.forEach(tell=>tell());return()=>{roomsOpen--;watching.forEach(tell=>tell());};}
// What a form is written on. Anything not listed gets the plain paper of a small window.
export const sheets={journal:'notebook',reflection:'notebook',identity:'notebook',planNote:'notebook',studyNote:'notebook',culture:'notebook',passage:'notebook',letter:'letter',intention:'letter',affirmation:'letter',evidence:'letter',recipe:'recipe',meal:'recipe',pantry:'recipe',transaction:'receipt',recurring:'envelope',transfer:'receipt',debtPayment:'receipt',contribution:'receipt',saving:'receipt',budgetLimit:'ledger',account:'ledger',debt:'ledger',wish:'receipt',
  task:'clipboard',event:'agenda',reminder:'sticky',idealBlock:'grid',project:'folder',goal:'map',milestone:'map',careerRole:'folder',careerItem:'folder',skill:'folder',vision:'cork',sleep:'night',checkin:'mirror',workout:'clipboard',workoutPlan:'clipboard',challenge:'cards',flashcard:'cards',habit:'stamps',water:'water',memory:'album',trip:'map',tripItem:'map',contact:'address',occasion:'address',gift:'envelope',document:'drawer',belonging:'drawer',garment:'closet',outfit:'closet',shopping:'clipboard',chore:'clipboard',decision:'notebook',idea:'sticky',bucket:'cards',assignment:'chalk',exam:'chalk',course:'folder',subject:'folder',article:'kraft',favorite:'web',book:'catalogue',movie:'catalogue',series:'catalogue',album:'catalogue',concert:'catalogue'};
