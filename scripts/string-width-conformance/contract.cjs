'use strict';
const assert=require('node:assert/strict'),path=require('node:path');
const own=require(process.env.VPM_WIDTH_ENTRY||path.resolve(__dirname,'../../packages/vstring-width/index.cjs')),target=require('string-width').default;let count=0;
const parts=['a','Z',' ','\n','\t','字','가','ᄒ','ᅡ','ᆫ','\u115f','\u1160','\u200b','\u200d','\u0600','\u110bd','\u070f','\u034f','\u0301','\u0903','\u093e','क','्','ษ','ำ','±','Ω','ｶ','ﾞ','\u2028','\ud800','😀','🏻','👍','❤','\ufe0e','\ufe0f','\u20e3','🇨','🇦','1','#','\u{16d63}','\u{16d67}','\x1b[31m','\x1b[m'];
const options=[{}, {ambiguousIsNarrow:false}, {countAnsiEscapeCodes:true}];
function check(s){for(const opt of options){assert.equal(own(s,opt),target(s,opt),JSON.stringify({s,opt}));count++;}}
for(const a of parts)for(const b of parts)check(a+b);
let state=3423;
for(let i=0;i<10000;i++){let s='';for(let j=0;j<12;j++){state=(Math.imul(state,1664525)+1013904223)>>>0;s+=parts[state%parts.length];}check(s);}
for(const value of [null,undefined,{},[],42,1n,Symbol(),new String('x')])assert.equal(own(value),0);
for(const s of ['', 'a'])for(const opt of [null,0,false,'x',{},Object.create({ambiguousIsNarrow:false})]){let a,b;try{a=own(s,opt);}catch(e){a=e.name;}try{b=target(s,opt);}catch(e){b=e.name;}assert.equal(a,b);}
console.log(count+' mixed-script/options differential comparisons pass.');
