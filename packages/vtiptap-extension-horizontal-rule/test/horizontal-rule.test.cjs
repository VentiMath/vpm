"use strict";
const { Editor, Node } = require("@tiptap/core");
const assert = require("node:assert/strict"),
  test = require("node:test");
const { HorizontalRule } = require("../index.cjs");
const p = (text) =>
  text
    ? { type: "paragraph", content: [{ type: "text", text }] }
    : { type: "paragraph" };
const hr = { type: "horizontalRule" };
function setup(content, options = {}) {
  const editor = new Editor({
    element: null,
    content: { type: "doc", content },
    extensions: [
      Node.create({ name: "doc", topNode: true, content: "block+" }),
      Node.create({ name: "paragraph", group: "block", content: "inline*" }),
      Node.create({ name: "title", group: "block", content: "inline*" }),
      Node.create({ name: "image", group: "block", atom: true }),
      Node.create({ name: "text", group: "inline" }),
      HorizontalRule.configure(options),
    ],
  });
  return editor;
}
test("selection probes are read-only and a command splits at the cursor", () => {
  const editor = setup([p("a🙂")]);
  try {
    editor.commands.setTextSelection(2);
    const before = editor.state;
    assert.equal(editor.can().setHorizontalRule(), true);
    assert.equal(editor.state, before);
    assert.equal(editor.commands.setHorizontalRule(), true);
    assert.deepEqual(editor.getJSON().content, [p("a"), hr, p("🙂")]);
    assert.equal(editor.state.selection.from, 5);
  } finally {
    editor.destroy();
  }
});
test("existing heading after an empty paragraph receives the cursor", () => {
  const heading = { ...p("Result"), type: "title" };
  const editor = setup([p("A"), p(), heading]);
  try {
    editor.commands.setTextSelection(4);
    editor.commands.setHorizontalRule();
    assert.deepEqual(editor.getJSON().content, [p("A"), hr, heading]);
    assert.equal(editor.state.selection.$from.parent.type.name, "title");
    assert.equal(editor.state.selection.$from.parentOffset, 0);
  } finally {
    editor.destroy();
  }
});
test("adding a divider after a selected node does not replace the node", () => {
  const editor = setup([{ type: "image" }, p("End")]);
  try {
    editor.commands.setNodeSelection(0);
    editor.commands.setHorizontalRule();
    assert.deepEqual(editor.getJSON().content, [
      { type: "image" },
      hr,
      p("End"),
    ]);
    assert.equal(editor.state.selection.from, 3);
  } finally {
    editor.destroy();
  }
});
test("append a usable trailing block when the requested one is missing or atomic", () => {
  for (const [nextNodeType, expected] of [
    ["title", "title"],
    ["missing", "paragraph"],
    ["horizontalRule", "paragraph"],
    ["image", "paragraph"],
  ]) {
    const editor = setup([p()], { nextNodeType });
    try {
      editor.commands.setHorizontalRule();
      assert.deepEqual(editor.getJSON().content, [hr, { type: expected }]);
      assert.equal(editor.state.selection.from, 2);
      assert.equal(editor.state.selection.$from.parent.type.name, expected);
      editor.state.doc.check();
    } finally {
      editor.destroy();
    }
  }
});
test("an existing divider after the cursor is selectable and keeps its neighbors", () => {
  const editor = setup([p("a"), hr, p("b")]);
  try {
    editor.commands.setTextSelection(2);
    editor.commands.setHorizontalRule();
    assert.deepEqual(editor.getJSON().content, [p("a"), hr, hr, p("b")]);
    assert.equal(editor.state.selection.node.type.name, "horizontalRule");
    assert.equal(editor.state.selection.from, 4);
  } finally {
    editor.destroy();
  }
});
test("only complete separator lines trigger input", () => {
  const [rule] = HorizontalRule.config.addInputRules();
  for (const value of ["---", "—-", "___ ", "*** "])
    assert.equal(rule.find.test(value), true);
  for (const value of [
    "text---",
    "----",
    "***",
    "__ ",
    " ---",
    "_** ",
    "-- ",
    "*** x",
    "*".repeat(65536),
  ])
    assert.equal(rule.find.test(value), false);
});
