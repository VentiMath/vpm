'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const {eastAsianWidth:w,eastAsianWidthType:t}=require(process.env.VPM_EAW_ENTRY||path.resolve(__dirname,'../index.cjs'));
test('six categories and ambiguous narrow-by-default policy',()=>{
 for(const [s,type,width] of [['A','narrow',1],['字','wide',2],['！','fullwidth',2],['｡','halfwidth',1],['\0','neutral',1],['⛣','ambiguous',1]]){assert.equal(t(s.codePointAt(0)),type);assert.equal(w(s.codePointAt(0)),width);}
 assert.equal(w('⛣'.codePointAt(0),{ambiguousAsWide:true}),2);
});
test('unassigned CJK ranges, private use and surrogate code points retain Unicode properties',()=>{
 for(const p of [0x20000,0x2fffd,0x30000,0x3fffd])assert.equal(t(p),'wide');
 for(const p of [0x2fffe,0x3ffff,0xd800,0x10ffff])assert.equal(t(p),'neutral');
 for(const p of [0xe000,0xf0000,0x10fffd]){assert.equal(t(p),'ambiguous');assert.equal(w(p,{ambiguousAsWide:true}),2);}
});
test('safe out-of-range integers are neutral, invalid numbers and other types throw',()=>{
 for(const p of [-Number.MAX_SAFE_INTEGER,-1,0x110000,Number.MAX_SAFE_INTEGER]){assert.equal(t(p),'neutral');assert.equal(w(p),1);}
 for(const p of [NaN,Infinity,-Infinity,0.5,Number.MAX_SAFE_INTEGER+1,undefined,null,{},[],new Number(65),'65',true,1n,Symbol()]){assert.throws(()=>w(p),TypeError);assert.throws(()=>t(p),TypeError);}
});
test('option access and truthiness follow the current public API',()=>{
 for(const v of [1,'yes',{},[]])assert.equal(w(0xa1,{ambiguousAsWide:v}),2);
 for(const v of [0,'',null,false,undefined])assert.equal(w(0xa1,{ambiguousAsWide:v}),1);
 assert.equal(w(0xa1,Object.create({ambiguousAsWide:true})),2);
 const error=new Error('option getter');assert.throws(()=>w(NaN,{get ambiguousAsWide(){throw error;}}),e=>e===error);
 assert.throws(()=>w(65,null),TypeError);
});
test('classification is code-point data, not grapheme layout',()=>{
 assert.equal(w(0x0301),1);assert.equal(w(0x0301,{ambiguousAsWide:true}),2);
 assert.equal(w(0x200d),1);assert.equal(w(0x1f600),2);
 // String-width must still handle combining marks, ZWJ emoji and controls.
});
