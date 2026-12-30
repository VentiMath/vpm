"use strict";
const assert = require("node:assert/strict");
const {
  stage,
  source,
  pkg,
  original,
} = require("../../../scripts/tiptap-marks-conformance/host.cjs");
const { run } = require("../../../scripts/bench-process.cjs");
require("../../../scripts/check-bun.cjs");
const name = "extensions";
const { load, close } = stage("current", [name]);
const { getSchema } = load("@tiptap/core");
const { EditorState } = load("@tiptap/pm/state");
const kit = load("@tiptap/starter-kit").default.configure({
  gapcursor: false,
  undoRedo: false,
  dropcursor: false,
  trailingNode: false,
});
const schema = getSchema([kit]);
const plugins = (ext) =>
  ext.config.addProseMirrorPlugins.call({
    name: ext.name,
    options: ext.options,
    editor: { schema },
  });
function history(line) {
  const h = load(line).UndoRedo;
  const state = EditorState.create({ schema, plugins: plugins(h) });
  return { state, commands: h.config.addCommands.call(h) };
}
run({
  root: source(name),
  upstream: original(name),
  vpm: pkg(name),
  cleanup: close,
  files: [
    "index.cjs",
    "index.mjs",
    "services.cjs",
    "package.json",
    "PROVENANCE.json",
    "bench/compare.cjs",
    "../../scripts/tiptap-marks-conformance/host.cjs",
    "../../scripts/tiptap-marks-conformance/current/package-lock.json",
  ],
  cases: [
    {
      name: "Set up history and cursor plugins",
      make(line) {
        const { UndoRedo, Dropcursor, Gapcursor } = load(line);
        return () => [
          plugins(UndoRedo)[0],
          plugins(Dropcursor)[0],
          plugins(Gapcursor)[0],
        ];
      },
      validate(items) {
        assert.ok(items.every((p) => p.spec));
        assert.ok(items[0].spec.state);
        assert.ok(items[1].spec.view);
        assert.ok(items[2].props.decorations);
      },
    },
    {
      name: "Undo a typed answer",
      make(line) {
        const { state, commands } = history(line);
        const edited = state.apply(state.tr.insertText("Answer"));
        return () => {
          let result;
          commands.undo()({
            state: edited,
            dispatch: (tr) => (result = edited.apply(tr)),
          });
          return result;
        };
      },
      validate(s) {
        assert.equal(s.doc.toString(), "doc(paragraph)");
        assert.equal(s.selection.from, 1);
      },
    },
    {
      name: "Undo and redo toolbar queries",
      make(line) {
        const { state, commands } = history(line);
        const edited = state.apply(state.tr.insertText("Proof"));
        return () => [
          commands.undo()({ state: edited }),
          commands.redo()({ state: edited }),
        ];
      },
      validate(result) {
        assert.deepEqual(result, [true, false]);
      },
    },
    {
      name: "Append a paragraph after a heading",
      make(line) {
        const ext = load(line).TrailingNode;
        const heading = schema.node(
          "heading",
          { level: 2 },
          schema.text("Example"),
        );
        const state = EditorState.create({ schema, plugins: plugins(ext) });
        return () =>
          state.apply(state.tr.replaceWith(0, state.doc.content.size, heading));
      },
      validate(s) {
        s.doc.check();
        assert.equal(s.doc.childCount, 2);
        assert.equal(s.doc.lastChild.type.name, "paragraph");
      },
    },
  ],
}).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
