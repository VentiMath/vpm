'use strict';
const {test}=require('node:test'),assert=require('node:assert/strict'),path=require('node:path');
const width=require(process.env.VPM_WIDTH_ENTRY||path.resolve(__dirname,'../index.cjs'));
test('ASCII, CJK, graphemes, emoji and ambiguous widths',()=>{for(const [s,n] of [['abc',3],['字',2],['e\u0301',1],['👨‍👩‍👧‍👦',2],['🇨🇦',2],['\u115fᅡ',2],['क्\u200dष',1],['±',1]])assert.equal(width(s),n);assert.equal(width('±',{ambiguousIsNarrow:false}),2);});
test('C1-only control strings do not occupy columns',()=>{for(const s of ['\x9d8;;https://example.test\x9clink\x9d8;;\x9c','\x90opaque\x9clink'])assert.equal(width(s),4);assert.equal(width('\x9dtitle\x07x'),1);});
test('control bytes inside graphemes strip before segmentation',()=>{assert.equal(width('e\x1b[31m\u0301'),1);assert.equal(width('\x1b[31m',{countAnsiEscapeCodes:true}),4);assert.equal(width('\x1b]8;;uri\x1b[31mvisible\x07end'),']8;;urivisibleend'.length);});
test('empty and nonstring inputs stay compatible and options retain access semantics',()=>{for(const s of ['',null,42,undefined,{},[],1n,Symbol()])assert.equal(width(s,null),0);assert.throws(()=>width('a',null),TypeError);let calls=0;assert.equal(width('abc',{get ambiguousIsNarrow(){calls++;return true;}}),3);assert.equal(calls,1);});
test('long clusters and plain text avoid recursive work',()=>{assert.equal(width('x'.repeat(1000000)),1000000);assert.equal(width('\u034f'.repeat(100000)+'\u0903'),1);assert.equal(width('a'+'🏻'.repeat(10000)),20001);});
