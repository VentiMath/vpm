"use strict";
const assert = require("node:assert/strict");
const { stage, pkg, original, source, tag } = require("./host.cjs");
const { run } = require("../bench-process.cjs");
module.exports = async function compare(name) {
  require("../check-bun.cjs");
  const root = source(name),
    vpm = pkg(name),
    upstream = original(name);
  const fixture = "../../scripts/tiptap-marks-conformance/";
  const { load, close } = stage("current", [name]);
  const { getSchema } = load("@tiptap/core");
  const kit = load("@tiptap/starter-kit").default;
  const { EditorState, TextSelection } = load("@tiptap/pm/state");
  const { toggleMark } = load("@tiptap/pm/commands");
  function makeSchema(line) {
    return getSchema([
      kit,
      load(line).default.configure({ HTMLAttributes: { class: "index" } }),
    ]);
  }
  const cases = [
    {
      name: "Configure and register schema",
      make(line) {
        return () => makeSchema(line);
      },
      validate(schema) {
        assert.equal(schema.marks[name].spec.parseDOM[0].tag, tag(name));
      },
    },
    {
      name: "Serialize marked text",
      make(line) {
        const type = makeSchema(line).marks[name],
          mark = type.create();
        return () => type.spec.toDOM(mark);
      },
      validate(dom) {
        assert.deepEqual(dom, [tag(name), { class: "index" }, 0]);
      },
    },
    {
      name: "Toggle selected digit",
      make(line) {
        const schema = makeSchema(line);
        const source = schema.node("doc", null, [
          schema.node("paragraph", null, schema.text("x2")),
        ]);
        const initial = EditorState.create({
          doc: source,
          selection: TextSelection.create(source, 2, 3),
        });
        const toggle = toggleMark(schema.marks[name]);
        let current;
        const dispatch = (transaction) => {
          current = initial.apply(transaction);
        };
        return () => {
          toggle(initial, dispatch);
          return current;
        };
      },
      validate(state) {
        assert.equal(state.doc.firstChild.lastChild.marks[0].type.name, name);
      },
    },
  ];
  await run({
    root,
    upstream,
    vpm,
    cases,
    cleanup: close,
    files: [
      "index.cjs",
      "index.mjs",
      "mark.cjs",
      "PROVENANCE.json",
      "package.json",
      "bench/compare.cjs",
      fixture + "bench.cjs",
      fixture + "host.cjs",
      fixture + "current/package-lock.json",
    ],
  });
};
