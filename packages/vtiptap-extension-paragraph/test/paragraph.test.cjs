"use strict";
const test = require("node:test"),
  assert = require("node:assert/strict");
const { Editor, Node, getSchema } = require("@tiptap/core");
const { Paragraph } = require("../index.cjs");
const Doc = Node.create({ name: "doc", topNode: true, content: "block+" });
const Text = Node.create({ name: "text", group: "inline" });
const Title = Node.create({
  name: "title",
  group: "block",
  content: "inline*",
});
const nodes = [Doc, Text, Title, Paragraph];
test("empty documents use the paragraph even when another block is listed first", () => {
  const schema = getSchema(nodes);
  assert.equal(schema.topNodeType.createAndFill().toString(), "doc(paragraph)");
  assert.equal(schema.nodes.paragraph.inlineContent, true);
  assert.equal(schema.nodes.paragraph.spec.parseDOM[0].tag, "p");
});
test("configured attributes merge with attributes produced by other extensions", () => {
  const attrs = { class: "answer", style: "color: red" };
  const block = Paragraph.configure({ HTMLAttributes: attrs });
  const supplied = { class: "answer aligned", style: "text-align: center" };
  const spec = block.config.renderHTML.call(block, {
    HTMLAttributes: supplied,
  });
  assert.equal(spec[0], "p");
  assert.equal(spec[2], 0);
  assert.equal(spec[1].class, "answer aligned");
  assert.match(spec[1].style, /text-align: center/);
  assert.match(spec[1].style, /color: red/);
  assert.deepEqual(attrs, { class: "answer", style: "color: red" });
  assert.deepEqual(Paragraph.options.HTMLAttributes, {});
});
test("a range spanning two headings keeps text and selection", () => {
  const head = (text) => ({ type: "title", content: [{ type: "text", text }] });
  const editor = new Editor({
    element: null,
    extensions: nodes,
    content: { type: "doc", content: [head("π"), head("xyz")] },
  });
  try {
    editor.commands.setTextSelection({ from: 1, to: 6 });
    assert.ok(editor.can().setParagraph());
    assert.equal(editor.state.doc.firstChild.type.name, "title");
    assert.ok(editor.commands.setParagraph());
    assert.equal(
      editor.state.doc.toString(),
      'doc(paragraph("π"), paragraph("xyz"))',
    );
    assert.deepEqual(
      [editor.state.selection.from, editor.state.selection.to],
      [1, 6],
    );
  } finally {
    editor.destroy();
  }
});
test("shortcut and command target the configured extension name", () => {
  const custom = Paragraph.extend({ name: "body" });
  const editor = new Editor({
    element: null,
    extensions: [Doc, Text, Title, custom],
    content: { type: "doc", content: [{ type: "title" }] },
  });
  try {
    const keys = Paragraph.config.addKeyboardShortcuts.call({ editor });
    assert.ok(keys["Mod-Alt-0"]());
    assert.equal(editor.state.doc.firstChild.type.name, "body");
  } finally {
    editor.destroy();
  }
});
