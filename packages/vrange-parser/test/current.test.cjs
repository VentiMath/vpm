"use strict";
const assert = require('node:assert/strict'), {test} = require('node:test');
const path = require('node:path'), entry = process.env.VPM_RANGE_PARSER_ENTRY || path.resolve(__dirname, '..');
const api = require(entry), control = require('./fixtures/range-parser-2.0.0.mjs');
test('current comparison fixture has the recorded upstream hash', () => {
 const source=require('../PROVENANCE.json').comparisonFixture;
 const actual=require('node:crypto').createHash('sha256').update(require('node:fs').readFileSync(path.resolve(__dirname,'..',source.path))).digest('hex');
 assert.equal(actual,source.sha256);
});
test('current parse preserves valid members and reports both categories of failure', () => {
  assert.deepEqual(api.parse(10, 'bytes=0-2,7x-9,20-30,5-6'), {code:3,type:'bytes',ranges:[{start:0,end:2},{start:5,end:6}]});
  assert.equal(require(entry+'/legacy')(10, 'bytes=0-2,7x-9'), -2);
  assert.equal(api.parse(10, 'bytes=8-2').code, 1);
  assert.equal(require(entry+'/legacy')(10, 'bytes=8-2'), -1);
  assert.deepEqual(api.parse(0, 'bytes=-1'), {code:0,type:'bytes',ranges:[]});
  assert.equal(require(entry+'/legacy')(0, 'bytes=-1'), -1);
});
test('generated mixed headers agree with current upstream, including huge and malformed decimals', () => {
  let seed=10191; const next=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n);
  const parts=['0-0','1-4','9-2','-0','-10','12-','-','x-','5-1x','9007199254740993-9007199254740992','9'.repeat(400)+'-','0-'+'9'.repeat(400),'', '  ', '\t2-3\t'];
  for(let i=0;i<5000;i++) {
    const size=next(20), header='Bytes='+Array.from({length:next(8)+1},()=>parts[next(parts.length)]).join(',');
    const actual=api.parse(size,header);assert.deepEqual(actual,control.parse(size,header),header);
    if(actual.ranges.length) assert.deepEqual(api.parse(size,api.format(actual)),{...actual,code:0});
  }
});
test('invalid units and untrusted inputs cannot be coerced into protocol syntax', () => {
  let coercions=0; const evil={toString(){coercions++;throw Error('coerced');}};
  for(const type of ['', 'bytes ', 'é', 'bad\r\nX: y']) assert.equal(api.parse(10,type+'=0-1').code,1);
  assert.throws(()=>api.parse(evil,'bytes=0-1'),TypeError);assert.throws(()=>api.parse(10,evil),TypeError);
  assert.throws(()=>api.format({type:evil,ranges:[]}),TypeError);assert.equal(coercions,0);
  assert.equal(api.parse(10, 'bytes=0-'+'9'.repeat(400)+'x').code,1);
});
test('format and combine snapshot accessors once and reject unsafe or sparse inputs', () => {
  for(const fn of [api.combineRanges, ranges=>api.format({type:'bytes',ranges})]) {
    let starts=0, ends=0;
    assert.doesNotThrow(()=>fn([{get start(){assert.equal(++starts,1);return 0;},get end(){assert.equal(++ends,1);return 1;}}]));
    for(const ranges of [new Array(1), [null], [{start:NaN,end:1}], [{start:0,end:Infinity}], [{start:2,end:1}], [{start:-1,end:2}]]) assert.throws(()=>fn(ranges),TypeError);
  }
  const frozen=Object.freeze([Object.freeze({start:9,end:11}),Object.freeze({start:1,end:3}),Object.freeze({start:0,end:10})]);
  assert.deepEqual(api.combineRanges(frozen),[{start:0,end:11,index:0}]);
});
test('current named exports and legacy callable resolve through installed entries', async () => {
  const esm=await import(require('node:url').pathToFileURL(entry+'/index.js').href);
  for(const key of ['parse','format','combineRanges']) assert.equal(esm[key],api[key]);
  assert.equal(typeof require(entry+'/legacy'),'function');
});
