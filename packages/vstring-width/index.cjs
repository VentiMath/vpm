'use strict';
const strip=require('vstrip-ansi');
const {eastAsianWidth}=require('vget-east-asian-width');
const segmenter=new Intl.Segmenter('en',{granularity:'grapheme'});
const ascii=/[^\x20-\x7e]/;
const simple=/[^\x20-\x7e\u4e00-\u9fff\uac00-\ud7a3]/;
const control=/[\x1b\x90\x98\x9b\x9d-\x9f]/;
const hidden=/[\p{Default_Ignorable_Code_Point}\p{Control}\p{Nonspacing_Mark}\p{Enclosing_Mark}\p{Format}]/u;
const printable=/[^\p{Default_Ignorable_Code_Point}\p{Control}\p{Nonspacing_Mark}\p{Enclosing_Mark}[\p{Format}--[\u0600-\u0605\u06dd\u0890\u0891\u08e2\u{110bd}\u{110cd}]]]/v;
const emoji=/^(?:\p{RGI_Emoji}|\p{Regional_Indicator}{1,2}|[0-9#*]\uFE0F)/v;
const pictographAfterJoin=/\u200d\p{Extended_Pictographic}/u;
const emojiPresentation=/\p{Emoji_Presentation}/u;
const modifierBase=/\p{Emoji_Modifier_Base}/u;
function prepend(p){return p>=0x600&&p<=0x605||p===0x6dd||p===0x890||p===0x891||p===0x8e2||p===0x110bd||p===0x110cd;}
function hangul(p){return p>=0x1100&&p<=0x11ff||p>=0xa960&&p<=0xa97c||p>=0xac00&&p<=0xd7a3||p>=0xd7b0&&p<=0xd7c6||p>=0xd7cb&&p<=0xd7fb;}
function cluster(text,options){
 if(text.length===1)return printable.test(text)?eastAsianWidth(text.charCodeAt(0),options):0;
 let offset=0,prefix=0;
 while(offset<text.length){const p=text.codePointAt(offset);if(!prepend(p))break;prefix++;offset+=p>0xffff?2:1;}
 const body=text.slice(offset),first=body.search(printable);
 if(first<0)return prefix;
 const visible=body.slice(first),point=visible.codePointAt(0);
 if(body.length===1){const w=eastAsianWidth(point,options);return w+(w>=2?0:prefix);}
 // Select the terminal's cluster policy, then walk its code points once.
 const textStyle=point<=0xffff&&visible.charCodeAt(1)===0xfe0e&&emojiPresentation.test(visible[0]);
 const match=textStyle?null:emoji.exec(visible);
 const joined=textStyle?null:pictographAfterJoin.exec(visible);
 const syllable=hangul(body.codePointAt(0));
 if(textStyle)return 1+prefix;
 if(!syllable&&match&&match[0].length===visible.length)return 2;
 let fixed=textStyle?1:syllable?eastAsianWidth(body.codePointAt(0),options):match||joined?2:0;
 const tailFrom=syllable?Math.max(0,1-first):match?match[0].length:joined?joined.index+1:Infinity;
 let sum=0,afterJoin=false,previous=body[first-1]||'',index=0;
 for(const char of visible){
  const p=char.codePointAt(0);
  if(fixed){if(!textStyle&&index>=tailFrom&&p>=0x1f3fb&&p<=0x1f3ff&&previous!=='\u200d'&&!modifierBase.test(previous))fixed+=2;}
  else if(p===0x200d)afterJoin=true;
  else if(!afterJoin&&(!hidden.test(char)||prepend(p)))sum+=eastAsianWidth(p,options);
  previous=char;index+=char.length;
 }
 const result=fixed||sum;
 const absorbs=result>=2&&(eastAsianWidth(point,options)===2||match||joined);
 return result+(absorbs?0:prefix);
}
function stringWidth(input,options={}){
 if(typeof input!=='string'||input.length===0)return 0;
 const {ambiguousIsNarrow=true,countAnsiEscapeCodes=false}=options;
 const text=!countAnsiEscapeCodes&&control.test(input)?strip(input):input;
 if(!ascii.test(text))return text.length;
 if(!simple.test(text)){let n=text.length;for(let i=0;i<text.length;i++)if(text.charCodeAt(i)>126)n++;return n;}
 const wide={ambiguousAsWide:!ambiguousIsNarrow};let total=0;
 // ICU versions differ on Kirat Rai vowel composition. A run forms one glyph.
 const normalized=text.toWellFormed().replace(/[\u{16d63}-\u{16d6a}]{2,}/gu,run=>String.fromCodePoint(run.codePointAt(0)));
 for(const {segment} of segmenter.segment(normalized))total+=cluster(segment,wide);
 return total;
}
module.exports=stringWidth;
