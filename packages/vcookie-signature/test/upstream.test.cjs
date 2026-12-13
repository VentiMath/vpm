'use strict';
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { createHash } = require('node:crypto');
const { resolve } = require('node:path');
const { runInNewContext } = require('node:vm');
const { test } = require('node:test');
const info = require('../PROVENANCE.json').upstreamTestFixture;
const source = readFileSync(resolve(__dirname, '..', info.fixture), 'utf8');
assert.equal(createHash('sha256').update(source).digest('hex'), info.sha256);

// Supply just the original suite's synchronous Mocha/should vocabulary.
// The getter lives only in a disposable realm, never on the consumer's objects.
const setup = `
  Object.defineProperty(Object.prototype, 'should', {get() {
    const value = this.valueOf();
    return {
      equal: expected => assert.equal(value, expected),
      not: {equal: expected => assert.notEqual(value, expected)},
      be: {false: () => assert.equal(value, false)},
      throw: () => assert.throws(value),
    };
  }});
`;
for (const [name, api] of [
  ['upstream', require('./fixtures/cookie-signature-1.2.2.cjs')],
  ['VPM', require(process.env.VPM_SIGNATURE_ENTRY || '..')],
]) {
  let suite, count = 0;
  runInNewContext(setup + source, {
    assert, Buffer,
    require(id) { assert.equal(id, '..'); return api; },
    describe(title, body) { suite = title; body(); },
    it(title, body) { count++; test(name + ' ' + suite + ' ' + title, body); },
  });
  assert.equal(count, 5);
}
