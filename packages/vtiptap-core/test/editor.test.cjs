"use strict";
const assert = require("node:assert/strict");
const { test, after } = require("node:test");
const fixture = require("../../../scripts/tiptap-host-conformance/core-fixture.cjs");
const dom = fixture.environment();
const win = dom.window;
let host;
after(() => {
  try {
    host?.close();
  } finally {
    dom.close();
  }
});
host = fixture.setup(true);
const { Editor, extensions, load } = host;
test("both module formats and the extension peers share the VPM editor", async (t) => {
  const { pathToFileURL } = require("node:url");
  const module = await import(
    pathToFileURL(load.resolve("@tiptap/core")).href.replace(
      /index\.cjs$/,
      "index.mjs",
    )
  );
  const editor = edit(t);
  assert.equal(module.Editor, Editor);
  assert.equal(module.Node, load("@tiptap/core").Node);
  for (const [path, key, item] of [
    ["model", "Node", editor.state.doc],
    ["state", "Selection", editor.state.selection],
    ["state", "Transaction", editor.state.tr],
    ["transform", "Transform", editor.state.tr],
    ["view", "EditorView", editor.view],
  ]) {
    const cls = load("vtiptap-pm/" + path)[key];
    assert.equal(load("@tiptap/pm/" + path)[key], cls);
    assert.ok(item instanceof cls, key);
  }
  assert.ok(!editor.schema.nodes.table);
  assert.equal(editor.commands.insertTable, undefined);
});

test("closing a nested editor environment restores all host descriptors", () => {
  const before = Object.getOwnPropertyDescriptors(globalThis);
  const nested = fixture.environment();
  try {
    assert.notEqual(globalThis.window, win);
    assert.equal(globalThis.document, nested.window.document);
  } finally {
    nested.close();
  }
  for (const key of [
    "window",
    "document",
    "MutationObserver",
    "Node",
    "Element",
    "HTMLElement",
    "getComputedStyle",
    "DOMParser",
    "KeyboardEvent",
    "requestAnimationFrame",
    "cancelAnimationFrame",
    "navigator",
  ]) {
    assert.deepEqual(
      Object.getOwnPropertyDescriptor(globalThis, key),
      before[key],
      key,
    );
  }
});
function edit(t, content = "<p>Proof</p>", options = {}) {
  const editor = new Editor({
    element: document.querySelector("main"),
    content,
    extensions,
    injectCSS: false,
    ...options,
  });
  t.after(() => editor.destroy());
  return editor;
}
test("can is inert, chained formatting has one dispatch, undo restores the selection", (t) => {
  let changes = 0;
  const ed = edit(t, undefined, { onUpdate: () => changes++ });
  const state = ed.state;
  assert.ok(
    ed
      .can()
      .chain()
      .setTextSelection({ from: 1, to: 6 })
      .toggleBold()
      .setTextAlign("right")
      .run(),
  );
  assert.equal(ed.state, state);
  assert.equal(changes, 0);
  ed.chain()
    .setTextSelection({ from: 1, to: 6 })
    .toggleBold()
    .setTextAlign("right")
    .run();
  assert.equal(changes, 1);
  assert.equal(
    ed.getHTML(),
    '<p style="text-align: right;"><strong>Proof</strong></p>',
  );
  assert.ok(ed.commands.undo());
  assert.equal(ed.getHTML(), "<p>Proof</p>");
});
test("silent loading with a trailing node does not enter history", (t) => {
  const { TrailingNode } = load("vtiptap-extensions");
  const ed = edit(t, undefined, { extensions: [...extensions, TrailingNode] });
  let edits = 0;
  ed.on("update", () => edits++);
  ed.chain()
    .setContent("<h2>Sample</h2>", { emitUpdate: false })
    .setMeta("addToHistory", false)
    .run();
  assert.equal(ed.getHTML(), "<h2>Sample</h2><p></p>");
  assert.equal(ed.can().undo(), false);
  assert.equal(edits, 0);
  ed.commands.insertContentAt(1, "A");
  ed.commands.undo();
  assert.equal(ed.getHTML(), "<h2>Sample</h2><p></p>");
});
test("ordered markers, nesting, item boundaries and cursor after horizontal rule", (t) => {
  const ed = edit(t, "<ul><li>A</li><li>B</li></ul><p>C</p>");
  ed.commands.setTextSelection(4);
  ed.commands.joinItemForward();
  assert.equal(ed.getHTML(), "<ul><li><p>AB</p></li></ul><p>C</p>");
  ed.commands.setContent("<ol><li>A<ul><li>B</li></ul></li><li>C</li></ol>");
  ed.commands.setTextSelection(4);
  ed.commands.joinItemForward();
  assert.equal(
    ed.getHTML(),
    "<ol><li><p>A</p><p>B</p></li><li><p>C</p></li></ol>",
  );
  ed.chain()
    .setContent("<p>Proof</p><h2>Second</h2>")
    .setTextSelection(6)
    .setHorizontalRule()
    .run();
  assert.equal(ed.state.selection.from, 9);
  assert.equal(ed.getHTML(), "<p>Proof</p><hr><h2>Second</h2>");
  ed.state.doc.check();
});
test("nested tasks and link range survive an HTML and JSON round trip", (t) => {
  const ed = edit(
    t,
    '<p><a href="https://example.org">AB<strong>C</strong></a></p><ul data-type="taskList"><li data-type="taskItem" data-checked="true"><p>Step</p><ul data-type="taskList"><li data-type="taskItem"><p>Test</p></li></ul></li></ul>',
  );
  const before = ed.getJSON();
  ed.commands.setContent(ed.getHTML());
  assert.deepEqual(ed.getJSON(), before);
  ed.commands.setContent(before);
  assert.equal(ed.view.dom.querySelectorAll("input:checked").length, 1);
  ed.chain().setTextSelection(2).extendMarkRange("link").run();
  assert.equal(ed.state.selection.to, 4);
  assert.equal(ed.commands.setLink({ href: "javascript:alert(0)" }), false);
  assert.deepEqual(ed.getJSON(), before);
});
test("typed punctuation and delimiters respect code and reversible substitutions", (t) => {
  const ed = edit(t, "<p></p>");
  function type(text) {
    for (const c of text) {
      const { from, to } = ed.state.selection;
      if (
        !ed.view.someProp("handleTextInput", (handler) =>
          handler(ed.view, from, to, c),
        )
      )
        ed.commands.insertContent(c);
    }
  }
  type("**Proof**");
  assert.equal(ed.getHTML(), "<p><strong>Proof</strong></p>");
  ed.commands.clearContent();
  type("--");
  assert.equal(ed.getText(), "—");
  assert.ok(ed.commands.undoInputRule());
  assert.equal(ed.getText(), "--");
  ed.commands.setContent("<pre><code>x</code></pre>");
  ed.commands.setTextSelection(2);
  type("--");
  assert.equal(ed.getText(), "x--");
});
test("multiple mounts share just one scoped stylesheet and release it", (t) => {
  const first = edit(t, undefined, { injectCSS: true }),
    second = edit(t, undefined, { injectCSS: true });
  const count = () => document.querySelectorAll("style[data-vtiptap]").length;
  assert.equal(count(), 1);
  first.unmount();
  assert.equal(count(), 1);
  second.destroy();
  assert.equal(count(), 0);
  first.mount(document.querySelector("main"));
  assert.ok(first.view.dom.isConnected);
  first.destroy();
  assert.equal(count(), 0);
});

test("clipboard shortcuts preserve plain text and leave code blocks literal", (t) => {
  const editor = edit(t, "<p></p>");
  const parse = (html) => {
    const ev = new win.Event("paste", { cancelable: true, bubbles: true });
    Object.defineProperty(ev, "clipboardData", {
      value: { getData: (t) => (t === "text/html" ? html : "") },
    });
    editor.view.dom.dispatchEvent(ev);
  };
  parse("<p>See **AB** and <code>**raw**</code>.</p>");
  assert.equal(
    editor.getHTML(),
    "<p>See <strong>AB</strong> and <code>**raw**</code>.</p>",
  );
  editor.commands.clearContent();
  parse("<p>www.example.org</p>");
  assert.match(editor.getHTML(), /href="https?:\/\/www.example.org"/);
});
test("tasks retain their checkbox while toggling and undoing", (t) => {
  const editor = edit(
    t,
    '<ul data-type="taskList"><li data-type="taskItem"><p>Test</p></li></ul>',
  );
  const box = editor.view.dom.querySelector("input");
  assert.ok(!box.checked);
  box.click();
  assert.equal(editor.state.doc.firstChild.firstChild.attrs.checked, true);
  assert.equal(editor.view.dom.querySelector("input"), box);
  assert.equal(editor.commands.undo(), true);
  assert.ok(!box.checked);
});

test("split task items honor keepOnSplit through nested edits and undo", (t) => {
  const item =
    '<li data-type="taskItem" data-checked="true"><p>alphabeta</p></li>';
  const inner = '<ul data-type="taskList">' + item + "</ul>";
  const ed = edit(t, inner);
  for (const nested of [false, true]) {
    const html = nested
      ? '<ul data-type="taskList"><li data-type="taskItem"><p>Outer</p>' +
        inner +
        "</li></ul>"
      : inner;
    ed.chain()
      .setContent(html, { emitUpdate: false })
      .setMeta("addToHistory", false)
      .run();
    let start;
    ed.state.doc.descendants((node, pos) => {
      if (node.text === "alphabeta") start = pos;
    });
    ed.commands.setTextSelection(start + 5);
    const before = ed.getJSON();
    const state = ed.state;
    assert.ok(ed.can().splitListItem("taskItem"));
    assert.equal(ed.state, state);
    assert.ok(ed.commands.splitListItem("taskItem"));
    const after = ed.getJSON();
    const list = nested
      ? after.content[0].content[0].content[1]
      : after.content[0];
    assert.deepEqual(
      list.content.map((i) => [i.attrs.checked, i.content[0].content[0].text]),
      [
        [true, "alpha"],
        [false, "beta"],
      ],
    );
    assert.ok(ed.commands.undo());
    assert.deepEqual(ed.getJSON(), before);
    assert.ok(ed.commands.redo());
    assert.deepEqual(ed.getJSON(), after);
  }
});
