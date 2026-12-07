'use strict';
const assert = require('node:assert/strict');
const { test } = require('node:test');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const crypto = require('node:crypto');
const entry = process.env.VPM_ETAG_ENTRY || path.resolve(__dirname, '..');
const etag = require(entry + '/legacy.js');
const current = require(entry).etag;
const latest = require('./fixtures/etag-2.0.0.mjs').etag;
const upstream = require('./fixtures/etag-1.8.1.cjs');

test('preserves tags for empty, ASCII, Unicode, surrogate, and binary bodies', () => {
  const entities = ['', 'hello', 'é 🦊', '\uD800\uD800', 'a'.repeat(65536), Buffer.alloc(0), Buffer.from([0, 1, 127, 255])];
  for (const entity of entities) for (const options of [undefined, null, {}, { weak: true }, { weak: false }]) {
    assert.equal(etag(entity, options), upstream(entity, options));
  }
});

test('matches upstream across generated UTF-16 strings and byte sequences', () => {
  let seed = 87654;
  for (let round = 0; round < 500; round++) {
    let value = '';
    for (let i = 0; i < round % 101; i++) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; value += String.fromCharCode(seed & 65535); }
    assert.equal(etag(value), upstream(value));
    const bytes = Buffer.from(value); assert.equal(etag(bytes), upstream(bytes));
  }
});

test('hashes precisely the visible Uint8Array slice without changing its contents', () => {
  const backing = Uint8Array.from([99, 1, 2, 255, 88]); const view = backing.subarray(1, 4);
  assert.equal(etag(view), upstream(Buffer.from([1, 2, 255])));
  assert.deepEqual([...backing], [99, 1, 2, 255, 88]);
  assert.equal(etag(new Uint8Array()), upstream(Buffer.alloc(0)));
});

test('preserves actual file-stat tags and supports bigint Stats', () => {
  const ordinary = fs.statSync(__filename); const big = fs.statSync(__filename, { bigint: true });
  assert.equal(etag(ordinary), upstream(ordinary));
  assert.equal(etag(ordinary, { weak: false }), upstream(ordinary, { weak: false }));
  // Node rounds plain-stat mtimes but truncates bigint-stat nanoseconds, so the two
  // Dates can differ by a millisecond; compare bigint stats against their own fields.
  const expected = `"${big.size.toString(16)}-${big.mtime.getTime().toString(16)}"`;
  assert.equal(etag(big), 'W/' + expected);
  assert.equal(etag(big, { weak: false }), expected);
  assert.throws(() => upstream(big), TypeError);
});

test('supports minimal stat objects with exact bigint sizes and valid cross-realm dates', () => {
  const mtime = vm.runInNewContext('new Date(1000)');
  assert.equal(etag({ size: 16, mtime }), 'W/"10-3e8"');
  assert.equal(etag({ size: 9007199254740993n, mtime }), 'W/"20000000000001-3e8"');
});

test('rejects invalid sizes, dates, and unsupported entities', () => {
  for (const size of [-1, NaN, Infinity, 1.5, Number.MAX_SAFE_INTEGER + 1, -1n, '1']) {
    assert.throws(() => etag({ size, mtime: new Date() }), TypeError);
  }
  for (const mtime of [new Date(NaN), 1, 'today', { getTime: () => 0 }]) {
    assert.throws(() => etag({ size: 1, mtime }), TypeError);
  }
  for (const value of [undefined, null, 1, {}, new ArrayBuffer(1), new Uint16Array(1), new DataView(new ArrayBuffer(1))]) {
    assert.throws(() => etag(value), TypeError);
  }
});

test('current tags match SHA-256 format for all visible view types and sizes', () => {
  for (const n of [0, 1, 1024, 102400, 102401, 1048576]) {
    const bytes = new Uint8Array(n + 8).fill(17);
    for (const value of ['é'.repeat(n), bytes.subarray(4, n + 4), new DataView(bytes.buffer, 4, n), new Uint16Array(bytes.buffer, 4, Math.floor(n / 2))]) {
      assert.equal(current(value), latest(value));
      assert.equal(current(value, {weak:true}), latest(value, {weak:true}));
    }
  }
});
test('current metadata retains strict validation and exact large timestamps', () => {
  for (const size of [0, 100, 9007199254740993n]) for (const time of [-8640000000000000, -1, 0, 8640000000000000]) {
    const stat={size,mtime:new Date(time)};
    assert.equal(current(stat), latest(stat));
    assert.equal(current(stat,{weak:false}), latest(stat,{weak:false}));
  }
  for (const size of [-1, NaN, Infinity, 1.5, Number.MAX_SAFE_INTEGER+1, -1n]) assert.throws(()=>current({size,mtime:new Date()}),TypeError);
  assert.throws(()=>current({size:1,mtime:new Date(NaN)}),TypeError);
  assert.throws(()=>current({size:1,mtime:{getTime:()=>0}}),TypeError);
});
test('cross-realm typed arrays are genuine bytes, not spoofed metadata', () => {
  const view=vm.runInNewContext('new Uint8Array([1,2,255])');
  assert.equal(etag(view),upstream(Buffer.from([1,2,255])));
  assert.equal(current(view),latest(Buffer.from([1,2,255])));
  assert.throws(()=>current({[Symbol.toStringTag]:'Uint8Array',byteLength:0}),TypeError);
});
test('metadata getters and options are read once; user errors propagate', () => {
  let size=0,time=0,weak=0;
  const value={get size(){size++;return 16n;},get mtime(){time++;return new Date(1000);}};
  assert.equal(current(value,{get weak(){weak++;return false;}}),'"g~v8"');
  assert.deepEqual([size,time,weak],[1,1,1]);
  const error=new Error('getter');assert.throws(()=>current({get size(){throw error;}}),e=>e===error);
});
