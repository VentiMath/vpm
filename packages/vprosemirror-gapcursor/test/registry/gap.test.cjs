"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Schema, Slice } = require("@tiptap/pm/model");
const { Selection, EditorState } = require("@tiptap/pm/state");
const { gapCursor, GapCursor } = require("../../index.cjs");
const schema = new Schema({
  nodes: {
    doc: { content: "block+" },
    p: { group: "block", content: "text*" },
    text: {},
    hr: { group: "block" },
    box: { group: "block", content: "block+", allowGapCursor: false },
  },
});
const hr = schema.node("hr"),
  paragraph = schema.node("p", null, schema.text("abc"));
function stateWithGap() {
  const doc = schema.node("doc", null, [hr, hr]);
  return EditorState.create({ doc, selection: new GapCursor(doc.resolve(1)) });
}
test("gap JSON, history bookmarks and fallback after a neighboring paragraph arrives", () => {
  const { selection, doc, tr } = stateWithGap();
  assert.equal(selection.content(), Slice.empty);
  assert.equal(selection.visible, false);
  assert.ok(Selection.fromJSON(doc, selection.toJSON()).eq(selection));
  for (const pos of [null, NaN, 1.1, 3, "1"])
    assert.throws(() => GapCursor.fromJSON(doc, { pos }), RangeError);
  tr.insert(1, paragraph);
  const mapped = selection.map(tr.doc, tr.mapping);
  assert.deepEqual(mapped.toJSON(), { type: "node", anchor: 6 });
  assert.ok(selection.getBookmark().map(tr.mapping).resolve(tr.doc).eq(mapped));
});
test("never steal a normal text arrow, modifier, composing key or read-only click", () => {
  const view = {
    state: EditorState.create({
      doc: schema.node("doc", null, [paragraph, hr, hr]),
    }),
    endOfTextblock: () => false,
    editable: false,
  };
  const props = gapCursor().props;
  for (const key of ["ArrowUp", "ArrowDown", "ArrowRight", "ArrowLeft", "x"])
    assert.equal(props.handleKeyDown(view, { key }), false);
  view.state = stateWithGap();
  for (const kind of [
    "ctrlKey",
    "altKey",
    "shiftKey",
    "metaKey",
    "isComposing",
  ])
    assert.equal(
      props.handleKeyDown(view, { key: "ArrowLeft", [kind]: true }),
      false,
    );
  assert.equal(props.handleClick(view, 1, {}), false);
  assert.equal(
    props.createSelectionBetween(
      view,
      view.state.doc.resolve(0),
      view.state.doc.resolve(1),
    ),
    null,
  );
});
test("block opt-outs, direction checks, deferred widget creation without a global document", () => {
  const doc = schema.node("doc", null, [schema.node("box", null, [hr, hr])]);
  assert.equal(GapCursor.valid(doc.resolve(2)), false);
  assert.equal(GapCursor.findGapCursorFrom(doc.resolve(0), 0), null);
  const [dec] = gapCursor().props.decorations(stateWithGap()).find();
  assert.equal(dec.from, 1);
  const node = dec.type.toDOM({
    dom: { ownerDocument: { createElement: (tag) => ({ tag }) } },
  });
  assert.deepEqual(node, { tag: "div", className: "ProseMirror-gapcursor" });
});
