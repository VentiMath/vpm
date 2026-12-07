'use strict';
const path = require('node:path'), assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..'), corpus = require('./corpus.json');
const cases = Object.entries(corpus).map(([name, rows]) => ({
  name,
  make(library) {const ms = require(library); let i = 0; return () => {const row = rows[i++ % rows.length]; return {value: ms(row.input, row.options), expected: row.output};};},
  validate(result) {assert.equal(result.value, result.expected);},
}));
require('../../../scripts/bench-process.cjs').run({root, upstream: path.join(root, 'test/fixtures/ms-2.1.3.cjs'), vpm: path.join(root, 'index.js'), cases,
  files: ['index.js', 'package.json', 'test/fixtures/ms-2.1.3.cjs', 'bench/process.cjs', 'bench/corpus.json'],
}).catch(error => {console.error(error); process.exitCode = 1;});
