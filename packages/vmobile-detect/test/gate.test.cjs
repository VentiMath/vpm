'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const Detect = require(process.env.VPM_MOBILE_ENTRY || '..');

test('mobile classification is stable without browser globals', () => {
  for (const [agent, result] of [
    ['iPhone; CPU iPhone OS 17_0', 'iPhone'], ['iPad', 'iPad'],
    ['Mozilla/5.0 Linux Android 14; Pixel 8 Mobile Safari', 'Pixel'],
    ['Mozilla/5.0 Linux Android 10; K', 'UnknownTablet'],
    ['BlackBerry', 'BlackBerry'], ['Nokia', 'GenericPhone'],
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15) Mobile/15', null],
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64; Touch)', null],
    ['Googlebot-Mobile', null], ['', null], ['__proto__', null],
  ]) {
    const device = new Detect(agent);
    assert.equal(device.mobile(), result, agent);
    assert.equal(device.mobile(), result);
  }
  assert.throws(() => new Detect(null), TypeError);
});

test('default import and require share the same constructor', async () => {
  const path = require('node:url').pathToFileURL(require.resolve(process.env.VPM_MOBILE_ENTRY || '..'));
  assert.equal((await import(path.href)).default, Detect);
});
