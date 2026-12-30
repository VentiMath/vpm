"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { getSchema, Node } = require("@tiptap/core");
const { Document, default: root } = require("../index.cjs");

const paragraph = Node.create({
  name: "paragraph",
  group: "block",
  content: "inline*",
});
const heading = paragraph.extend({ name: "heading" });
const text = Node.create({ name: "text", group: "inline" });
const make = (doc = root) => getSchema([doc, paragraph, heading, text]);

test("doc is the only top node and supplies a valid empty editor", () => {
  assert.equal(root, Document);
  const s = make();
  assert.equal(s.topNodeType, s.nodes.doc);
  const empty = s.topNodeType.createAndFill();
  empty.check();
  assert.deepEqual(empty.toJSON(), {
    type: "doc",
    content: [{ type: "paragraph" }],
  });
  assert.equal(s.topNodeType.spec.toDOM, undefined);
});

test("a checked document rejects empty, inline and nested roots", () => {
  const s = make(),
    d = s.topNodeType;
  for (const content of [
    [],
    s.text("raw"),
    d.createAndFill(),
    [s.node("paragraph"), s.text("raw")],
  ])
    assert.throws(() => d.createChecked(null, content), RangeError);
});

test("a mixed document keeps the order and contents of each block", () => {
  const s = make();
  const blocks = ["heading", "paragraph", "paragraph"].map((n, i) =>
    s.node(n, null, s.text(String(i))),
  );
  const saved = s.node("doc", null, blocks);
  const restored = s.nodeFromJSON(JSON.parse(JSON.stringify(saved)));
  restored.check();
  assert.ok(saved.eq(restored));
  assert.equal(restored.textBetween(0, restored.content.size, "/"), "0/1/2");
});

test("extending the root does not mutate the next editor", () => {
  const strict = make(Document.extend({ content: "heading block*" }));
  assert.equal(
    strict.topNodeType.createAndFill().firstChild.type.name,
    "heading",
  );
  assert.throws(
    () => strict.node("doc", null, strict.node("paragraph")),
    RangeError,
  );
  assert.equal(
    make().topNodeType.createAndFill().firstChild.type.name,
    "paragraph",
  );
});
