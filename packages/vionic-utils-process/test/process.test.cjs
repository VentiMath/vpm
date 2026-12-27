"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { delimiter } = require("node:path");
const { spawnSync } = require("node:child_process");
const api = require("vionic-utils-process");
const { createProcessEnv, getPathParts } = api;

test("CommonJS and ESM consumers see both functions", async () => {
  const m = await import("vionic-utils-process");
  assert.equal(m.default, api);
  assert.equal(m.createProcessEnv, createProcessEnv);
  assert.equal(m.getPathParts, getPathParts);
});
test("environments are independent and sources merge in order", () => {
  const source = Object.freeze({ Path: "base", ABC: undefined });
  const env = createProcessEnv(source, { PATH: "one" }, { PATH: "two" });
  assert.equal(env.PATH, "two");
  assert.equal(env.Path, process.platform === "win32" ? "two" : "base");
  assert.equal("ABC" in env, true);
  assert.equal("HOME" in env, false);
  env.Path = "change";
  assert.equal(source.Path, "base");
  assert.deepEqual(Object.keys(createProcessEnv()), []);
  assert.equal(createProcessEnv(source).Path, "base");
});
test("enumerable own data survives including unusual keys and symbols", () => {
  const s = Symbol(),
    input = Object.create({ inherited: "ignore" });
  Object.defineProperty(input, "hidden", { value: 1 });
  Object.defineProperty(input, "__proto__", {
    value: "text",
    enumerable: true,
  });
  let n = 0;
  Object.defineProperty(input, "sdk", {
    enumerable: true,
    get() {
      n++;
      return "a";
    },
  });
  input[s] = "x";
  const env = createProcessEnv(input);
  assert.equal(n, 1);
  assert.equal(
    Object.getPrototypeOf(env),
    process.platform === "win32" ? null : Object.prototype,
  );
  assert.equal(env.__proto__, "text");
  assert.equal(env.sdk, "a");
  assert.equal(env[s], "x");
  assert.equal("inherited" in env, false);
  assert.equal("hidden" in env, false);
});
test("PATH retains empty entries, duplicates and literal whitespace", () => {
  const parts = ["", "mobile tools", " ", "mobile tools", "", ""];
  assert.deepEqual(getPathParts(parts.join(delimiter)), parts);
  assert.deepEqual(getPathParts(""), [""]);
  assert.deepEqual(getPathParts(), (process.env.PATH || "").split(delimiter));
  assert.throws(() => getPathParts(null), TypeError);
});
test("a real child sees the override and omits undefined", () => {
  const env = createProcessEnv(
    { VPM_TOOL: "first", VPM_MISSING: "yes" },
    { VPM_TOOL: "second", VPM_MISSING: undefined },
  );
  const child = spawnSync(
    process.execPath,
    [
      "-e",
      'process.stdout.write(JSON.stringify([process.env.VPM_TOOL, "VPM_MISSING" in process.env]))',
    ],
    { env, encoding: "utf8" },
  );
  assert.ifError(child.error);
  assert.equal(child.status, 0, child.stderr);
  assert.deepEqual(JSON.parse(child.stdout), ["second", false]);
});

test("short and long merges copy __proto__ as data and only read each source once", () => {
  for (const n of [1, 2, 3, 10]) {
    let reads = 0;
    const sources = Array.from({ length: n }, (_, i) => ({
      get ["__proto__"]() {
        reads++;
        return String(i);
      },
      from: String(i),
    }));
    const env = createProcessEnv(...sources);
    assert.equal(reads, n);
    assert.equal(env.__proto__, String(n - 1));
    assert.equal(env.from, String(n - 1));
    assert.equal(Object.hasOwn(env, "__proto__"), true);
    assert.equal(
      Object.getPrototypeOf(env),
      process.platform === "win32" ? null : Object.prototype,
    );
  }
});
