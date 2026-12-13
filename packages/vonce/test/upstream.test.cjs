'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const { compileFunction } = require('node:vm');
const { readFileSync } = require('node:fs');
const { resolve } = require('node:path');
const { createHash } = require('node:crypto');
const info = require('../PROVENANCE.json').upstreamTestFixture;
const suite = readFileSync(resolve(__dirname, '..', info.fixture), 'utf8');
assert.equal(createHash('sha256').update(suite).digest('hex'), info.sha256);

const run = compileFunction(suite, ['require']);
const implementations = {
  upstream: require('./fixtures/load-once.cjs'),
  VPM: require(process.env.VPM_ONCE_ENTRY || '..'),
};

for (const [label, factory] of Object.entries(implementations)) {
  function register(name, body) {
    const protectedMessage = label === 'VPM' && name === 'once.strict with custom error message';
    test(label + ' ' + name + (protectedMessage ? ' (read-only divergence)' : ''), () => {
      let ends = 0;
      const check = {
        equal: assert.equal, same: assert.deepEqual, ok: assert.ok,
        notOk: value => assert.ok(!value), fail: assert.fail, end: () => { ends++; },
      };
      if (protectedMessage) {
        // The original assignment runs in sloppy mode. Require precisely the
        // expected mismatch and fail on any other assertion or exception.
        assert.throws(() => body(check), {
          name: 'AssertionError', expected: 'foo error',
          actual: "Function wrapped with `once` shouldn't be called more than once",
        });
        assert.equal(ends, 0);
      } else {
        body(check);
        assert.equal(ends, 1);
      }
    });
  }
  run(id => {
    if (id === 'tap') return { test: register };
    assert.equal(id, '../once.js');
    return factory;
  });
}
