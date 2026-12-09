'use strict';
const { test } = require('node:test'),
  assert = require('node:assert/strict'),
  path = require('node:path');
const entry =
  process.env.VPM_CONTENT_DISPOSITION_ENTRY || path.resolve(__dirname, '..');
const v = require(entry),
  current = require('./fixtures/content-disposition-3.1.0.mjs'),
  previous = require('./fixtures/content-disposition-3.0.0.mjs');
const plain = (result) => ({
  type: result.type,
  parameters: { ...result.parameters },
});
test('current parsing resolves extended parameters once and preserves empty first values', () => {
  for (const h of [
    'attachment; filename=; filename=second',
    'attachment; x=""; X="later"',
    "attachment; filename=ascii; filename*=UTF-8''%E9%9B%AA",
    'attachment; x=first; x="hidden;y=wrong"; z=last',
    "attachment; filename**=UTF-8''first; filename*=UTF-8''second",
  ]) {
    assert.deepEqual(plain(v.parse(h)), plain(current.parse(h)));
  }
  const h = "attachment; filename=ascii; filename*=UTF-8''%E9%9B%AA";
  assert.deepEqual(Object.keys(v.parse(h).parameters), ['filename']);
  assert.equal(Object.hasOwn(previous.parse(h).parameters, 'filename*'), true);
  assert.deepEqual(plain(v.parse('attachment;' + 'bare;'.repeat(5000) + 'filename=last')),
    { type: 'attachment', parameters: { filename: 'last' } });
  const many = 'attachment;' + 'x="unchanged";'.repeat(5000) + 'filename=last';
  assert.deepEqual(plain(v.parse(many)), { type: 'attachment', parameters: { x: 'unchanged', filename: 'last' } });
});
test('duplicate formatting protections deliberately differ from current upstream', () => {
  const parameters = { filename: '雪', 'filename*': "UTF-8''chosen" };
  assert.equal(
    v.format({ type: 'attachment', parameters }),
    "attachment; filename*=UTF-8''chosen",
  );
  assert.equal(
    (
      current
        .format({ type: 'attachment', parameters })
        .match(/filename\*=/g) || []
    ).length,
    2,
  );
  assert.throws(
    () =>
      v.format({
        type: 'attachment',
        parameters: { name: 'first', NAME: 'second' },
      }),
    /duplicate/,
  );
});
