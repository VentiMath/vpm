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

function wrap(name, method, call, expected) {
  return {name, async:true, make(location) {
    const wrapped = require(location).promisify(method);
    return () => call(wrapped);
  }, validate(result) { assert.deepEqual(result, expected); }};
}
const metadata = {name:'users/42/page.png'};
const response = {statusCode:200};
const cases = [
  wrap('Metadata and response', cb => cb(null,metadata,response), fn => fn(), [metadata,response]),
  wrap('List files by prefix', (query,cb) => cb(null,[query.prefix + 'page.png'],null,response),
    fn => fn({prefix:'users/42/'}), [['users/42/page.png'],null,response]),
  wrap('Read URL tuple', (options,cb) => cb(null,options.action), fn => fn({action:'read'}), ['read']),
];
run({root, upstream, vpm: root, cases, files}).catch(error => {console.error(error); process.exitCode = 1;});
