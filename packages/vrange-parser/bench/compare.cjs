'use strict';
const assert=require('node:assert/strict'),path=require('node:path'),root=path.resolve(__dirname,'..');
const upstream=root+'/test/fixtures/range-parser-2.0.0.mjs',control=require(upstream),cases=[];
for(const [name,header] of [
 ['closed range','bytes=0-499'],['open range','bytes=9500-'],['suffix','bytes=-500'],
 ['8 separate ranges','bytes='+Array.from({length:8},(_,i)=>(i*100)+'-'+(i*100+49)).join(',')],
 ['mixed invalid and valid','bytes=0-49,invalid,20000-,100-199'],
 ['huge decimal endpoint','bytes=0-'+'9'.repeat(400)]
]){const expected=control.parse(10000,header);cases.push({name,make(file){const {parse}=require(file);return()=>parse(10000,header);},validate(value){assert.deepEqual(value,expected);}});}
for(const [name,ranges] of [['combine overlaps',Array.from({length:8},(_,i)=>({start:i*100,end:i*100+149}))],['combine disjoint',Array.from({length:8},(_,i)=>({start:i*100,end:i*100+49}))]]){
 const expected=control.combineRanges(ranges);cases.push({name,make(file){const {combineRanges}=require(file);return()=>combineRanges(ranges);},validate(value){assert.deepEqual(value,expected);}});
}
const input={type:'bytes',ranges:[{start:0,end:499},{start:900,end:999}]};
cases.push({name:'format two ranges',make(file){const {format}=require(file);return()=>format(input);},validate(value){assert.equal(value,control.format(input));}});
require('../../../scripts/bench-process.cjs').run({root,upstream,vpm:root,cases,files:['index.js','ranges.cjs','legacy.js','package.json','bench/compare.cjs','test/fixtures/range-parser-2.0.0.mjs']}).catch(e=>{console.error(e);process.exitCode=1;});
