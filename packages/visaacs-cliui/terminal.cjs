'use strict';
const width=require('vstring-width'),strip=require('vstrip-ansi');
const segments=new Intl.Segmenter('en',{granularity:'grapheme'});
function tokens(text){
 const result=[];
 if(!/[^\x20-\x7e\n]/.test(text)){for(const c of text)result.push([c,c==='\n'?0:1]);return result;}
 let plain='',controls=[];
 for(const [value,control] of strip.segments(text)){if(control)controls.push({at:plain.length,value});else plain+=value.normalize('NFC').replace(/\r\n/g,'\n');}
 // Segment the visible text once. ANSI inside a cluster must not split it.
 let index=0;
 const addControls=at=>{while(index<controls.length&&controls[index].at<=at){const {value}=controls[index++];result.push([value,0,[value]]);}};
 const addSegment=(segment,start)=>{
  const end=start+segment.length;addControls(start);
  let raw='',cursor=start,inside=[];
  while(index<controls.length&&controls[index].at<end){const code=controls[index++];raw+=plain.slice(cursor,code.at)+code.value;cursor=code.at;inside.push(code.value);}
  raw+=plain.slice(cursor,end);const c=segment.charCodeAt(0);const size=segment.length===1&&c>=32&&c<=126?1:width(segment,{countAnsiEscapeCodes:true});result.push([raw,size,inside]);
 };
 if(!/[^\x20-\x7e\n]/.test(plain)){for(let i=0;i<plain.length;i++)addSegment(plain[i],i);}
 else for(const item of segments.segment(plain))addSegment(item.segment,item.index);
 addControls(plain.length);return result;
}
// Keep terminal styles inside their column at hard and soft line boundaries.
function styleState(){
 const active=new Map();let link='';
 return {
  accept(code){
   const osc=code.startsWith('\x1b]')?code.slice(2):code.startsWith('\x9d')?code.slice(1):null;
   if(osc?.startsWith('8;')){const marker=osc.indexOf(';',2);link=marker>=0&&osc.slice(marker+1).replace(/\x07$|\x1b\\$|\x9c$/,'')?code:'';return;}
   const sgr=/^(?:\x1b\[|\x9b)([0-9;:]*)m$/.exec(code);if(!sgr)return;
   const values=sgr[1].split(';');
   for(let i=0;i<values.length;i++){
    const parameter=values[i],n=Number(parameter.split(':')[0]);if(n===0){active.clear();continue;}
    if([22,23,24,25,27,28,29,39,49,55].includes(n)){active.delete(n);continue;}
    let close=n===1||n===2?22:n===3?23:n===4||n===21?24:n===5||n===6?25:n===7?27:n===8?28:n===9?29:n>=30&&n<=38||n>=90&&n<=97?39:n>=40&&n<=48||n>=100&&n<=107?49:n===53?55:null;
    if(close){let sequence=[parameter];if((n===38||n===48)&&!parameter.includes(':')){const count=Number(values[i+1])===2?4:Number(values[i+1])===5?2:0;sequence.push(...values.slice(i+1,i+count+1));i+=count;}active.set(close,'\x1b['+sequence.join(';')+'m');}
   }
  },
  close(){return (link?'\x1b]8;;\x1b\\':'')+[...active.keys()].reverse().map(n=>'\x1b['+n+'m').join('');},
  open(){return [...active.values()].join('')+link;}
 };
}
function wrap(text,columns){
 const source=tokens(text);
 const lines=[];let line='',used=0,content=false;const state=styleState();
 const push=()=>{lines.push(line.replace(/ +$/,'')+state.close());line=state.open();used=0;content=false;};
 for(let i=0;i<source.length;){
  const [value,size]=source[i];
  if(value==='\n'){push();i++;continue;}
  if(value===' '){let end=i;while(source[end]?.[0]===' ')end++;let word=0;for(let j=end;j<source.length&&source[j][0]!==' '&&source[j][0]!=='\n';j++)word+=source[j][1];
   if((used||content)&&word){if(used+(end-i)>=columns||Math.ceil((word-(columns-used-(end-i)))/columns)>Math.ceil(word/columns)-1)push();else{line+=' '.repeat(end-i);used+=end-i;}}i=end;continue;
  }
  if(size&&used&&used+size>columns)push();
  line+=value;used+=size;for(const code of source[i][2]||[])state.accept(code);if(size||!source[i][2]?.length)content=true;i++;
 }
 lines.push(line);return lines;
}
module.exports={width,wrap,strip};
