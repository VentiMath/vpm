"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Node, Editor, getSchema } = require("@tiptap/core");
const {
  ListItem,
  ListKeymap,
  BulletList,
  OrderedList,
  parsePlainTextOrderedListPaste: parse,
} = require("../index.cjs");
const extensions = [
  Node.create({ name: "doc", topNode: true, content: "block+" }),
  Node.create({ name: "paragraph", group: "block", content: "inline*" }),
  Node.create({ name: "text", group: "inline" }),
  BulletList,
  ListItem,
  OrderedList,
  ListKeymap,
];
const s = getSchema(extensions);
test("lists require items starting with a paragraph", () => {
  const p = s.node("paragraph");
  const ul = s.node("bulletList", null, s.node("listItem", null, p));
  assert.throws(() => s.node("orderedList", null, p), RangeError);
  assert.throws(() => s.node("listItem", null, ul), RangeError);
  s.node("listItem", null, [p, ul]).check();
});
test("typed numbering retains the start without a redundant decimal style", () => {
  const ol = s.nodes.orderedList;
  for (const [start, type, attrs] of [
    [1, "1", {}],
    [0, null, { start: 0 }],
    [5, "I", { start: 5, type: "I" }],
  ]) {
    assert.deepEqual(ol.spec.toDOM(ol.createAndFill({ start, type })), [
      "ol",
      attrs,
      0,
    ]);
  }
});
test("plain paste validates every line, including the last", () => {
  for (const bad of [
    "",
    "1. a\n2. b\nnot a list",
    "1. a\n3. c",
    "0. first",
    "A. x\nb. y",
    "1. a\n1. b",
    "9".repeat(512) + ". bad",
  ])
    assert.equal(parse(bad), null);
});
test("ordered paste keeps literal text and non-default starts", () => {
  for (const [labels, attrs] of [
    [["3", "4"], { start: 3 }],
    [["A", "B"], { type: "A" }],
    [["iv", "v"], { type: "i", start: 4 }],
  ]) {
    const node = parse(labels[0] + ". <test>\r\n" + labels[1] + ") 2 & 3");
    assert.deepEqual(node.attrs, attrs);
    const list = s.nodeFromJSON(node);
    list.check();
    assert.equal(list.textContent, "<test>2 & 3");
  }
});
test("toolbar probes are side-effect free and list switches preserve selection and text", () => {
  const editor = new Editor({
    element: null,
    extensions,
    content: {
      type: "doc",
      content: [
        { type: "paragraph", content: [{ type: "text", text: "Proof" }] },
      ],
    },
  });
  try {
    const original = editor.getJSON();
    assert.ok(editor.can().toggleOrderedList());
    assert.deepEqual(editor.getJSON(), original);
    for (const kind of ["bulletList", "orderedList", "paragraph"]) {
      assert.ok(
        kind === "bulletList"
          ? editor.commands.toggleBulletList()
          : editor.commands.toggleOrderedList(),
      );
      assert.equal(editor.state.doc.firstChild.type.name, kind);
      assert.equal(editor.state.doc.textContent, "Proof");
      editor.state.doc.check();
    }
    assert.deepEqual(editor.getJSON(), original);
  } finally {
    editor.destroy();
  }
});
