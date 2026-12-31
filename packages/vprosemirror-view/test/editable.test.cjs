"use strict";
const { test } = require("node:test"),
  assert = require("node:assert/strict");
const {
  JSDOM,
} = require("../../../scripts/prosemirror-view-conformance/node_modules/jsdom");
const { Schema } = require("vprosemirror-model");
const { EditorState, Plugin, TextSelection } = require("vprosemirror-state");
const { EditorView, Decoration, DecorationSet } = require("../index.cjs");
function fixture(props = {}, plugins = []) {
  const { window } = new JSDOM("<body><main class='host'></main>", {
    pretendToBeVisual: true,
  });
  const mount = window.document.querySelector("main");
  const schema = new Schema({
    nodes: {
      doc: { content: "paragraph+" },
      paragraph: {
        content: "text*",
        parseDOM: [{ tag: "p" }],
        toDOM: () => ["p", 0],
      },
      text: {},
    },
  });
  const doc = schema.node(
    "doc",
    null,
    ["alpha", "beta"].map((x) =>
      schema.node("paragraph", null, schema.text(x)),
    ),
  );
  const state = EditorState.create({ doc, plugins });
  const view = new EditorView({ mount }, { state, ...props });
  return {
    view,
    window,
    fire: (event, options) =>
      mount.dispatchEvent(
        new window.InputEvent(event, {
          bubbles: true,
          cancelable: true,
          ...options,
        }),
      ),
    close() {
      view.destroy();
      window.close();
    },
  };
}
test("native selection, input, DOM identity, grapheme deletion and read-only mode", () => {
  const { view, window, fire, close } = fixture();
  const last = view.dom.lastChild;
  view.focus();
  window
    .getSelection()
    .setBaseAndExtent(
      view.dom.firstChild.firstChild,
      0,
      view.dom.firstChild.firstChild,
      5,
    );
  window.document.dispatchEvent(new window.Event("selectionchange"));
  assert.equal(view.state.selection.to, 6);
  assert.equal(
    fire("beforeinput", { inputType: "insertText", data: "a👩‍🚀" }),
    false,
  );
  assert.equal(view.state.doc.firstChild.textContent, "a👩‍🚀");
  fire("beforeinput", { inputType: "deleteContentBackward" });
  assert.equal(view.state.doc.firstChild.textContent, "a");
  assert.equal(view.dom.lastChild, last);
  assert.ok(view.dom.classList.contains("ProseMirror-focused"));
  view.setProps({ editable: () => false });
  fire("beforeinput", { inputType: "insertText", data: "ignored" });
  assert.equal(view.state.doc.firstChild.textContent, "a");
  close();
});
test("composition and native edits reconcile once, preserving the sibling", async () => {
  const { view, window, close } = fixture();
  const last = view.dom.lastChild;
  view.dom.dispatchEvent(new window.Event("compositionstart"));
  view.dom.firstChild.firstChild.data = "alpha日";
  await Promise.resolve();
  assert.equal(view.state.doc.firstChild.textContent, "alpha");
  view.dom.firstChild.firstChild.data = "alpha日本";
  view.dom.dispatchEvent(new window.Event("compositionend"));
  assert.equal(view.state.doc.firstChild.textContent, "alpha日本");
  assert.equal(view.state.selection.from, 8);
  view.dom.firstChild.firstChild.data = "alpha!";
  view.domObserver.flush();
  assert.equal(view.state.doc.firstChild.textContent, "alpha!");
  assert.equal(view.dom.lastChild, last);
  close();
});
test("clipboard text remains literal, HTML uses the schema, paste can be intercepted", () => {
  const { view, close } = fixture();
  view.pasteText("<strong>Hello</strong>");
  assert.equal(view.dom.querySelector("strong"), null);
  assert.match(view.dom.textContent, /^<strong>Hello/);
  view.dispatch(
    view.state.tr.setSelection(TextSelection.create(view.state.doc, 1, 23)),
  );
  view.pasteHTML("<p>world</p>");
  assert.equal(view.state.doc.firstChild.textContent, "worldalpha");
  view.setProps({ handlePaste: () => true });
  view.pasteText("ignored");
  assert.equal(view.state.doc.firstChild.textContent, "worldalpha");
  close();
});
test("plugin and node views retain positions and release resources exactly once", () => {
  let removed = 0,
    updates = 0,
    destroyed = 0;
  const plugin = new Plugin({
    view: () => ({
      update() {
        updates++;
      },
      destroy() {
        destroyed++;
      },
    }),
  });
  const positions = [];
  const { view, window, close } = fixture(
    {
      nodeViews: {
        paragraph: (node, v, pos) => {
          positions.push(pos);
          const dom = v.dom.ownerDocument.createElement("p");
          return {
            dom,
            contentDOM: dom,
            update: () => true,
            destroy() {
              removed++;
            },
          };
        },
      },
      decorations: (s) =>
        DecorationSet.create(s.doc, [
          Decoration.inline(1, 2, { class: "active" }),
        ]),
    },
    [plugin],
  );
  const other = view.dom.lastChild;
  view.dispatch(view.state.tr.insertText("xyz", 2));
  assert.equal(view.dom.lastChild, other);
  assert.equal(positions[1](), 10);
  assert.equal(updates, 1);
  assert.equal(view.dom.querySelector(".active").textContent, "a");
  view.destroy();
  assert.equal(positions[1](), undefined);
  assert.equal(view.dom.className, "host");
  assert.equal(window.document.querySelector("main"), view.dom);
  close();
  assert.deepEqual([removed, destroyed], [2, 1]);
});

test("teardown removes only a view-owned root", () => {
  const { view, window, close } = fixture();
  const live = new EditorView(window.document.body, { state: view.state });
  assert.ok(live.dom.isConnected);
  live.destroy();
  assert.ok(!live.dom.isConnected);
  assert.ok(view.dom.isConnected);
  close();
});
