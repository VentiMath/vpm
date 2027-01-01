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

const cases = [
  {name:'Storage listing options', make(location) {
    const merge = require(location);
    const defaults = {qs:{prefix:'uploads/',delimiter:'/'}, headers:{accept:'application/json'}};
    const page = {qs:{pageToken:'page 2'}, headers:{'x-goog-user-project':'demo'}};
    return () => merge(true, {}, defaults, page);
  }, validate(value) {
    assert.deepEqual(value.qs,{prefix:'uploads/',delimiter:'/',pageToken:'page 2'});
    assert.equal(value.headers.accept,'application/json');
    assert.equal(value.headers['x-goog-user-project'],'demo');
  }},
  {name:'HTTP retry defaults', make(location) {
    const merge = require(location);
    const defaults = {method:'GET', retryConfig:{retry:3, statusCodesToRetry:[[408,408],[500,599]]}};
    const input = {url:'https://example.invalid', params:{prefix:'archive/'}, retryConfig:{retry:1}};
    return () => merge(true, {}, defaults, input);
  }, validate(value) {
    assert.deepEqual(value.retryConfig,{retry:1, statusCodesToRetry:[[408,408],[500,599]]});
    assert.equal(value.params.prefix,'archive/');
  }},
];
run({root, upstream, vpm: root, cases, files}).catch(error => {console.error(error); process.exitCode = 1;});
