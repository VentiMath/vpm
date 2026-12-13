'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { compileFunction } = require('node:vm');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { createHash } = require('node:crypto');
const info = require('../PROVENANCE.json').upstreamTestFixture;
const source = readFileSync(resolve(__dirname, '..', info.fixture), 'utf8');
assert.equal(createHash('sha256').update(source).digest('hex'), info.sha256);

// Map the AVA assertions used by these synchronous cases to node:assert.
// Both implementations raise the runtime's native property-definition error.
const checks = {
  false: value => assert.equal(value, false),
  true: value => assert.equal(value, true),
  deepEqual: assert.deepEqual,
  is: assert.equal,
  throws(fn, { message }) {
    assert.throws(fn, {
      name: 'TypeError',
      message: process.versions.bun ? /^Attempting to change value of a readonly property\.$/ : message,
    });
  },
};
for (const [name, merge] of [
  ['upstream', require('./fixtures/merge-descriptors-2.0.0.cjs')],
  ['VPM', require(process.env.VPM_MERGE_ENTRY || '..')],
]) {
  let count = 0;
  compileFunction(source, ['require'])(id => {
    if (id === './index.js') return merge;
    assert.equal(id, 'ava');
    return (title, body) => {
      count++;
      test(name + ' ' + title, () => body(checks));
    };
  });
  assert.equal(count, 7);
}
