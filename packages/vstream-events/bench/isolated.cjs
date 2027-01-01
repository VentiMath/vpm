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

const {PassThrough} = require('node:stream');
const {EventEmitter} = require('node:events');
function direction(first) {
  return {name:'Notify starting with '+first,make(location) {
    const decorate = require(location);
    return () => {
      let calls = 0;
      const stream = new EventEmitter();
      stream._read = stream._write = () => { calls++; };
      stream.on('reading',() => { calls += 10; });
      stream.on('writing',() => { calls += 100; });
      decorate(stream);
      if (first === 'read') {stream._read(); stream._write();}
      else {stream._write(); stream._read();}
      return calls;
    };
  },validate(value) {assert.equal(value,112);}};
}
const cases = [direction('read'),direction('write'),
  {name:'Decorate native stream',make(location) {
    const decorate = require(location);
    return () => decorate(new PassThrough());
  },validate(stream) {assert(stream instanceof PassThrough);}},
];
run({root, upstream, vpm: root, cases, files}).catch(error => {console.error(error); process.exitCode = 1;});
