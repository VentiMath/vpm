"use strict";
const measure = require("../../../scripts/tiptap-marks-conformance/text-node-bench.cjs");
const assert = require("node:assert/strict");

// Synthetic content with the example's eleven paragraphs and 43 text runs.
const input = {
  type: "doc",
  content: Array.from({ length: 11 }, (_, i) => ({
    type: "paragraph",
    content: Array.from({ length: i === 10 ? 3 : 4 }, (_, j) => ({
      type: "text",
      text: "Step " + i + "." + j,
      marks: [{ type: j % 2 ? "bold" : "italic" }],
    })),
  })),
};
measure("document", "document", (schema) => [
  {
    name: "Fill an empty editor",
    make(line) {
      const root = schema(line).topNodeType;
      return () => root.createAndFill();
    },
    validate(doc) {
      doc.check();
      assert.equal(doc.toString(), "doc(paragraph)");
    },
  },
  {
    name: "Read and validate a saved document",
    make(line) {
      const s = schema(line);
      return () => {
        const doc = s.nodeFromJSON(input);
        doc.check();
        return doc;
      };
    },
    validate(doc) {
      assert.equal(doc.childCount, 11);
      assert.equal(doc.lastChild.lastChild.text, "Step 10.2");
    },
  },
  {
    name: "Check a root after replacing its content",
    make(line) {
      const s = schema(line),
        blocks = s.nodeFromJSON(input).content;
      return () => s.topNodeType.createChecked(null, blocks);
    },
    validate(doc) {
      assert.equal(doc.type.name, "doc");
      assert.equal(doc.childCount, 11);
      doc.check();
    },
  },
]).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
