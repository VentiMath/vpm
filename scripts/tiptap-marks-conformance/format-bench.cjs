"use strict";
const assert = require("node:assert/strict");
const { stage, source, original, pkg } = require("./host.cjs");
const { run } = require("../bench-process.cjs");

// Register the mark exactly once. Both candidates use the same editor,
// selection, document and transaction implementation.
module.exports = async function measure(
  name,
  { options, attributes, expected, read },
) {
  require("../check-bun.cjs");
  const { load, close } = stage("current", [name]);
  const { getSchema } = load("@tiptap/core");
  const kit = load("@tiptap/starter-kit").default.configure({
    underline: false,
  });
  const { EditorState, TextSelection } = load("@tiptap/pm/state");
  const { toggleMark } = load("@tiptap/pm/commands");
  const schema = (line) =>
    getSchema([kit, load(line).default.configure(options)]);
  const cases = [
    {
      name: "Register mark with StarterKit",
      make(line) {
        return () => schema(line);
      },
      validate(s) {
        assert.ok(s.marks[name]);
      },
    },
    {
      name: "Serialize selection to DOM spec",
      make(line) {
        const type = schema(line).marks[name],
          mark = type.create(attributes);
        return () => type.spec.toDOM(mark);
      },
      validate(value) {
        assert.deepEqual({ ...value[1] }, expected[1]);
        assert.equal(value[0], expected[0]);
        assert.equal(value[2], 0);
      },
    },
    {
      name: "Read pasted formatting",
      make(line) {
        return read.make(load(line).default.configure(options));
      },
      validate: read.validate,
    },
    {
      name: "Apply selection transaction",
      make(line) {
        const s = schema(line),
          doc = s.node("doc", null, [
            s.node("paragraph", null, s.text("Select this text")),
          ]);
        const state = EditorState.create({
          doc,
          selection: TextSelection.create(doc, 8, 12),
        });
        const apply = toggleMark(s.marks[name], attributes);
        let next;
        const dispatch = (tr) => {
          next = state.apply(tr);
        };
        return () => {
          apply(state, dispatch);
          return next;
        };
      },
      validate(state) {
        const result = state.doc.firstChild.child(1);
        assert.equal(result.text, "this");
        assert.equal(result.marks[0].type.name, name);
        assert.deepEqual({ ...result.marks[0].attrs }, attributes);
      },
    },
  ];
  const suite = "../../scripts/tiptap-marks-conformance/";
  await run({
    root: source(name),
    upstream: original(name),
    vpm: pkg(name),
    cases,
    cleanup: close,
    files: [
      "index.cjs",
      "index.mjs",
      "mark.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      suite + "format-bench.cjs",
      suite + "host.cjs",
      suite + "current/package-lock.json",
    ],
  });
};
