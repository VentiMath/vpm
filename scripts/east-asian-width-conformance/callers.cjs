'use strict';
const fs=require('node:fs'),vm=require('node:vm'),path=require('node:path'),assert=require('node:assert/strict');
const own=require(process.env.VPM_EAW_ENTRY||path.resolve(__dirname,'../../packages/vget-east-asian-width/index.cjs')),upstream=require('get-east-asian-width');
function load(name,api){
 let calls=0;
 const source=fs.readFileSync(require.resolve(name),'utf8');
 assert.equal((source.match(/^import /gm)||[]).length,2);
 // Only module wiring is adapted; every branch of each caller is unchanged.
 const body=source.replace(/^import .*;\r?\n/gm,'').replace('export default function stringWidth','function stringWidth');
 const fn=vm.runInThisContext('(function(stripAnsi,eastAsianWidth){'+body+';return stringWidth;})',{filename:require.resolve(name)})(require('strip-ansi').default,(...args)=>{calls++;return api.eastAsianWidth(...args);});
 return {fn,calls:()=>calls};
}
const samples=['','ASCII build output','字 日本語 한국어','ＡＢＣ ｶﾀｶﾅ','∞ ± ⛣ Ω','👨‍👩‍👧‍👦 👍🏿 🇨🇦','e\u0301','\u0301','a\u200db','\x1b[31m红色\x1b[m','\x1b]8;;https://example.test\x07字\x1b]8;;\x07','\ud800','한','क्षि','กํา','\u0600123','\u{20000}\u{3fffd}\u{10fffd}'];
let seed=93;
const points=[0x61,0x301,0x200d,0x4e00,0x30ab,0xff21,0xff76,0x1f600,0x1100,0x1161,0x3a9,0xa1,0x1f3ff,0x20000];
for(let i=0;i<1000;i++){let s='';for(let j=0;j<12;j++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;s+=String.fromCodePoint(points[seed%points.length]);}samples.push(s);}
let comparisons=0;
for(const name of ['string-width','string-width-eight']){
 const a=load(name,own),b=load(name,upstream);
 for(const text of samples)for(const options of [{},{ambiguousIsNarrow:false},{countAnsiEscapeCodes:true}]){assert.equal(a.fn(text,options),b.fn(text,options),name+' '+JSON.stringify(text));comparisons++;}
 assert(a.calls()>1000);assert.equal(a.calls(),b.calls());
 console.log(name+': '+a.calls()+' actual width calls, unmodified caller body.');
}
console.log(comparisons+' string-width 9.0.0 / 8.1.0 caller comparisons pass.');
