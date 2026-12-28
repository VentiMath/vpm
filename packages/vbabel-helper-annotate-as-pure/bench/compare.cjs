"use strict";
require("../../../scripts/check-bun.cjs");
const { resolve, join } = require("node:path"),
  assert = require("node:assert/strict");
const root = resolve(__dirname, ".."),
  controls = "../../scripts/babel-expression-conformance/";
const fixture = resolve(root, controls, "node_modules");
const upstream = "@babel/helper-annotate-as-pure",
  vpm = "vbabel-helper-annotate-as-pure";
function compare(name, mode) {
  return {
    name,
    make(side) {
      const mark = require(
        side === vpm ? root : join(fixture, upstream),
      ).default;
      const callee = { type: "Identifier", name: "create" },
        args = [];
      const note = { type: "CommentBlock", value: "license" };
      const previous = [note];
      if (mode === "repeat") {
        const path = {
          node: {
            type: "CallExpression",
            callee,
            arguments: args,
            leadingComments: [
              note,
              { type: "CommentBlock", value: "@__PURE__" },
            ],
          },
        };
        return () => {
          mark(path);
          return path.node.leadingComments;
        };
      }
      if (mode === "comments")
        return () => {
          const node = {
            type: "CallExpression",
            callee,
            arguments: args,
            leadingComments: previous,
          };
          mark(node);
          return node.leadingComments;
        };
      return () => {
        const node = { type: "NewExpression", callee, arguments: args };
        mark(node);
        return node.leadingComments;
      };
    },
    validate(list) {
      assert.equal(list.length, mode === "bare" ? 1 : 2);
      assert.equal(
        list[mode === "repeat" ? 1 : 0].value,
        mode === "repeat" ? "@__PURE__" : "#__PURE__",
      );
      if (mode !== "bare")
        assert.equal(list[mode === "repeat" ? 0 : 1].value, "license");
    },
  };
}
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm,
    cases: [
      compare("New expression", "bare"),
      compare("Call with an existing comment", "comments"),
      compare("Already annotated path", "repeat"),
    ],
    files: [
      "index.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      controls + "package-lock.json",
    ],
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
