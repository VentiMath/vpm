"use strict";
const assert = require("node:assert/strict");
const { contract, fail } = require("./editor-host.cjs");

function inspect(load, root) {
  const { getSchema } = load("@tiptap/core");
  const kit = load("@tiptap/starter-kit").default.configure({
    document: false,
    trailingNode: false,
  });
  const s = getSchema([kit, root]);
  assert.equal(s.topNodeType, s.nodes.doc);
  const t = s.text("Proof", [s.mark("bold")]);
  const p = s.node("paragraph", null, t);
  const item = s.node("listItem", null, p);
  const blocks = [
    p,
    s.node("heading", { level: 3 }, t),
    s.node("blockquote", null, p),
    s.node("codeBlock", null, s.text("x\ny")),
    s.node("horizontalRule"),
    s.node("bulletList", null, item),
    s.node("orderedList", null, item),
  ];
  const nodes = blocks.concat(
    t,
    s.node("hardBreak"),
    item,
    s.node("doc", null, p),
  );
  const rows = [
    s.topNodeType.createAndFill().toJSON(),
    s.topNodeType.spec.content,
  ];
  // Both nodes must belong to the block group. An inline node or nested
  // document is invalid even when a paragraph appears beside it.
  for (const left of nodes)
    for (const right of nodes) {
      const pair = [left, right];
      if (pair.every((n) => blocks.includes(n))) {
        const made = s.node("doc", null, pair);
        const copy = s.nodeFromJSON(made.toJSON());
        copy.check();
        assert.ok(made.eq(copy));
        rows.push([
          copy.toJSON(),
          copy.textBetween(0, copy.content.size, "\n"),
        ]);
      } else {
        assert.throws(() => s.node("doc", null, pair), RangeError);
        rows.push(false);
      }
    }
  const custom = getSchema([kit, root.extend({ content: "heading block*" })]);
  rows.push(custom.topNodeType.createAndFill().toJSON());
  return rows;
}
contract("document", "Document", inspect, ["current"]).catch(fail);
