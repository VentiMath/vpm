"use strict";
const measure = require("../../../scripts/tiptap-marks-conformance/text-node-bench.cjs");
const assert = require("node:assert/strict");
const heading = {
  type: "heading",
  attrs: { level: 2, textAlign: "center" },
  content: [{ type: "text", text: "Example", marks: [{ type: "bold" }] }],
};
measure("paragraph", "paragraph", (schema, command) => [
  {
    name: "Create a blank document",
    make(line) {
      const t = schema(line).topNodeType;
      return () => t.createAndFill();
    },
    validate(doc) {
      assert.equal(doc.toString(), "doc(paragraph)");
    },
  },
  {
    name: "Serialize 11 paragraphs with alignment",
    make(line) {
      const s = schema(line),
        p = s.nodes.paragraph;
      const blocks = Array.from({ length: 11 }, (_, i) =>
        p.create({ textAlign: i % 3 ? null : "center" }, s.text("Proof " + i)),
      );
      return () => blocks.map((node) => p.spec.toDOM(node));
    },
    validate(rows) {
      assert.equal(rows.length, 11);
      assert.equal(
        rows.filter(([, attr]) => attr.style?.includes("center")).length,
        4,
      );
      assert.ok(rows.every(([tag, , hole]) => tag === "p" && hole === 0));
    },
  },
  command(
    "Return a heading to an aligned paragraph",
    heading,
    3,
    (c) => c.setParagraph(),
    (tr) => {
      assert.equal(tr.doc.toString(), 'doc(paragraph(bold("Example")))');
      assert.equal(tr.doc.firstChild.attrs.textAlign, "center");
      assert.equal(tr.selection.from, 3);
    },
  ),
]).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
