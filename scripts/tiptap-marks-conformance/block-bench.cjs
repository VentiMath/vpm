"use strict";
const { stage, source, original, pkg } = require("./host.cjs");
const { run } = require("../bench-process.cjs");
const assert = require("node:assert/strict");
module.exports = async function measure(name, key, body, cases) {
  require("../check-bun.cjs");
  const { load, close } = stage("current", [name]);
  const kit = load("@tiptap/starter-kit").default.configure({ [key]: false });
  const { getSchema } = load("@tiptap/core");
  const { EditorState, TextSelection } = load("@tiptap/pm/state");
  const schema = (line) => getSchema([kit, load(line).default]);
  const suite = "../../scripts/tiptap-marks-conformance/";
  await run({
    root: source(name),
    upstream: original(name),
    vpm: pkg(name),
    cleanup: close,
    files: [
      "index.cjs",
      "index.mjs",
      "node.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      suite + "block-bench.cjs",
      suite + "host.cjs",
      suite + "current/package-lock.json",
    ],
    cases: [
      {
        name: "Register with StarterKit",
        make(line) {
          const ext = load(line).default;
          return () => getSchema([kit, ext]);
        },
        validate(s) {
          assert.ok(s.nodes[key]);
        },
      },
      {
        name: "Serialize saved node",
        make(line) {
          const s = schema(line),
            node = body.create(s);
          return () => node.type.spec.toDOM(node);
        },
        validate: body.validate,
      },
      ...cases(load, schema),
      {
        name: "Apply toolbar transform to a paragraph",
        make(line) {
          const s = schema(line),
            paragraph = s.node("paragraph", null, s.text("Check the result"));
          const doc = s.node("doc", null, paragraph);
          const state = EditorState.create({
            doc,
            selection: TextSelection.create(doc, 1, 6),
          });
          const change = body.command(
            load("@tiptap/pm/commands"),
            s.nodes[key],
          );
          let next;
          const dispatch = (tr) => {
            next = state.apply(tr);
          };
          return () => {
            change(state, dispatch);
            return next;
          };
        },
        validate(s) {
          assert.equal(s.doc.firstChild.type.name, key);
          assert.equal(s.doc.textContent, "Check the result");
        },
      },
    ],
  });
};
