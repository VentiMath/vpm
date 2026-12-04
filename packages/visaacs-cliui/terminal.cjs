'use strict';
const {stripVTControlCharacters}=require('node:util');
const segments=new Intl.Segmenter('en',{granularity:'grapheme'});
const escape=/\x1b\][^\x07\x1b]*(?:\x07|\x1b\\)|[\x1b\x9b]\[[0-?]*[ -/]*[@-~]|\x1b[@-_]/g;
const pictograph=/\p{Emoji_Presentation}|\p{Extended_Pictographic}\uFE0F|\p{Regional_Indicator}|\u20E3/u;
const invisible=/^[\p{Mark}\p{Default_Ignorable_Code_Point}\p{Control}]+$/u;
function glyphWidth(glyph){
 if(invisible.test(glyph))return 0;
 if(pictograph.test(glyph))return 2;
 const c=glyph.codePointAt(0);
 return c>=0x1100&&(c<=0x115f||c===0x2329||c===0x232a||c>=0x2e80&&c<=0xa4cf&&c!==0x303f||c>=0xac00&&c<=0xd7a3||c>=0xf900&&c<=0xfaff||c>=0xfe10&&c<=0xfe19||c>=0xfe30&&c<=0xfe6f||c>=0xff01&&c<=0xff60||c>=0xffe0&&c<=0xffe6||c>=0x1b000&&c<=0x1b2ff||c>=0x20000&&c<=0x3fffd)?2:1;
}
function width(text){
 if(!/[^\x20-\x7e]/.test(text))return text.length;
 let total=0;for(const {segment} of segments.segment(stripVTControlCharacters(text)))total+=glyphWidth(segment);return total;
}
function tokens(text){
 const result=[];let cursor=0;
 const add=plain=>{if(!/[^\x20-\x7e\n]/.test(plain)){for(const c of plain)result.push([c,c==='\n'?0:1]);}else for(const {segment} of segments.segment(plain))result.push([segment,glyphWidth(segment)]);};
 for(const match of text.matchAll(escape)){add(text.slice(cursor,match.index));result.push([match[0],0]);cursor=match.index+match[0].length;}add(text.slice(cursor));return result;
}
// Keep terminal styles inside their column at hard and soft line boundaries.
function styleState(){
 const active=new Map();let link='';
 return {
  accept(code){
   if(code.startsWith('\x1b]8;')){const marker=code.indexOf(';',4);link=code.slice(marker+1).replace(/\x07$|\x1b\\$/,'')?code:'';return;}
   if(!/^\x1b\[[0-9;]*m$/.test(code))return;
   const values=code.slice(2,-1).split(';').map(Number);
   for(let i=0;i<values.length;i++){
    const n=values[i];if(n===0){active.clear();continue;}
    if([22,23,24,25,27,28,29,39,49,55].includes(n)){active.delete(n);continue;}
    let close=n===1||n===2?22:n===3?23:n===4||n===21?24:n===5||n===6?25:n===7?27:n===8?28:n===9?29:n>=30&&n<=38||n>=90&&n<=97?39:n>=40&&n<=48||n>=100&&n<=107?49:n===53?55:null;
    if(close){let sequence=[n];if(n===38||n===48){const count=values[i+1]===2?4:values[i+1]===5?2:0;sequence.push(...values.slice(i+1,i+count+1));i+=count;}active.set(close,'\x1b['+sequence.join(';')+'m');}
   }
  },
  close(){return (link?'\x1b]8;;\x1b\\':'')+[...active.keys()].reverse().map(n=>'\x1b['+n+'m').join('');},
  open(){return [...active.values()].join('')+link;}
 };
}
function wrap(text,columns){
 const source=tokens(text.normalize('NFC').replace(/\r\n/g,'\n'));
 const lines=[];let line='',used=0,content=false;const state=styleState();
 const push=()=>{lines.push(line.replace(/ +$/,'')+state.close());line=state.open();used=0;content=false;};
 for(let i=0;i<source.length;){
  const [value,size]=source[i];
  if(value==='\n'){push();i++;continue;}
  if(value===' '){let end=i;while(source[end]?.[0]===' ')end++;let word=0;for(let j=end;j<source.length&&source[j][0]!==' '&&source[j][0]!=='\n';j++)word+=source[j][1];
   if((used||content)&&word){if(used+(end-i)>=columns||Math.ceil((word-(columns-used-(end-i)))/columns)>Math.ceil(word/columns)-1)push();else{line+=' '.repeat(end-i);used+=end-i;}}i=end;continue;
  }
  if(size&&used&&used+size>columns)push();
  line+=value;used+=size;if(value[0]==='\x1b')state.accept(value);else content=true;i++;
 }
 lines.push(line);return lines;
}
module.exports={width,wrap,strip:stripVTControlCharacters};
