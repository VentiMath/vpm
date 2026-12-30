"use strict";
const measure = require("../../../scripts/tiptap-marks-conformance/text-node-bench.cjs");
const assert = require("node:assert/strict");
const block = (type, marks = []) => ({
  type,
  content: [{ type: "text", text: "Proof", marks }],
});
const insert = (c) => c.setHardBreak();
measure("hard-break", "hardBreak", (schema, command) => [
  {
    name: "Serialize an inline break",
    make(line) {
      const type = schema(line).nodes.hardBreak,
        br = type.create();
      return () => type.spec.toDOM(br);
    },
    validate(spec) {
      assert.deepEqual(spec, ["br", {}]);
    },
  },
  command("Break a plain paragraph", block("paragraph"), 3, insert, (tr) => {
    assert.equal(tr.doc.toString(), 'doc(paragraph("Pr", hardBreak, "oof"))');
    assert.equal(tr.selection.from, 4);
  }),
  command(
    "Continue bold text",
    block("paragraph", [{ type: "bold" }]),
    3,
    insert,
    (tr) => {
      assert.equal(
        tr.doc.toString(),
        'doc(paragraph(bold("Pr"), hardBreak, bold("oof")))',
      );
      assert.deepEqual(
        tr.storedMarks.map((m) => m.type.name),
        ["bold"],
      );
    },
  ),
  command("Leave a code block", block("codeBlock"), 3, insert, (tr) => {
    assert.equal(tr.doc.toString(), 'doc(codeBlock("Proof"), paragraph)');
    assert.equal(tr.selection.$from.parent.type.name, "paragraph");
  }),
]).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
