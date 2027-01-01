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

files.push('../vretry/index.js','../vretry/retry-operation.js');
const cases = [true,false].map(ok => ({
  name:ok ? 'Multipart completion' : 'Stop a rejected part', async:true,
  make(location) {
    const retry = require(location);
    const config = {retries:2, factor:1, maxTimeout:1000, maxRetryTime:10000};
    const denied = new Error('denied');
    return ok ? () => retry(async (_bail,attempt) => ({etag:'done',attempt}),config)
      : () => retry(bail => bail(denied),config).catch(e => e);
  },
  validate(result) {
    if (ok) assert.deepEqual(result,{etag:'done',attempt:1});
    else assert.equal(result.message,'denied');
  },
}));
run({root, upstream, vpm: root, cases, files}).catch(error => {console.error(error); process.exitCode = 1;});
