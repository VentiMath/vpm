'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { compileFunction } = require('node:vm');
const { isDeepStrictEqual } = require('node:util');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { createHash } = require('node:crypto');
const info = require('../PROVENANCE.json').upstreamTestFixture;
const suite = readFileSync(resolve(__dirname, '..', info.fixture), 'utf8');
assert.equal(createHash('sha256').update(suite).digest('hex'), info.sha256);

const run = compileFunction(suite, ['require', 'describe', 'it']);
for (const [label, parse] of [
  ['upstream', require('./fixtures/forwarded-0.2.0.cjs')],
  ['VPM', require(process.env.VPM_FORWARDED_ENTRY || '..')],
]) {
  let count = 0;
  run(id => {
    if (id === 'assert') return assert;
    if (id === 'deep-equal') return isDeepStrictEqual;
    assert.equal(id, '..');
    return parse;
  }, (_, group) => group(), (name, check) => {
    test(label + ' ' + name, check);
    count++;
  });
  assert.equal(count, 9);
}
