'use strict';
const { test } = require('node:test');
const assert = require('node:assert/strict');
const keycode = require('vkeycode');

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
  const esm = await import('vkeycode');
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

test('key-only Escape reads the browser key once and does not override an IME code', () => {
  for (const key of ['Escape', 'Esc', 'ESCAPE']) {
    let reads = 0;
    const event = { which: 0, keyCode: 0, charCode: 0, get key() { reads++; return key; } };
    assert.equal(keycode(event), 'esc');
    assert.equal(reads, 1);
    event.keyCode = 229;
    assert.equal(keycode(event), undefined);
    assert.equal(reads, 1);
    event.keyCode = 0;
    event.isComposing = true;
    assert.equal(keycode(event), undefined);
    assert.equal(keycode.isEventKey(event, 'esc'), false);
  }
});

test('Messenger handles a sequence of typing, composition and repeated Escape events', () => {
  const document = new EventTarget();
  let closed = 0;
  function handle(event) {
    if (keycode(event) === 'esc') {
      document.removeEventListener('keydown', handle);
      closed++;
    }
  }
  const press = props => document.dispatchEvent(Object.assign(new Event('keydown'), props));
  document.addEventListener('keydown', handle);
  press({ key: 'a', which: 65 });
  press({ key: 'Escape', which: 27, isComposing: true });
  press({ key: 'Escape', keyCode: 229 });
  assert.equal(closed, 0);
  press({ key: 'Escape', which: 0, keyCode: 0 });
  press({ key: 'Escape', which: 27, repeat: true });
  assert.equal(closed, 1);
  document.addEventListener('keydown', handle);
  press({ key: 'Escape', keyCode: 27 });
  assert.equal(closed, 2);
});
