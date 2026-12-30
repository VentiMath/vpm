"use strict";
const assert = require("node:assert/strict");
const { contract, fail } = require("./editor-host.cjs");
function inspect(load, api) {
  const {
    UndoRedo,
    TrailingNode,
    Dropcursor,
    Gapcursor,
    skipTrailingNodeMeta,
  } = api;
  const { Node, getSchema } = load("@tiptap/core");
  const { EditorState } = load("@tiptap/pm/state");
  const { closeHistory, undoDepth, redoDepth } = load("@tiptap/pm/history");
  const kit = load("@tiptap/starter-kit").default.configure({
    gapcursor: false,
    dropcursor: false,
    undoRedo: false,
    trailingNode: false,
  });
  const rows = [skipTrailingNodeMeta];
  for (const rule of [true, false, undefined, () => true]) {
    const block = Node.create({
      name: "custom",
      group: "block",
      atom: true,
      allowGapCursor: rule,
    });
    rows.push(
      getSchema([kit, block, Gapcursor]).nodes.custom.spec.allowGapCursor,
    );
  }
  for (const ext of [UndoRedo, TrailingNode, Dropcursor, Gapcursor])
    rows.push([
      ext.name,
      ext.options,
      Object.keys(ext.config.addKeyboardShortcuts?.call(ext) || {}).sort(),
    ]);
  const schema = getSchema([kit]);
  const commands = UndoRedo.config.addCommands.call(UndoRedo);
  for (const depth of [2, 100])
    for (const newGroupDelay of [50, 500]) {
      const history = UndoRedo.configure({ depth, newGroupDelay });
      let state = EditorState.create({
        schema,
        plugins: history.config.addProseMirrorPlugins.call(history),
      });
      function apply(tr) {
        state = state.apply(tr);
        rows.push([
          state.doc.textContent,
          state.selection.from,
          undoDepth(state),
          redoDepth(state),
        ]);
      }
      for (let i = 0; i < 38; i++) {
        const tr = state.tr
          .insertText(String.fromCharCode(65 + (i % 26)))
          .setTime(1000 + i * 100);
        if (i % 4 === 0) closeHistory(tr);
        if (i % 7 === 0) tr.setMeta("addToHistory", false);
        apply(tr);
      }
      for (const command of [commands.undo, commands.redo]) {
        for (let i = 0; i < 45; i++) {
          const prev = state;
          const can = command()({ state });
          assert.equal(prev, state);
          const ok = command()({ state, dispatch: apply });
          assert.equal(can, ok);
          rows.push(ok);
          if (!ok) break;
        }
      }
    }
  return rows;
}
contract("extensions", null, inspect, ["current"]).catch(fail);
