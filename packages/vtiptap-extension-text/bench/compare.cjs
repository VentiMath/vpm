"use strict";
const assert = require("node:assert/strict");
const measure = require("../../../scripts/tiptap-marks-conformance/text-node-bench.cjs");
const phrase = "π < 3.15 & e\u0301 · 🎲";
const hitCount = 43;
measure("text", "text", (schema, command) => [
  {
    name: "Load 43 alternating marked runs",
    make(line) {
      const s = schema(line),
        runs = Array.from({ length: hitCount }, (_, i) => ({
          type: "text",
          text: phrase,
          marks: [{ type: i % 2 ? "bold" : "italic" }],
        }));
      return () => runs.map((r) => s.nodeFromJSON(r));
    },
    validate(runs) {
      assert.equal(runs.length, hitCount);
      for (const [i, leaf] of runs.entries()) {
        assert.equal(leaf.text, phrase);
        assert.equal(leaf.marks[0].type.name, i % 2 ? "bold" : "italic");
      }
    },
  },
  {
    name: "Serialize 43 marked runs to JSON",
    make(line) {
      const s = schema(line),
        p = s.node(
          "paragraph",
          null,
          Array.from({ length: hitCount }, (_, i) =>
            s.text(phrase, [s.mark(i % 2 ? "italic" : "bold")]),
          ),
        );
      return () => p.toJSON();
    },
    validate(p) {
      assert.equal(p.content.length, hitCount);
      assert.equal(p.content[42].text, phrase);
      assert.equal(p.content[1].marks[0].type, "italic");
    },
  },
  command(
    "Replace a selection inside bold text",
    {
      type: "paragraph",
      content: [{ type: "text", text: "AπB", marks: [{ type: "bold" }] }],
    },
    { from: 2, to: 3 },
    (c) => c.insertContent({ type: "text", text: "🎲" }),
    (tr) => {
      assert.equal(tr.doc.textContent, "A🎲B");
      assert.equal(tr.doc.firstChild.childCount, 1);
      assert.equal(tr.doc.firstChild.firstChild.marks[0].type.name, "bold");
    },
  ),
]).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
