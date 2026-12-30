"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Node, getSchema } = require("@tiptap/core");
const { EditorState } = require("@tiptap/pm/state");
const {
  UndoRedo,
  TrailingNode,
  Gapcursor,
  Dropcursor,
  skipTrailingNodeMeta,
} = require("../index.cjs");
function schema(content = "block+") {
  return getSchema([
    Node.create({ name: "doc", topNode: true, content }),
    Node.create({ name: "paragraph", group: "block", content: "text*" }),
    Node.create({
      name: "heading",
      group: "block",
      content: "text*",
      allowGapCursor() {
        return this.name === "heading";
      },
    }),
    Node.create({ name: "text" }),
    Gapcursor,
  ]);
}
function state(opts = {}, content) {
  const s = schema(content),
    doc = s.node("doc", null, s.node("heading"));
  const plugin = TrailingNode.configure(opts);
  return EditorState.create({
    doc,
    plugins: plugin.config.addProseMirrorPlugins.call(plugin),
  });
}
test("trailing block fills only once and accepts the editor default", () => {
  const a = state(),
    b = a.apply(a.tr);
  assert.equal(b.doc.toString(), "doc(heading, paragraph)");
  assert.equal(b.applyTransaction(b.tr).transactions.length, 1);
});
test("the transaction opt-out expires on the next edit", () => {
  const a = state(),
    b = a.apply(a.tr.setMeta(skipTrailingNodeMeta, true));
  assert.equal(b.doc.childCount, 1);
  assert.equal(b.apply(b.tr.insertText("A")).doc.childCount, 2);
});
test("exclusions, missing targets and constrained roots leave the document intact", () => {
  for (const a of [
    state({ notAfter: "heading" }),
    state({ notAfter: ["heading"] }),
    state({ node: "unknown" }),
    state({}, "heading"),
  ]) {
    assert.equal(a.apply(a.tr).doc, a.doc);
  }
});
test("gap cursor node rules can read the node name", () => {
  const s = schema();
  assert.equal(s.nodes.heading.spec.allowGapCursor, true);
  assert.equal(s.nodes.paragraph.spec.allowGapCursor, undefined);
});
test("one editor's undo cannot affect a second editor", () => {
  const plugin = UndoRedo.config.addProseMirrorPlugins.call(UndoRedo);
  const a = EditorState.create({ schema: schema(), plugins: plugin });
  const b = a.apply(a.tr.insertText("proof"));
  const { undo, redo } = UndoRedo.config.addCommands();
  assert.equal(undo()({ state: a }), false);
  let undone, redone;
  assert.ok(undo()({ state: b, dispatch: (tr) => (undone = b.apply(tr)) }));
  assert.ok(undone.doc.eq(a.doc));
  assert.ok(
    redo()({ state: undone, dispatch: (tr) => (redone = undone.apply(tr)) }),
  );
  assert.ok(redone.doc.eq(b.doc));
});
test("cursor settings are local to the extension", () => {
  const configured = Dropcursor.configure({ width: 4, color: false });
  assert.equal(configured.options.color, false);
  assert.equal(Dropcursor.options.width, 1);
});
