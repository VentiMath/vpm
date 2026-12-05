'use strict';
const path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),upstream=require.resolve('get-east-asian-width',{paths:[path.resolve(__dirname,'../../../scripts/east-asian-width-conformance')]}),vpm=root+'/index.cjs';
// 64 changing code points per invocation, with the same work in each process.
const groups=[
 ['ASCII width',Array.from({length:64},(_,i)=>[32+i,1,1,'narrow'])],
 ['CJK width',Array.from({length:64},(_,i)=>[0x4e00+i*17,2,2,'wide'])],
 ['mixed width',[[0x61,1,1,'narrow'],[0x4e00,2,2,'wide'],[0xff21,2,2,'fullwidth'],[0xff76,1,1,'halfwidth'],[0xa1,1,2,'ambiguous'],[0x1f600,2,2,'wide'],[0x200d,1,1,'neutral'],[0x20000,2,2,'wide']]],
 ['ambiguous wide',[[0xa1,1,2,'ambiguous'],[0x3a9,1,2,'ambiguous'],[0x301,1,2,'ambiguous'],[0x221e,1,2,'ambiguous'],[0xe000,1,2,'ambiguous'],[0x10fffd,1,2,'ambiguous'],[0x61,1,1,'narrow'],[0x1f600,2,2,'wide']]],
];
const cases=groups.map(([name,input])=>{const values=Array.from({length:64},(_,i)=>input[i%input.length]),wide=name==='ambiguous wide',expected=values.reduce((n,x)=>n+x[wide?2:1],0);return {name,make(file){const api=require(file),options={ambiguousAsWide:wide};let cursor=0;return()=>{let total=0;const start=cursor++&63;for(let i=0;i<64;i++)total+=api.eastAsianWidth(values[(start+i)&63][0],options);return total;};},validate(value){assert.equal(value,expected);}};});
const mixed=Array.from({length:64},(_,i)=>groups[2][1][i%8]);
cases.push({name:'mixed categories',make(file){const api=require(file);let cursor=0;return()=>{let total=0;const start=cursor++&63;for(let i=0;i<64;i++)total+=api.eastAsianWidthType(mixed[(start+i)&63][0]).length;return total;};},validate(value){assert.equal(value,mixed.reduce((n,x)=>n+x[3].length,0));}});
require('../../../scripts/bench-process.cjs').run({root,upstream,vpm,cases,files:['index.cjs','width-data.cjs','bench/compare.cjs','../../scripts/east-asian-width-conformance/package-lock.json']}).catch(e=>{console.error(e);process.exitCode=1});
