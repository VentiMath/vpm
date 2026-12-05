'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const own=require(process.env.VPM_EAW_ENTRY||path.resolve(__dirname,'../../packages/vget-east-asian-width/index.cjs')),control=require('get-east-asian-width');
// Independently read every explicit normative range, including neutral ranges.
const names={N:'neutral',Na:'narrow',A:'ambiguous',H:'halfwidth',W:'wide',F:'fullwidth'};
const expected=new Array(0x110000).fill('neutral');
for(const line of fs.readFileSync(__dirname+'/unicode/EastAsianWidth.txt','utf8').split('\n')){
 const clean=line.split('#')[0].trim();if(!clean)continue;
 const [span,property]=clean.split(';').map(x=>x.trim()),[first,last=first]=span.split('..');
 expected.fill(names[property],parseInt(first,16),parseInt(last,16)+1);
}
let comparisons=0;
for(let point=0;point<expected.length;point++){
 const type=own.eastAsianWidthType(point),width=own.eastAsianWidth(point),ambiguous=own.eastAsianWidth(point,{ambiguousAsWide:true});
 assert.equal(type,expected[point],'Unicode '+point.toString(16));
 assert.equal(type,control.eastAsianWidthType(point),'upstream type '+point.toString(16));
 assert.equal(width,control.eastAsianWidth(point),'width '+point.toString(16));
 assert.equal(ambiguous,control.eastAsianWidth(point,{ambiguousAsWide:true}),'ambiguous '+point.toString(16));comparisons+=4;
}
function outcome(fn){try{return {value:fn()};}catch(e){return {error:e.name};}}
for(const point of [-Number.MAX_SAFE_INTEGER,-1,0x110000,Number.MAX_SAFE_INTEGER,NaN,Infinity,0.5,null,undefined,'字',1n,Symbol()]){
 assert.deepEqual(outcome(()=>own.eastAsianWidthType(point)),outcome(()=>control.eastAsianWidthType(point)));comparisons++;
 for(const options of [undefined,null,{},false,0,'s',{ambiguousAsWide:true},{ambiguousAsWide:'yes'},Object.create({ambiguousAsWide:true})]){
  assert.deepEqual(outcome(()=>own.eastAsianWidth(point,options)),outcome(()=>control.eastAsianWidth(point,options)));comparisons++;
 }
}
console.log(`${comparisons} checks: every Unicode code point against normative Unicode 18 data and upstream 1.7.0, plus input/options contracts.`);
