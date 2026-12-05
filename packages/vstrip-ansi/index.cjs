'use strict';
// Recognition is independent of runtime-specific stripping and third-party
// regexes. Every probe advances; malformed control strings are scanned once.
const starts = /[\x1b\x90\x98\x9b\x9d-\x9f]/g;
const anyControl = /[\x1b\x90\x98\x9b\x9d-\x9f]/;
// CSI parameter, intermediate and final byte classes are disjoint. This hot
// path cannot eat a following string or need recursive regex backtracking.
// Complete OSC 8 strings can share the fast replacement with CSI. Excluding
// cancellation/introducer bytes prevents swallowing another control or text.
const commonControls = /(?:\x1b\[|\x9b)[0-?]*[ -/]*[@-~]|(?:\x1b\]|\x9d)8;[^\x07\x18\x1a\x1b\x80-\x9f]*(?:\x07|\x1b\\|\x9c)/g;
const oscBoundary = /[\x07\x18\x1a\x1b\x80-\x9f]/g;
const stringBoundary = /[\x18\x1a\x1b\x80-\x9f]/g;
const shortEscapes = new Set('0123456789ABCDEFGHIJKLMNOPRSTZcfghijklmnoqrstuy=><~|}');
function terminator(text,index,osc) {
  const code=text.charCodeAt(index);
  if(code===0x9c || osc&&code===7)return index+1;
  return code===27&&text.charCodeAt(index+1)===92 ? index+2 : 0;
}
function controlString(text,index,osc) {
  const boundary=osc?oscBoundary:stringBoundary;boundary.lastIndex=index;
  const found=boundary.exec(text);
  return found ? terminator(text,found.index,osc)||~found.index : ~text.length;
}
function csi(text,index) {
  let i=index,c=text.charCodeAt(i);
  while(c>=0x30&&c<=0x3f)c=text.charCodeAt(++i);
  while(c>=0x20&&c<=0x2f)c=text.charCodeAt(++i);
  return c>=0x40&&c<=0x7e ? i+1 : ~i;
}
function palette(text,index) {
  let end=index;
  if(text[index]==='R')end++;
  else if(text[index]==='P'){
    end=index+8;if(end>text.length)return 0;
    for(let i=index+1;i<end;i++){const c=text.charCodeAt(i);if(!(c>=48&&c<=57||c>=65&&c<=70||c>=97&&c<=102))return 0;}
  }else return 0;
  return terminator(text,end,true)||end;
}
function stripAnsi(text) {
  if(typeof text!=='string')throw new TypeError('Expected a `string`, got `'+typeof text+'`');
  if(!anyControl.test(text))return text;
  // Strip only complete common controls provisionally. If another introducer
  // remains, reparse the original: deleting an inner sequence can otherwise
  // turn a cancelled outer string into a valid string and lose visible text.
  const common=text.replace(commonControls,'');
  if(!anyControl.test(common))return common;
  return scan(text);
}
function scan(text,visit) {
  starts.lastIndex=0;
  let match,kept=0,result='';
  while((match=starts.exec(text))){
    const at=match.index,code=text.charCodeAt(at);let end=0,resume=at+1;
    if(code===0x9b)end=csi(text,at+1);
    else if(code!==27)end=controlString(text,at+1,code===0x9d);
    else{
      const next=text.charCodeAt(at+1),letter=text[at+1];
      if(next===91)end=csi(text,at+2);
      else if(next===93)end=palette(text,at+2)||controlString(text,at+2,true);
      else if(next===80||next===88||next===94||next===95||next===107){
        end=controlString(text,at+2,false);
        // P and k are also complete two-byte escapes when no terminated
        // string follows, matching the supported strip-ansi vocabulary.
        if(end<0&&shortEscapes.has(letter)){resume=~end;end=at+2;}
      }else if(next>=0x20&&next<=0x2f){
        let i=at+2,c=text.charCodeAt(i);while(c>=0x20&&c<=0x2f)c=text.charCodeAt(++i);
        end=c>=0x30&&c<=0x7e ? i+1 : ~i;
      }else if(shortEscapes.has(letter))end=at+2;
    }
    if(end>0){if(visit)visit(at,end);else result+=text.slice(kept,at);kept=end;starts.lastIndex=Math.max(end,resume);}
    else if(end<0)starts.lastIndex=Math.max(at+1,~end);
  }
  return kept ? result+text.slice(kept) : text;
}
// Layout must preserve control bytes while measuring only the visible pieces.
stripAnsi.segments=function segments(text){
  if(typeof text!=='string')throw new TypeError('Expected a `string`, got `'+typeof text+'`');
  const parts=[];let cursor=0;
  scan(text,(start,end)=>{if(start>cursor)parts.push([text.slice(cursor,start),false]);parts.push([text.slice(start,end),true]);cursor=end;});
  if(cursor<text.length)parts.push([text.slice(cursor),false]);
  return parts;
};
module.exports=stripAnsi;
