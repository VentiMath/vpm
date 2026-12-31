"use strict";
const assert = require("node:assert/strict");
async function verify() {
  const read = process.argv[2] === "esm" ? (n) => import(n) : (n) => require(n);
  const host = (name) => read("vtiptap-pm/" + name);
  const { Schema } = await host("model");
  const { Selection, TextSelection, Plugin, EditorState } = await host("state");
  const { GapCursor, gapCursor } = await host("gapcursor");
  const { dropCursor } = await host("dropcursor");
  const { DecorationSet, EditorView } = await host("view");
  const { history, undo, redo } = await host("history");
  const { Transform } = await host("transform");
  const { keymap } = await host("keymap");
  const { toggleMark } = await host("commands");
  const { splitListItem } = await host("schema-list");
  assert.equal(typeof splitListItem, "function");
  assert.equal(typeof EditorView, "function");
  if (process.env.VPM_RELEASED_PM) {
    const { CellSelection } = await host("tables");
    assert.ok(CellSelection.prototype instanceof Selection);
  } else {
    assert.equal(
      require("vtiptap-pm/package.json").exports["./tables"],
      undefined,
    );
    await assert.rejects(
      async () => host("tables"),
      (e) =>
        [
          "ERR_PACKAGE_PATH_NOT_EXPORTED",
          "MODULE_NOT_FOUND",
          "ERR_MODULE_NOT_FOUND",
        ].includes(e.code),
    );
    for (const [part, cls] of [
      ["state", Selection],
      ["view", EditorView],
      ["model", Schema],
      ["gapcursor", GapCursor],
      ["transform", Transform],
    ]) {
      assert.equal((await import("vtiptap-pm/" + part))[cls.name], cls);
      assert.equal(require("vtiptap-pm/" + part)[cls.name], cls);
    }
  }
  if (process.env.VPM_TIPTAP_PACKED) {
    for (const [sub, klass] of [
      ["state", Selection],
      ["model", Schema],
      ["view", EditorView],
      ["gapcursor", GapCursor],
      ["transform", Transform],
    ]) {
      assert.equal((await read("@tiptap/pm/" + sub))[klass.name], klass);
    }
  } else {
    assert.equal((await read("vprosemirror-state")).Selection, Selection);
    assert.equal((await read("vprosemirror-model")).Schema, Schema);
  }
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
    schema.node("paragraph", null, schema.text("abc")),
  ]);
  const gap = gapCursor();
  const plugins = [
    gap,
    dropCursor(),
    history(),
    keymap({ "Mod-b": toggleMark(schema.marks.bold) }),
  ];
  for (const plugin of plugins) assert.ok(plugin instanceof Plugin);
  const pos = doc.resolve(1);
  const selection = gap.props.createSelectionBetween({}, pos, pos);
  assert.ok(selection instanceof GapCursor && selection instanceof Selection);
  assert.ok(Selection.fromJSON(doc, selection.toJSON()) instanceof GapCursor);
  let state = EditorState.create({ doc, selection, plugins });
  assert.ok(gap.props.decorations(state) instanceof DecorationSet);
  assert.ok(state.tr instanceof Transform);
  const dispatch = (tr) => {
    state = state.apply(tr);
  };
  dispatch(state.tr.setSelection(TextSelection.create(doc, 3, 6)));
  assert.equal(toggleMark(schema.marks.bold)(state, dispatch), true);
  assert.equal(state.doc.rangeHasMark(3, 6, schema.marks.bold), true);
  assert.equal(undo(state, dispatch), true);
  assert.ok(doc.eq(state.doc));
  assert.equal(redo(state, dispatch), true);
  assert.equal(state.doc.rangeHasMark(3, 6, schema.marks.bold), true);
  console.log("round trip passed");
}
verify().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
