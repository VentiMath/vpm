'use strict';
const { test } = require('node:test'),
  assert = require('node:assert/strict'),
  path = require('node:path'),
  vm = require('node:vm');
const entry = process.env.VPM_COOKIE_ENTRY || path.resolve(__dirname, '..'),
  v = require(entry),
  current = require('./fixtures/cookie-2.0.2.mjs');
test('current expiration bounds preserve the legacy Express entry separately', () => {
  for (const year of [0, 1599, 1600, 1601, 1970, 9999, 10000]) {
    const date = new Date(0);
    date.setUTCFullYear(year);
    const input = { name: 'x', value: 'y', expires: date };
    if (year < 1601 || year > 9999) {
      assert.throws(() => v.stringifySetCookie(input), TypeError);
      assert.throws(() => current.stringifySetCookie(input), TypeError);
    } else
      assert.equal(
        v.stringifySetCookie(input),
        current.stringifySetCookie(input),
      );
    assert.equal(typeof v.serialize('x', 'y', { expires: date }), 'string');
  }
  const foreign = vm.runInNewContext('new Date(0)');
  assert.equal(
    v.stringifySetCookie({ name: 'x', value: 'y', expires: foreign }),
    'x=y; Expires=Thu, 01 Jan 1970 00:00:00 GMT',
  );
  const legacy = require('./fixtures/cookie-0.7.2.cjs');
  for (const options of [{ domain: 123, path: 456 }, { maxAge: true }, { maxAge: { valueOf: () => 12.9 } }]) {
    assert.equal(v.serialize('x', 'y', options), legacy.serialize('x', 'y', options));
  }
  for (const value of [undefined, null]) {
    const input = { name: 'x', value, domain: '', path: '' };
    const options = { encode() { throw new Error('absent values must not be encoded'); } };
    assert.equal(v.stringifySetCookie(input, options), current.stringifySetCookie(input, options));
  }
  assert.throws(() => v.stringifySetCookie({ name: 'x', maxAge: null }), TypeError);
});
test('current parsers preserve safe integer and isolated-map protections', () => {
  const huge = '9'.repeat(400);
  assert.equal(v.parseSetCookie('x=y; Max-Age=10; Max-Age=' + huge).maxAge, 10);
  assert.equal(Object.getPrototypeOf(v.parseCookie('__proto__=value')), null);
  assert.equal(v.parseCookie('__proto__=value').__proto__, 'value');
  for (const parse of [v.parse, v.parseCookie]) {
    assert.deepEqual({ ...parse('bare;'.repeat(5000) + 'real=value') }, { real: 'value' });
  }
  assert.equal(v.parseSetCookie('x=y;' + 'bare;'.repeat(5000) + 'Path=/').path, '/');
});
