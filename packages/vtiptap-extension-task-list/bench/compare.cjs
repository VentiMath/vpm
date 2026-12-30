"use strict";
const assert = require("node:assert/strict");
const { run } = require("../../../scripts/bench-process.cjs");
const {
  stage,
  pkg,
  source,
  original,
} = require("../../../scripts/tiptap-marks-conformance/host.cjs");
const name = "task-list";
const ctx = stage("current", [name]);
const { getSchema } = ctx.load("@tiptap/core");
const { EditorState, TextSelection } = ctx.load("@tiptap/pm/state");
const { wrapInList } = ctx.load("@tiptap/pm/schema-list");
const kit = ctx.load("@tiptap/starter-kit").default;
const item = ctx
  .load("@tiptap/extension-task-item")
  .default.configure({ nested: true });
function fixture(line) {
  const list = ctx.load(line).default;
  const schema = getSchema([kit, list, item]);
  const rows = ["Proof", "Answer", "Units"].map((s) =>
    schema.node("paragraph", null, schema.text(s)),
  );
  const doc = schema.node("doc", null, rows);
  const state = EditorState.create({
    doc,
    selection: TextSelection.create(doc, 1, doc.content.size - 1),
  });
  const node = schema.node(
    "taskList",
    null,
    rows.map((row, i) => schema.node("taskItem", { checked: i === 1 }, row)),
  );
  return { node, schema, state, list };
}
const cases = [
  {
    name: "Build a checklist schema",
    make(line) {
      const list = ctx.load(line).default;
      return () => getSchema([kit, list, item]);
    },
    validate(s) {
      assert.equal(s.nodes.taskList.spec.content, "taskItem+");
    },
  },
  {
    name: "Serialize a checklist container",
    make(line) {
      const { node } = fixture(line);
      return () => node.type.spec.toDOM(node);
    },
    validate(result) {
      assert.equal(result[0], "ul");
      assert.equal(result[1]["data-type"], "taskList");
    },
  },
  {
    name: "Reload three tasks from JSON",
    make(line) {
      const { node, schema } = fixture(line);
      const value = node.toJSON();
      return () => schema.nodeFromJSON(value);
    },
    validate(n) {
      assert.equal(n.childCount, 3);
      assert.equal(n.child(1).attrs.checked, true);
    },
  },
  {
    name: "Wrap three selected paragraphs",
    make(line) {
      const { state, schema, list } = fixture(line);
      const { toggleTaskList } = list.config.addCommands.call(list);
      let result;
      const dispatch = (tr) => {
        result = tr.doc;
      };
      const commands = {
        toggleList(name) {
          return wrapInList(schema.nodes[name])(state, dispatch);
        },
      };
      return () => {
        result = null;
        toggleTaskList()({ commands });
        return result;
      };
    },
    validate(doc) {
      assert.equal(doc.firstChild.type.name, "taskList");
      assert.equal(doc.firstChild.childCount, 3);
      assert.equal(doc.firstChild.lastChild.textContent, "Units");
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
