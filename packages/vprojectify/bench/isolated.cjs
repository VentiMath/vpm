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

const {replaceProjectIdToken: replace} = require('..');
function comparison(name, input, project) {
  const expected = replace(input(),project);
  return {name, make(location) {
    const substitute = require(location).replaceProjectIdToken;
    return () => substitute(input(),project);
  }, validate(value) { assert.deepEqual(value,expected); }};
}
const cases = [
  comparison('List objects by user prefix', () => ({prefix:'users/42/', pageToken:'next'}), 'project'),
  comparison('Replace upload project', () => ({metadata:{project:'{{projectId}}'}, name:'users/42/page.png'}), 'project'),
  comparison('Decorate resource URI', () => 'https://example.invalid/projects/{{projectId}}/objects', 'project'),
];
run({root, upstream, vpm: root, cases, files}).catch(error => {console.error(error); process.exitCode = 1;});
