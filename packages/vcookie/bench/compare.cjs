'use strict';
const assert = require('node:assert/strict'),
  path = require('node:path'),
  root = path.resolve(__dirname, '..');
const upstream = root + '/test/benchmark-upstream.cjs',
  control = require(upstream),
  cases = [];
const attributes = {
  maxAge: 3600,
  domain: 'example.com',
  path: '/',
  expires: new Date('2030-01-01T00:00:00Z'),
  httpOnly: true,
  secure: true,
  partitioned: true,
  priority: 'high',
  sameSite: 'lax',
};
const plain = (x) => (x && typeof x === 'object' ? { ...x } : x);
for (const [name, method, args] of [
  [
    'legacy parse five',
    'parse',
    ['sid=abc; theme=dark; lang=en; seen=1; token=value'],
  ],
  ['legacy Express serialize', 'serialize', ['sid', 'abc', { path: '/' }]],
  [
    'parseCookie five',
    'parseCookie',
    ['sid=abc; theme=dark; lang=en; seen=1; token=value'],
  ],
  ['parseCookie Unicode', 'parseCookie', ['name=%E9%9B%AA; x=%FF']],
  [
    'stringifyCookie five',
    'stringifyCookie',
    [{ sid: 'abc', theme: 'dark', lang: 'en', seen: '1', token: 'value' }],
  ],
  [
    'stringifySetCookie plain',
    'stringifySetCookie',
    [{ name: 'sid', value: 'abc' }],
  ],
  [
    'stringifySetCookie attributes',
    'stringifySetCookie',
    [{ name: 'sid', value: 'abc', ...attributes }],
  ],
  [
    'parseSetCookie attributes',
    'parseSetCookie',
    [control.stringifySetCookie({ name: 'sid', value: 'abc', ...attributes })],
  ],
]) {
  const expected = plain(control[method](...args));
  cases.push({
    name,
    make(file) {
      const fn = require(file)[method];
      return () => fn(...args);
    },
    validate(value) {
      assert.deepEqual(plain(value), expected);
    },
  });
}
require('../../../scripts/bench-process.cjs')
  .run({
    root,
    upstream,
    vpm: root,
    cases,
    files: [
      'index.js',
      'cookies.cjs',
      'package.json',
      'bench/compare.cjs',
      'test/benchmark-upstream.cjs',
      'test/fixtures/cookie-0.7.2.cjs',
      'test/fixtures/cookie-2.0.2.mjs',
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
