"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { getSchema, Node, Mark } = require("@tiptap/core");
const { Text, default: entry } = require("../index.cjs");
const schema = getSchema([
  Node.create({ name: "doc", topNode: true, content: "block+" }),
  Node.create({ name: "paragraph", group: "block", content: "inline*" }),
  Node.create({
    name: "codeBlock",
    group: "block",
    content: "text*",
    marks: "",
    code: true,
  }),
  Mark.create({ name: "bold" }),
  Text,
]);
test("text uses the host's inline leaf, with no DOM wrapper", () => {
  assert.equal(Text, entry);
  const t = schema.nodes.text;
  assert.ok(t.isText && t.isInline && t.isLeaf);
  assert.equal(t.spec.toDOM, undefined);
  assert.throws(
    () => schema.node("doc", null, schema.text("no block")),
    RangeError,
  );
});
test("text preserves code units, combining characters and bidirectional content", () => {
  const value = "e\u0301 ≠ é · 🎲 · س + ١ < ٣ · 漢字";
  const leaf = schema.text(value);
  assert.equal(leaf.nodeSize, value.length);
  assert.equal(schema.nodeFromJSON(leaf.toJSON()).text, value);
});
test("adjacent text merges only across identical formatting", () => {
  const marks = [schema.mark("bold")];
  const p = schema.node("paragraph", null, [
    schema.text("A", marks),
    schema.text("B", marks),
    schema.text("C"),
  ]);
  assert.equal(p.childCount, 2);
  assert.equal(p.firstChild.text, "AB");
  assert.deepEqual(p.lastChild.marks, []);
});
test("empty paragraphs need no fabricated text", () => {
  assert.equal(schema.node("paragraph").childCount, 0);
  assert.throws(() => schema.text(""), RangeError);
  assert.throws(
    () => schema.nodeFromJSON({ type: "text", text: "" }),
    RangeError,
  );
});
test("code whitespace round trips and the parent controls marks", () => {
  const code = "\tif (a < b && b > 0)\n  return a;\n";
  const block = schema.node("codeBlock", null, schema.text(code));
  assert.equal(schema.nodeFromJSON(block.toJSON()).textContent, code);
  assert.throws(
    () =>
      schema.node("codeBlock", null, schema.text(code, [schema.mark("bold")])),
    RangeError,
  );
});
