"use strict";
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, ".."),
  fixture = path.resolve(root, "../../scripts/prosemirror-view-conformance"),
  control = path.resolve(root, "../../scripts/tiptap-host-conformance"),
  upstream = path.join(control, "node_modules/prosemirror-view");
let cleanup = () => {};
function prepare(file, kind) {
  cleanup();
  const { JSDOM } = require(path.join(fixture, "node_modules/jsdom"));
  const { window } = new JSDOM("<!doctype html><body><main></main></body>", {
    pretendToBeVisual: true,
  });
  for (const name of [
    "window",
    "document",
    "Node",
    "HTMLElement",
    "MutationObserver",
    "getComputedStyle",
  ])
    globalThis[name] = name === "window" ? window : window[name];
  Object.defineProperty(globalThis, "navigator", {
    value: window.navigator,
    configurable: true,
  });
  const { Schema } = require(
      path.join(control, "node_modules/prosemirror-model"),
    ),
    { EditorState } = require(
      path.join(control, "node_modules/prosemirror-state"),
    );
  const api = require(file);
  const schema = new Schema({
    nodes: {
      doc: { content: "paragraph+" },
      paragraph: { content: "text*", toDOM: () => ["p", 0] },
      text: {},
    },
  });
  const doc = schema.node(
    "doc",
    null,
    Array.from({ length: 32 }, (_, i) =>
      schema.node("paragraph", null, schema.text("Paragraph " + i)),
    ),
  );
  const state = EditorState.create({ doc }),
    host = window.document.querySelector("main");
  const make = () => new api.EditorView(host, { state });
  const v = kind === "create" ? null : make();
  cleanup = () => {
    v?.destroy();
    window.close();
  };
  let next = 0;
  if (!v)
    return () => {
      const view = make();
      const count = view.dom.childNodes.length;
      view.destroy();
      return count;
    };
  if (kind === "edit")
    return () => {
      v.dispatch(v.state.tr.insertText((next ^= 1) ? "A" : "B", 1, 2));
      return v.dom.childNodes.length;
    };
  const states = [
    state,
    state.apply(
      state.tr.setSelection(
        require(
          path.join(control, "node_modules/prosemirror-state"),
        ).TextSelection.create(doc, 3, 7),
      ),
    ),
  ];
  return () => {
    v.updateState(states[(next ^= 1)]);
    return v.dom.childNodes.length;
  };
}
const cases = [
  ["create", "mount and destroy 32 editable paragraphs"],
  ["edit", "dispatch one character replacement in 32 paragraphs"],
  ["select", "update an unfocused text selection"],
].map(([kind, name]) => ({
  name,
  make: (file) => prepare(file, kind),
  validate: (n) => assert.equal(n, 32),
}));
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm: root,
    cases,
    files: [
      "editor.cjs",
      "renderer.cjs",
      "index.cjs",
      "decorations.cjs",
      "package.json",
      "bench/editable.cjs",
      "../../scripts/tiptap-host-conformance/package-lock.json",
      "../../scripts/prosemirror-view-conformance/package-lock.json",
    ],
    cleanup: async () => cleanup(),
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
