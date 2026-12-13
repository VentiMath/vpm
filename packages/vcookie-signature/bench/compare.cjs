'use strict';
const assert = require('node:assert/strict');
const { createSecretKey } = require('node:crypto');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const fixture = 'test/fixtures/cookie-signature-1.2.2.cjs';
const upstream = path.join(root, fixture);
const reference = require(upstream);
const secret = 'benchmark-only-secret';
const key = createSecretKey(Buffer.from(secret));
const small = 'session-123';
const large = 'x'.repeat(4096);
const cases = [];
function record(name, method, input, signingKey = secret) {
  const expected = reference[method](input, signingKey);
  cases.push({
    name,
    make(file) {
      const operation = require(file)[method];
      return () => operation(input, signingKey);
    },
    validate(value) { assert.equal(value, expected); },
  });
}
record('sign short', 'sign', small);
record('sign 4 KiB', 'sign', large);
record('verify short', 'unsign', reference.sign(small, secret));
record('verify KeyObject', 'unsign', reference.sign(small, key), key);
record('verify 4 KiB', 'unsign', reference.sign(large, secret));
record('wrong key', 'unsign', reference.sign(small, 'another secret'));
record('malformed 4 KiB', 'unsign', large);
require('../../../scripts/bench-process.cjs').run({
  root, vpm: root, upstream, cases,
  files: ['index.js', 'package.json', 'bench/compare.cjs', fixture],
}).catch(error => { console.error(error); process.exitCode = 1; });
