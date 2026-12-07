'use strict';
const path=require('node:path'),assert=require('node:assert/strict'),root=path.resolve(__dirname,'..');
const legacy=process.argv.includes('--legacy'),upstream=legacy?root+'/test/upstream.cjs':require.resolve('../../../scripts/type-is-conformance/node_modules/type-is');
const cases=[];
if(legacy){
 for(const [name,header,types] of [['legacy extension','application/json; charset=utf-8',['html','json']],['legacy suffix','application/problem+json',['+json']],['legacy wildcard','text/html',['*/*']]])cases.push({name,make(file){const api=require(file);return()=>api.is(header,types);},validate(value){assert.equal(value,require(upstream).is(header,types));}});
}else{
 for(const [name,header,types] of [['exact','application/json; charset=utf-8',['application/json']],['wildcard','text/html',['*/*']],['suffix','application/problem+json',['+json']],['parameters','application/json; charset=UTF-8; profile=one',['application/json; charset=utf-8; profile=one']],['unmatched','image/png',['text/html','json']],['invalid','text/@bad',['*/*']]])cases.push({name,make(file){const m=new (require(file).TypeIs)(types);return()=>m.is(header);},validate(value){assert.equal(value,new (require(upstream).TypeIs)(types).is(header));}});
 cases.push({name:'compile',make(file){const C=require(file).TypeIs;return()=>new C(['json','text/*','+json']);},validate(value){assert.equal(value.is('application/json'),'json');assert.equal(value.is('image/png'),undefined);}});
 cases.push({name:'compiled bare match',make(file){const fn=require(file).match('text/*');return()=>fn('text/html');},validate(v){assert.equal(v,true);}});
 cases.push({name:'request',make(file){const m=new (require(file).TypeIs)(['json']),req={headers:{'content-length':'1','content-type':'application/json'}};return()=>m.request(req);},validate(v){assert.equal(v,'json');}});
}
require('../../../scripts/bench-process.cjs').run({root,upstream,vpm:legacy?root+'/legacy.js':root,cases,files:['index.js','matching.cjs','legacy.js','package.json','bench/compare.cjs','../../scripts/type-is-conformance/package-lock.json','../../scripts/type-is-conformance/node_modules/type-is/dist/index.js','../../scripts/type-is-conformance/node_modules/content-type/dist/index.js','../vcontent-type/index.js','../vmedia-typer/index.js','../vmedia-typer/names.cjs','../vmime-types/index.js','../vmime-db/db.json','test/upstream.cjs','test/fixtures/type-is-2.1.0.cjs']}).catch(e=>{console.error(e);process.exitCode=1;});
