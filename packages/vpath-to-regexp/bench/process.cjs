'use strict';
const path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const upstream=path.join(root,'test/fixtures/path-to-regexp-8.4.2.cjs');
const vpm=path.join(root,'index.js');
const corpus=require('./process-corpus.json');
const cases=[];
// Construction and steady-state operations remain separate. Frozen expected
// results avoid loading the competing implementation into a timed worker.
const selected=new Set(['parse / parameters','parse / optional','parse / long','regexp / parameters','regexp / optional','regexp / wildcard','regexp / 32 alternatives','regexp / path array','matcher build / parameter','match / parameter','match / percent decoding','match / wildcard','match / prefix','match / long failure','template build / optional','generate / optional','generate / wildcard','stringify / parameters']);
require('./workloads.cjs')((name,inputs,setup,_iterations,consume)=>{
 if(!selected.has(name))return;
 const expected=corpus[name];assert(expected,name);
 cases.push({name,make(file){const fn=setup(require(file));let i=0;return()=>{const index=i++%inputs.length;return {index,value:fn(inputs[index])};};},validate(result){assert.deepEqual(JSON.parse(JSON.stringify(consume?consume(result.value):result.value)),expected[result.index],name);}});
},s=>corpus.parsed[s]);
require('../../../scripts/bench-process.cjs').run({root,upstream,vpm,cases,files:['index.js','regex.cjs','package.json','bench/process.cjs','bench/workloads.cjs','bench/process-corpus.json','test/fixtures/path-to-regexp-8.4.2.cjs']}).catch(error=>{console.error(error);process.exitCode=1;});
