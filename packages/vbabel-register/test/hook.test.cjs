"use strict";
const { test, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const table = require("node:module")._extensions;
const snapshot = Object.getOwnPropertyDescriptor(table, ".js");
const register = require("vbabel-register");
afterEach(() => register.revert());

test("loading the module registers once and ESM shares the callable", async () => {
  assert.notEqual(table[".js"], snapshot.value);
  const api = await import("vbabel-register");
  assert.equal(api.default, register);
  assert.equal(api.revert, register.revert);
  assert.equal(register.default, register);
  register.revert();
  register.revert();
  assert.deepEqual(Object.getOwnPropertyDescriptor(table, ".js"), snapshot);
});
test("changing the extension set detaches old handlers", () => {
  const previous = table[".js"];
  register({ extensions: [".worker", ".js"] });
  assert.equal(typeof table[".worker"], "function");
  assert.notEqual(table[".js"], previous);
  register({ extensions: [".js"] });
  assert.equal(table[".worker"], undefined);
  register.revert();
  assert.equal(table[".js"], previous);
});
test("an invalid replacement does not discard a working hook", () => {
  register({ extensions: [".one"] });
  const current = table[".one"];
  assert.throws(() => register({ extensions: [".two", "bad"] }), TypeError);
  assert.equal(table[".one"], current);
  assert.equal(table[".two"], undefined);
});
test("default selection skips sibling prefixes and dependencies before loading a compiler", () => {
  const parent = fs.mkdtempSync(path.join(os.tmpdir(), "vpm-reg-test-"));
  try {
    const cwd = path.join(parent, "tool");
    register({ cwd, extensions: [".js"], cache: false });
    for (const dir of [cwd + "-other", path.join(cwd, "node_modules", "mod")]) {
      fs.mkdirSync(dir, { recursive: true });
      const file = path.join(dir, "input.js");
      fs.writeFileSync(file, "module.exports = 42");
      assert.equal(require(file), 42);
      delete require.cache[file];
    }
  } finally {
    fs.rmSync(parent, { recursive: true, force: true });
  }
});
test("revert preserves a later handler", () => {
  register({ extensions: [".later"] });
  const other = () => {};
  try {
    table[".later"] = other;
    register.revert();
    assert.equal(table[".later"], other);
  } finally {
    delete table[".later"];
  }
});
