'use strict';
const path = require('node:path');
const assert = require('node:assert/strict');
const {run} = require('../../../scripts/bench-process.cjs');
const root = path.resolve(__dirname, '..');
const name = require('../PROVENANCE.json').upstream.package;
const upstream = path.resolve(root,'../../scripts/firebase-admin-conformance/node_modules',name);
const files = ['index.js','package.json','PROVENANCE.json','bench/isolated.cjs',
  '../../scripts/firebase-admin-conformance/package-lock.json'];
assert.equal(require(path.join(upstream,'package.json')).version, '7.1.4');

const cases = ['http:', 'https:'].map(protocol => ({
  name: protocol === 'http:' ? 'Forward pool name' : 'TLS pool name',
  make(location) {
    const {Agent} = require(location);
    const agent = new Agent({keepAlive:true,maxSockets:4});
    const targets = Array.from({length:64}, (_,i) => ({
      host:'bucket-'+i+'.example.invalid', port:protocol === 'http:' ? 80 : 443, protocol,
    }));
    let cursor = 0;
    return () => agent.getName(targets[cursor++ & 63]);
  },
  validate(value) {assert.match(value, /^bucket-[0-9]+[.]example[.]invalid:/); assert.ok(value.includes(protocol === 'http:' ? ':80:' : ':443:'));},
}));
run({root, upstream, vpm: root, cases, files}).catch(error => {console.error(error); process.exitCode = 1;});
