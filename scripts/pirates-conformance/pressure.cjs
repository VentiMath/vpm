"use strict";
// Run in a dedicated Node process with a low descriptor limit. Never change
// the parent test runner's limits or replace the system's close functions.
const native = require("node:fs");
const assert = require("node:assert/strict");
const { candidate } = require("../native-run-conformance/fixture.cjs");
const fs = candidate("vgraceful-fs");
const fixture = native.readFileSync(__filename);
const held = [];
try {
  while (held.length < 256) held.push(native.openSync(__filename, "r"));
} catch (e) {
  assert.equal(e.code, "EMFILE");
}
assert.ok(held.length && held.length < 256);
let completed = 0,
  freed = false;
for (let n = 0; n < 24; n++)
  fs.readFile(__filename, (err, bytes) => {
    assert.ifError(err);
    assert.ok(freed);
    assert.deepEqual(bytes, fixture);
    completed++;
  });
setTimeout(() => {
  freed = true;
  while (held.length) native.closeSync(held.pop());
}, 50);
process.on("beforeExit", () => assert.equal(completed, 24));
