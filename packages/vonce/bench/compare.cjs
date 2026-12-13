'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const loader = 'test/fixtures/load-once.cjs';
const callback = n => n + 1;
const decorated = Object.assign(n => n + 1, { tag: 'listen', status: 200, timeout: 50 });
const hidden = n => n + 1;
for (let i = 0; i < 100; i++) Object.defineProperty(hidden, 'hidden' + i, { value: i });

function construction(name, source) {
  return {
    name,
    make(file) {
      const wrap = require(file);
      return () => wrap(source);
    },
    validate(wrapped) {
      assert.equal(wrapped.called, false);
      for (const name of Object.keys(source)) assert.equal(wrapped[name], source[name]);
      assert.equal(Object.hasOwn(wrapped, 'hidden0'), false);
      assert.equal(wrapped(2), 3);
      assert.equal(wrapped(3), 3);
      assert.equal(wrapped.value, 3);
    },
  };
}
const check = value => assert.equal(value, 8);
const cases = [
  construction('create and retain', callback),
  {
    name: 'create and first call',
    make(file) {
      const wrap = require(file);
      return () => wrap(callback)(7);
    },
    validate: check,
  },
  {
    name: 'first and repeat',
    make(file) {
      const wrap = require(file);
      return () => {
        const fn = wrap(callback);
        fn(7);
        return fn(12);
      };
    },
    validate: check,
  },
  {
    name: 'cached call',
    make(file) {
      const fn = require(file)(callback);
      fn(7);
      return () => fn(12);
    },
    validate: check,
  },
  construction('three decorations', decorated),
  construction('100 hidden fields', hidden),
  {
    name: 'strict first call',
    make(file) {
      const wrap = require(file).strict;
      return () => wrap(callback)(7);
    },
    validate: check,
  },
];
require('../../../scripts/bench-process.cjs').run({
  root, vpm: root, upstream: path.resolve(root, loader), cases,
  files: ['index.js', 'package.json', 'bench/compare.cjs', loader, 'test/fixtures/once-1.4.0.cjs', 'test/fixtures/wrappy-1.0.2.cjs'],
}).catch(error => { console.error(error); process.exitCode = 1; });
