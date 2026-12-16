'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const upstream = require('../test/upstream.cjs');
const root = path.resolve(__dirname, '..');
const flat = Object.fromEntries(Array.from({ length: 20 }, (_, i) => ['field' + i, 'value' + i]));
const nested = { user: { name: 'Ada', address: { city: 'London', zip: '12345' } }, tags: ['math', 'code'], active: true };
const unicode = { title: 'café 日本 💩'.repeat(20), message: 'hello & world = ?'.repeat(20) };
const large = { items: Array.from({ length: 100 }, (_, i) => ({ id: i, name: 'item ' + i })) };
const cases = [
  ['parse / short flat', 'parse', 'a=1&b=two&c=hello+world'],
  ['parse / 20 fields', 'parse', upstream.stringify(flat)],
  ['parse / nested arrays', 'parse', upstream.stringify(nested)],
  ['parse / Unicode', 'parse', upstream.stringify(unicode)],
  ['parse / repeated conflicts', 'parse', 'a[b]=x&a=y&a=z&a[c]=q&a[]=r&a[0]=s'],
  ['parse / strict limits', 'parse', upstream.stringify(nested), { depth: 5, parameterLimit: 100, arrayLimit: 20, strictDepth: true, throwOnLimitExceeded: true }],
  ['stringify / short flat', 'stringify', { a: '1', b: 'two', c: 'hello world' }],
  ['stringify / 20 fields', 'stringify', flat],
  ['stringify / nested arrays', 'stringify', nested],
  ['stringify / Unicode', 'stringify', unicode],
  ['stringify / WHATWG', 'stringify', unicode, { format: 'WHATWG' }],
  ['stringify / lone surrogates', 'stringify', { value: 'before\ud800middle\udfffend' }],
  ['stringify / 100 objects', 'stringify', large],
  ['stringify / comma array', 'stringify', { a: Array.from({ length: 20 }, (_, i) => 'item ' + i) }, { arrayFormat: 'comma' }],
];
require('../../../scripts/bench-process.cjs').run({
  root, upstream: require.resolve('../test/upstream.cjs'), vpm: root,
  cases: cases.map(([name, method, input, options]) => ({
    name,
    make(file) {
      const lib = require(file);
      return () => lib[method](input, options);
    },
    validate(result) { assert.deepEqual(result, upstream[method](input, options)); },
  })),
  files: ['index.js', 'lib', 'package.json', 'bench/compare.cjs', 'test/upstream.cjs', 'test/fixtures'],
}).catch(error => { console.error(error); process.exitCode = 1; });
