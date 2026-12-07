"use strict";
const path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..'),corpus=require('./corpus.cjs');
const cases=Object.entries(corpus).map(([name,rows])=>({name,make(file){const escape=require(file);let i=0;return()=>escape(rows[i++%rows.length].input);},validate(result){assert(rows.some(row=>row.output===result));}}));
require('../../../scripts/bench-process.cjs').run({root,upstream:path.join(root,'test/fixtures/escape-html-1.0.3.cjs'),vpm:path.join(root,'index.js'),cases,files:['index.js','package.json','bench/process.cjs','bench/corpus.cjs','test/fixtures/escape-html-1.0.3.cjs']}).catch(error=>{console.error(error);process.exitCode=1;});
