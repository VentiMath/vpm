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

const {Writable} = require('node:stream');
function upload(size) {
  const chunk = Buffer.alloc(size, 0xab);
  return {name:'Write '+size+' bytes before attachment', async:true, make(location) {
    const duplex = require(location);
    return () => new Promise((resolve,reject) => {
      let count = 0;
      const output = duplex();
      output.once('error',reject);
      output.once('finish',() => resolve(count));
      output.end(chunk);
      output.setWritable(new Writable({write(bytes, encoding, callback) {
        count += bytes.length;
        callback();
      }}));
    });
  }, validate(count) { assert.equal(count,size); }};
}
const cases = [upload(512), upload(131072)];
run({root, upstream, vpm: root, cases, files}).catch(error => {console.error(error); process.exitCode = 1;});
