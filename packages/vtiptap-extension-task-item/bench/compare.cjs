"use strict";
const assert = require("node:assert/strict");
const { run } = require("../../../scripts/bench-process.cjs");
const {
  stage,
  pkg,
  source,
  original,
} = require("../../../scripts/tiptap-marks-conformance/host.cjs");
const name = "task-item";
const ctx = stage("current", [name]);
const { getSchema } = ctx.load("@tiptap/core");
const { EditorState } = ctx.load("@tiptap/pm/state");
const kit = ctx.load("@tiptap/starter-kit").default;
const list = ctx.load("@tiptap/extension-task-list").default;
function fixture(line) {
  const schema = getSchema([
    kit,
    list,
    ctx.load(line).default.configure({ nested: true }),
  ]);
  const item = schema.node(
    "taskItem",
    { checked: true },
    schema.node("paragraph", null, schema.text("Review")),
  );
  const doc = schema.node(
    "doc",
    null,
    schema.node("taskList", null, [item, item]),
  );
  return { item, state: EditorState.create({ doc }) };
}
const cases = [
  {
    name: "Build a nested checklist schema",
    make(line) {
      const subject = ctx.load(line).default.configure({ nested: true });
      return () => getSchema([kit, list, subject]);
    },
    validate(s) {
      assert.equal(s.nodes.taskItem.spec.content, "paragraph block*");
    },
  },
  {
    name: "Read four checkbox attributes",
    make(line) {
      const rule = fixture(line).item.type.spec.parseDOM[0];
      const elements = ["true", "false", null, ""].map((value) => ({
        getAttribute: (k) => (k === "data-checked" ? value : null),
        hasAttribute: (k) => k === "data-checked" && value !== null,
      }));
      return () => {
        let n = 0;
        for (const el of elements) if (rule.getAttrs(el).checked) n++;
        return n;
      };
    },
    validate(n) {
      assert.equal(n, 2);
    },
  },
  {
    name: "Serialize a completed task",
    make(line) {
      const { item } = fixture(line);
      return () => item.type.spec.toDOM(item);
    },
    validate(x) {
      assert.equal(x[1]["data-checked"], true);
      assert.equal(x[2][1][1].checked, "checked");
    },
  },
  {
    name: "Toggle a row in the host document",
    make(line) {
      const { state, item } = fixture(line);
      return () => state.tr.setNodeMarkup(1, item.type, { checked: false }).doc;
    },
    validate(doc) {
      assert.equal(doc.firstChild.firstChild.attrs.checked, false);
      assert.equal(doc.firstChild.lastChild.attrs.checked, true);
    },
  },
];
run({
  root: source(name),
  upstream: original(name),
  vpm: pkg(name),
  cleanup: ctx.close,
  cases,
  files: [
    "index.cjs",
    "index.mjs",
    name + ".cjs",
    "package.json",
    "PROVENANCE.json",
    "bench/compare.cjs",
    "../../scripts/tiptap-marks-conformance/host.cjs",
  ],
}).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
