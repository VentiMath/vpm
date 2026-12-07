'use strict';
const path=require('node:path'),assert=require('node:assert/strict'),root=path.resolve(__dirname,'..');
const cases=[];
for(const [name,method,value] of [
 ['test lowercase','test','application/json'],['test uppercase','test','APPLICATION/JSON'],
 ['test long','test','application/'+'x'.repeat(120)],['test invalid','test','text/@bad'],
 ['parse short','parse','text/html'],['parse suffix','parse','application/vnd.example+json'],
 ['parse mixed case','parse','Application/Problem+JSON'],['format','format',{type:'text',subtype:'html'}]
])cases.push({name,make(file){const fn=require(file)[method];return()=>fn(value);},validate(result){assert.deepEqual(result,require('../test/fixtures/media-typer-2.0.0.mjs')[method](value));}});
require('../../../scripts/bench-process.cjs').run({root,upstream:root+'/test/fixtures/media-typer-2.0.0.mjs',vpm:root,cases,files:['index.js','names.cjs','legacy.js','package.json','bench/compare.cjs','test/fixtures/media-typer-2.0.0.mjs']}).catch(e=>{console.error(e);process.exitCode=1;});
