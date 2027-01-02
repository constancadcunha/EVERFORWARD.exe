// Draws every picture in public/rooms and writes where things stand to src/scenes.js.
// `npm run art` redraws everything, `npm run art music book` only the pictures named.
import { execFileSync } from 'node:child_process';
import { mkdirSync,writeFileSync } from 'node:fs';
import { Art,ramp } from './kit.mjs';
import { draw,scenes } from './scenes.mjs';
import { appIcon,desktop,desktopSheet } from './desktop.mjs';
import { friends,friendSheet,icons,iconSheet,poses,sprites } from './sprites.mjs';
const only=process.argv.slice(2),wanted=name=>!only.length||only.includes(name),out=new URL('../public/rooms/',import.meta.url).pathname;
const places={},sizes={},walls={},skies={};
// Only what is different between two drawings of one room, so it can be laid over the first.
function change(from,to,box){const only=new Art(from.w,from.h);let count=0;for(let i=0;i<from.data.length;i+=4){const x=i/4%from.w,y=i/4/from.w|0;if(box&&(x<box[0]||y<box[1]||x>=box[0]+box[2]||y>=box[1]+box[3]))continue;if([0,1,2].some(k=>from.data[i+k]!==to.data[i+k])){only.data.set(to.data.subarray(i,i+4),i);count++;}}return {only,count};}
// The colors a room can be painted in. Each picture holds only the wall, so it lies over the room without touching what stands in it.
const paints={blue:ramp.blue,sage:ramp.sage,rose:ramp.pink,butter:ramp.butter,plum:ramp.plum,brick:ramp.brick};
for(const name of Object.keys(scenes)){const {c,spots}=draw(name);places[name]=spots;if(wanted(name))c.save(out+name+'.png');
  if(c.outside){
    skies[name]=c.outside;
    if(wanted(name)){for(const sky of ['day','dusk','night'])if(sky!==c.outside.sky)change(c,draw(name,undefined,{sky}).c,c.outside.box).only.save(out+'sky/'+name+'-'+sky+'.png');}
    const moved=change(c,draw(name,undefined,{sway:true}).c);skies[name].sway=moved.count>0;
    if(moved.count&&wanted(name))moved.only.save(out+'sky/'+name+'-sway.png');
  }
  if(name==='reset')continue; // Nobody decorates this one.
  walls[name]=[];
  for(const [paint,shades] of Object.entries(paints)){
    const {only:wall,count}=change(c,draw(name,shades).c);
    if(count<2000)continue; // The room already has this color.
    walls[name].push(paint);if(wanted(name))wall.save(out+'walls/'+name+'-'+paint+'.png');
  }}
for(const [name,make] of Object.entries(sprites)){const c=make();sizes[name]=[c.w,c.h];if(wanted(name))c.save(out+name+'.png');}
for(const kind of Object.keys(friends))if(wanted('friend-'+kind))friendSheet(kind).save(out+'friend-'+kind+'.png');
// A small view of every room, for the doors on a phone.
mkdirSync(out+'small',{recursive:true});for(const name of Object.keys(scenes))if(wanted(name)&&!name.endsWith('Tall'))execFileSync('ffmpeg',['-v','error','-y','-i',out+name+'.png','-vf','scale=320:180:flags=area','-q:v','4',out+'small/'+name+'.jpg']);
if(wanted('desktop'))desktopSheet().save(out+'desktop.png',2);
if(only.includes('app-icon'))for(const [path,scale] of [['../public/icon-192.png',3],['../public/icon-512.png',8],['../ios/App/Assets.xcassets/AppIcon.appiconset/icon.png',16]])appIcon().save(new URL(path,import.meta.url).pathname,scale);
if(wanted('icons'))iconSheet().save(new URL('../src/icons.png',import.meta.url).pathname);
writeFileSync(new URL('../src/scenes.js',import.meta.url),`// Written by art/build.mjs. Each place is [left, top, width, height] in a room of 480 × 270, or 240 × 420 in an upright one.
export const places=${JSON.stringify(places).replace(/\},/g,'},\n')};
// The colors each room can be repainted in, besides its own.
export const paints=${JSON.stringify(walls)};
// The window of each room, and the sky it was painted with.
export const skies=${JSON.stringify(skies)};
export const sizes=${JSON.stringify(sizes)};
export const poses=${JSON.stringify(poses)};
export const desktopNames=${JSON.stringify(Object.keys(desktop))};
export const iconNames=${JSON.stringify(Object.keys(icons))};
`);
