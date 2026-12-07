'use strict';
const assert = require('node:assert/strict');
const test = require('node:test');
const base = process.env.VPM_STATUSES_ENTRY || require('node:path').resolve(__dirname, '..');
const status = require(base + '/legacy.js');
const upstream = require('./fixtures/statuses-2.0.2');

test('preserves every status code, reason phrase, and case-insensitive reverse lookup', () => {
  assert.deepEqual(status.codes, upstream.codes);
  for (const code of upstream.codes) {
    const message = upstream(code);
    assert.equal(status(code), message);
    assert.equal(status(String(code)), message);
    for (const text of [message, message.toUpperCase(), message.toLowerCase()]) {
      assert.equal(status(text), upstream(text));
    }
  }
});
test('preserves every flag and table value used by HTTP consumers', () => {
  for (const name of ['message', 'code', 'redirect', 'empty', 'retry']) {
    assert.deepEqual({ ...status[name] }, { ...upstream[name] });
  }
});
test('rejects numeric prefixes, padding, whitespace, and fractional strings', () => {
  for (const value of ['200garbage', '200 OK', '200.9', '0200', '+200', ' 200', '200 ', '200\n', '200e1']) {
    assert.equal(upstream(value), 'OK', value);
    assert.throws(() => status(value), Error, value);
  }
});
test('rejects unknown codes and messages', () => {
  for (let code = 0; code < 1000; code++) {
    if (upstream.message[code] === undefined) {
      assert.throws(() => status(code), /invalid status code/);
      assert.throws(() => status(String(code)), code < 100 ? /invalid status message/ : /invalid status code/);
    }
  }
  for (const value of [NaN, Infinity, -Infinity, 200.5, '', 'not a reason', ' Not Found']) {
    assert.throws(() => status(value), /invalid status/);
  }
});
test('rejects wrong types without invoking conversion hooks', () => {
  const object = { [Symbol.toPrimitive]() { throw new Error('must not coerce'); } };
  for (const value of [undefined, null, true, 200n, Symbol('code'), object, new Number(200)]) {
    assert.throws(() => status(value), TypeError);
  }
});
test('lookup dictionaries have no inherited keys', () => {
  for (const name of ['message', 'code', 'redirect', 'empty', 'retry']) {
    assert.equal(Object.getPrototypeOf(status[name]), null);
    for (const key of ['constructor', '__proto__', 'toString']) assert.equal(status[name][key], undefined);
  }
  for (const key of ['constructor', '__proto__', 'toString']) assert.throws(() => status(key));
});
test('freezes tables, code list, and exported references against shared mutation', () => {
  for (const key of ['message', 'code', 'redirect', 'empty', 'retry', 'codes']) {
    assert.equal(Object.isFrozen(status[key]), true);
    assert.throws(() => { status[key] = {}; }, TypeError);
    assert.throws(() => { status[key][200] = 'changed'; }, TypeError);
  }
  assert.throws(() => status.codes.push(999), TypeError);
  assert.throws(() => { status.message[200] = 'changed'; }, TypeError);
  assert.equal(status(200), 'OK');
});
test('retains every result for generated valid inputs', () => {
  for (let i = 0; i < 2000; i++) {
    const code = upstream.codes[(i * 37) % upstream.codes.length];
    const value = i % 3 === 0 ? code : i % 3 === 1 ? String(code) : upstream.message[code];
    assert.equal(status(value), upstream(value));
  }
});


test('current named API matches all statuses 3 data and predicates', () => {
  const current = require(base);
  const control = require('../../../scripts/statuses-conformance/node_modules/statuses');
  assert.deepEqual({...current.message}, {...control.message});
  assert.deepEqual(current.codes, control.codes);
  for (let code = -1; code <= 1000; code++) for (const name of ['isEmpty', 'isRedirect', 'isRetry'])
    assert.equal(current[name](code), control[name](code), name + ' ' + code);
  for (const value of ['204', null, {}, NaN, 204.5]) for (const name of ['isEmpty', 'isRedirect', 'isRetry'])
    assert.equal(current[name](value), false);
  assert.equal(current.message[104], 'Upload Resumption Supported');
  assert.equal(current.message[413], 'Content Too Large');
  assert.equal(current.message[422], 'Unprocessable Content');
  assert.equal(current.isRedirect(305), false);
  assert.equal(status.redirect[305], true);
  assert.equal(status.message[413], 'Payload Too Large');
  assert.equal(status.message[422], 'Unprocessable Entity');
  for (const object of [current, current.message, current.codes]) assert.equal(Object.isFrozen(object), true);
  assert.equal(Object.getPrototypeOf(current.message), null);
});
