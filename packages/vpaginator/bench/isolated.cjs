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

files.push('resource-stream.js','../vextend/index.js');
function listing(pages) {
  return {name:pages + ' page prefix listing', async:true, make(location) {
    const {paginator} = require(location);
    const options = {prefix:'uploads/'};
    const read = (query, reply) => {
      const page = Number(query.pageToken || 0);
      const next = page+1 < pages ? {...query,pageToken:String(page+1)} : null;
      reply(null,[{name:query.prefix+page}],next,{page});
    };
    return () => paginator.run_(paginator.parseArguments_([options]),read);
  }, validate([items,query]) {
    assert.deepEqual(items.map(file => file.name),Array.from({length:pages},(_,i) => 'uploads/'+i));
    assert.equal(query.prefix,'uploads/');
  }};
}
const cases = [listing(1),listing(4)];
run({root, upstream, vpm: root, cases, files}).catch(error => {console.error(error); process.exitCode = 1;});
