"use strict";

// This file is executed by Bun inside an isolated mixed-name consumer.
// StarterKit calls the PM host's keymap. The plugin it returns must use
// exactly the same registry as the other plugins on the view.
const assert = require("node:assert/strict");
const { Schema } = require("prosemirror-model");
const { EditorState, Plugin } = require("prosemirror-state");
const { keymap } = require("prosemirror-keymap");
const { Transform } = require("prosemirror-transform");

assert.equal(require("vprosemirror-state").Plugin, Plugin);
assert.equal(require("vprosemirror-model").Schema, Schema);
assert.equal(require("vprosemirror-transform").Transform, Transform);
const schema = new Schema({
  nodes: { doc: { content: "paragraph+" }, paragraph: { content: "text*" }, text: {} },
});
const events = [];
let uploadSelected = false;
const plugins = [
  new Plugin({}),
  keymap({
    Enter() {
      if (!uploadSelected) return false;
      events.push("open");
      return true;
    },
  }),
  keymap({
    Enter(state, dispatch) {
      const tr = state.tr.split(state.selection.from);
      assert.ok(tr instanceof Transform);
      dispatch(tr);
      events.push("split");
      return true;
    },
  }),
];
assert.ok(plugins.every((plugin) => plugin instanceof Plugin));
const view = {
  state: EditorState.create({ schema, plugins }),
  dispatch(tr) { view.state = view.state.apply(tr); },
};
function pressEnter() {
  return plugins.some((p) =>
    p.props.handleKeyDown?.(view, { key: "Enter", keyCode: 13 }),
  );
}
assert.ok(pressEnter());
assert.equal(view.state.doc.childCount, 2);
uploadSelected = true;
assert.ok(pressEnter());
assert.equal(view.state.doc.childCount, 2);
assert.deepEqual(events, ["split", "open"]);
