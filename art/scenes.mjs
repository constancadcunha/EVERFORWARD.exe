import { Art,ramp } from './kit.mjs';
import * as t from './things.mjs';
const {wood,dark,pale,cream,blue,navy,sage,leaf,brick,butter,pink,stone,plum,black}=ramp;
export const scenes={
  music(c){ // A bedroom with a record player, in late-afternoon light.
    t.walls(c,{paper:blue,at:4,pattern:'stripe',floor:200,trim:cream});
    t.window(c,330,34,66,62,{sky:'dusk',from:[236,14],curtain:cream});
    t.garland(c,12,16,306,20,13);
    t.frame(c,22,34,30,40,t.pictures.vinyl,wood);t.frame(c,57,40,26,30,t.pictures.moon,dark);t.frame(c,88,34,24,34,t.pictures.abstract,brick);
    const shelf=t.shelves(c,128,46,172,154,3,{shades:wood});
    t.rug(c,236,218,216,40,brick,cream);
    t.bed(c,350,206,126,{quilt:blue});
    // The cabinet the turntable stands on.
    t.cabinet(c,20,140,98,64,{shades:wood,doors:2,legs:6});
    t.speaker(c,-8,206,26,54);
    t.plant(c,318,204,'palm',1.15,cream);
    t.lamp(c,336,206,{tall:92,floor:true});
    t.stack(c,404,252,4,24);t.mug(c,408,238,sage);
    c.panel(258,228,54,30,wood,{at:3});c.rect(261,231,48,6,dark[0]);for(let i=0;i<14;i++)c.rect(263+i*3,223+(i*7%5),2,15-(i*7%5),[brick,navy,butter,sage,blue,plum][i%6][3]);c.panel(256,236,58,22,wood,{at:3});c.rect(276,244,18,6,cream[4]);c.rect(279,246,12,1,navy[3]);
    c.beam([[330,98],[396,98],[330,270],[200,270]],'#ffdf9e',.13);t.glowLamp(c,336,206,92,70);t.glowGarland(c,12,16,306,20,13);c.dim(.4);
    return {turntable:[26,112,86,34],shelf1:shelf[0],shelf2:shelf[1],shelf3:shelf[2],crate:[256,220,58,38],bed:[352,146,124,62],window:[318,24,92,86],posters:[20,32,94,44]};
  },
  cinema(c){
    t.walls(c,{paper:plum,at:1,pattern:'star',floor:202,trim:dark,boards:dark});
    for(const x of [122,350])for(let j=0;j<150;j++)for(let i=0;i<14;i++)c.set(x-7+i,20+j,brick[[1,2,3,2,1][(i*5/14)|0]]);
    c.rect(112,14,256,8,brick[1]);for(let i=0;i<32;i++)c.oval(116+i*8,22,4,4,brick[i%2?2:3]);
    const left=t.shelves(c,6,38,100,164,3,{shades:dark,back:black}),right=t.shelves(c,374,38,100,164,3,{shades:dark,back:black});
    t.cabinet(c,146,166,188,40,{shades:wood,doors:3,legs:5});
    c.shadow(240,166,84,3,.4);c.panel(150,46,180,114,dark,{at:2,grain:'h'});c.panel(154,50,172,106,wood,{at:2,grain:'h'});c.rect(160,56,134,94,black[0]);c.rect(162,58,130,90,black[2]);for(let j=0;j<90;j++)for(let i=0;i<130;i++)if(i+j*.8<70&&(i+j)%2)c.set(162+i,58+j,black[3]);
    c.rect(299,56,22,94,dark[1]);c.oval(310,69,7,7,butter[1]);c.oval(310,69,5,5,cream[3]);c.rect(309,64,2,5,dark[0]);c.oval(310,89,5,5,cream[2]);c.rect(309,85,2,4,dark[0]);for(let i=0;i<9;i++)c.rect(302,104+i*4,16,2,dark[3]);c.rect(303,143,4,4,brick[4]);c.rect(190,160,12,6,dark[1]);c.rect(278,160,12,6,dark[1]);
    c.panel(196,168,88,13,black,{at:3,grain:''});c.rect(202,173,46,2,black[0]);c.rect(254,172,16,5,black[0]);c.rect(256,173,2,3,leaf[4]);c.rect(260,173,2,3,leaf[4]);c.rect(264,173,3,3,leaf[4]);c.oval(277,174,2,2,black[5]);
    t.rug(c,240,216,250,36,brick,butter);t.sofa(c,170,268,140,brick,{pillows:[butter,blue],throwRug:cream});
    c.panel(330,236,40,5,wood,{at:4,grain:''});c.rect(334,241,4,20,wood[1]);c.rect(362,241,4,20,wood[1]);for(let j=0;j<16;j++)for(let i=0;i<18-(j>>2);i++)c.set(341+i+(j>>3),220+j,(i>>1)%2?brick[3]:cream[5]);for(let i=0;i<16;i++)c.ball(342+(i*5%16),217-(i%3)*2,2,2,butter,.1);
    t.lamp(c,118,206,{tall:96,floor:true});t.lamp(c,362,206,{tall:96,floor:true});t.glowLamp(c,118,206,96,64);t.glowLamp(c,362,206,96,64);c.glow(240,190,120,44,'#8fb7dd',.2);c.dim(.55,'#2d2850');
    return {tv:[160,56,134,94],player:[196,166,88,16],shelf1:left[0],shelf2:left[1],shelf3:left[2],shelf4:right[0],shelf5:right[1],shelf6:right[2],sofa:[170,214,140,54],popcorn:[334,210,34,30]};
  },
  library(c){
    t.walls(c,{paper:sage,at:1,pattern:'sprig',floor:204,trim:dark,boards:dark,panel:30});
    const shelf=t.shelves(c,20,18,292,188,4,{shades:wood,back:dark});c.rect(16,12,300,4,wood[4]);
    t.window(c,364,30,62,84,{sky:'night',from:[252,0],curtain:brick,frame:wood,panes:[2,3]});
    t.frame(c,322,54,20,26,t.pictures.portrait,butter);
    t.rug(c,330,220,240,40,navy,butter);
    t.lamp(c,344,212,{tall:104,floor:true});t.armchair(c,362,226,brick);
    c.shadow(446,232,20,3);c.panel(428,194,36,5,wood,{at:4,grain:''});c.rect(444,199,4,30,wood[2]);c.rect(436,229,20,3,wood[1]);t.stack(c,432,194,3,20);t.mug(c,452,194,blue);
    t.plant(c,326,212,'snake',1,brick);t.stack(c,290,250,5,26);t.globe(c,40,248);
    t.glowLamp(c,344,212,104,92);c.glow(166,60,170,70,'#ffcf87',.16);c.dim(.5,'#33304e');
    return {shelf1:shelf[0],shelf2:shelf[1],shelf3:shelf[2],shelf4:shelf[3],chair:[360,166,60,62],table:[426,178,40,54],stack:[286,226,34,26],window:[352,18,88,102],globe:[26,214,30,36]};
  },
  /* The three rooms that are opened most have an upright painting too, for a phone: the same things, standing closer together. 240 by 420, and a shorter phone sees a little less of the wall and the floor. */
  wellnessTall(c){
    t.walls(c,{paper:sage,at:5,pattern:'stripe',floor:260,trim:cream,boards:pale});c.down=24;
    t.window(c,28,26,76,70,{from:[276,8],curtain:cream,panes:[2,2]});
    c.panel(138,18,72,70,cream,{at:4,grain:''});c.rect(139,19,70,12,leaf[3]);for(let j=0;j<5;j++)for(let i=0;i<7;i++)c.rect(143+i*9,36+j*10,7,8,cream[3]);
    c.panel(114,128,118,5,wood,{at:4});for(let i=0;i<3;i++){c.drum(120+i*13,110,10,18,[butter,brick,pink][i]);c.rect(120+i*13,108,10,3,wood[2]);}t.stack(c,164,128,3,26);t.plant(c,212,128,'trail',.8,cream);
    t.clock(c,222,104,9,cream);t.frame(c,172,142,26,32,t.pictures.moon,wood);
    c.shadow(80,238,74,4);c.panel(6,164,146,72,cream,{at:4,grain:''});for(let i=0;i<3;i++){c.panel(11+i*46,173,43,57,sage,{at:3,grain:''});c.oval(i%2?15+i*46:49+i*46,200,1.5,1.5,butter[2]);}c.panel(2,158,154,8,wood,{at:4});
    c.poly([[72,160],[77,148],[98,148],[98,160]],cream[5]);c.poly([[100,160],[100,148],[121,148],[126,160]],cream[4]);c.rect(98,148,2,12,brick[2]);for(let i=0;i<4;i++)c.rect(81,150+i*2,13,1,brick[3]);c.oval(111,153,5,3,leaf[3]);
    c.oval(139,159,15,3,blue[2]);c.oval(139,156,15,3,blue[4]);for(let i=0;i<5;i++)c.ball(130+i*5,152-(i%2)*4,4,4,[brick,butter,leaf][i%3]);
    t.lamp(c,56,159,{tall:30,shade:cream});
    c.rect(160,186,80,48,(c.paper||sage)[4]);t.bed(c,164,246,122,{quilt:sage,head:pale});
    c.poly([[84,296],[222,296],[234,314],[70,314]],plum[4]);c.poly([[84,296],[222,296],[223,299],[82,299]],plum[5]);c.oval(77,305,9,9,plum[3]);c.oval(77,305,6,6,plum[4]);c.oval(77,305,3,3,plum[2]);
    for(const [x,y] of [[140,276],[170,284]]){c.rect(x,y-3,20,3,stone[3]);for(const d of [0,16]){c.drum(x+d-2,y-8,6,13,black);}}
    t.plant(c,32,318,'leafy',1.5,brick);t.basket(c,74,278,34,18,(x,y)=>{c.rect(x+2,y-7,8,10,blue[4]);c.rect(x+11,y-9,8,12,pink[3]);c.rect(x+19,y-6,6,9,cream[4]);});
    c.beam([[28,96],[104,96],[224,400],[70,400]],'#fff7d6',.2);c.dim(.2,'#52608a');
    return {glass:[12,104,34,54],habits:[136,14,76,76],meals:[70,142,58,20],bed:[162,184,78,64],mat:[66,292,168,24],weights:[134,264,60,24],fruit:[122,140,32,22],jars:[118,106,40,24],mirror:[168,138,34,40],plant:[8,262,48,58],window:[12,14,108,90],basket:[72,250,38,30],lamp:[42,128,28,32],clock:[213,95,19,19],notebook:[160,112,34,18],cabinet:[8,172,144,60]};
  },
  plannerTall(c){
    t.walls(c,{paper:butter,at:4,pattern:'check',floor:260,trim:cream});c.down=24;
    t.window(c,24,28,54,54,{from:[262,6],curtain:sage});
    c.panel(164,18,62,72,cream,{at:4,grain:''});c.rect(165,19,60,15,brick[3]);c.rect(172,14,3,8,stone[1]);c.rect(215,14,3,8,stone[1]);for(let j=0;j<6;j++)for(let i=0;i<7;i++)c.rect(169+i*8,39+j*8,6,6,cream[3]);
    t.clock(c,126,48,17,wood);
    c.rect(14,106,140,70,'#241a2a',.18);c.panel(10,102,140,70,wood,{at:3});c.rect(15,107,130,60,pale[2]);for(let i=0;i<200;i++)c.set(15+c.random.int(0,129),107+c.random.int(0,59),pale[c.random()<.5?1:3]);
    c.panel(162,118,74,5,wood,{at:4});t.stack(c,166,118,4,28);t.pencils(c,202,118,blue);t.plant(c,226,118,'trail',.6,cream);
    t.desk(c,6,192,228,84,{shades:wood});
    t.computer(c,172,193);t.keyboard(c,180,198,36);
    for(let i=0;i<5;i++){const s=[blue,sage,butter,brick,plum][i];c.panel(14+i*5,158-i,40,34+i,s,{at:3,grain:''});c.rect(18+i*7,155-i,12,4,s[4]);}
    c.poly([[82,196],[90,184],[158,184],[166,196]],cream[1]);c.poly([[86,194],[93,183],[123,183],[123,194]],cream[5]);c.poly([[125,194],[125,183],[155,183],[162,194]],cream[4]);c.rect(123,183,2,12,brick[2]);for(let i=0;i<4;i++){c.rect(95,185+i*2,24,1,blue[2]);c.rect(129,185+i*2,24,1,blue[2]);}c.line(136,192,152,181,brick[3],2);
    t.rug(c,122,290,150,30,sage,cream);t.chair(c,108,308,wood,sage);t.basket(c,12,322,38,28,(x,y)=>{for(let i=0;i<4;i++)c.rect(x+i*8,y-8+i%2*3,6,14,cream[4-i%2]);});t.plant(c,212,320,'leafy',1.35,brick);
    c.beam([[24,82],[78,82],[214,400],[56,400]],'#fff3c9',.17);c.dim(.24);
    return {board:[10,102,140,70],calendar:[162,12,66,80],clock:[108,30,36,36],computer:[170,140,58,62],folders:[12,152,66,42],planner:[80,178,88,20],pencils:[198,94,18,26],notebooks:[164,100,32,20],inbox:[10,286,42,38],window:[8,16,86,72],shelf:[162,94,74,30]};
  },
  journalTall(c){
    t.walls(c,{paper:pink,at:4,pattern:'sprig',floor:260,trim:cream});c.down=24;
    t.window(c,122,28,80,70,{sky:'dusk',from:[240,20],curtain:cream,panes:[2,2]});
    const shelf=t.shelves(c,4,44,84,196,3,{shades:wood});shelf.forEach(([x,y,w,h],i)=>{if(i<2)t.books(c,x+2,y+h,w-(i?34:6),h-22,{lean:false,palette:[brick,blue,sage,butter,plum,pink]});if(i===1)t.plant(c,x+w-16,y+h,'trail',.7,cream);if(i===2)for(let k=0;k<2;k++)t.boxFile(c,x+3+k*34,y+h,30,26,[blue,pink][k]);});
    t.polaroid(c,112,120,t.pictures.hills);t.polaroid(c,136,128,t.pictures.moon);t.polaroid(c,160,118,t.pictures.flowers);t.garland(c,98,116,206,114,6,false);
    t.desk(c,92,194,146,82,{shades:wood});
    c.shadow(154,195,40,3);c.poly([[116,196],[126,178],[182,178],[192,196]],brick[1]);c.poly([[117,193],[127,176],[181,176],[191,193]],brick[3]);c.poly([[121,191],[129,178],[179,178],[187,191]],brick[4]);c.poly([[124,189],[131,180],[177,180],[184,189]],brick[3]);c.rect(117,193,74,3,cream[4]);c.rect(117,194,74,1,cream[1]);c.oval(154,185,6,2.4,butter[3]);c.rect(174,176,4,24,butter[2]);
    t.lamp(c,216,195,{tall:44});
    t.rug(c,120,312,178,22,sage,cream);
    t.desk(c,8,284,92,40,{shades:dark,drawers:false});t.letterStack(c,18,284);c.rect(56,274,10,11,navy[2]);c.rect(58,271,6,4,navy[3]);c.line(62,271,72,252,cream[4],2);c.line(63,267,73,250,cream[2]);t.candle(c,100,195);
    t.armchair(c,168,324,sage);
    t.glowLamp(c,216,195,44,76);c.glow(103,183,22,18,'#ffcf87',.4);c.dim(.32);
    return {diary:[114,172,80,28],letters:[14,264,30,24],pen:[52,248,22,40],shelf:[4,44,84,126],drawers:[180,200,48,54],photos:[108,114,74,38],boxes:[4,176,84,58],window:[104,14,116,92],candle:[96,177,14,20],lamp:[200,152,32,44],chair:[166,264,58,62]};
  },
  focusTall(c){
    t.walls(c,{paper:navy,at:3,pattern:'star',floor:260,trim:blue,boards:dark});c.down=24;
    t.window(c,26,16,84,64,{sky:'night',from:[190,14],curtain:blue,frame:cream,panes:[2,2]});
    t.shelves(c,146,18,86,62,2,{shades:wood}).forEach(([x,y,w,h],i)=>{t.books(c,x+2,y+h,i?w-28:w-8,h-6,{seed:i});if(i)t.plant(c,x+w-12,y+h,'cactus',.5,brick);});
    t.garland(c,4,104,236,102,10);
    t.desk(c,4,212,232,68,{shades:wood});t.lamp(c,218,213,{tall:44});t.stack(c,56,213,5,30);t.mug(c,92,213,brick);t.stack(c,172,213,3,28);t.pencils(c,150,213,sage);
    t.rug(c,120,290,176,30,plum,butter);t.chair(c,108,300,dark,brick);t.plant(c,214,304,'palm',1.2,brick);
    t.glowLamp(c,218,213,44,80);c.glow(120,140,86,80,'#9fc4e8',.16);t.glowGarland(c,4,104,236,102,10);c.dim(.45,'#2b2c55');
    return {window:[26,16,84,64],lamp:[202,168,32,46],mascot:[8,172,40,40]};
  },
  planner(c){
    t.walls(c,{paper:butter,at:4,pattern:'check',floor:206,trim:cream});
    t.window(c,34,30,70,64,{from:[250,0],curtain:sage});
    // Pin board.
    c.rect(136,20,138,88,'#241a2a',.18);c.panel(132,16,138,88,wood,{at:3});c.rect(137,21,128,78,pale[2]);for(let i=0;i<240;i++)c.set(137+c.random.int(0,127),21+c.random.int(0,77),pale[c.random()<.5?1:3]);
    c.panel(292,18,62,72,cream,{at:4,grain:''});c.rect(293,19,60,15,brick[3]);c.rect(300,14,3,8,stone[1]);c.rect(343,14,3,8,stone[1]);for(let j=0;j<6;j++)for(let i=0;i<7;i++)c.rect(297+i*8,39+j*8,6,6,j*7+i===16?butter[3]:cream[3]);
    t.clock(c,400,46,17,wood);t.frame(c,434,26,32,40,t.pictures.botanical,wood);
    c.panel(372,84,98,5,wood,{at:4});t.books(c,376,84,58,22,{seed:1});t.plant(c,452,84,'trail',.8,cream);
    t.desk(c,46,146,390,84,{shades:wood});
    t.computer(c,196,147);t.keyboard(c,206,152,36);
    // Folders, planner, notebooks, pencils.
    for(let i=0;i<5;i++){const s=[blue,sage,butter,brick,plum][i];c.panel(62+i*5,110-i,42,36+i,s,{at:3,grain:''});c.rect(66+i*7,107-i,13,4,s[4]);}
    c.poly([[276,150],[284,138],[352,138],[360,150]],cream[1]);c.poly([[280,148],[287,137],[317,137],[317,148]],cream[5]);c.poly([[319,148],[319,137],[349,137],[356,148]],cream[4]);c.rect(317,137,2,12,brick[2]);for(let i=0;i<4;i++){c.rect(289,139+i*2,24,1,blue[2]);c.rect(323,139+i*2,24,1,blue[2]);}c.line(330,146,346,135,brick[3],2);
    t.pencils(c,378,147,blue);t.stack(c,396,147,4,28);t.mug(c,164,147,brick);
    t.chair(c,214,250,wood,sage);t.basket(c,16,254,34,26,(x,y)=>{for(let i=0;i<4;i++)c.rect(x+i*7,y-8+i%2*3,6,14,cream[4-i%2]);});t.plant(c,456,252,'leafy',1.35,brick);
    c.beam([[34,94],[104,94],[210,270],[70,270]],'#fff3c9',.17);c.dim(.26);
    return {board:[132,16,138,88],calendar:[290,12,66,80],clock:[382,28,36,36],computer:[194,94,58,62],folders:[60,104,66,44],planner:[274,132,88,20],pencils:[374,122,20,28],notebooks:[394,130,32,20],inbox:[14,218,38,38],window:[18,18,100,82],shelf:[370,60,102,30]};
  },
  focus(c){
    t.walls(c,{paper:navy,at:3,pattern:'star',floor:204,trim:blue,boards:dark});
    t.window(c,58,28,120,86,{sky:'night',from:[180,8],curtain:blue,frame:cream,panes:[3,2]});
    t.shelves(c,356,22,106,64,2,{shades:wood}).forEach(([x,y,w,h],i)=>{t.books(c,x+2,y+h,i?w-30:w-8,h-6,{seed:i});if(i)t.plant(c,x+w-14,y+h,'cactus',.55,brick);});
    t.garland(c,196,20,350,18,12);t.frame(c,206,44,36,28,t.pictures.moon,wood);t.frame(c,252,40,28,36,t.pictures.botanical,wood);t.clock(c,316,56,14,cream);
    t.desk(c,60,148,360,84,{shades:wood});t.computer(c,214,149,{screen:a=>{a.rect(0,0,38,25,navy[1]);for(let i=0;i<7;i++)a.rect(3,3+i*3,[20,28,14,24,30,12,18][i],1,[sage,blue,butter,pink,blue,sage,butter][i][3]);}});t.keyboard(c,222,154,38);
    t.lamp(c,316,149,{tall:44});t.stack(c,92,149,6,34);t.stack(c,338,149,3,28);t.mug(c,146,149,brick);t.pencils(c,182,149,sage);t.plant(c,398,149,'leafy',.8,cream);
    c.rect(274,142,26,4,cream[5]);c.rect(275,146,26,2,cream[2]);for(let i=0;i<3;i++)c.rect(277,143+i,18-i*4,1,navy[5]);
    t.chair(c,228,252,dark,brick);t.rug(c,240,236,190,28,plum,butter);t.chair(c,228,252,dark,brick);t.plant(c,30,250,'palm',1.4,brick);
    t.glowLamp(c,316,149,44,96);c.glow(240,122,64,52,'#9fc4e8',.24);t.glowGarland(c,196,20,350,18,12);c.dim(.5,'#2b2c55');
    return {window:[58,28,120,86],computer:[212,96,58,62],lamp:[300,104,32,46],clock:[300,40,32,32],mascot:[108,206,40,40],desk:[60,148,360,20],books:[88,124,40,26],notes:[272,138,30,12]};
  },
  future(c){
    t.walls(c,{paper:blue,at:4,pattern:'star',floor:206,trim:cream});
    t.window(c,368,24,84,80,{from:[214,0],curtain:butter,panes:[2,2]});
    c.rect(24,18,240,92,'#241a2a',.18);c.panel(20,14,240,92,wood,{at:3});c.rect(25,19,230,82,pale[2]);for(let i=0;i<460;i++)c.set(25+c.random.int(0,229),19+c.random.int(0,81),pale[c.random()<.5?1:3]);
    c.panel(280,22,62,44,cream,{at:4,grain:''});c.paste(((a)=>{t.pictures.hills(a);return a;})(new Art(54,36)),284,26);
    // A shelf that holds one folder for each year.
    c.panel(24,154,330,6,wood,{at:4});c.rect(26,160,326,3,'#241a2a',.22);for(const x of [44,330]){c.rect(x,160,4,10,wood[1]);}
    for(let i=0;i<5;i++){const s=[blue,sage,butter,pink,brick][i],x=32+i*64;c.panel(x+3,118,20,8,s,{at:4,grain:''});c.panel(x,123,56,31,s,{at:3,grain:''});c.panel(x+2,128,52,26,s,{at:4,grain:''});c.rect(x+14,135,28,11,cream[5]);c.rect(x+14,145,28,1,s[1]);}
    c.shadow(414,238,42,4);t.cabinet(c,370,168,90,68,{shades:wood,drawers:3,legs:4});t.letterStack(c,380,168);t.globe(c,436,168);
    t.desk(c,96,198,190,50,{shades:wood,drawers:false});c.poly([[120,200],[128,188],[176,188],[184,200]],cream[5]);for(let i=0;i<4;i++)c.rect(132+i,190+i*2,36,1,blue[2]);t.pencils(c,198,199,brick);t.stack(c,226,199,4,34);t.lamp(c,272,199,{tall:36});
    t.plant(c,322,248,'leafy',1.5,cream);t.plant(c,30,250,'snake',1.5,brick);
    c.beam([[368,104],[452,104],[330,270],[150,270]],'#fff3c9',.17);c.dim(.26);
    return {board:[20,14,240,92],folder1:[32,116,56,38],folder2:[96,116,56,38],folder3:[160,116,56,38],folder4:[224,116,56,38],folder5:[288,116,56,38],career:[222,180,42,20],letters:[376,150,30,20],drawers:[368,176,94,62],desk:[118,184,68,18],picture:[280,22,62,44],window:[350,12,120,98]};
  },
  journal(c){
    t.walls(c,{paper:pink,at:4,pattern:'sprig',floor:206,trim:cream});
    t.window(c,192,24,96,88,{sky:'dusk',from:[228,8],curtain:cream,panes:[3,2]});
    const shelf=t.shelves(c,18,50,96,158,3,{shades:wood});shelf.forEach(([x,y,w,h],i)=>{if(i<2)t.books(c,x+2,y+h,w-(i?34:6),h-12,{lean:false,palette:[brick,blue,sage,butter,plum,pink]});if(i===1)t.plant(c,x+w-16,y+h,'trail',.7,cream);if(i===2)for(let k=0;k<3;k++)t.boxFile(c,x+3+k*28,y+h,24,24,[blue,sage,pink][k]);});
    t.frame(c,130,32,26,32,t.pictures.flowers,butter);t.frame(c,130,72,34,26,t.pictures.village,wood);
    t.polaroid(c,318,34,t.pictures.hills);t.polaroid(c,342,42,t.pictures.moon);t.polaroid(c,366,32,t.pictures.flowers);t.garland(c,308,30,398,28,6,false);
    t.desk(c,140,150,252,82,{shades:wood});
    // The diary, lying closed with its ribbon.
    c.shadow(264,151,42,3);c.poly([[226,152],[236,134],[292,134],[302,152]],brick[1]);c.poly([[227,149],[237,132],[291,132],[301,149]],brick[3]);c.poly([[231,147],[239,134],[289,134],[297,147]],brick[4]);c.poly([[234,145],[241,136],[287,136],[294,145]],brick[3]);c.rect(227,149,74,3,cream[4]);c.rect(227,150,74,1,cream[1]);c.oval(264,141,6,2.4,butter[3]);c.rect(284,132,4,24,butter[2]);
    t.lamp(c,356,151,{tall:44});t.letterStack(c,160,150);c.rect(200,140,10,11,navy[2]);c.rect(202,137,6,4,navy[3]);c.line(206,137,216,118,cream[4],2);c.line(207,133,217,116,cream[2]);t.candle(c,320,150);t.mug(c,186,151,sage);
    t.chair(c,246,254,wood,pink);t.rug(c,258,240,190,24,sage,cream);t.chair(c,246,254,wood,pink);t.armchair(c,408,240,sage);t.plant(c,414,120,'trail',.9,cream);c.panel(396,120,44,4,wood,{at:4,grain:''});
    t.glowLamp(c,356,151,44,84);c.glow(323,138,22,18,'#ffcf87',.4);c.dim(.36);
    return {diary:[224,128,80,28],letters:[156,130,30,24],pen:[198,114,20,38],shelf:[18,50,96,100],drawers:[334,156,48,54],photos:[314,28,74,38],boxes:[18,152,96,50],window:[176,12,128,106],candle:[316,132,14,20],lamp:[340,108,32,44],chair:[406,180,58,62]};
  },
  wellness(c){
    t.walls(c,{paper:sage,at:5,pattern:'stripe',floor:206,trim:cream,boards:pale});
    t.window(c,40,26,96,74,{from:[260,4],curtain:cream,panes:[3,2]});
    c.panel(160,20,72,70,cream,{at:4,grain:''});c.rect(161,21,70,12,leaf[3]);for(let j=0;j<5;j++)for(let i=0;i<7;i++)c.rect(165+i*9,38+j*10,7,8,cream[3]);
    c.panel(256,62,126,5,wood,{at:4});t.plant(c,274,62,'trail',.8,cream);for(let i=0;i<4;i++){c.drum(294+i*13,44,10,18,[butter,brick,sage,pink][i]);c.rect(294+i*13,42,10,3,wood[2]);}t.stack(c,350,62,3,26);
    t.clock(c,322,24,11,cream);t.frame(c,398,24,30,38,t.pictures.moon,wood);
    // Kitchen counter.
    c.shadow(190,232,160,4);c.panel(28,154,316,76,cream,{at:4,grain:''});for(let i=0;i<5;i++){c.panel(34+i*61,164,56,58,sage,{at:3,grain:''});c.oval(i%2?39+i*61:85+i*61,192,1.5,1.5,butter[2]);}c.panel(24,148,324,8,wood,{at:4});
    c.poly([[196,150],[202,138],[232,138],[232,150]],cream[5]);c.poly([[234,150],[234,138],[264,138],[270,150]],cream[4]);c.rect(232,138,2,12,brick[2]);for(let i=0;i<4;i++)c.rect(206,140+i*2,20,1,brick[3]);c.oval(250,143,6,3,leaf[3]);
    c.oval(312,149,22,4,blue[2]);c.oval(312,146,22,4,blue[4]);for(let i=0;i<6;i++)c.ball(298+i*6,141-(i%2)*4,5,5,[brick,butter,leaf][i%3]);
    t.lamp(c,166,149,{tall:30,shade:cream});
    // Bed corner, mat and weights.
    c.rect(360,150,120,54,(c.paper||sage)[4]);t.bed(c,366,212,122,{quilt:sage,head:pale});
    c.poly([[180,246],[340,246],[356,264],[164,264]],plum[4]);c.poly([[180,246],[340,246],[341,249],[178,249]],plum[5]);c.oval(172,256,9,9,plum[3]);c.oval(172,256,6,6,plum[4]);c.oval(172,256,3,3,plum[2]);
    for(const [x,y] of [[374,252],[404,258]]){c.rect(x,y-3,20,3,stone[3]);for(const d of [0,16]){c.drum(x+d-2,y-8,6,13,black);}}
    t.plant(c,34,254,'leafy',1.5,brick);t.basket(c,64,262,32,18,(x,y)=>{c.rect(x+2,y-7,8,10,blue[4]);c.rect(x+11,y-9,8,12,pink[3]);c.rect(x+19,y-6,6,9,cream[4]);});
    c.beam([[40,100],[136,100],[270,270],[110,270]],'#fff7d6',.2);c.dim(.22,'#52608a');
    return {glass:[82,94,34,54],habits:[158,16,76,76],meals:[194,134,78,18],bed:[364,150,116,64],mat:[162,240,196,26],weights:[368,240,62,24],fruit:[288,130,48,22],jars:[292,40,54,22],mirror:[396,20,34,46],plant:[12,200,46,56],window:[24,14,128,92],basket:[62,234,36,30],lamp:[152,118,30,32],clock:[311,13,23,23],notebook:[346,50,32,14],cabinet:[92,162,244,62]};
  },
  budget(c){
    t.walls(c,{paper:navy,at:5,pattern:'stripe',floor:206,trim:cream,panel:34});
    t.window(c,390,26,62,70,{from:[270,6],curtain:brick,panes:[2,2]});
    // A framed chart and pigeonholes.
    t.frame(c,24,24,74,52,a=>{a.rect(0,0,a.w,a.h,cream[4]);for(let i=0;i<5;i++)a.rect(0,i*10,a.w,1,cream[2]);let y=34;for(let x=2;x<a.w-4;x+=9){const next=Math.max(5,y-a.random.int(-3,9));a.line(x,y,x+9,next,brick[3],2);y=next;}},wood);
    c.panel(118,16,250,6,wood,{at:4});c.panel(118,86,250,7,wood,{at:4});c.rect(120,93,246,3,'#241a2a',.25);
    t.desk(c,40,150,400,84,{shades:dark});
    // Ledger.
    c.shadow(218,152,48,3);c.poly([[166,152],[176,134],[262,134],[272,152]],leaf[1]);c.poly([[171,149],[180,133],[218,133],[218,149]],cream[5]);c.poly([[220,149],[220,133],[258,133],[267,149]],cream[4]);c.rect(218,133,2,17,leaf[0]);for(let i=0;i<5;i++){c.rect(182-i,136+i*2.6|0,32,1,blue[2]);c.rect(224,136+i*2.6|0,34+i,1,blue[2]);c.rect(206,136+i*2.6|0,6,1,brick[3]);}
    // Calculator, with a paper roll.
    c.panel(292,122,42,28,stone,{at:3,grain:''});c.rect(296,125,34,7,leaf[1]);c.rect(318,127,9,3,leaf[4]);for(let j=0;j<3;j++)for(let i=0;i<6;i++)c.rect(296+i*6,135+j*5,4,3,i===5?brick[3]:cream[4]);c.rect(302,108,22,15,cream[5]);for(let i=0;i<4;i++)c.rect(305,111+i*3,12,1,navy[5]);
    // Receipts on a spike, envelopes, coins.
    c.rect(356,118,1,32,stone[3]);c.oval(356,149,9,2,stone[2]);for(let i=0;i<6;i++)c.poly([[346+i%3,142-i*4],[368-i%2*2,140-i*4],[366,146-i*4],[347,147-i*4]],cream[i%2?5:3]);
    for(let i=0;i<4;i++){c.panel(62+i*7,120-i*2,46,30+i*2,[cream,blue,butter,pink][i],{at:4,grain:''});}c.line(83,115,106,130,pink[2]);c.line(128,115,106,130,pink[2]);
    for(const [x,n] of [[390,7],[402,4],[414,9]])for(let i=0;i<n;i++){c.oval(x,148-i*2,5,1.4,butter[1]);c.oval(x,147-i*2,5,1.4,butter[i%2?3:4]);}
    t.lamp(c,142,151,{tall:44,shade:leaf});t.chair(c,206,254,dark,leaf);t.rug(c,220,240,190,24,navy,butter);t.chair(c,206,254,dark,leaf);
    c.shadow(446,250,24,4);c.panel(424,200,46,48,stone,{at:1,grain:''});c.panel(428,204,38,40,stone,{at:2,grain:''});c.oval(446,224,8,8,stone[4]);c.oval(446,224,5,5,stone[1]);c.rect(445,218,2,6,cream[5]);
    t.plant(c,22,252,'snake',1.4,brick);t.glowLamp(c,142,151,44,80);c.dim(.36);
    return {jars:[124,22,238,64],ledger:[164,130,110,24],calculator:[290,104,46,46],receipts:[342,114,30,36],envelopes:[82,112,48,38],books:[60,116,21,34],drawers:[386,158,44,48],coins:[382,126,40,26],chart:[22,22,78,56],safe:[422,198,50,52],window:[374,14,94,88]};
  },
  archive(c){
    t.walls(c,{paper:cream,at:3,pattern:'sprig',floor:206,trim:wood});
    // Attic beams.
    c.poly([[0,0],[110,0],[0,74]],wood[1]);c.poly([[480,0],[370,0],[480,74]],wood[1]);for(let i=0;i<9;i++){c.line(110-i*12,0,0,74-i*8,wood[2]);c.line(370+i*12,0,480,74-i*8,wood[2]);}c.line(110,0,0,74,wood[3],4);c.line(369,0,480,74,wood[3],4);
    t.window(c,206,14,58,54,{sky:'dusk',from:[268,6],curtain:null,panes:[2,2]});t.garland(c,92,22,196,22,14);t.garland(c,276,22,388,22,14);
    for(let i=0;i<5;i++)t.polaroid(c,96+i*20,[31,35,37,35,31][i],[t.pictures.hills,t.pictures.flowers,t.pictures.moon,t.pictures.village,t.pictures.portrait][i],15);
    const shelf=t.shelves(c,18,84,108,124,3,{shades:wood});shelf.forEach(([x,y,w,h],i)=>{if(i===0)t.books(c,x+1,y+h,w-3,h-6,{lean:false,palette:[brick,navy,leaf,plum,butter]});if(i===1)for(let k=0;k<3;k++)t.boxFile(c,x+4+k*32,y+h,26,18,[butter,blue,pink][k]);if(i===2){c.panel(x+6,y+h-20,40,20,brick,{at:3,grain:''});c.rect(x+22,y+h-16,8,5,butter[3]);t.stack(c,x+56,y+h,5,34);}});
    t.cabinet(c,146,150,104,58,{shades:wood,drawers:2,legs:4});t.letterStack(c,152,150);t.candle(c,236,150);
    // The photobooth.
    c.shadow(320,214,56,5);c.panel(272,72,96,140,blue,{at:3,grain:''});c.panel(268,64,104,14,cream,{at:4,grain:''});for(let i=0;i<11;i++)c.oval(276+i*9,71,2,2,i%2?butter[4]:brick[4]);c.rect(278,82,44,96,dark[0]);for(let j=0;j<94;j++)for(let i=0;i<44;i++)c.set(278+i,82+j,brick[[1,2,3,2][(i/3|0)%4]]);c.rect(278,82,44,3,dark[0]);for(let i=0;i<44;i+=4)c.set(280+i,85,butter[3]);c.oval(300,197,12,3,wood[3]);c.rect(299,199,3,11,stone[1]);c.panel(330,84,32,26,navy,{at:2,grain:''});c.oval(346,97,8,8,blue[5]);c.oval(346,97,5,5,navy[1]);c.set(344,95,'#ffffff');c.panel(332,118,28,34,cream,{at:4,grain:''});c.rect(338,122,16,26,black[1]);for(let i=0;i<3;i++)c.rect(340,124+i*8,12,6,[blue,butter,pink][i][3]);c.rect(334,160,24,4,black[1]);c.oval(340,172,3,3,brick[3]);c.oval(352,172,3,3,leaf[3]);
    // Trunk and suitcase.
    c.shadow(426,232,48,4);c.panel(388,182,82,48,dark,{at:3});c.panel(386,170,86,16,dark,{at:4});for(const x of [400,452]){c.rect(x,170,5,60,butter[1]);c.rect(x,170,1,60,butter[3]);}c.rect(424,183,10,8,butter[2]);c.set(428,187,dark[0]);c.panel(396,140,62,30,wood,{at:4});c.rect(396,148,62,2,wood[2]);c.rect(418,135,18,2,wood[1]);c.rect(418,135,2,6,wood[1]);c.rect(434,135,2,6,wood[1]);c.rect(402,152,12,9,blue[3]);c.rect(420,155,10,8,brick[4]);c.oval(446,157,5,4,butter[3]);
    t.rug(c,204,230,190,34,blue,cream);t.plant(c,140,216,'palm',1,brick);
    c.beam([[206,68],[264,68],[330,270],[140,270]],'#ffdf9e',.2);t.glowGarland(c,92,22,196,22,14);t.glowGarland(c,276,22,388,22,14);c.dim(.4);
    return {albums:[18,88,108,38],boxes:[18,128,108,38],keepsakes:[18,166,108,40],jar:[180,104,40,46],drawers:[146,158,106,48],booth:[268,64,104,148],trunk:[386,170,86,60],suitcase:[396,134,62,36],polaroids:[92,28,102,32],rug:[104,230,200,34],letters:[150,130,30,20]};
  },
  travel(c){
    t.walls(c,{paper:blue,at:3,pattern:'check',floor:206,trim:cream});
    c.rect(112,20,236,112,'#241a2a',.2);c.panel(108,16,236,112,wood,{at:3});c.rect(113,21,226,102,blue[4]);
    t.window(c,20,34,56,64,{from:[180,20],curtain:butter});
    t.frame(c,364,22,34,26,t.pictures.village,wood);t.frame(c,404,20,28,36,t.pictures.flowers,brick);t.frame(c,438,30,30,24,t.pictures.hills,dark);
    c.panel(362,98,108,5,wood,{at:4});t.globe(c,384,98);c.rect(404,80,10,18,brick[3]);c.poly([[402,80],[409,66],[416,80]],brick[4]);t.plant(c,434,98,'cactus',.7,butter);c.panel(448,84,16,14,navy,{at:3,grain:''});c.oval(456,91,5,5,stone[3]);c.oval(456,91,3,3,navy[0]);
    t.desk(c,112,160,232,72,{shades:wood});
    // Passport, postcards, itinerary folder, ticket.
    c.panel(134,143,24,17,navy,{at:3,grain:''});c.oval(146,150,4,4,butter[3]);c.rect(140,156,12,1,butter[2]);
    for(let i=0;i<4;i++){c.rect(172+i*7,143-i*2,34,20,cream[5]);c.rect(172+i*7,143-i*2,1,20,cream[1]);c.paste(((a)=>{[t.pictures.flowers,t.pictures.moon,t.pictures.village,t.pictures.hills][i](a);return a;})(new Art(30,14)),174+i*7,145-i*2);}
    c.panel(244,132,46,28,sage,{at:3,grain:''});c.panel(242,138,50,22,sage,{at:4,grain:''});c.rect(256,144,22,9,cream[5]);c.rect(259,147,14,1,navy[4]);c.rect(259,150,10,1,navy[4]);
    c.panel(304,140,30,20,pale,{at:4,grain:''});c.line(308,157,328,143,brick[3]);c.line(310,145,322,156,leaf[3]);
    // Suitcases.
    c.shadow(414,238,52,5);c.panel(368,184,92,52,brick,{at:3});c.rect(368,206,92,3,brick[1]);for(const x of [382,440]){c.rect(x,184,6,52,wood[2]);c.rect(x+1,205,4,5,butter[3]);}c.rect(402,177,24,3,dark[1]);c.rect(402,177,3,8,dark[1]);c.rect(423,177,3,8,dark[1]);c.panel(380,148,72,30,butter,{at:3});c.rect(380,161,72,2,butter[0]);c.oval(400,166,6,5,blue[3]);c.rect(414,155,14,9,pink[4]);c.poly([[434,174],[440,163],[447,174]],leaf[3]);
    t.rug(c,220,238,200,26,sage,cream);t.chair(c,212,254,wood,blue);t.plant(c,42,250,'palm',1.7,cream);t.lamp(c,96,214,{tall:88,floor:true});
    c.beam([[20,98],[76,98],[200,270],[60,270]],'#fff3c9',.17);t.glowLamp(c,96,214,88,56);c.dim(.3);
    return {map:[113,21,226,102],passport:[130,138,32,24],postcards:[168,134,62,28],itinerary:[240,130,54,32],ticket:[302,138,34,24],suitcase:[366,176,96,62],case2:[378,146,76,32],souvenirs:[362,62,108,40],photos:[362,18,110,46]};
  },
  study(c){
    t.walls(c,{paper:leaf,at:1,pattern:'stripe',floor:206,trim:wood,boards:dark,panel:32});
    c.panel(128,18,196,92,wood,{at:3});c.rect(134,24,184,78,'#2c4038');c.rect(134,24,184,2,'#1f302a');for(let i=0;i<300;i++)c.set(134+c.random.int(0,183),26+c.random.int(0,75),'#ffffff',.07);c.panel(130,104,192,5,wood,{at:4});c.rect(150,102,10,2,cream[5]);c.rect(166,102,8,2,butter[4]);c.panel(280,98,18,6,brick,{at:3,grain:''});
    t.window(c,28,28,64,76,{sky:'dusk',from:[240,4],curtain:brick,frame:wood,panes:[2,3]});
    const shelf=t.shelves(c,346,28,116,180,4,{shades:wood});shelf.forEach(([x,y,w,h],i)=>{if(i===1){for(let k=0;k<4;k++)t.boxFile(c,x+2+k*27,y+h,22,20,[blue,sage,butter,brick][k]);return;}t.books(c,x+1,y+h,i===3?w-40:w-3,h-5,{});if(i===3)t.globe(c,x+w-18,y+h);});
    t.desk(c,60,156,266,80,{shades:wood});t.computer(c,214,157);t.keyboard(c,222,162,36);
    for(let i=0;i<4;i++)c.panel(82-i,151-i*5,44,5,[navy,brick,sage,butter][i],{at:3,grain:''});t.lamp(c,148,157,{tall:44,shade:leaf});
    // Flashcard box.
    for(let i=0;i<6;i++)c.rect(172+i*4,134+i%2,20,18,cream[i%2?4:5]);c.panel(168,142,44,15,brick,{at:3,grain:''});c.rect(182,146,16,6,cream[5]);
    t.clock(c,300,142,12,butter);t.pencils(c,274,157,blue);
    t.chair(c,196,254,dark,brick);t.rug(c,200,240,180,24,brick,butter);t.chair(c,196,254,dark,brick);t.plant(c,30,252,'snake',1.6,butter);t.stack(c,300,262,5,34);
    t.glowLamp(c,148,157,44,92);c.dim(.45,'#33304e');
    return {board:[134,24,184,78],computer:[212,104,58,60],subjects:[78,130,52,28],cards:[166,130,48,28],folders:[346,74,116,40],shelf:[346,28,116,44],clock:[286,128,28,28],certificate:[346,118,116,42],window:[14,16,94,94],notes:[296,238,42,26]};
  },
  admin(c){
    t.walls(c,{paper:sage,at:4,pattern:'check',floor:206,trim:cream});
    // A tall cupboard, open: blankets, boxes, books and jars.
    c.shadow(66,212,62,5);c.panel(12,30,108,180,wood,{at:3,grain:'v'});c.panel(8,24,116,9,wood,{at:4});c.rect(18,38,96,164,dark[1]);c.rect(18,38,96,4,dark[0]);for(const y of [78,119,160])c.panel(18,y,96,4,wood,{at:4,grain:''});
    for(let i=0;i<4;i++)c.panel(23,70-i*6+2,38,6,[blue,cream,pink,sage][i],{at:4,grain:''});for(let i=0;i<3;i++)c.panel(68,72-i*7,40,7,[butter,navy,cream][i],{at:4,grain:''});
    t.boxFile(c,22,119,26,24,brick);t.boxFile(c,51,119,26,24,sage);t.plant(c,96,119,'leafy',.7,butter);
    t.books(c,20,160,58,28,{});t.globe(c,97,160);t.basket(c,22,202,40,24);t.basket(c,68,202,42,28);
    // Labeled drawers.
    t.cabinet(c,146,122,120,86,{shades:pale,drawers:4,legs:4});c.panel(158,104,34,18,brick,{at:3,grain:''});c.oval(175,103,14,4,brick[2]);c.rect(160,97,30,5,brick[4]);c.rect(158,97,6,8,brick[3]);c.rect(186,97,6,8,brick[3]);c.oval(175,113,6,6,cream[4]);c.oval(175,113,2,2,brick[2]);t.plant(c,214,122,'leafy',.7,cream);t.stack(c,232,122,4,26);
    c.panel(146,24,62,58,cream,{at:4,grain:''});c.rect(147,25,60,12,blue[2]);for(let j=0;j<4;j++)for(let i=0;i<7;i++)c.rect(151+i*8,42+j*9,6,7,(j*7+i)%11===4?pink[3]:cream[3]);
    c.panel(224,28,40,46,wood,{at:3});for(let i=0;i<4;i++){c.set(232+i*8,36,butter[4]);c.rect(231+i*8,37,2,7,stone[4]);c.oval(232+i*8,48,3,3,[brick,blue,sage,butter][i][3]);c.rect(231+i*8,51,1,10,stone[3]);}
    const shelf=t.shelves(c,290,30,110,178,4,{shades:wood});shelf.forEach(([x,y,w,h],i)=>{if(i===0){t.boxFile(c,x+3,y+h,28,22,pink);c.rect(x+16,y+h-25,3,25,brick[3]);t.boxFile(c,x+38,y+h,22,16,blue);c.rect(x+48,y+h-19,3,19,cream[5]);c.poly([[x+68,y+h],[x+68,y+h-22],[x+92,y+h-22],[x+92,y+h]],butter[3]);c.rect(x+76,y+h-26,8,5,butter[1]);}if(i===1)for(let k=0;k<3;k++)t.boxFile(c,x+4+k*32,y+h,26,24,[sage,butter,brick][k]);if(i===2)for(let k=0;k<4;k++)c.rect(x+4+k*24,y+h-10,20,10,[blue,cream,pink,sage][k][4])&&c.rect(x+4+k*24,y+h-18,20,8,[cream,pink,blue,butter][k][3]);if(i===3){t.basket(c,x+4,y+h,36,20);t.basket(c,x+50,y+h,40,22);}});
    c.shadow(440,214,22,4);c.poly([[424,170],[456,170],[452,212],[428,212]],blue[3]);c.rect(422,166,36,5,blue[4]);c.line(434,170,426,96,wood[3],3);c.line(448,170,452,104,wood[4],2);c.poly([[418,78],[434,76],[436,98],[420,100]],butter[3]);for(let i=0;i<5;i++)c.line(420+i*4,79,422+i*3,99,butter[1]);c.oval(452,100,6,8,pink[3]);
    t.window(c,424,20,38,40,{from:[300,20],curtain:null});t.rug(c,214,226,190,34,blue,cream);t.basket(c,414,262,46,24,(x,y)=>{c.rect(x+4,y-9,8,14,leaf[3]);c.rect(x+15,y-12,10,16,butter[4]);c.oval(x+32,y-4,6,6,brick[3]);});
    c.dim(.26);
    return {drawers:[146,130,120,72],phone:[156,94,38,28],calendar:[144,20,66,64],keys:[222,26,44,50],gifts:[290,34,110,40],boxes:[290,78,110,42],shelf:[290,120,110,40],shopping:[412,234,50,30],cleaning:[416,74,46,140],books:[230,104,32,20]};
  },
  identity(c){
    t.walls(c,{paper:plum,at:5,pattern:'star',floor:206,trim:cream});
    c.oval(242,68,46,54,butter[1]);c.oval(242,67,45,53,butter[3]);c.oval(242,67,40,48,butter[1]);c.oval(242,67,38,46,blue[4]);for(let j=-46;j<=46;j++)for(let i=-38;i<=38;i++)if((i/38)**2+(j/46)**2<1&&Math.abs(i+j*.7+8)<7)c.set(242+i,67+j,'#ffffff',.4);
    t.frame(c,26,24,38,46,t.pictures.portrait,butter);t.frame(c,72,20,32,26,t.pictures.hills,wood);t.frame(c,72,52,26,32,t.pictures.abstract,brick);t.frame(c,110,34,42,32,t.pictures.notes,wood);t.frame(c,34,78,30,26,t.pictures.flowers,dark);t.frame(c,108,74,34,28,t.pictures.moon,dark);
    t.window(c,390,26,62,74,{from:[256,2],curtain:pink});c.panel(318,72,48,5,wood,{at:4,grain:''});t.plant(c,342,72,'trail',.9,cream);
    t.desk(c,150,148,190,84,{shades:pale});t.computer(c,158,149,{screen:a=>{a.rect(0,0,38,25,pink[4]);a.rect(0,0,38,4,plum[3]);a.rect(3,6,12,12,cream[5]);a.ball(9,11,4,4,brick);for(let i=0;i<5;i++)a.rect(18,7+i*3,17-i*2,1,navy[4]);for(let i=0;i<6;i++)a.set(4+i*6,22,butter[3]);}});t.keyboard(c,166,154,36);
    c.panel(222,136,32,13,brick,{at:3,grain:''});c.oval(238,136,14,3,brick[2]);c.set(238,143,butter[4]);t.candle(c,262,149);c.drum(274,138,8,11,pink);c.rect(276,134,4,4,butter[3]);c.drum(286,134,7,15,blue);c.rect(288,130,3,4,butter[3]);t.stack(c,300,149,4,28);
    const shelf=t.shelves(c,18,122,112,86,2,{shades:pale});shelf.forEach(([x,y,w,h],i)=>{if(i===0){c.ball(x+12,y+h-8,8,8,butter);t.plant(c,x+36,y+h,'cactus',.6,brick);t.stack(c,x+52,y+h,4,24);c.drum(x+86,y+h-16,12,16,blue);}else{t.books(c,x+2,y+h,w-34,h-6,{lean:false});c.panel(x+w-28,y+h-16,24,16,brick,{at:3,grain:''});}});
    t.chair(c,200,254,pale,pink);t.rug(c,232,238,206,26,pink,cream);t.chair(c,200,254,pale,pink);t.armchair(c,374,238,blue);t.plant(c,456,250,'leafy',1.4,brick);t.lamp(c,356,214,{tall:88,floor:true});
    t.glowLamp(c,356,214,88,60);c.beam([[390,100],[452,100],[330,270],[190,270]],'#fff3d6',.16);c.dim(.26);
    return {mirror:[204,20,78,96],portrait:[24,22,42,52],gallery:[70,18,86,88],computer:[156,96,58,62],box:[220,130,36,20],objects:[18,122,112,40],books:[18,164,112,44],chair:[372,178,60,62],stack:[298,132,34,18],window:[374,14,94,92]};
  },
  stats(c){ // An observatory for looking back at real days.
    t.walls(c,{paper:navy,at:2,pattern:'star',floor:206,trim:blue,boards:dark});
    c.oval(240,86,138,92,wood[1]);c.oval(240,86,134,88,wood[3]);c.oval(240,86,130,84,navy[1]);
    const sky=(x,y)=>(x/130)**2+(y/84)**2<=1;for(let y=-84;y<=84;y++)for(let x=-130;x<=130;x++)if(sky(x,y)){const v=(y+84)/168;c.set(240+x,86+y,c.tone([navy[1],'#25375c','#36507c','#5c7296','#9a8ba0','#d9a48d'],v*.95,240+x,86+y));}
    for(let i=0;i<130;i++){const x=c.random.int(-124,124),y=c.random.int(-80,30);if(sky(x,y))c.set(240+x,86+y,c.random()<.3?butter[5]:blue[5]);}c.oval(306,46,13,13,butter[5]);c.oval(302,43,3,3,butter[3]);c.oval(310,51,2,2,butter[3]);
    for(let x=-128;x<=128;x++){const hill=Math.round(52+Math.sin(x*.04)*7+Math.sin(x*.11)*3);for(let y=hill;y<84;y++)if(sky(x,y))c.set(240+x,86+y,y<hill+6?sage[0]:'#2f4038');}
    for(const a of [-66,0,66])c.rect(238+a,Math.round(86-84*Math.sqrt(1-(a/130)**2)),4,Math.round(168*Math.sqrt(1-(a/130)**2)),wood[2]);c.rect(110,84,260,4,wood[2]);
    const shelf=t.shelves(c,14,66,82,142,3,{shades:dark});shelf.forEach(([x,y,w,h],i)=>{if(i<2)t.books(c,x+1,y+h,w-3,h-6,{});else for(let k=0;k<4;k++){c.oval(x+10+k*18,y+h-6,6,6,cream[4]);c.oval(x+10+k*18,y+h-6,3,3,cream[1]);c.oval(x+18+k*16,y+h-17,6,6,cream[5]);c.oval(x+18+k*16,y+h-17,3,3,cream[1]);}});
    // Telescope.
    c.shadow(262,240,40,4);c.line(262,186,240,238,wood[2],3);c.line(262,186,286,238,wood[3],3);c.line(262,186,263,238,wood[1],3);for(let i=0;i<78;i++){const x=214+i,y=196-i*.62,r=i>62?9:i>30?7:i<6?4:5;for(let k=-r;k<=r;k+=.5)for(let m=0;m<1;m+=.5)c.set(x+m+k*.5,y-m*.62+k*.9,i>62||i<8||i===31?butter[k<-2?4:k>3?1:3]:blue[k<-3?4:k>2?1:3]);}c.oval(262,184,5,5,butter[2]);
    t.desk(c,336,162,132,72,{shades:wood});c.poly([[352,163],[360,148],[424,148],[432,163]],cream[5]);let last=158;for(let i=0;i<9;i++){const next=151+c.random.int(0,8);c.line(362+i*7,last,369+i*7,next,brick[3]);last=next;}t.lamp(c,452,163,{tall:40});t.globe(c,384,144);c.rect(374,144,20,4,wood[2]);t.frame(c,398,54,34,44,t.pictures.moon,butter);t.frame(c,440,64,28,30,t.pictures.abstract,wood);
    t.rug(c,190,226,210,34,plum,butter);t.plant(c,112,214,'snake',1.1,brick);t.glowLamp(c,452,163,40,76);c.glow(240,190,130,46,'#8fb7dd',.18);c.dim(.4,'#2b2c55');
    return {telescope:[210,136,84,102],charts:[350,144,84,20],records:[14,66,82,92],scrolls:[14,160,82,44],moon:[290,30,32,32],globe:[370,112,28,36]};
  },
  gazette(c){
    t.walls(c,{paper:cream,at:4,pattern:'check',floor:202,trim:blue,boards:wood});
    t.window(c,150,22,180,96,{from:[150,8],curtain:blue,panes:[4,2]});
    c.panel(16,72,104,5,wood,{at:4});for(let i=0;i<4;i++)t.mug(c,22+i*22,72,[brick,blue,sage,butter][i],false);t.plant(c,110,72,'trail',.8,brick);t.clock(c,64,34,13,wood);c.panel(366,84,100,5,wood,{at:4});c.panel(378,50,60,34,wood,{at:3});c.oval(398,67,12,12,dark[1]);for(let i=0;i<5;i++)c.rect(388,59+i*4,20,1,wood[4]);c.rect(416,56,16,8,butter[4]);c.rect(424,56,1,8,brick[2]);c.oval(420,74,3,3,cream[4]);c.oval(430,74,3,3,cream[4]);c.line(430,50,446,24,stone[3]);t.plant(c,454,84,'flowers',.7,blue);
    c.shadow(240,250,190,6);c.panel(60,176,360,12,wood,{at:4});c.panel(76,188,328,14,wood,{at:2});c.rect(84,202,9,48,wood[2]);c.rect(388,202,9,48,wood[1]);
    for(let i=0;i<3;i++)c.poly([[172-i*2,178-i*3],[186-i*2,154-i*3],[306-i*2,154-i*3],[320-i*2,178-i*3]],i===2?cream[5]:cream[i?3:2]);c.rect(196,152,96,5,navy[2]);for(let k=0;k<4;k++)for(let i=0;i<6;i++)c.rect(190-i+k*30,160+i*2,24,1,stone[1]);c.rect(220,159,24,10,blue[2]);
    t.mug(c,336,178,brick);c.oval(134,175,22,4,blue[4]);c.oval(134,173,17,3,cream[5]);c.oval(128,169,8,5,butter[2]);c.oval(128,167,7,4,butter[3]);c.oval(141,170,7,4,butter[1]);c.oval(141,168,6,3,butter[3]);t.stack(c,358,177,3,34);t.plant(c,90,177,'flowers',.9,blue);
    t.basket(c,430,254,38,28,(x,y)=>{for(let i=0;i<4;i++){c.rect(x+2+i*8,y-14+i%2*4,6,18,cream[4]);c.rect(x+3+i*8,y-11+i%2*4,4,1,navy[4]);}});t.plant(c,30,248,'leafy',1.5,cream);
    c.beam([[150,118],[330,118],[420,270],[180,270]],'#fff3c9',.16);c.dim(.24);
    return {paper:[168,146,154,32],radio:[376,24,72,62],basket:[428,222,42,34],coffee:[334,152,18,28],stack:[356,164,38,14],breakfast:[110,162,48,18]};
  },
  hobbies(c){
    t.walls(c,{paper:butter,at:4,pattern:'sprig',floor:206,trim:cream});
    t.window(c,196,24,92,82,{from:[220,2],curtain:sage,panes:[3,2]});
    // Tool board.
    c.panel(20,22,122,74,pale,{at:3});for(let y=30;y<92;y+=6)for(let x=28;x<138;x+=6)c.set(x,y,pale[1]);c.line(34,36,34,64,wood[1],3);c.oval(35,34,4,3,stone[2]);c.line(54,38,62,66,stone[3],2);c.line(64,38,56,66,stone[2],2);c.ring(54,70,4,4,brick[3]);c.ring(64,70,4,4,brick[3]);for(let i=0;i<5;i++){c.line(80+i*9,38,80+i*9,60,wood[4],2);c.rect(80+i*9,60,2,7,[brick,blue,leaf,plum,butter][i][3]);}c.oval(120,78,11,9,wood[4]);for(let i=0;i<4;i++)c.oval(114+i*4,75+(i%2)*5,1.6,1.6,[brick,blue,leaf,butter][i][3]);for(let i=0;i<3;i++)c.oval(40+i*18,82,6,6,[pink,blue,sage][i][3])&&c.ring(40+i*18,82,3,3,[pink,blue,sage][i][1]);
    // Easel.
    c.shadow(346,236,36,4);c.line(346,48,316,236,wood[2],3);c.line(346,48,378,236,wood[3],3);c.line(346,60,346,220,wood[1],2);c.panel(306,72,82,66,cream,{at:4,grain:''});c.paste(((a)=>{t.pictures.hills(a);return a;})(new Art(74,58)),310,76);c.panel(302,138,90,6,wood,{at:4});
    // Guitar.
    c.shadow(434,238,22,3);c.rect(430,96,7,74,dark[2]);for(let i=0;i<9;i++)c.rect(430,102+i*8,7,1,butter[3]);c.panel(427,82,13,16,dark,{at:2,grain:''});c.ball(434,178,17,15,wood,.05);c.ball(434,210,24,22,wood,.05);c.rect(424,184,20,16,wood[3]);c.oval(434,192,7,7,dark[0]);c.ring(434,192,8,8,butter[2]);c.rect(424,214,20,4,dark[1]);for(let i=0;i<4;i++)c.line(431+i*2,98,430+i*2.4,214,cream[5]);
    t.desk(c,22,152,266,82,{shades:wood});
    // Camera, sewing machine, yarn, notebook, game.
    c.panel(40,130,40,22,black,{at:3,grain:''});c.rect(41,134,38,8,brick[2]);c.oval(60,142,9,9,black[5]);c.oval(60,142,6,6,navy[1]);c.set(57,139,'#ffffff');c.rect(52,126,14,5,black[4]);c.panel(108,146,54,7,cream,{at:3,grain:''});c.panel(144,120,14,28,blue,{at:3,grain:''});c.panel(108,116,50,12,blue,{at:4,grain:''});c.rect(112,128,6,12,blue[2]);c.rect(114,140,1,7,stone[4]);c.oval(160,130,4,6,stone[3]);t.basket(c,178,152,36,15,(x,y)=>{c.ball(x+6,y-1,7,7,pink);c.ball(x+18,y-3,8,8,sage);c.ball(x+28,y,6,6,butter);});c.panel(230,138,42,14,plum,{at:4,grain:''});c.oval(238,145,3,3,black[2]);c.rect(236,144,5,2,black[4]);c.oval(260,143,2,2,brick[3]);c.oval(265,147,2,2,butter[3]);c.rect(246,141,10,7,leaf[4]);
    t.chair(c,120,254,wood,brick);t.rug(c,190,238,220,28,blue,cream);t.chair(c,120,254,wood,brick);t.plant(c,464,246,'palm',.9,cream);t.stack(c,250,264,4,34);
    c.beam([[196,106],[288,106],[340,270],[160,270]],'#fff3c9',.18);c.dim(.26);
    return {easel:[302,48,90,190],guitar:[408,82,52,154],camera:[38,124,46,30],sewing:[106,112,60,42],yarn:[176,132,40,22],game:[228,134,46,20],tools:[20,22,122,74],books:[246,246,44,20]};
  },
  companion(c){
    t.walls(c,{paper:cream,at:4,pattern:'sprig',floor:192,trim:wood});
    t.window(c,186,30,84,72,{from:[232,6],curtain:brick,panes:[2,2]});t.garland(c,20,14,460,14,10);
    const shelf=t.shelves(c,20,58,82,136,3,{shades:wood});shelf.forEach(([x,y,w,h],i)=>{t.books(c,x+1,y+h,i===1?w-30:w-4,h-6,{});if(i===1)t.plant(c,x+w-14,y+h,'cactus',.55,brick);});
    t.frame(c,120,40,32,40,t.pictures.botanical,wood);t.frame(c,300,36,44,32,t.pictures.village,butter);t.clock(c,322,92,11,wood);
    t.desk(c,362,136,108,70,{shades:wood,drawers:false});t.computer(c,372,137);t.keyboard(c,378,142,36);t.mug(c,440,137,brick);t.lamp(c,460,137,{tall:36});
    t.rug(c,226,214,250,44,brick,cream);t.lamp(c,118,206,{tall:84,floor:true});t.armchair(c,128,216,sage);c.oval(300,216,36,8,blue[1]);c.oval(300,212,36,9,blue[3]);c.oval(300,211,29,6,cream[4]);t.plant(c,346,212,'leafy',1.1,brick);
    t.glowLamp(c,118,206,84,60);t.glowLamp(c,460,137,36,48);t.glowGarland(c,20,14,460,14,10);c.dim(.3);
    return {window:[170,18,116,88],shelf:[20,58,82,136],chair:[126,158,60,60],desk:[362,84,108,60],bed:[262,198,78,28],plant:[330,176,34,38],rug:[116,214,224,46],lamp:[104,122,28,84],frame1:[120,40,32,40],frame2:[300,36,44,32]};
  },
  reset(c){ // The curtains are separate, so they can be opened.
    t.walls(c,{paper:blue,at:4,pattern:'stripe',floor:200,trim:cream});
    t.window(c,120,22,240,130,{from:[100,2],curtain:null,panes:[3,2]});
    c.panel(98,162,284,6,wood,{at:4});t.plant(c,122,162,'flowers',.9,cream);t.mug(c,232,162,brick);t.plant(c,358,162,'leafy',.8,brick);
    t.desk(c,60,196,360,60,{shades:pale,drawers:false});c.poly([[196,198],[206,184],[274,184],[284,198]],cream[5]);c.line(250,196,272,180,brick[3],2);
    t.frame(c,34,46,38,48,t.pictures.botanical,wood);t.frame(c,408,46,38,48,t.pictures.flowers,wood);
    c.beam([[120,152],[360,152],[440,270],[40,270]],'#fff7d6',.24);c.dim(.16);
    return {window:[120,22,240,130],page:[194,180,92,20],coffee:[230,144,18,20],flowers:[108,134,30,30]};
  },
};
export function draw(name,paper,extra={}){const c=new Art(...(name.endsWith('Tall')?[240,420]:[480,270]),[...name].reduce((sum,letter)=>sum*31+letter.charCodeAt(0),11));c.paper=paper;Object.assign(c,extra);const spots=scenes[name](c);if(c.down){for(const box of Object.values(spots))box[1]+=c.down;if(c.outside)c.outside.box[1]+=c.down;c.down=0;}return {c,spots};}
