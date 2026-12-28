"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const { declare, declarePreset } = require("vbabel-helper-plugin-utils");
const version = "7.29.0";
test("forwards complete API identity, options, directory and exact factory result", () => {
  const calls = [];
  const api = Object.freeze({
    version,
    assertVersion(n) {
      calls.push([this, n]);
    },
    targets() {
      return { node: "24" };
    },
    assumption() {
      return false;
    },
    addExternalDependency() {},
  });
  const options = Object.freeze({ jsx: true }),
    plugin = Object.freeze({ name: "test" });
  const factory = declare((a, o, d) => {
    assert.equal(a, api);
    assert.equal(o, options);
    assert.equal(d, "/root/x");
    a.assertVersion(7);
    return plugin;
  });
  assert.equal(factory(api, options, "/root/x"), plugin);
  assert.equal(calls[0][0], api);
  assert.equal(calls[0][1], 7);
  assert.equal(declarePreset, declare);
});
test("fallbacks and empty options are isolated per invocation", () => {
  const api = Object.freeze({ version });
  const create = declarePreset((a, opts) => ({ a, opts }));
  const first = create(api),
    next = create(api, null);
  assert.deepEqual(first.opts, {});
  assert.notEqual(first.opts, next.opts);
  assert.notEqual(first.a, next.a);
  assert.equal(first.a.assumption("constantReexports"), undefined);
  assert.equal(first.a.addExternalDependency("/a"), undefined);
  const targets = first.a.targets();
  targets.node = "24";
  assert.deepEqual(first.a.targets(), {});
  assert.deepEqual(api, { version });
});
test("keeps a prototype, hidden fields, symbols and accessor semantics on partial APIs", () => {
  const sym = Symbol(),
    api = Object.create(
      Object.freeze({
        assertVersion(n) {
          assert.equal(this.version, version);
          assert.equal(n, 7);
        },
        version,
      }),
    );
  let reads = 0;
  Object.defineProperties(api, {
    [sym]: { value: 5 },
    hidden: { value: 9 },
    lazy: {
      get() {
        return ++reads;
      },
      enumerable: true,
    },
    targets: { value: null },
  });
  Object.freeze(api);
  const out = declare((a) => a)(api);
  assert.equal(reads, 0);
  assert.equal(out.lazy, 1);
  assert.equal(out[sym], 5);
  assert.equal(out.hidden, 9);
  assert.equal(Object.getPrototypeOf(out), Object.getPrototypeOf(api));
  out.assertVersion(7);
  assert.deepEqual(out.targets(), {});
  assert.equal(api.targets, null);
  assert.equal(api.assumption, undefined);
});
test("a missing core assertion fails with version metadata even for the requested major", () => {
  const api = declare((a) => a)({ version });
  for (const [input, range] of [
    [7, "^7.0.0-0"],
    [">=7.12", ">=7.12"],
  ]) {
    assert.throws(() => api.assertVersion(input), {
      code: "BABEL_VERSION_UNSUPPORTED",
      range,
      version,
    });
  }
  for (const value of [null, {}, false, 1.1])
    assert.throws(() => api.assertVersion(value), TypeError);
});
test("all combinations of supplied methods retain their behavior", () => {
  const keys = [
    "assertVersion",
    "targets",
    "assumption",
    "addExternalDependency",
  ];
  for (let bits = 0; bits < 16; bits++) {
    const api = Object.assign(Object.create(null), { version });
    keys.forEach((key, i) => {
      if (bits & (1 << i)) api[key] = () => key;
    });
    const out = declare((x) => x)(api);
    assert.equal(out === api, bits === 15);
    keys.forEach((key) => {
      assert.equal(typeof out[key], "function");
      if (api[key]) assert.equal(out[key], api[key]);
    });
  }
});
test("invalid declarations fail early and host or plugin errors pass through", () => {
  assert.throws(() => declare(null), TypeError);
  const error = Error("configuration error"),
    api = {
      version,
      assertVersion() {
        throw error;
      },
    };
  for (const factory of [
    () => {
      throw error;
    },
    (a) => a.assertVersion(7),
  ])
    assert.throws(
      () => declare(factory)(api),
      (e) => e === error,
    );
});
test("copying a partial host never invokes an inherited setter", () => {
  let writes = 0;
  const proto = {
    set custom(_value) {
      writes++;
    },
  };
  const api = Object.create(proto);
  Object.defineProperty(api, "custom", {
    value: 3,
    enumerable: true,
    configurable: true,
    writable: true,
  });
  Object.defineProperty(api, "__proto__", {
    value: "data",
    enumerable: true,
    configurable: true,
    writable: true,
  });
  const out = declare((a) => a)(api);
  assert.equal(out.custom, 3);
  assert.equal(out.__proto__, "data");
  assert.equal(writes, 0);
  assert.equal(Object.getPrototypeOf(out), proto);
});
