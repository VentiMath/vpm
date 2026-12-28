"use strict";
const assert = require("node:assert/strict");
const { test } = require("node:test");
const common = require("vbabel-helper-annotate-as-pure");
const mark = common.default,
  marker = { type: "CommentBlock", value: "#__PURE__" };

test("import and require expose the Babel default helper", async () => {
  const esm = await import("vbabel-helper-annotate-as-pure");
  assert.equal(common.__esModule, true);
  assert.equal(esm.default, mark);
  const node = { type: "CallExpression" };
  assert.equal(mark(node), undefined);
  assert.deepEqual(node.leadingComments, [marker]);
});
test("a path updates only its node and keeps shared comments intact", () => {
  const comment = Object.freeze({
    type: "CommentLine",
    value: "explanation",
    start: 5,
  });
  const original = Object.freeze([comment]);
  const node = {
    type: "NewExpression",
    leadingComments: original,
    trailingComments: original,
    innerComments: original,
  };
  const path = Object.freeze({ node });
  mark(path);
  const first = node.leadingComments;
  assert.deepEqual(first, [marker, comment]);
  assert.equal(first[1], comment);
  assert.equal(node.trailingComments, original);
  assert.equal(node.innerComments, original);
  mark(node);
  assert.equal(node.leadingComments, first);
});
test("both supported markers survive repeated passes and preserve position", () => {
  for (const value of [" #__PURE__ ", "@__PURE__", "\n  @__PURE__\n"]) {
    const leadingComments = Object.freeze([
      { type: "CommentBlock", value: "note" },
      { type: "CommentBlock", value },
    ]);
    const node = Object.freeze({ type: "CallExpression", leadingComments });
    mark(node);
    assert.equal(node.leadingComments, leadingComments);
  }
});
test("similar text and trailing annotations do not suppress a leading marker", () => {
  const leadingComments = [
    { type: "CommentBlock", value: "#__pure__" },
    { type: "CommentLine", value: "#__NO_SIDE_EFFECTS__" },
  ];
  const node = {
    type: "CallExpression",
    leadingComments,
    trailingComments: [marker],
  };
  mark(node);
  assert.deepEqual(node.leadingComments, [marker, ...leadingComments]);
});
test("new directives do not leak mutable objects between calls", () => {
  const a = { type: "CallExpression", leadingComments: null },
    b = { type: "NewExpression", leadingComments: [] };
  mark(a);
  mark(b);
  a.leadingComments[0].value = "rewritten";
  assert.deepEqual(b.leadingComments, [marker]);
});
test("a detached traversal path cannot acquire comments", () => {
  const path = Object.freeze({ node: null, removed: true });
  assert.equal(mark(path), undefined);
  assert.equal(Object.hasOwn(path, "leadingComments"), false);
});
