import React from 'react';
import { clockText } from './media';

/* The player on the old computer: a cassette deck in cream, black and red. The reels turn, the lamp lights and the clock
   counts only while sound is really coming out. The buttons that work are the ones beside it. */
export function CassetteDeck({title,maker,playing,ready,share=0,time=0}) {
  const cut=(text,size)=>text&&text.length>size?text.slice(0,size-1)+'…':text||'';
  const reel=(x,size)=><g transform={`translate(${x} 92)`}><circle r={size} fill="#5b3a2e"/><circle r="15" fill="#fffdf6" stroke="#1b1b22" strokeWidth="2.5"/><g className={'reel'+(playing?' turning':'')}>{[0,60,120,180,240,300].map(turn=><rect key={turn} x="-2" y="-13" width="4" height="6" fill="#1b1b22" transform={`rotate(${turn})`}/>)}<circle r="4" fill="#1b1b22"/></g></g>;
  return <svg className="cassette-deck" viewBox="0 0 360 262" aria-hidden="true">
    <rect x="5" y="8" width="354" height="252" rx="9" fill="#1b1b22"/><rect x="2" y="3" width="354" height="250" rx="9" fill="#f3e9d2" stroke="#1b1b22" strokeWidth="4"/>
    <path d="M2 40h354" stroke="#1b1b22" strokeWidth="3"/><text x="16" y="28" fontSize="17">CASSETTE DECK</text><circle cx="332" cy="21" r="7" fill={playing?'#e5383b':'#7c2a2c'} stroke="#1b1b22" strokeWidth="2.5"/><text x="318" y="26" fontSize="12" textAnchor="end">PLAY</text>
    <rect x="16" y="52" width="230" height="136" rx="6" fill="#1b1b22"/>
    <rect x="28" y="60" width="206" height="120" rx="6" fill="#e5383b" stroke="#fffdf6" strokeWidth="2"/><rect x="38" y="68" width="186" height="66" fill="#fffdf6" stroke="#1b1b22" strokeWidth="2.5"/>
    <path d="M44 84h174" stroke="#e5383b" strokeWidth="1.5"/><text x="46" y="81" fontSize="12">{cut(title,27)}</text>
    <rect x="66" y="89" width="130" height="0" /><g transform="translate(0 16)"><rect x="70" y="72" width="122" height="40" rx="20" fill="#1b1b22"/><svg x="70" y="72" width="122" height="40" viewBox="70 72 122 40">{reel(94,30-share*13)}{reel(168,17+share*13)}</svg></g>
    <text x="131" y="152" fontSize="12" textAnchor="middle" fill="#fffdf6">{cut(maker,28)}</text><path d="M72 180l8-20h102l8 20z" fill="#b3202c" stroke="#1b1b22" strokeWidth="2.5"/><circle cx="96" cy="171" r="4"/><circle cx="131" cy="171" r="4"/><circle cx="166" cy="171" r="4"/>
    <rect x="258" y="52" width="86" height="50" fill="#b9cba8" stroke="#1b1b22" strokeWidth="3"/><text x="301" y="76" fontSize="21" textAnchor="middle">{clockText(time)}</text><text x="301" y="94" fontSize="12" textAnchor="middle">{playing?'PLAY':ready?'STOP':'NO SOUND'}</text>
    <g stroke="#1b1b22" strokeWidth="2.5"><circle cx="280" cy="132" r="17" fill="#fffdf6"/><circle cx="323" cy="132" r="17" fill="#fffdf6"/><path d="M280 132v-14M323 132l10-10"/></g><text x="280" y="164" fontSize="11" textAnchor="middle">BASS</text><text x="323" y="164" fontSize="11" textAnchor="middle">TONE</text>
    <path d="M258 174h86M258 181h86M258 188h86" stroke="#1b1b22" strokeWidth="3"/>
    {['◄◄','►','■','►►','II'].map((mark,index)=><g key={mark}><rect x={16+index*66.5} y={204+(index===1&&playing?4:0)} width="60" height="34" rx="3" fill={index===1?'#e5383b':'#fffdf6'} stroke="#1b1b22" strokeWidth="3"/><path d={'M'+(19+index*66.5)+' '+(233+(index===1&&playing?4:0))+'h54'} stroke="#1b1b2255" strokeWidth="4"/><path fill={index===1?'#fffdf6':'#1b1b22'} transform={`translate(${46+index*66.5} ${219+(index===1&&playing?4:0)})`} d={['M0-7v14l-10-7zM10-7v14l-10-7z','M-6-8v16l13-8z','M-6-6h12v12h-12z','M0-7v14l10-7zM-10-7v14l10-7z','M-6-7h4v14h-4zM2-7h4v14h-4z'][index]}/></g>)}
  </svg>;
}
