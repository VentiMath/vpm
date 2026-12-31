'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const upstream = require.resolve('../../../scripts/qs-conformance/node_modules/qs');
const settings = require('./inputs.cjs');
const fields = value => ({ defaultSettings: JSON.stringify(value), strictNullHandling: true });
const queries = settings.map(value => require(upstream).stringify(fields(value)));
const options = { ignoreQueryPrefix: true };
const cases = [
  ['Share settings', (qs, i) => qs.stringify(fields(settings[i])), queries],
  ['Read settings', (qs, i) => JSON.parse(qs.parse('?' + queries[i], options).defaultSettings), settings],
  ['Settings round trip', (qs, i) => {
    const url = '?' + qs.stringify(fields(settings[i]));
    return JSON.parse(qs.parse(url, options).defaultSettings);
  }, settings]
].map(([name, work, expected]) => ({
  name,
  make(file) {
    const lib = require(file);
    for (let i = 0; i < settings.length; i++) assert.deepEqual(work(lib, i), expected[i]);
    let index = 0;
    return () => work(lib, index++ % settings.length);
  },
  validate(result) { assert(expected.some(value => require('node:util').isDeepStrictEqual(value, result))); }
}));
require('../../../scripts/bench-process.cjs').run({
  root, upstream, vpm: root, cases,
  files: ['index.js', 'lib', 'package.json', 'bench/settings.cjs', 'bench/inputs.cjs',
    '../../scripts/qs-conformance/package-lock.json']
}).catch(error => { console.error(error); process.exitCode = 1; });
