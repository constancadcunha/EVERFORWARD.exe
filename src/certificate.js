// A small keepsake for a finished challenge, drawn on this device.
export function drawCertificate({name,title,detail,date}) {
  const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=1130;
  const pen=canvas.getContext('2d');
  pen.fillStyle='#f7f1e5';pen.fillRect(0,0,1600,1130);
  pen.strokeStyle='#26394a';pen.lineWidth=6;pen.strokeRect(50,50,1500,1030);
  pen.strokeStyle='#afc7d9';pen.lineWidth=22;pen.strokeRect(78,78,1444,974);
  const star=['00000100000','00001110000','00001110000','11111111111','01111111110','00111111100','00111111100','01111011110','01100000110'];
  pen.fillStyle='#d5a94f';star.forEach((row,y)=>[...row].forEach((on,x)=>{if(on==='1')pen.fillRect(701+x*18,165+y*18,18,18);}));
  pen.fillStyle='#26394a';pen.textAlign='center';
  const line=(text,y,font,width=1300)=>{pen.font=font;pen.fillText(text,800,y,width);};
  line('EVERFORWARD.exe',440,'700 30px "Courier New",monospace');
  line(name,560,'italic 74px Georgia,serif');
  line('finished',640,'34px Georgia,serif');
  line(title,745,'700 66px Georgia,serif');
  line(detail,825,'32px Georgia,serif');
  line(date,940,'28px "Courier New",monospace');
  line('No falling behind. Only falling forward.',995,'italic 28px Georgia,serif');
  // toBlob can wait seconds for an idle moment, which also outlasts the tap that sharing depends on.
  const bytes=Uint8Array.from(atob(canvas.toDataURL('image/png').split(',')[1]),letter=>letter.charCodeAt(0));
  return new Blob([bytes],{type:'image/png'});
}
