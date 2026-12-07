'use strict';
const path=require('node:path'),assert=require('node:assert/strict');
const root=path.resolve(__dirname,'..');
const upstream=require('../test/fixtures/content-type-3.1.1.cjs');
const plain=x=>({...x,parameters:{...x.parameters}});
const cases=[
 ['type only','application/json'],
 ['charset','text/html; charset=utf-8'],
 ['mixed case',' Text/HTML; Charset="UTF-8"; Boundary=example '],
 ['type-is shortcut','application/json; charset=utf-8',{parameters:false}],
 ['quoted parameter','text/html; profile="compact,print"; charset=utf-8'],
 ['4 KiB quoted value','text/plain; note="'+'abc '.repeat(1024)+'"'],
 ['escaped quoted value','text/plain; note="'+'abc\\" def\\\\ '.repeat(64)+'"'],
 ['duplicate quoted value','text/plain; note=first; note="'+'abc '.repeat(1024)+'"'],
 ['Accept item','text/html; profile="a,b";q=0.8, application/json;q=0.9',{comma:true}],
].map(([name,header,options])=>{const expected=plain(upstream.parse(header,options));return{name,make(file){const {parse}=require(file);return()=>parse(header,options);},validate(value){assert.deepEqual(plain(value),expected);}};});
for(const [name,input] of [['format type',{type:'application/json'}],['format charset',{type:'text/html',parameters:{charset:'utf-8'}}],['format quoted',{type:'text/plain',parameters:{note:'a "quoted" value \\ with space'}}]]){const expected=upstream.format(input);cases.push({name,make(file){const {format}=require(file);return()=>format(input);},validate(value){assert.equal(value,expected);}});}
for(const [name,method,input] of [['type validation','isTypeValid','application/vnd.example+json'],['token validation','isTokenValid','charset']])cases.push({name,make(file){const fn=require(file)[method];return()=>fn(input);},validate(value){assert.equal(value,true);}});
require('../../../scripts/bench-process.cjs').run({root,upstream:root+'/test/fixtures/content-type-3.1.1.cjs',vpm:root,cases,files:['index.js','package.json','bench/compare.cjs','test/fixtures/content-type-3.1.1.cjs','test/fixtures/content-type-3.1.1.ts']}).catch(error=>{console.error(error);process.exitCode=1;});
