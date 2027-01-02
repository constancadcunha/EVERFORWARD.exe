import { pageIcon } from './icons.js';
import { route } from './model.js';

// The folders on the left. Everyday ones stay open, and the others open when they are wanted.
export const shelves={'Every day':['planner','journal','wellness','budget'],'Looking ahead':['future','study','admin'],'Things I love':['library','archive','gazette'],'About me':['identity','stats']};

/* Every page of a section is an object that lives in a painted room. `pages` gives its name, what it is made of,
   the thing in the room it opens from, and a few words about it. `groups` are the drawers it is filed in. */
export const worlds={
  planner:{room:'the planning desk',pages:{
    room:['The Desk'],today:['Today','agenda','planner','The book, open at today'],day:['Day','agenda','planner','Your agenda, open at the day'],week:['Week','spread','planner','Seven days across two pages'],month:['Month','wall','calendar','The calendar on the wall'],year:['Year','wall','calendar','The whole year, pinned up'],agenda:['Agenda','cards','notebooks','What is coming, card by card'],
    tasks:['Tasks','clipboard','board','The list on the clipboard'],inbox:['Inbox','tray','inbox','Loose papers, waiting to be sorted'],projects:['Projects','folder','folders','One folder for each thing you’re making'],focus:['Focus','desk','clock','Lamp on, door closed'],
    reviews:['Review','notebook','notebooks','Looking back, routines and what they show'],ideal:['Ideal week','notebook','board','A pattern to lean on, in pencil'],notes:['Planning notes','notebook','notebooks','What a day, a week or a month is for'],reminders:['Reminders','wall','board','Little notes stuck where you’ll see them'],calendars:['Calendars','wall','computer','Calendars you follow'],resets:['Falling Forward','notebook','window','Every time you began again']},
    // Six places that are always there, whatever is open. Each opens on its first page.
    opens:'today',main:{Today:['today'],Calendar:['month','day','week','year','agenda','calendars','reminders'],Tasks:['tasks','inbox'],Projects:['projects'],Focus:['focus'],Review:['reviews','ideal','notes','resets']}},
  future:{room:'the drawing table',pages:{
    room:['The room'],roadmap:['Five-year roadmap','map','desk','The road from here'],hierarchy:['Goal hierarchy','grid','desk','From the long view down to today'],career:['Career desk','folder','career','Roles, skills, people and proof'],
    board:['Vision board','cork','board','Pictures and words on the wall'],collages:['Collages','cork','picture','Pages you’ve cut and pasted'],intentions:['Intentions','letter','drawers','Words to live by, and what bears them out']},
    groups:{Plan:['roadmap','hierarchy','career'],Dream:['board','collages','intentions']}},
  journal:{room:'the writing desk',pages:{
    room:['Writing desk'],entries:['Entries','notebook','diary','Your own pages'],calendar:['Calendar & Pixels','notebook','window','A year of days'],letters:['Letters','notebook','letters','To someone, or to a later you'],reflections:['Reflections','notebook','drawers','Looking back, on purpose'],intentions:['Intentions','notebook','candle','Words to keep near the candle']},
    main:{Entries:['entries'],'Calendar & Pixels':['calendar'],Letters:['letters'],Reflections:['reflections'],Intentions:['intentions']}},
  wellness:{room:'the wellness room',pages:{
    room:['The room'],today:['Today','notebook','habits','One calm look at the day'],all:['Trackers','notebook','cabinet','Everything you can keep an eye on'],habits:['Habits','notebook','habits','A stamp for each time'],water:['Water','notebook','glass','One glass at a time'],sleep:['Sleep','notebook','bed','Nights, as they were'],mood:['Mood','notebook','notebook','The notebook on the shelf'],movement:['Movement','notebook','mat','What your body did'],
    meals:['Meals','notebook','meals','The recipe book on the counter'],cycle:['Period','notebook','window','A calendar only you see'],body:['Health notebook','notebook','basket','Private notes'],screens:['Screen time','notebook','jars','The hours you choose to write down'],calm:['Calm Corner','notebook','lamp','A seat by the window'],challenges:['Challenges','notebook','plant','Cards to collect'],trackers:['My trackers','notebook','cabinet','Anything else you keep an eye on'],insights:['Insights','notebook','mirror','What your own records show']},
    main:{Today:['today'],Trackers:['all','water','sleep','mood','habits','movement','challenges','meals','cycle','body','calm','screens','trackers'],Insights:['insights']},
    // What is in the tracker folder, in the groups it is filed in. A part of a page can stand there by itself.
    apps:{'Daily care':['water','sleep','mood','habits'],'Physical wellbeing':['movement','movement/plans','challenges'],Nourishment:['meals','meals/recipes','meals/groceries'],'Personal health':['cycle','body'],'Rest and balance':['calm','screens'],'Made by you':['trackers']},
    parts:{'movement/plans':'Workout plans','meals/recipes':'Recipes','meals/groceries':'Groceries'}},
  budget:{room:'the counting house',pages:{
    room:['Counting House'],month:['Overview','counting','ledger','Where the money stands, and the plan for the month'],transactions:['Transactions','counting','receipts','Every line in the ledger'],accounts:['Accounts','counting','safe','Account books, transfers and debts'],bills:['Bills','counting','envelopes','Envelopes, by date'],savings:['Savings','counting','jars','Jars, and a list of wishes'],year:['Reports','counting','chart','Months and years, added up']},
    main:{Overview:['month'],Transactions:['transactions'],Accounts:['accounts'],Bills:['bills'],Savings:['savings'],Reports:['year']}},
  library:{room:'the shelves',pages:{
    books:['Books','catalogue','shelf1','The card catalogue'],screen:['Films and TV','catalogue','shelf1','The card catalogue'],music:['Music','catalogue','shelf1','The card catalogue'],hobbies:['Hobbies','folder','books','Projects and sessions'],ideas:['Culture and ideas','notebook','table','A commonplace book'],favorites:['My favorites right now','web','computer','A page of your own']},
    groups:{Shelves:['books','screen','music'],More:['hobbies','ideas','favorites']}},
  archive:{room:'the archive room',pages:{
    room:['The room'],memories:['Memories','album','albums','The photo albums'],jar:['Memory jar','jars','jar','Reach in'],scrapbook:['Scrapbook','kraft','boxes','Paper, scissors, glue'],photobooth:['Photobooth','booth','booth','Every strip so far'],trips:['Travel','map','suitcase','Where you’ve been and where you’re going'],yearbook:['Yearbook','album','trunk','A year, bound'],files:['Files','drawer','drawers','The filing drawers']},
    groups:{Kept:['memories','jar','trips','files'],Made:['scrapbook','photobooth','yearbook']}},
  study:{room:'the study room',pages:{
    room:['The room'],desk:['Study desk','chalk','board','What’s on the chalkboard'],cards:['Flashcards','cards','cards','One question at a time'],notes:['Notes','notebook','folders','Lectures, readings and questions'],subjects:['Subjects and skills','folder','subjects','What you’re learning']}},
  admin:{room:'the hallway',pages:{
    room:['The room'],people:['People and dates','address','phone','The address book'],home:['Home and shopping','fridge','cleaning','The list on the fridge'],papers:['Documents and things','drawer','drawers','The filing cabinet'],decisions:['Decisions and ideas','notebook','keys','Thinking it through'],bucket:['Bucket list','cards','shelf','Someday, and why'],links:['Bookmarks','screen','books','Places on the internet worth keeping']},
    groups:{House:['home'],Life:['people','papers','decisions'],Wishes:['bucket','links']}},
  gazette:{room:'the breakfast table',pages:{
    room:['The breakfast table'],morning:['Morning Edition','newspaper','paper','Today’s paper'],evening:['Evening Edition','newspaper','paper','This evening’s paper'],news:['All stories','newspaper','stack','Every headline, by topic'],saved:['Clippings','kraft','basket','Cut out and kept'],history:['Reading history','notebook','stack','What you’ve read here'],sources:['Sources and topics','radio','radio','Who you hear from']},
    groups:{Papers:['morning','evening','news'],Kept:['saved','history','sources']}},
  identity:{room:'your room',pages:{
    room:['My room'],topics:['Personal encyclopedia','notebook','books','You, from A to Z'],wheel:['Life Wheel','grid','chair','How each part of life feels'],insights:['Patterns','printout','computer','What your own records show'],timeline:['How I’ve changed','album','gallery','Your own words, over time']}},
  stats:{room:'the observatory',pages:{
    room:['The observatory'],numbers:['In numbers','notebook','records','The period in a few sentences'],review:['Looking back','notebook','globe','A week, a month or a year, in your own words'],charts:['Charts','printout','charts','How things moved over time'],lists:['Breakdowns','printout','scrolls','Where time and money went'],goals:['Where things stand','printout','telescope','Open goals and skills'],years:['Year beside year','ledger','records','The same dates, compared fairly']},
    groups:{Reports:['numbers','review','charts'],Compare:['lists','goals','years']}},
};
export const kept=(key,fallback='')=>{try{return localStorage.getItem(key)??fallback;}catch{return fallback;}};
export const keep=(key,value)=>{try{localStorage.setItem(key,value);}catch{/* Storage may be turned off. */}};
/* How the workspace is arranged on this device. Every part of the app reads it from here, so a change shows everywhere at once.
   mode: 'room' is the painted rooms, 'plain' is the practical app, 'focus' is one activity and nothing else.
   rail: the folders on the left, folded to icons. panels: 'open' starts with every window open. status: the bar at the bottom. */
export const modes={room:['Room','Every section opens on its folder.'],plain:['Practical','Plain pages, closer together.'],focus:['Focus','Only the page you’re on.']};
let layout={mode:modes[kept('everforward-mode')]?kept('everforward-mode'):(kept('everforward-compact')==='on'?'plain':'room'),rail:kept('everforward-rail'),panels:kept('everforward-panels','calm'),status:kept('everforward-status','on'),veil:kept('everforward-veil'),start:kept('everforward-start','room'),planner:kept('everforward-planner')};
const readers=new Set();
/* look: 'os' is the old computer, with windows, folders and flat icons. 'painted' is the drawn rooms and materials it had before. */
export const looks={painted:['Painted rooms','Drawn rooms, wood and paper.'],os:['Old computer','Grey windows, folders and flat icons.']};
export const backdrops={weave:'Plain weave',waves:'Waves',stars:'Little stars',tiles:'Tiles',meadow:'Meadow'};
layout.look=looks[kept('everforward-look')]?kept('everforward-look'):'painted';layout.backdrop=backdrops[kept('everforward-backdrop')]?kept('everforward-backdrop'):'weave';
export const layoutStore={subscribe:tell=>{readers.add(tell);return()=>readers.delete(tell);},read:()=>layout};
export function arrange(values) {
  const page=values.mode&&currentTab();
  // Leaving focus goes back to the mode someone was in before.
  if(values.mode==='focus'&&layout.mode!=='focus')keep('everforward-before',layout.mode);
  layout={...layout,...values};
  for(const [name,value] of Object.entries(values))keep('everforward-'+name,value);
  // The other modes have no rooms to stand in, so the section turns to one of its pages, and back again.
  // Someone who was already on a page stays on it.
  if(values.mode){const [place,part]=(location.hash||'#home').split('/');history.replaceState(history.state,'',place+(part&&part!=='room'?'/'+part:page&&page!=='room'?'/'+page:''));}
  readers.forEach(tell=>tell());
  if(values.mode)dispatchEvent(new HashChangeEvent('hashchange'));
}
export const leaveFocus=()=>arrange({mode:kept('everforward-before')==='plain'?'plain':'room'});
export const isCompact=()=>layout.mode==='plain';
// Windows that were opened or folded by hand stay that way on this device.
export const panelKept=title=>kept('everforward-panel:'+title);
export const keepPanel=(title,open)=>keep('everforward-panel:'+title,open?'open':'folded');
// A page someone would rather not see leaves every menu. Its records stay, and its address still opens it.
let hiddenPages=[];
export const hidePages=list=>{hiddenPages=list;};
export function tabsOf(space,clock='') {
  const names=Object.entries(worlds[space]?.pages||{}).filter(([id])=>!hiddenPages.includes(space+'/'+id)).map(([id,[name]])=>[id,name]);
  if(space==='gazette'&&clock>='17:00'){const [room,morning,evening,...rest]=names;return Object.fromEntries([room,evening,morning,...rest]);}
  return Object.fromEntries(names);
}
/* The trackers of a section, in their groups, without the pages someone has put away. */
export function appsOf(space) {
  const {apps,parts={}}=worlds[space]||{},names=tabsOf(space);
  return apps?Object.entries(apps).map(([group,ids])=>[group,ids.filter(id=>names[id.split('/')[0]]).map(id=>({id,name:parts[id]||names[id],href:'#'+space+'/'+id,icon:pageIcon(space+'/'+id)}))]).filter(([,list])=>list.length):[];
}
// The page a section opens on: its room, or the page that was open last when someone would rather skip the room.
export function currentTab(space=route()) {
  const ids=Object.keys(worlds[space]?.pages||{}),part=location.hash.split('/')[1];
  if(ids.includes(part)){if(part!=='room')keep('everforward-last:'+space,part);return part;}
  if(worlds[space]?.opens)return layout.mode==='room'&&layout[space]==='desk'?'room':worlds[space].opens;
  if(ids[0]!=='room')return ids.includes(kept('everforward-last:'+space))?kept('everforward-last:'+space):ids[0]||'';
  if(layout.mode==='room'&&layout.start!=='list')return 'room';
  const last=kept('everforward-last:'+space);
  return ids.includes(last)&&last!=='room'?last:ids[1];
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
