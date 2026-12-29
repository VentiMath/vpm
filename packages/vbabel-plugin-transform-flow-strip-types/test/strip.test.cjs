"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const strip = require("vbabel-plugin-transform-flow-strip-types").default;
const api = {
  version: "7.29.0",
  assertVersion(n) {
    assert.equal(n, 7);
  },
};
function start(v, values = [], plugins = ["flow"]) {
  const state = {
    file: {
      ast: { comments: values.map((value) => ({ value })) },
      opts: { parserOpts: { plugins } },
    },
  };
  v.Program({}, state);
  return state;
}
const error = (msg) => new Error(msg);
test("inherits the VPM grammar and accepts both loaders", async () => {
  assert.equal(
    strip(api).inherits,
    require("vbabel-plugin-syntax-flow").default,
  );
  assert.equal(
    (await import("vbabel-plugin-transform-flow-strip-types")).default,
    strip,
  );
});
test("pragma decisions belong to one pass, including interleaved transforms", () => {
  const v = strip(api, { requireDirective: true }).visitor;
  const on = start(v, ["* @flow strict-local *", "license @noflow kept"]);
  const off = start(v, ["@flowish", "name@flow.org"]);
  assert.equal(on.file.ast.comments[0].ignore, true);
  assert.equal(on.file.ast.comments[1].value, "license  kept");
  assert.equal(off.file.ast.comments[0].value, "@flowish");
  let count = 0;
  const path = {
    remove() {
      count++;
    },
    buildCodeFrameError: error,
  };
  assert.throws(() => v.Flow(path, off), /requireDirective/);
  v.Flow(path, on);
  assert.equal(count, 1);
});
test("imports with runtime effects remain, including bare imports", () => {
  const v = strip(api).visitor,
    state = start(v);
  const keep = { importKind: null };
  let removed = 0;
  for (const [list, expected] of [
    [[], []],
    [[{ importKind: "type" }, keep], [keep]],
    [[{ importKind: "typeof" }], null],
  ]) {
    const node = { specifiers: list };
    v.ImportDeclaration(
      {
        node,
        remove() {
          removed++;
        },
      },
      state,
    );
    if (expected) assert.deepEqual(node.specifiers, expected);
  }
  assert.equal(removed, 1);
});
test("casts keep the inner expression and only replace once", () => {
  const v = strip(api).visitor;
  const value = { type: "CallExpression" };
  let seen = 0;
  v.TypeCastExpression(
    {
      node: { expression: { type: "TypeCastExpression", expression: value } },
      replaceWith(x) {
        assert.equal(x, value);
        seen++;
      },
    },
    start(v),
  );
  assert.equal(seen, 1);
});
test("deferral does not change TypeScript comments or fields", () => {
  const v = strip(api).visitor;
  const state = start(v, ["@flow"], [["typescript", {}]]);
  v.Class({}, state);
  assert.deepEqual(state.file.ast.comments, [{ value: "@flow" }]);
});
