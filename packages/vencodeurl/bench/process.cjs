"use strict";
const path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const corpus=require('./corpus.cjs');
const cases=Object.entries(corpus).map(([name,rows])=>({name,make(file){const module=require(file);const encode=module.encodeUrl||module;let i=0;return()=>encode(rows[i++%rows.length].input);},validate(result){assert(rows.some(row=>row.output===result));}}));
require('../../../scripts/bench-process.cjs').run({root,upstream:process.env.LEGACY?path.join(root,'test/fixtures/encodeurl-2.0.0.cjs'):path.join(root,'test/fixtures/encodeurl-3.0.1.mjs'),vpm:path.join(root,process.env.LEGACY?'legacy.js':'index.js'),cases,files:['index.js','index.mjs','legacy.js','package.json','bench/process.cjs','bench/corpus.cjs','test/fixtures/encodeurl-3.0.1.mjs','test/fixtures/encodeurl-2.0.0.cjs']}).catch(error=>{console.error(error);process.exitCode=1;});
