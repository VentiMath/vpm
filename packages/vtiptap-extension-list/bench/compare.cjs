"use strict";
const assert = require("node:assert/strict");
const {
  stage,
  pkg,
  original,
  source,
} = require("../../../scripts/tiptap-marks-conformance/host.cjs");
const { run } = require("../../../scripts/bench-process.cjs");
require("../../../scripts/check-bun.cjs");
const { load, close } = stage("current", ["list"]);
const { getSchema, Editor, CommandManager } = load("@tiptap/core");
const kit = load("@tiptap/starter-kit").default.configure({
  bulletList: false,
  listItem: false,
  orderedList: false,
  listKeymap: false,
  trailingNode: false,
});
function extensions(line) {
  const { BulletList, ListItem, OrderedList, ListKeymap } = load(line);
  return [kit, BulletList, ListItem, OrderedList, ListKeymap];
}
const pasted = "1. Choose a number\n2. Write a proof\n3. Check the result";
const editors = [];
function toggle(name, key, type) {
  return {
    name,
    make(line) {
      const editor = new Editor({
        element: null,
        extensions: extensions(line),
        content: {
          type: "doc",
          content: ["one", "two", "three"].map((text) => ({
            type: "paragraph",
            content: [{ type: "text", text }],
          })),
        },
      });
      editors.push(editor);
      editor.commands.setTextSelection({ from: 1, to: 14 });
      const state = editor.state,
        manager = new CommandManager({ editor, state });
      return () => {
        const tr = state.tr;
        manager.buildProps(tr).commands[key]();
        return tr.doc;
      };
    },
    validate(doc) {
      doc.check();
      assert.equal(doc.firstChild.type.name, type);
      assert.equal(doc.firstChild.childCount, 3);
      assert.equal(doc.textContent, "onetwothree");
    },
  };
}
run({
  root: source("list"),
  upstream: original("list"),
  vpm: pkg("list"),
  cleanup() {
    for (const e of editors) e.destroy();
    close();
  },
  files: [
    "index.cjs",
    "index.mjs",
    "list.cjs",
    "keys.cjs",
    "markers.cjs",
    "package.json",
    "PROVENANCE.json",
    "bench/compare.cjs",
    "../../scripts/tiptap-marks-conformance/host.cjs",
    "../../scripts/tiptap-marks-conformance/current/package-lock.json",
  ],
  cases: [
    {
      name: "Build list schema",
      make(line) {
        const ext = extensions(line);
        return () => getSchema(ext);
      },
      validate(s) {
        assert.ok(
          s.nodes.listItem && s.nodes.orderedList && s.nodes.bulletList,
        );
      },
    },
    toggle(
      "Wrap three paragraphs in bullets",
      "toggleBulletList",
      "bulletList",
    ),
    toggle(
      "Wrap three paragraphs in numbers",
      "toggleOrderedList",
      "orderedList",
    ),
    {
      name: "Paste a lettered list across z to aa",
      make(line) {
        const parse = load(line).parsePlainTextOrderedListPaste;
        return () => parse("z) First\naa) Second\nab) Third");
      },
      validate(row) {
        assert.deepEqual(row.attrs, { type: "a", start: 26 });
        assert.equal(row.content.length, 3);
      },
    },
    {
      name: "Parse a numbered clipboard list",
      make(line) {
        const parse = load(line).parsePlainTextOrderedListPaste;
        return () => parse(pasted);
      },
      validate(row) {
        assert.equal(row.content.length, 3);
        assert.equal(
          row.content[1].content[0].content[0].text,
          "Write a proof",
        );
      },
    },
  ],
}).catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
