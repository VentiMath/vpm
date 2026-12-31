"use strict";
const path = require("node:path"),
  assert = require("node:assert/strict");
const root = path.resolve(__dirname, "..");
const host = "../../scripts/tiptap-host-conformance";
const {
  setup,
  environment,
  names,
} = require("../../../scripts/tiptap-host-conformance/core-fixture.cjs");
const upstream = path.resolve(root, host, "node_modules/@tiptap/core");
const {
  pm,
  sources,
} = require("../../../scripts/tiptap-host-conformance/closure.cjs");
let fixture, window, editor;
const html =
  "<h2>Geometry</h2><p>Find <strong>AB</strong>.</p><ol><li><p>First</p></li><li><p>Second</p></li></ol><p></p>";
function prepare(file, kind) {
  editor?.destroy();
  window ??= environment();
  fixture ??= setup(file === root);
  const { Editor, extensions, load } = fixture;
  const { EditorState } = load("@tiptap/pm/state");
  const create = () =>
    new Editor({
      element: document.querySelector("main"),
      extensions,
      content: html,
      injectCSS: false,
    });
  // Validate the actual editor and undo stack before timing any case.
  const sample = create();
  assert.ok(sample.state instanceof EditorState);
  assert.equal(sample.state.doc.childCount, 4);
  assert.ok(
    sample.chain().setTextSelection({ from: 1, to: 6 }).toggleBold().run(),
  );
  assert.ok(sample.isActive("bold"));
  assert.ok(sample.commands.undo());
  assert.ok(!sample.isActive("bold"));
  sample.destroy();
  if (kind === "create")
    return () => {
      const ed = create(),
        n = ed.state.doc.childCount;
      ed.destroy();
      return n;
    };
  editor = create();
  if (kind === "load") {
    let toggle = false;
    const other = html.replace("Geometry", "Counting");
    return () => {
      editor
        .chain()
        .setContent((toggle = !toggle) ? other : html, { emitUpdate: false })
        .setMeta("addToHistory", false)
        .run();
      return editor.state.doc.childCount;
    };
  }
  editor.commands.setTextSelection({ from: 1, to: 6 });
  return () => {
    editor.chain().toggleBold().setMeta("addToHistory", false).run();
    return editor.state.doc.childCount;
  };
}
const cases = [
  ["create", "mount editor with StarterKit and eight extensions, then destroy"],
  ["load", "silently replace saved headings, marks and numbered lists"],
  ["toggle", "toggle bold on the selected text without history"],
].map(([kind, name]) => ({
  name,
  make: (file) => prepare(file, kind),
  validate: (n) => assert.equal(n, 4),
}));
require("../../../scripts/bench-process.cjs")
  .run({
    root,
    upstream,
    vpm: root,
    cases,
    files: [
      "package.json",
      "core.cjs",
      "commands.cjs",
      "schema.cjs",
      "rules.cjs",
      "index.cjs",
      "bench/compare.cjs",
      host + "/core-fixture.cjs",
      host + "/closure.cjs",
      ...sources(pm),
      host + "/package-lock.json",
      "../../scripts/prosemirror-view-conformance/package-lock.json",
      ...names.flatMap((n) =>
        require("../../" + n + "/package.json")
          .files.filter((f) => f.endsWith(".cjs"))
          .map((f) => "../" + n + "/" + f),
      ),
    ],
    cleanup: async () => {
      editor?.destroy();
      fixture?.close();
      window?.close();
    },
  })
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  });
