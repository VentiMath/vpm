'use strict';
const path = require('node:path');
const assert = require('node:assert/strict');
const {run} = require('../../../scripts/bench-process.cjs');
const root = path.resolve(__dirname, '..');
const name = require('../PROVENANCE.json').upstream.package;
const upstream = path.resolve(root,'../../scripts/firebase-admin-conformance/node_modules',name);
const files = ['index.js','package.json','PROVENANCE.json','bench/isolated.cjs',
  '../../scripts/firebase-admin-conformance/package-lock.json'];
assert.equal(require(path.join(upstream,'package.json')).version, require('../package.json').version);

const project = '{"projectId":"demo","numericProjectId":3279739563200103600}';
const cases = [
  {name:'Project metadata with 64-bit identifier',make(location) {
    const api = require(location);
    return () => api.parse(project);
  },validate(value) {assert.equal(value.numericProjectId.valueOf(),'3279739563200103600');}},
  {name:'Native bigint event',make(location) {
    const api = require(location)({useNativeBigInt:true});
    return () => api.parse('{"messageId":9007199254740993,"deliveryAttempt":1}');
  },validate(value) {
    assert.equal(value.messageId,9007199254740993n);
    assert.equal(value.deliveryAttempt,1);
  }},
  {name:'Ordinary metadata record',make(location) {
    const api = require(location);
    return () => api.parse('{"projectId":"example","enabled":true,"roles":["a","b"]}');
  },validate(value) {
    assert.equal(value.projectId,'example');
    assert.equal(value.enabled,true);
    assert.deepEqual(value.roles,['a','b']);
  }},
];
run({root, upstream, vpm: root, cases, files}).catch(error => {console.error(error); process.exitCode = 1;});
