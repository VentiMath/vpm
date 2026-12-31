"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const { createRequire } = require("node:module");
const { run } = require("../../../scripts/bench-process.cjs");
require("../../../scripts/check-bun.cjs");
const root = path.resolve(__dirname, "..");
const controls = "../../scripts/tiptap-marks-conformance/current/";
const { pm, sources } = require("../../../scripts/tiptap-host-conformance/closure.cjs");
const upstream = "@tiptap/pm",
  vpm = "vtiptap-pm";
function host(line) {
  const read =
    line === vpm
      ? require
      : createRequire(path.join(root, controls, "package.json"));
  const api = (n) => read(line + "/" + n);
  const { Schema } = api("model");
  const { EditorState, TextSelection } = api("state");
  const { history, undo } = api("history");
  const { dropCursor } = api("dropcursor"),
    { gapCursor } = api("gapcursor");
  const { toggleMark } = api("commands");
  const schema = new Schema({
    nodes: {
      doc: { content: "block+" },
      paragraph: { group: "block", content: "text*" },
      text: {},
      rule: { group: "block" },
    },
    marks: { bold: {} },
  });
  const rule = schema.node("rule");
  const doc = schema.node("doc", null, [
    rule,
    rule,
    schema.node("paragraph", null, schema.text("one two three")),
  ]);
  const plugins = () => [history(), dropCursor(), gapCursor()];
  const state = EditorState.create({
    doc,
    selection: TextSelection.create(doc, 3, 6),
    plugins: plugins(),
  });
  const { Selection, Plugin } = api("state");
  const { GapCursor } = api("gapcursor");
  assert.ok(GapCursor.prototype instanceof Selection);
  assert.ok(state.plugins.every((plugin) => plugin instanceof Plugin));
  const command = toggleMark(schema.marks.bold);
  const pos = doc.resolve(1);
  const select = state.plugins[2].props.createSelectionBetween;
  const dispatch = (tr) => state.apply(tr);
  return {
    setup: () => EditorState.create({ doc, plugins: plugins() }),
    cursor: () => select({}, pos, pos),
    edit: () => {
      let next = state;
      command(state, (tr) => {
        next = dispatch(tr);
      });
      undo(next, (tr) => {
        next = next.apply(tr);
      });
      return next;
    },
  };
}
run({
  root,
  upstream,
  vpm,
  files: [
    "package.json",
    "PROVENANCE.json",
    "bench/compare.cjs",
    controls + "package-lock.json",
    "../../scripts/tiptap-host-conformance/closure.cjs",
    ...sources(pm.filter((name) => name !== vpm)),
    ...Object.keys(require("../package.json").exports)
      .filter((k) => k !== "./package.json")
      .map((k) => k.slice(2) + ".cjs"),
  ],
  cases: [
    {
      name: "Start history and both cursor plugins",
      make: (l) => host(l).setup,
      validate: (x) => assert.equal(x.plugins.length, 3),
    },
    {
      name: "Select between adjacent rules",
      make: (l) => host(l).cursor,
      validate: (x) =>
        assert.deepEqual(x.toJSON(), { type: "gapcursor", pos: 1 }),
    },
    {
      name: "Bold text and undo",
      make: (l) => host(l).edit,
      validate: (x) => {
        assert.equal(x.doc.lastChild.firstChild.marks.length, 0);
        assert.equal(x.selection.from, 3);
        assert.equal(x.selection.to, 6);
      },
    },
  ],
}).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
