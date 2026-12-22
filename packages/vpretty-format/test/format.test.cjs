"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { format, plugins, DEFAULT_OPTIONS } = require("vpretty-format");

test("both entries expose one formatter and the DOM plugins", async () => {
  const esm = await import("vpretty-format");
  assert.equal(esm.default, format);
  assert.equal(esm.plugins, plugins);
  assert.equal(DEFAULT_OPTIONS.theme.tag, "cyan");
});
test("missing values and escape rules", () => {
  assert.equal(
    format(['\\"', "A\nB", null, undefined, -0, 34n, Symbol("a")], {
      min: true,
    }),
    '["\\\\\\"", "A\nB", null, undefined, -0, 34n, Symbol(a)]',
  );
  assert.equal(format("a\\b", { escapeString: false }), '"a\\b"');
  assert.equal(format(/a[i]/, { escapeRegex: true }), "/a\\[i\\]/");
  assert.equal(format(new Date(0)), "1970-01-01T00:00:00.000Z");
  assert.equal(format(new TypeError("oops")), "[TypeError: oops]");
  assert.equal(format(format, { printFunctionName: false }), "[Function]");
});
test("depth, width, sparse values and object ancestry", () => {
  const value = { name: "Hi" };
  value.self = value;
  assert.equal(
    format([value, value], { min: true }),
    '[{"name": "Hi", "self": [Circular]}, {"name": "Hi", "self": [Circular]}]',
  );
  assert.equal(format([value], { min: true, maxDepth: 1 }), "[[Object]]");
  assert.equal(format([, 1, 2], { min: true, maxWidth: 2 }), "[, 1, …]");
  assert.equal(
    format({ b: 1, a: 2 }, { min: true, compareKeys: null }),
    '{"b": 1, "a": 2}',
  );
  const item = {
    toJSON() {
      return this;
    },
  };
  assert.equal(format(item), "[Circular]");
  assert.equal(
    format({
      toJSON() {
        return "a";
      },
    }),
    '"a"',
  );
});
test("custom serializer has control over recursion and receives a stable path", () => {
  const wrap = {
    test: (v) => v === "wrapper",
    serialize(v, c, pad, depth, refs, print) {
      assert.equal(c.spacingInner, " ");
      assert.equal(depth, 1);
      assert.equal(refs.length, 1);
      return print({ x: "printed" }, c, pad, depth, refs);
    },
  };
  assert.equal(
    format(["wrapper"], { plugins: [wrap], min: true }),
    '[{"x": "printed"}]',
  );
  const legacy = {
    test: (v) => v === true,
    print(v, print, indent) {
      return indent("head\n" + print("ok"));
    },
  };
  assert.equal(format(true, { plugins: [legacy] }), '  head\n  "ok"');
});
test("invalid plugin output and options fail visibly", () => {
  assert.throws(
    () =>
      format(1, {
        plugins: [
          {
            test() {
              throw Error("broken");
            },
          },
        ],
      }),
    { name: "PrettyFormatPluginError", message: "broken" },
  );
  assert.throws(
    () =>
      format(2, { plugins: [{ test: () => true, serialize: () => false }] }),
    /string/,
  );
  assert.throws(() => format([], { min: true, indent: 4 }), /indent/);
  assert.throws(() => format(null, { other: 1 }), /other/);
  assert.throws(
    () => format("test", { highlight: true, theme: { tag: "constructor" } }),
    /constructor/,
  );
  assert.equal(format(null, { plugins: Object.values(plugins) }), "null");
});
test("collections never inspect the window through their owners", () => {
  const list = Object.assign(
    Object.create({ constructor: { name: "NodeList" } }),
    { 0: "math", 1: "art", length: 2 },
  );
  Object.defineProperty(list, "ownerDocument", {
    get() {
      throw Error("unrelated");
    },
  });
  assert.equal(
    format(list, { plugins: [plugins.DOMCollection], maxWidth: 1 }),
    'NodeList [\n  "math",\n  …\n]',
  );
});
