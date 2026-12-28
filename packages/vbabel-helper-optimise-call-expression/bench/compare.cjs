"use strict";
require("../../../scripts/check-bun.cjs");
const assert = require("node:assert/strict");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const control = "../../scripts/babel-calls-conformance/";
const upstream = "@babel/helper-optimise-call-expression";
const vpm = "vbabel-helper-optimise-call-expression";
const read = (side) =>
  require(
    side === vpm ? root : path.resolve(root, control, "node_modules", upstream),
  );
const id = (name) => ({ type: "Identifier", name });
const fn = id("fn"),
  receiver = { type: "ThisExpression" };
function tree(name, args, optional, prop) {
  return {
    name,
    make(side) {
      const create = read(side).default;
      return () => create(fn, receiver, args, optional);
    },
    validate(result) {
      assert.equal(
        result.type,
        optional ? "OptionalCallExpression" : "CallExpression",
      );
      assert.equal(result.callee.property.name, prop);
      assert.deepEqual(result.arguments, [
        receiver,
        ...(prop === "apply" ? [args[0].argument] : args),
      ]);
    },
  };
}
const field = {
  name: "Class transform with private calls",
  make(side) {
    const { caller, compile } = require(
      path.resolve(root, control, "caller.cjs"),
    );
    const plugin = caller(read(side));
    const text =
      "class Row { n=4; #f=function(n){return this.n+n}; run(n){return this.#f?.(n)+this.#f(...arguments)} } out.value=new Row().run(3)";
    return () => compile(plugin, text).code;
  },
  validate(code) {
    const out = {};
    Function("out", code)(out);
    assert.equal(out.value, 14);
  },
};
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    vpm,
    upstream,
    cases: [
      tree("Two arguments", [id("a"), id("b")], false, "call"),
      tree(
        "Forward arguments",
        [{ type: "SpreadElement", argument: id("arguments") }],
        false,
        "apply",
      ),
      tree(
        "Optional spread",
        [{ type: "SpreadElement", argument: id("items") }],
        true,
        "call",
      ),
      field,
    ],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      control + "caller.cjs",
      control + "package-lock.json",
    ],
  })
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  });
