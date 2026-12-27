"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const api = require("vionic-utils-object");
const create = api.createCaseInsensitiveObject;

test("ESM and CommonJS expose the same factory", async () => {
  const m = await import("vionic-utils-object");
  assert.equal(m.createCaseInsensitiveObject, create);
  assert.equal(m.default, api);
});

test("multiple spellings overwrite one entry without reordering the environment", () => {
  const env = Object.assign(
    create(),
    { Path: "a", Temp: "tmp" },
    { PATH: "b" },
  );
  assert.equal(env.paTH, "b");
  assert.deepEqual(Object.entries(env), [
    ["path", "b"],
    ["temp", "tmp"],
  ]);
  assert.deepEqual({ ...env }, { path: "b", temp: "tmp" });
  assert.equal(Object.hasOwn(env, "PATH"), false);
  env.PatH = undefined;
  assert.equal("PATH" in env, true);
  assert.equal(create().PATH, undefined);
  assert.equal(delete env.PATH, true);
  assert.equal("Path" in env, false);
  assert.deepEqual(Object.keys(env), ["temp"]);
});

test("preserves symbol identity, empty names, non-ASCII letters and falsy values", () => {
  const a = Symbol("path"),
    b = Symbol("path"),
    env = create();
  env[a] = false;
  env[b] = null;
  env[""] = 0;
  env["ÉTÉ"] = "";
  assert.equal(env[a], false);
  assert.equal(env[b], null);
  assert.equal(env[""], 0);
  assert.equal(env["été"], "");
  delete env[b];
  assert.ok(a in env);
  assert.ok(!(b in env));
});

test("prototype names represent data without creating inherited entries", () => {
  const env = create();
  assert.equal("constructor" in env, false);
  assert.equal(env.__proto__, undefined);
  Object.assign(
    env,
    JSON.parse('{"__PrOtO__":"ok","constructor":"tool","toString":"text"}'),
  );
  assert.equal(env.__proto__, "ok");
  assert.equal(env.CONSTRUCTOR, "tool");
  assert.equal(env.toString, "text");
  assert.equal(Object.getPrototypeOf(env), null);
  assert.deepEqual(Object.keys(env), ["__proto__", "constructor", "tostring"]);
});

test("descriptors cannot create hidden aliases or bypass frozen values", () => {
  const env = create();
  env.Path = "one";
  assert.equal(Reflect.defineProperty(env, "PATH", { value: "two" }), false);
  Object.defineProperty(env, "path", { value: "three" });
  Object.freeze(env);
  assert.equal(env.PATH, "three");
  assert.equal(Reflect.set(env, "Path", "again"), false);
  assert.equal(Reflect.deleteProperty(env, "PATH"), false);
  assert.equal(Reflect.set(env, "NEW", 1), false);
  assert.deepEqual(Object.keys(env), ["path"]);
});
