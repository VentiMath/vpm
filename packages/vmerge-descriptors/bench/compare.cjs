'use strict';
const assert = require('node:assert/strict');
const path = require('node:path');
const root = path.resolve(__dirname, '..');
const fixture = 'test/fixtures/merge-descriptors-2.0.0.cjs';
const upstream = path.join(root, fixture);
const reference = require(upstream);
const fields = n => Object.fromEntries(Array.from({ length: n }, (_, i) => ['field' + i, i]));
const twenty = fields(20);
const hidden = Object.defineProperties({}, {
  private: { value: 3 },
  getter: { get() { throw new Error('unexpected getter call'); }, configurable: true },
});
const methods = Object.fromEntries(Array.from({ length: 50 }, (_, i) => ['fn' + i, function method() {}]));
const empty = () => ({});
function workload(name, source, destination = empty, overwrite = true) {
  const expected = reference(destination(), source, overwrite);
  return {
    name,
    make(file) {
      const merge = require(file);
      return () => merge(destination(), source, overwrite);
    },
    validate(result) {
      assert.equal(typeof result, typeof expected);
      assert.deepEqual(Reflect.ownKeys(result), Reflect.ownKeys(expected));
      for (const key of Reflect.ownKeys(source)) {
        assert.deepEqual(Object.getOwnPropertyDescriptor(result, key), Object.getOwnPropertyDescriptor(expected, key));
      }
    },
  };
}
const cases = [
  workload('empty', {}),
  workload('three fields', fields(3)),
  workload('twenty fields', twenty),
  workload('skip existing', twenty, () => ({ ...twenty }), false),
  workload('hidden and getter', hidden),
  workload('function mixin', methods, () => function app() {}, false),
  workload('proxy source', new Proxy(twenty, {})),
];
require('../../../scripts/bench-process.cjs').run({
  root, vpm: root, upstream, cases,
  files: ['index.js', 'package.json', 'bench/compare.cjs', fixture],
}).catch(error => { console.error(error); process.exitCode = 1; });
