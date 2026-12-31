'use strict';
const assert = require('node:assert/strict');
const reference = require('keycode');
const {createRequire} = require('node:module');
const path = require('node:path');
const candidate = process.env.VPM_LEAF_INSTALL
  ? createRequire(path.join(process.env.VPM_LEAF_INSTALL, 'package.json'))('vkeycode')
  : require(process.argv[2] || '../../packages/vkeycode');
for (const key of ['code', 'codes', 'names', 'title', 'aliases']) {
  assert.deepEqual({ ...candidate[key] }, { ...reference[key] });
}
for (const label of Object.keys(reference.codes)) {
  assert.equal(candidate(label), reference(label));
  assert.equal(candidate(label.toUpperCase()), reference(label.toUpperCase()));
}
let checks = 0;
for (let n = 0; n <= 255; n++) {
  assert.equal(candidate(n), reference(n));
  for (const event of [{ which: n }, { keyCode: n }, { charCode: n }, { which: n, keyCode: 27, charCode: 9 }]) {
    assert.equal(candidate(event), reference(event));
    for (const key of [...Object.keys(reference.codes), 'ESC', 'Escape', 'F1', 27, 65, 91]) {
      assert.equal(candidate.isEventKey(event, key), reference.isEventKey(event, key));
      checks++;
    }
  }
}
console.log(checks, 'event comparisons and all code, alias and name entries match keycode 2.2.1');
