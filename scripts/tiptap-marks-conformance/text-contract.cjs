"use strict";
const assert = require("node:assert/strict");
const { contract, fail } = require("./editor-host.cjs");

function inspect(load, text) {
  const { getSchema } = load("@tiptap/core");
  const kit = load("@tiptap/starter-kit").default.configure({ text: false });
  const s = getSchema([kit, text]);
  const samples = [
    "x",
    "a < b & c > d",
    "n⁶",
    "x\u0301",
    "🎲",
    "👩‍🏫",
    "עברית",
    "π\u00a0≈\u00a03",
    "漢字",
    "a\tb\nc",
  ];
  const marks = [
    [],
    ["bold"],
    ["italic", "underline"],
    ["link"],
    ["code"],
    ["strike", "bold"],
  ].map((names) =>
    names.map((n) =>
      s.mark(n, n === "link" ? { href: "https://example.org/" } : null),
    ),
  );
  const rows = [];
  for (const value of samples) {
    for (const left of marks)
      for (const right of marks) {
        const p = s.node("paragraph", null, [
          s.text(value, left),
          s.text("!", right),
        ]);
        const restored = s.nodeFromJSON(JSON.parse(JSON.stringify(p)));
        restored.check();
        assert.equal(restored.childCount, left === right ? 1 : 2);
        assert.equal(restored.textContent, value + "!");
        // Use the editor's UTF-16 offsets to recover the first run, with
        // its original marks, even when adjacent text was coalesced.
        const first = restored.cut(0, value.length);
        assert.ok(first.firstChild.eq(s.text(value, left)));
        rows.push([restored.toJSON(), first.toJSON(), restored.nodeSize]);
      }
  }
  for (const invalid of [null, "", 42, undefined]) {
    assert.throws(
      () => s.nodeFromJSON({ type: "text", text: invalid }),
      RangeError,
    );
  }
  return rows;
}
contract("text", "Text", inspect, ["current"]).catch(fail);
