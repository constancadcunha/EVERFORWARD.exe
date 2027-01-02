// Which picture belongs to what. Every page, record and window finds its icon here, and nowhere else, so a thing looks the same
// wherever it turns up. The pictures themselves are drawn in art/icons.mjs. Whatever is missing gets a plain folder.
import { desktopNames,iconNames } from './scenes.js';

const pages={
  home:'home',settings:'settings',reset:'reset',install:'install',
  planner:{'':'planner',today:'tasks',day:'calendar',week:'calendar',month:'calendar',year:'calendar',agenda:'calendar',tasks:'tasks',inbox:'tray',projects:'projects',ideal:'calendar',notes:'notebook',reviews:'notebook','reviews/routines':'morning','reviews/ideal':'calendar',reminders:'bell',calendars:'calendar',focus:'focus',resets:'reset'},
  future:{'':'goals',roadmap:'map',hierarchy:'goals',career:'wallet',board:'corkboard',collages:'photos',intentions:'quote'},
  journal:{'':'journal',entries:'journal',calendar:'calendar',letters:'letters',reflections:'notebook',intentions:'quote'},
  wellness:{'':'wellness',today:'wellness',all:'directory',habits:'habits',water:'water',sleep:'sleep','sleep/routine':'evening',mood:'mood',movement:'movement','movement/plans':'plans','movement/history':'stopwatch','movement/progress':'progress','movement/exercises':'plans',meals:'meals','meals/recipes':'recipes','meals/groceries':'groceries',cycle:'cycle',body:'health',screens:'screens',calm:'calm',challenges:'challenges',trackers:'trackers',insights:'insights'},
  budget:{'':'budget',month:'ledger',transactions:'bills',accounts:'passbook','accounts/transfers':'transfer','accounts/debts':'debtbook',bills:'letters','bills/recurring':'renewals','bills/calendar':'calendar',savings:'coinjar','savings/wishlist':'pricetag','savings/contributions':'coins',year:'almanac','year/reflections':'moneybook'},
  library:{'':'library',books:'library',screen:'screen',music:'music',hobbies:'palette',ideas:'idea',favorites:'goals'},
  archive:{'':'archive',memories:'photos',jar:'jar',scrapbook:'photos',photobooth:'photobooth',trips:'trips',yearbook:'journal',files:'admin'},
  study:{'':'study',desk:'tasks',cards:'cards',notes:'notebook',subjects:'study'},
  admin:{'':'admin',people:'people',home:'house',papers:'paper',decisions:'scales',bucket:'goals',links:'bookmarks'},
  gazette:{'':'gazette',morning:'gazette',evening:'gazette',news:'gazette',saved:'clippings',history:'library',sources:'radio'},
  identity:{'':'identity',topics:'notebook',wheel:'insights',insights:'insights',timeline:'photos'},
  stats:{'':'insights',numbers:'insights',review:'notebook',charts:'progress',lists:'insights',goals:'goals',years:'ledger'},
};
/* The picture for a page, from its address. A part of a page can have its own; otherwise it has that of the page, and then of the folder. */
export function pageIcon(path=globalThis.location?.hash.slice(1)||'home') {
  const [space,tab='',part='']=path.split('/'),own=pages[space];
  return typeof own==='string'?own:own?.[tab+'/'+part]||own?.[tab]||own?.['']||'projects';
}
export const kindIcons={
  task:'tasks',taskLog:'tasks',event:'calendar',project:'projects',reminder:'bell',planNote:'notebook',focus:'focus',idealBlock:'calendar',calendarFeed:'calendar',reset:'reset',
  goal:'goals',milestone:'goals',vision:'corkboard',affirmation:'quote',evidence:'challenges',careerRole:'wallet',careerItem:'wallet',skill:'study',
  journal:'journal',reflection:'notebook',intention:'quote',letter:'letters',
  habit:'habits',habitLog:'habits',water:'water',sleep:'sleep',checkin:'mood',workout:'movement',workoutPlan:'plans',exercise:'plans',meal:'meals',recipe:'recipes',grocery:'groceries',pantry:'pantry',cycleLog:'cycle',healthNote:'health',screenTime:'screens',calm:'calm',challenge:'challenges',collection:'trackers',collectionEntry:'trackers',
  transaction:'bills',budgetLimit:'ledger',saving:'coinjar',account:'passbook',transfer:'transfer',recurring:'letters',contribution:'coins',wish:'pricetag',debt:'debtbook',debtPayment:'debtbook',
  media:'library',book:'library',readingSession:'library',passage:'quote',mediaGoal:'goals',movie:'screen',series:'screen',album:'music',song:'music',artist:'music',playlist:'music',concert:'ticket',culture:'idea',hobby:'palette',hobbyEntry:'palette',favorite:'goals',
  memory:'photos',collage:'photos',yearbook:'journal',photostrip:'photobooth',trip:'trips',tripItem:'trips',attachment:'paper',
  subject:'study',course:'study',assignment:'tasks',exam:'calendar',studyNote:'notebook',flashcard:'cards',
  contact:'people',importantDate:'calendar',gift:'gift',chore:'house',shopping:'groceries',belonging:'box',document:'paper',bookmark:'bookmarks',decision:'scales',bucket:'goals',idea:'idea',resource:'bookmarks',garment:'box',outfit:'box',
  feedSource:'radio',article:'gazette',identity:'identity',lifeArea:'identity',companionMemory:'identity',companionChat:'identity',insightNote:'insights',
};
// What a movement looks like, from its activity or its name. Lifting things is the usual picture.
const moving=[['walk',/walk|hik|run|jog|step/i],['yoga',/yoga|pilates|stretch|mobility|balance/i],['swim',/swim|pool/i],['bike',/cycl|bike|spin/i],['ball',/sport|ball|tennis|padel/i],['music',/danc/i]];
export const moveIcon=(name='',rest)=>rest?'sleep':moving.find(([,test])=>test.test(name))?.[0]||'movement';
export const kindIcon=kind=>kindIcons[kind]||'projects';

// The windows that open in front of a page.
export const dialogIcons={auth:'lock',accountRecovery:'lock',onboarding:'home',settings:'settings',import:'tray',importHistory:'tray',search:'search',new:'paper',install:'install',about:'home',companion:'wellness',visionPhoto:'corkboard',photobooth:'photobooth',reminders:'bell',planDay:'tasks',getStarted:'morning',catchUp:'calendar',reset:'reset',history:'notebook',sync:'settings',career:'wallet',focus:'focus',restore:'box',share:'letters',tracker:'trackers',trackerEntry:'trackers'};

// The same subjects among the flat icons of the classic desktop.
const flat={passbook:'note',coinjar:'jar',renewals:'calendar',debtbook:'note',transfer:'folder',almanac:'stats',pricetag:'note',payin:'letter',moneybook:'note',water:'glass',sleep:'moon',mood:'star',habits:'list',tasks:'list',movement:'dumbbell',walk:'dumbbell',yoga:'dumbbell',swim:'dumbbell',bike:'map',ball:'dumbbell',plans:'text',stopwatch:'clock',progress:'stats',meals:'meal',recipes:'note',groceries:'basket',pantry:'jar',cycle:'calendar',health:'note',calm:'plant',challenges:'cards',screens:'computer',trackers:'folder',directory:'folder',insights:'stats',morning:'globe',evening:'moon',letters:'letter',music:'disc',screen:'film',trips:'suitcase',photobooth:'camera',projects:'folder',focus:'clock',notebook:'note',bell:'phone',goals:'star',corkboard:'board',photos:'picture',wallet:'safe',ledger:'list',bills:'text',piggy:'coins',idea:'help',quote:'text',people:'phone',house:'home',box:'archive',paper:'text',bookmarks:'globe',scales:'note',clippings:'gazette',search:'globe',lock:'key',tea:'meal'};
const at=(names,name)=>{const found=names.indexOf(name);return found<0?names.indexOf(names===iconNames?'projects':'folder'):found;};
export const placeIn=name=>({drawn:at(iconNames,iconNames.includes(name)?name:Object.keys(flat).find(key=>flat[key]===name)),flat:at(desktopNames,flat[name]||name),many:iconNames.length,flatMany:desktopNames.length});
export const iconsKnown=()=>({pages,kindIcons,dialogIcons,flat});
