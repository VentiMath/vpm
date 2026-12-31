'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const app = require('qs');
const qs = require(process.env.VPM_QS_ENTRY || '../../packages/vqs');
const inputs = require('../../packages/vqs/bench/inputs.cjs');
assert.equal(require('qs/package.json').version, '6.14.0');
const options = { ignoreQueryPrefix: true };
const values = ['a+b', '%20', 'x=y#z', 'a&b', 'λ', '🧭', 'line\nline', '?q=[]'];
for (let i = 0; i < 256; i++) {
  const original = { ...inputs[i % inputs.length], fields: values.filter((_, bit) => i & (1 << bit)) };
  // The settings viewer sends the second key on the wire.
  const data = { defaultSettings: JSON.stringify(original), strictNullHandling: true };
  const query = qs.stringify(data);
  assert.equal(query, app.stringify(data));
  for (const suffix of ['', '&defaultSettings=next', '&flag', '&defaultSettings[nested]=1']) {
    const url = '?' + query + suffix;
    const parsed = qs.parse(url, options);
    assert.deepEqual(parsed, app.parse(url, options));
    if (!suffix) assert.deepEqual(JSON.parse(parsed.defaultSettings), original);
  }
}
console.log('256 settings links and 1024 query parses match qs 6.14.0');
