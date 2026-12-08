"use strict";
const assert=require('node:assert/strict'),{test}=require('node:test'),path=require('node:path');
const entry=process.env.VPM_VARY_ENTRY || path.resolve(__dirname,'..');
const api=require(entry),control=require('./fixtures/vary-2.0.0.mjs');
test('current comparison fixture has the recorded upstream hash', () => {
 const source=require('../PROVENANCE.json').comparisonFixture;
 const actual=require('node:crypto').createHash('sha256').update(require('node:fs').readFileSync(path.resolve(__dirname,'..',source.path))).digest('hex');
 assert.equal(actual,source.sha256);
});
test('current empty fields are no-ops and numeric zero headers are preserved',()=>{
 for(const field of ['', ' ,\t, ', []]) assert.equal(api.append('Accept',field),'Accept');
 assert.throws(()=>require(entry+'/legacy').append('Accept',''),TypeError);
 const response={value:0,getHeader(){return this.value;},setHeader(name,value){this.value=value;}};
 api.vary(response,'Origin');assert.equal(response.value,'0, Origin');
});
test('parse exposes existing malformed members; format validates new names without deduplicating',()=>{
 assert.deepEqual(api.parse(' ,\tOrigin, Bad Name, \0X \tY\u00a0 ,'),['Origin','Bad Name','\0X \tY\u00a0']);
 assert.equal(api.format(['Origin','origin','*','Accept']),'Origin, origin, *, Accept');
 for(const fields of [new Array(1),[''],['Bad Name'],['é'],['A\r\nB']])assert.throws(()=>api.format(fields),TypeError);
 assert.throws(()=>api.append('A\r\nB','Origin'),TypeError);
 assert.throws(()=>api.append('*',['*','Bad Name']),TypeError);
});
test('generated current list operations agree with upstream',()=>{
 let seed=90210;const next=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n);
 const pool=['Accept','Origin','accept','*','__proto__','constructor','X-Foo'];
 for(let i=0;i<3000;i++){
  const fields=Array.from({length:next(10)},()=>pool[next(pool.length)]),header=Array.from({length:next(10)},()=>pool[next(pool.length)]).join(',\t');
  assert.equal(api.append(header,fields),control.append(header,fields));
  assert.deepEqual(api.parse(header),control.parse(header));
  assert.equal(api.format(fields),control.format(fields));
 }
});
test('current format snapshots getter values and length exactly once',()=>{
 const fields=['Origin','Accept'];let reads=0;
 Object.defineProperty(fields,0,{get(){assert.equal(++reads,1);fields.push('Bad Name');return 'Origin';}});
 assert.equal(api.format(fields),'Origin, Accept');
});
test('current named exports and legacy callable resolve through installed entries',async()=>{
 const esm=await import(require('node:url').pathToFileURL(entry+'/index.js').href);
 for(const key of ['parse','format','append','vary'])assert.equal(esm[key],api[key]);
 assert.equal(typeof require(entry+'/legacy'),'function');
});
