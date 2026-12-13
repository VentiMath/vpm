'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const fixture = 'test/fixtures/forwarded-0.2.0.cjs';
const peer = '127.0.0.1';
const list = n => Array.from({ length: n }, (_, i) => '10.1.0.' + i).join(', ');

function workload(name, header, legacy = false) {
  const headers = header === undefined ? {} : { 'x-forwarded-for': header };
  const req = { headers, [legacy ? 'connection' : 'socket']: { remoteAddress: peer } };
  // Time shared semantics only. A separate correctness suite exercises tabs.
  const expected = [peer, ...(header || '').split(',').map(s => s.trim()).filter(Boolean).reverse()];
  return {
    name,
    make(file) {
      const parse = require(file);
      return () => parse(req);
    },
    validate(actual) { assert.deepEqual(actual, expected); },
  };
}

const cases = [
  workload('absent'),
  workload('empty', ''),
  workload('one IPv4', '198.51.100.7'),
  workload('one IPv6', '2001:db8:1234::42'),
  workload('two hops', '198.51.100.7, 10.0.0.1'),
  workload('three hops', list(3)),
  workload('ten hops', list(10)),
  workload('100 hops', list(100)),
  workload('blank entries', ',  a,  , b , ,   ,'),
  workload('legacy connection', '198.51.100.7', true),
  workload('16 KiB opaque token', 'z'.repeat(16384)),
  workload('8 KiB padding', ' '.repeat(8192)),
];
require('../../../scripts/bench-process.cjs').run({
  root, vpm: root, upstream: path.resolve(root, fixture), cases,
  files: ['index.js', 'package.json', 'bench/compare.cjs', fixture],
}).catch(error => { console.error(error); process.exitCode = 1; });
