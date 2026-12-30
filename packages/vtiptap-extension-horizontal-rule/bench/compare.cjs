"use strict";
const {
  stage,
  source,
  original,
  pkg,
} = require("../../../scripts/tiptap-marks-conformance/host.cjs");
const { run } = require("../../../scripts/bench-process.cjs");
const assert = require("node:assert/strict");
require("../../../scripts/check-bun.cjs");

const name = "horizontal-rule",
  suite = "../../scripts/tiptap-marks-conformance/";
const { load, close } = stage("current", [name]);
const { Editor, getSchema, CommandManager } = load("@tiptap/core");
const kit = load("@tiptap/starter-kit").default.configure({
  horizontalRule: false,
  trailingNode: false,
});
const editors = [];
const paragraph = {
  type: "paragraph",
  content: [{ type: "text", text: "abc" }],
};
const heading = {
  type: "heading",
  attrs: { level: 2 },
  content: [{ type: "text", text: "Details" }],
};

// Each command gets a new transaction at the same document and selection.
// Neither editor accumulates content, history or view work across samples.
function insert(label, blocks, cursor, shape, offset) {
  return {
    name: label,
    make(line) {
      const editor = new Editor({
        element: null,
        extensions: [kit, load(line).default],
        content: { type: "doc", content: blocks },
      });
      editors.push(editor);
      editor.commands.setTextSelection(cursor);
      const state = editor.state,
        manager = new CommandManager({ editor, state });
      return () => {
        const tr = state.tr;
        const ok = manager.buildProps(tr).commands.setHorizontalRule();
        return ok && tr;
      };
    },
    validate(tr) {
      assert.ok(tr);
      tr.doc.check();
      assert.equal(tr.doc.toString(), shape);
      assert.equal(tr.selection.from, offset);
    },
  };
}
run({
  root: source(name),
  upstream: original(name),
  vpm: pkg(name),
  cleanup() {
    for (const editor of editors) editor.destroy();
    close();
  },
  files: [
    "index.cjs",
    "index.mjs",
    "node.cjs",
    "package.json",
    "PROVENANCE.json",
    "bench/compare.cjs",
    suite + "host.cjs",
    suite + "current/package-lock.json",
  ],
  cases: [
    {
      name: "Register with StarterKit",
      make(line) {
        const ext = load(line).default;
        return () => getSchema([kit, ext]);
      },
      validate: (s) => assert.ok(s.nodes.horizontalRule),
    },
    {
      name: "Serialize saved divider",
      make(line) {
        const t = getSchema([kit, load(line).default]).nodes.horizontalRule,
          n = t.create();
        return () => t.spec.toDOM(n);
      },
      validate: (spec) => assert.deepEqual(spec, ["hr", {}]),
    },
    {
      name: "Check 13 separator prefixes",
      make(line) {
        const ext = load(line).default;
        const type = getSchema([kit, ext]).nodes.horizontalRule;
        const [rule] = ext.config.addInputRules.call({
          type,
          options: ext.options,
        });
        const values = [
          "a",
          "ab",
          "---",
          "—",
          "—-",
          "_",
          "__",
          "___",
          "___ ",
          "*",
          "**",
          "***",
          "*** ",
        ];
        return () => {
          let count = 0;
          for (const s of values) if (rule.find.test(s)) count++;
          return count;
        };
      },
      validate: (n) => assert.equal(n, 4),
    },
    insert(
      "Insert before a heading",
      [paragraph, heading],
      4,
      'doc(paragraph("abc"), horizontalRule, heading("Details"))',
      7,
    ),
    insert(
      "Split a paragraph",
      [paragraph],
      2,
      'doc(paragraph("a"), horizontalRule, paragraph("bc"))',
      5,
    ),
    insert(
      "Insert at the end and continue typing",
      [paragraph],
      4,
      'doc(paragraph("abc"), horizontalRule, paragraph)',
      7,
    ),
  ],
}).catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
