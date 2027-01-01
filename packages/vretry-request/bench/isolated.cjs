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

const cases = [200,403].map(statusCode => ({
  name:statusCode === 200 ? 'Storage callback success' : 'Non-retryable response',
  async:true,
  make(location) {
    const retry = require(location);
    const options = {request(query,reply) {
      queueMicrotask(() => reply(null,{statusCode},query.uri));
    }};
    return () => new Promise((resolve,reject) => retry({uri:'/storage/v1/b/demo'}, options,
      (error,response,body) => error ? reject(error) : resolve([response.statusCode, body])));
  },
  validate(value) {assert.deepEqual(value,[statusCode,'/storage/v1/b/demo']);},
}));
run({root, upstream, vpm: root, cases, files}).catch(error => {console.error(error); process.exitCode = 1;});
