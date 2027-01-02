/* A horoscope for the day, for fun. It rests on one real thing: the sign the moon is passing through, worked out here
   from the date. Seen from someone's own sign that is one of twelve places, and each place has its own subject. The
   words were written for EVERFORWARD.exe. Nothing is looked up, and nobody's sign leaves their own workspace. */
export const signs={
  aries:['Aries','03-21','04-19'],taurus:['Taurus','04-20','05-20'],gemini:['Gemini','05-21','06-20'],cancer:['Cancer','06-21','07-22'],
  leo:['Leo','07-23','08-22'],virgo:['Virgo','08-23','09-22'],libra:['Libra','09-23','10-22'],scorpio:['Scorpio','10-23','11-21'],
  sagittarius:['Sagittarius','11-22','12-21'],capricorn:['Capricorn','12-22','01-19'],aquarius:['Aquarius','01-20','02-18'],pisces:['Pisces','02-19','03-20'],
};
export const signIds=Object.keys(signs);
// The sign that goes with a birthday, written as YYYY-MM-DD.
export function signOf(birthday) {
  const day=birthday?.slice(5);if(!/^\d\d-\d\d$/.test(day||''))return '';
  return signIds.find(id=>{const [,from,to]=signs[id];return from<=to?day>=from&&day<=to:day>=from||day<=to;})||'';
}
// Where the moon stands at noon, in degrees around the zodiac. Right to within about half a degree.
export function moonLongitude(day) {
  const d=(Date.parse(day+'T12:00:00Z')-Date.UTC(2000,0,1,12))/86400000,sin=degrees=>Math.sin(degrees*Math.PI/180);
  const mean=218.316+13.176396*d,moon=134.963+13.064993*d,sun=357.529+.98560028*d,apart=297.85+12.190749*d;
  return ((mean+6.289*sin(moon)+1.274*sin(2*apart-moon)+.658*sin(2*apart)+.214*sin(2*moon)-.186*sin(sun))%360+360)%360;
}
export const moonSign=day=>signIds[Math.floor(moonLongitude(day)/30)];

const places=[
  ['The moon is in your own sign, so the day is a little more yours than usual. Begin with what you want before you answer what others want.','Your own sign holds the moon today. Wear the thing you love, say the plain version, and let people meet you as you are.','With the moon at home in your sign, feelings may sit close to the surface. Give them some air and a good walk.'],
  ['Today leans toward the things you can hold: a good meal, a tidy drawer, something mended. Small comforts count.','A day for looking after what you already have. Something at the back of a shelf may be exactly what you need.','Slow is a fine speed today. Choose the one thing that is worth doing properly and give it your whole hands.'],
  ['Words come easily today. Send the message you have been composing in your head.','A short walk or a small errand could bring the best conversation of the day. Leave room to be interrupted.','Curiosity is good company today. Look up the thing you keep wondering about, and tell someone what you found.'],
  ['Home is where the day wants to be. Light a lamp, put something on the stove, and let the rest wait a little.','An old photograph or a familiar song may have something to say today. Listen for a moment before you move on.','Look after your roots today. A call to someone who has known you a long time would go well.'],
  ['There is play in the day. Make something that does not have to be good.','Your warmth is easy to see today. Share the idea, the joke or the drawing, and enjoy it before you improve it.','Follow what delights you, even for twenty minutes. That is often where the next real idea is hiding.'],
  ['The small routines carry you today. One clean surface can change the whole mood of a room.','A good day for untangling: a list, a corner, a habit. Be as kind with yourself as you are precise.','Useful and gentle can go together today. Do the next small thing, and stop while it still feels good.'],
  ['Today is better in company. Ask someone what they think, and really wait for the answer.','Balance is the word of the day. If you have been giving a lot, let somebody carry the other end.','A conversation across the table may show you your own idea from a better angle.'],
  ['The day goes deeper than it looks. Trust the question you keep returning to, and give it some room.','Something you have outgrown is ready to be put down. There is no need for a ceremony.','Honesty feels lighter than usual today. Start with one true sentence, perhaps on paper.'],
  ['The horizon is calling. Read about a place you have never been, or take the long way home.','A bigger picture is within reach today. Step back from the details and remember why you began.','Say yes to learning something for no reason. It may turn out to have one.'],
  ['What you have been building bit by bit shows a little more today. Stand beside it.','A day for the long view. Put one stone on the wall and call that progress, because it is.','People notice your care today. Choose the work that you would sign your name to.'],
  ['Friends bring the good weather today. Write to the one you have been meaning to write to.','An idea gets better in a group. Share the unfinished version.','Think a little further ahead than usual today. A wish said aloud has somewhere to go.'],
  ['The day asks for some room. Leave an hour unplanned and see who you are in it.','Rest is part of the work today. Dreams, baths and staring out of the window all count.','Something is settling in the background. You do not have to understand it by this evening.'],
];
const phases=[['New moon','A good evening to begin something small.'],['Waxing crescent','What you started recently could use a little water.'],['First quarter','If something feels stuck, try it from the other side.'],['Waxing gibbous','Nearly there. Adjust one thing and keep going.'],['Full moon','Look up tonight, if the sky is clear.'],['Waning gibbous','A good time to say thank you.'],['Last quarter','Let one thing go, and notice the room it leaves.'],['Waning crescent','Go to bed a little early. The moon is doing the same.']];
// The same words all day, for everyone with the same sign, and new ones tomorrow.
export function horoscopeFor(sign,day) {
  const mine=signIds.indexOf(sign);if(mine<0)return null;
  const longitude=moonLongitude(day),moon=Math.floor(longitude/30),house=(moon-mine+12)%12,turn=Math.floor(Date.parse(day+'T12:00:00Z')/86400000);
  const d=(Date.parse(day+'T12:00:00Z')-Date.UTC(2000,0,1,12))/86400000,age=(((297.85+12.190749*d)%360+360)%360)/45,[phase,line]=phases[Math.round(age)%8];
  return {name:signs[sign][0],moon:signs[signIds[moon]][0],house:house+1,phase,text:places[house][turn%3],line};
}

// The twelve symbols, drawn pixel by pixel.
export const signShapes={
  aries:'.##...##. #..#.#..# #..#.#..# ...#.#... ....#.... ....#.... ....#.... ....#....',taurus:'#.......# .#.....#. ..#####.. .#.....#. #.......# #.......# .#.....#. ..#####..',gemini:'#.......# .#######. ..#...#.. ..#...#.. ..#...#.. ..#...#.. .#######. #.......#',
  cancer:'..######. .#......# #.##..... #..#..... .##...##. .....#..# .....##.# #......#. .######..',leo:'...###... ..#...#.. ..#...#.. ...#..#.. .##..#... #..#.#... #..#.#..# .##...##.',virgo:'#.#.#.... ##.#.#.#. #..#..#.# #..#..#.# #..#..#.# #..#..##. #..#..#.. ......##. .....#..#',
  libra:'...###... ..#...#.. ..#...#.. ..#...#.. ###...### ......... #########',scorpio:'#.#.#.... ##.#.#... #..#..#.. #..#..#.. #..#..#.. #..#..#.# #..#..### .......## ......###',sagittarius:'....##### .......## ......#.# .#...#..# ..#.#.... ...#..... ..#.#.... .#...#... #........',
  capricorn:'#..##.... ##.#.#... #.#..#... ..#..#... ..#..###. ..#..#..# .....#..# .....###. ...##....',aquarius:'..#..#..# .#.##.##. #..#..#.. ......... ..#..#..# .#.##.##. #..#..#..',pisces:'#.......# .#.....#. ..#...#.. ..#...#.. ######### ..#...#.. ..#...#.. .#.....#. #.......#',
};
