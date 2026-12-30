"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const {
  CodeBlock,
  backtickInputRegex,
  tildeInputRegex,
} = require("../index.cjs");
const { Node, getSchema } = require("@tiptap/core");
const { EditorState, TextSelection } = require("@tiptap/pm/state");
const schema = getSchema([
  Node.create({ name: "doc", topNode: true, content: "block+" }),
  Node.create({ name: "paragraph", group: "block", content: "text*" }),
  Node.create({ name: "text", group: "inline" }),
  CodeBlock,
]);
const type = schema.nodes.codeBlock;
function scene(value, start, end = start, isCode = true) {
  const body = schema.node(
    isCode ? "codeBlock" : "paragraph",
    null,
    schema.text(value),
  );
  const doc = schema.node("doc", null, body);
  const editor = {
    state: EditorState.create({
      doc,
      selection: TextSelection.create(doc, start, end),
    }),
  };
  editor.view = {
    get state() {
      return editor.state;
    },
    dispatch(tr) {
      editor.state = editor.state.apply(tr);
    },
  };
  const ctx = {
    editor,
    type,
    name: type.name,
    options: { ...CodeBlock.options, enableTabIndentation: true, tabSize: 2 },
  };
  const keys = CodeBlock.config.addKeyboardShortcuts.call(ctx);
  const paste =
    CodeBlock.config.addProseMirrorPlugins.call(ctx)[0].props.handlePaste;
  return {
    editor,
    keys,
    paste: (raw, text = "a\r\nb\rc") =>
      paste(editor.view, {
        clipboardData: { getData: (k) => (k === "text/plain" ? text : raw) },
      }),
  };
}
test("both fences require a complete line opener", () => {
  for (const [marker, rx] of [
    ["`", backtickInputRegex],
    ["~", tildeInputRegex],
  ]) {
    const fence = marker.repeat(3);
    for (const language of ["", "typescript", "html"])
      assert.equal(rx.exec(fence + language + " ")[1] || "", language);
    for (const bad of [
      " " + fence + " ",
      fence + "C# ",
      marker.repeat(4) + " ",
      fence + "py",
      fence + "ts  ",
    ])
      assert.ok(!rx.test(bad));
  }
});
test("literal code retains leading spaces, unicode and line breaks", () => {
  const node = type.createChecked(
    { language: "c++" },
    schema.text("  π\n🙂\n"),
  );
  assert.deepEqual(type.spec.toDOM(node), [
    "pre",
    {},
    ["code", { class: "language-c++" }, 0],
  ]);
  assert.equal(schema.nodeFromJSON(node.toJSON()).textContent, "  π\n🙂\n");
  assert.equal(type.spec.parseDOM[0].preserveWhitespace, "full");
  assert.equal(type.spec.marks, "");
});
test("malformed and absent metadata pass back to the editor unchanged", () => {
  const { editor, paste } = scene("ab", 2, 2, false);
  const before = editor.state;
  for (const bad of [
    "",
    "{",
    "null",
    "{}",
    '{"mode":true}',
    '{"mode":"js other"}',
  ])
    assert.equal(paste(bad), false);
  assert.equal(paste('{"mode":"js"}', ""), false);
  assert.equal(editor.state, before);
  assert.equal(scene("ab", 2).paste('{"mode":"js"}'), false);
});
test("pasting a snippet at a cursor preserves both sides", () => {
  const { editor, paste } = scene("a🙂", 2, 2, false);
  assert.equal(paste('{"mode":"js"}'), true);
  const { doc, selection } = editor.state;
  assert.equal(doc.childCount, 3);
  assert.equal(doc.child(0).textContent, "a");
  assert.equal(doc.child(2).textContent, "🙂");
  assert.equal(doc.child(1).attrs.language, "js");
  assert.equal(doc.child(1).textContent, "a\nb\nc");
  assert.equal(selection.$from.parent, doc.child(1));
  assert.equal(selection.$from.parentOffset, 5);
});
test("optional indentation can remove the whole selection without empty text nodes", () => {
  const { editor, keys } = scene("   ab", 2, 4);
  assert.equal(keys["Shift-Tab"](), true);
  assert.equal(editor.state.doc.textContent, " ab");
  assert.equal(editor.state.selection.from, 2);
  assert.ok(editor.state.selection.empty);
  keys.Tab();
  assert.equal(editor.state.doc.textContent, "   ab");
  const other = scene("π\n🙂", 1, 5);
  other.keys.Tab();
  assert.equal(other.editor.state.doc.textContent, "  π\n  🙂");
  other.keys["Shift-Tab"]();
  assert.equal(other.editor.state.doc.textContent, "π\n🙂");
  assert.equal(scene("text", 1, 1, false).keys.Tab(), false);
});
