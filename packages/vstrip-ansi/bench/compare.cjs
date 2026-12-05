'use strict';
const path=require('node:path'),assert=require('node:assert/strict');const root=path.resolve(__dirname,'..'),upstream=require.resolve('strip-ansi',{paths:[path.resolve(__dirname,'../../../scripts/strip-ansi-conformance')]}),vpm=root+'/index.cjs';
const samples=[
 ['plain build message','VentiMath: checked 84 source files and generated the application bundle.','VentiMath: checked 84 source files and generated the application bundle.'],
 ['short color','\x1b[31mfailed\x1b[0m: input.txt','failed: input.txt'],
 ['colored lines',('\x1b[32mPASS\x1b[m problem \x1b[1m123\x1b[m\n').repeat(24),'PASS problem 123\n'.repeat(24)],
 ['hyperlinks',('\x1b]8;;https://example.test/a b\x1b\\Problem 123\x1b]8;;\x1b\\ ').repeat(12),'Problem 123 '.repeat(12)],
 ['colon colors',('\x1b[38:2::100:200:0mcolor\x1b[m ').repeat(16),'color '.repeat(16)],
 ['unterminated title','\x1b]0;'+('title;'.repeat(2500)),'\x1b]0;'+('title;'.repeat(2500))],
];
const cases=samples.map(([name,input,expected])=>{const inputs=Array.from({length:16},(_,i)=>'message '+i+': '+input),outputs=new Set(inputs.map((_,i)=>'message '+i+': '+expected));return {name,make(file){const loaded=require(file),strip=typeof loaded==='function'?loaded:loaded.default;let cursor=0;return()=>strip(inputs[cursor++&15]);},validate(value){assert(outputs.has(value));}};});
require('../../../scripts/bench-process.cjs').run({root,upstream,vpm,cases,files:['index.cjs','bench/compare.cjs','../../scripts/strip-ansi-conformance/package-lock.json']}).catch(e=>{console.error(e);process.exitCode=1});
