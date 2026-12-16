'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const keycode = require('..');

test('Messenger closes on Escape, including key-only events, except during composition', () => {
  const closes = event => keycode(event) === 'esc';
  for (const event of [{ key: 'Escape' }, { which: 27 }, { keyCode: 27 }, { charCode: 27 }]) {
    assert.equal(closes(event), true);
    assert.equal(keycode.isEventKey(event, 'Escape'), true);
    assert.equal(closes({ ...event, isComposing: true }), false);
  }
  for (const event of [{ which: 229, key: 'Escape' }, { key: 'Enter' },
    { key: 'Dead' }, { key: 'Unidentified' }, { keyCode: 13, which: 9, charCode: 27 }]) {
    assert.equal(closes(event), false);
  }
  assert.equal(keycode({ key: 'ArrowLeft' }), 'left');
  assert.equal(keycode({ key: ' ' }), 'space');
});
test('numeric, textual and event lookups remain distinct', () => {
  assert.equal(keycode('Q'), 81);
  assert.equal(keycode(81), 'q');
  assert.equal(keycode({ key: 'Q' }), 'q');
  assert.equal(keycode('⌘'), 91);
  assert.equal(keycode('ß'), 223);
  assert.equal(keycode('F13'), undefined);
  assert.equal(keycode.isEventKey({ which: 255 }, 255), true);
  assert.equal(keycode.isEventKey({}, 'no such key'), false);
  assert.equal(keycode({ which: 13, keyCode: 27 }), 'enter');
  assert.equal(keycode({ which: 0, keyCode: 27, charCode: 65 }), 'esc');
});
test('inherited properties cannot impersonate keys and tables resist mutation', async () => {
  const esm = await import('../index.mjs');
  assert.equal(esm.default, keycode);
  assert.equal(esm.names, keycode.title);
  assert.equal(esm.codes, keycode.code);
  for (const name of ['constructor', '__proto__', 'toString']) {
    assert.equal(keycode(name), undefined);
    assert.equal(keycode({ key: name }), undefined);
  }
  for (const table of [esm.names, esm.codes, esm.aliases]) {
    assert.equal(Object.getPrototypeOf(table), null);
    assert.throws(() => { table.esc = 13; }, TypeError);
  }
});
