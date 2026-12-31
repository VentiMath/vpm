'use strict';
const assert = require('node:assert/strict'), path = require('node:path');
const root = path.resolve(__dirname, '..');
const upstream = path.resolve(root, '../../scripts/keycode-conformance/node_modules/keycode');
function sequence(values, call) {
  let i = 0;
  return () => call(values[i++ & 7]);
}
const escapes = Array.from({length: 8}, (_, i) => ({
  which: i % 2 ? 27 : 0, keyCode: 27, key: 'Escape', isComposing: false
}));
const letters = Array.from({length: 8}, (_, i) => ({
  which: i + 65, keyCode: i + 65, key: String.fromCharCode(i + 97), isComposing: false
}));
const cases = [
  ['Messenger Escape', k => sequence(escapes, event => k(event) === 'esc'), true],
  ['Messenger ordinary key', k => sequence(letters, event => k(event) === 'esc'), false],
  ['Named key', k => sequence(['Esc','esc','Escape','ESC','ESCAPE','Esc','escape','esc'], k), 27],
  ['Event predicate', k => sequence(escapes, event => k.isEventKey(event, 'esc')), true],
].map(([name, build, expected]) => ({
  name, make: file => build(require(file)), validate: value => assert.equal(value, expected)
}));
// Both implementations agree on this sequence. Exercise key-only and
// composing Escape separately in the tests because their outcomes differ.
const panel = [...letters.slice(0, 5), { which: 13, key: 'Enter' },
  { which: 229, key: 'Escape', isComposing: true }, escapes[0]];
cases.push({
  name: 'Panel sequence (8 events)',
  make(file) {
    const lookup = require(file);
    return () => {
      let closed = 0;
      for (const event of panel) if (lookup(event) === 'esc') closed++;
      return closed;
    };
  },
  validate(count) { assert.equal(count, 1); }
});
require('../../../scripts/bench-process.cjs').run({
  root, upstream, vpm: root, cases,
  files: ['index.cjs', 'index.mjs', 'package.json', 'PROVENANCE.json', 'bench/compare.cjs',
    '../../scripts/keycode-conformance/package-lock.json',
    '../../scripts/keycode-conformance/node_modules/keycode']
}).catch(error => { console.error(error); process.exitCode = 1; });
