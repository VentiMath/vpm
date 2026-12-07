"use strict";
const path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),legacy=Boolean(process.env.LEGACY);
const tags=Array.from({length:32},(_,i)=>'"tag-'+i+'"').join(', ');
const res={etag:'"tag-31"','last-modified':'Tue, 20 Oct 2015 07:28:00 GMT'};
const response={getHeader(name){return res[name];}};
const rows=[['single matching tag','fresh',{'if-none-match':'"tag-31"'},true],['32 tags, last matches','fresh',{'if-none-match':tags},true],['32 tags, no match','fresh',{'if-none-match':tags.replace('tag-31','absent')},false],['modified-since','fresh',{'if-modified-since':'Wed, 21 Oct 2015 07:28:00 GMT'},true],['cache-control no-cache','fresh',{'if-none-match':'*','cache-control':'public, no-cache'},!legacy]];
if(!legacy)rows.push(['strong precondition','preconditionFailed',{'if-match':'"tag-31"'},false],['strong range','allowsRange',{'if-range':'"tag-31"'},true]);
const cases=rows.map(([name,method,headers,expected])=>({name,make(file){const api=require(file),fn=legacy?api:api[method],output=legacy?res:response;return()=>fn(headers,output);},validate(value){assert.equal(value,expected);}}));
// More than two date pairs force misses in VPM's bounded date cache.
if(!legacy){const pairs=Array.from({length:256},(_,i)=>{const value=new Date(Date.UTC(2020,0,1,0,0,i*2+1)).toUTCString(),last=new Date(Date.UTC(2020,0,1,0,0,i*2)).toUTCString();return [{ 'if-modified-since':value},{getHeader(){return last;}}];});cases.push({name:'rotating uncached date pairs',make(file){const fresh=require(file).fresh;let i=0;return()=>{const [h,r]=pairs[i++%pairs.length];return fresh(h,r);};},validate(value){assert.equal(value,true);}});}
require('../../../scripts/bench-process.cjs').run({root,upstream:path.join(root,legacy?'test/fixtures/fresh-2.0.0.cjs':'test/fixtures/fresh-3.0.0.mjs'),vpm:path.join(root,legacy?'legacy.js':'index.js'),cases,files:['index.js','tags.cjs','dates.cjs','legacy.js','package.json','bench/process.cjs','test/fixtures/fresh-2.0.0.cjs','test/fixtures/fresh-3.0.0.mjs']}).catch(error=>{console.error(error);process.exitCode=1;});
