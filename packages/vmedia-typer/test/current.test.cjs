'use strict';
const assert=require('node:assert/strict'),{test}=require('node:test');
const root=process.env.VPM_MEDIA_TYPER_ENTRY||'..',media=require(root),legacy=require(root+'/legacy');
const original=require('./fixtures/media-typer-2.0.0.mjs');
test('current bare API and explicit legacy whitespace adapter are distinct',()=>{
 for(const value of [' text/html','text/html ','\ttext/html','text/html\t']) {assert.equal(media.test(value),false);assert.throws(()=>media.parse(value),TypeError);}
 assert.equal(legacy.test(' text/html '),true);
 assert.throws(()=>media.format({type:'text',subtype:'html',suffix:null}),TypeError);
 assert.equal(legacy.format({type:'text',subtype:'html',suffix:null}),'text/html');
});
test('every code unit is validated before case conversion and trailing newlines are rejected',()=>{
 for(let n=0;n<65536;n++)for(const value of ['a'+String.fromCharCode(n)+'/b','a/b'+String.fromCharCode(n)+'c'])assert.equal(media.test(value),original.test(value),JSON.stringify(value));
 assert.equal(original.test('text/html\n'),false);assert.equal(media.test('text/html\n'),false);
});
test('current parser and formatter preserve generated accepted names and valid lengths',()=>{
 let seed=7;const next=()=>seed=(Math.imul(seed,1664525)+1013904223)>>>0,chars='Abc09!#$&^_.+-';
 for(let i=0;i<10000;i++){let s='a';for(let j=next()%126;j>0;j--)s+=chars[next()%chars.length];const v='Application/'+s;assert.deepEqual(media.parse(v),original.parse(v));assert.equal(media.format(media.parse(v)),v.toLowerCase());}
 const bad={type:'text',subtype:'x'.repeat(127),suffix:'json'};assert.equal(original.test(original.format(bad)),false);assert.throws(()=>media.format(bad),TypeError);
 for(const v of ['text/x+','text/x+!foo','text/x+.a'])assert.equal(media.format(media.parse(v)),v);
});
test('current native ESM named and CommonJS exports retain identity',async()=>{
 const esm=await import(require('node:url').pathToFileURL(require.resolve(root)).href);assert.equal(esm.default,media);for(const k of ['test','parse','format'])assert.equal(esm[k],media[k]);
});
