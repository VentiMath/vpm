"use strict";
const assert = require("node:assert/strict");
const {
  cursorHost,
  source,
} = require("../../../scripts/tiptap-marks-conformance/cursor-host.cjs");
const { run } = require("../../../scripts/bench-process.cjs");
require("../../../scripts/check-bun.cjs");
const host = cursorHost("gapcursor");
const { Schema } = host.load("@tiptap/pm/model");
const { EditorState } = host.load("@tiptap/pm/state");
const schema = new Schema({
  nodes: {
    doc: { content: "block+" },
    p: { group: "block", content: "text*" },
    text: {},
    hr: { group: "block" },
    quote: { group: "block", content: "block+" },
  },
});
const hr = schema.node("hr");
const doc = schema.node("doc", null, [
  hr,
  schema.node("quote", null, [hr, hr]),
  hr,
]);
const between = doc.resolve(3),
  edge = doc.resolve(1);
run({
  root: source("gapcursor"),
  upstream: host.reference,
  vpm: host.subject,
  cleanup: host.close,
  files: [
    "index.cjs",
    "gapcursor.cjs",
    "PROVENANCE.json",
    "package.json",
    "bench/compare.cjs",
    "../../scripts/tiptap-marks-conformance/cursor-host.cjs",
    "../../scripts/tiptap-marks-conformance/current/package-lock.json",
  ],
  cases: [
    {
      name: "Create the gap plugin",
      make(line) {
        const { gapCursor } = host.load(line);
        return () => gapCursor();
      },
      validate(plugin) {
        assert.equal(typeof plugin.props.handleKeyDown, "function");
      },
    },
    {
      name: "Place a cursor between rules",
      make(line) {
        const { createSelectionBetween } = host.load(line).gapCursor().props;
        return () => createSelectionBetween({}, between, between);
      },
      validate(s) {
        assert.deepEqual(s.toJSON(), { type: "gapcursor", pos: 3 });
      },
    },
    {
      name: "Restore a bookmark after insertion",
      make(line) {
        const { GapCursor } = host.load(line);
        const state = EditorState.create({
          doc,
          selection: new GapCursor(edge),
        });
        const mark = state.selection.getBookmark();
        const tr = state.tr.insert(0, hr);
        return () => mark.map(tr.mapping).resolve(tr.doc);
      },
      validate(s) {
        assert.deepEqual(s.toJSON(), { type: "gapcursor", pos: 2 });
      },
    },
  ],
}).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
