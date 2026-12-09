import mocha from 'mocha';
import strict from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { format as title } from 'node:util';
import { createRequire } from 'node:module';
const { format: pretty } = createRequire(import.meta.url)('pretty-format');
export const { describe, it } = mocha;
for (const fn of [it, describe])
  fn.each = (rows) => (name, body) => {
    for (const row of rows) {
      const args = Array.isArray(row) ? row : [row];
      fn(title(name, ...args), () => body(...args));
    }
  };
const plain = (x) =>
  x instanceof Date
    ? x
    : Array.isArray(x)
      ? x.map(plain)
      : x && typeof x === 'object'
        ? Object.fromEntries(Object.keys(x).map((k) => [k, plain(x[k])]))
        : x;
export const assert = {
  ...strict,
  deepEqual: (a, b) => strict.deepEqual(plain(a), plain(b)),
};
let current;
mocha.beforeEach(function () {
  current = this.currentTest;
});
const snapshots = {};
const directory = new URL('./__snapshots__/', import.meta.url);
if (fs.existsSync(directory))
  for (const file of fs.readdirSync(directory)) {
    vm.runInNewContext(
      fs.readFileSync(new URL(file, directory), 'utf8'),
      { exports: snapshots },
      { timeout: 1000 },
    );
  }
export const expect = (value) => ({
  toBe: (expected) => strict.equal(value, expected),
  toEqual: (expected) => assert.deepEqual(value, expected),
  toThrow: (expected) => strict.throws(value, expected),
  toMatchSnapshot() {
    const key = current.titlePath().join(' > ') + ' 1';
    strict.ok(Object.hasOwn(snapshots, key), 'Missing snapshot: ' + key);
    strict.equal(
      '\n' +
        pretty(value, { printBasicPrototype: false, escapeString: false }) +
        '\n',
      snapshots[key],
    );
  },
});
