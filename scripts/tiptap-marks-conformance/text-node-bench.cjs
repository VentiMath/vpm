"use strict";
const { stage, source, original, pkg } = require("./host.cjs");
const { run } = require("../bench-process.cjs");
const assert = require("node:assert/strict");
module.exports = async function measure(name, key, cases) {
  require("../check-bun.cjs");
  const { load, close } = stage("current", [name]);
  const kit = load("@tiptap/starter-kit").default.configure({
    [key]: false,
    trailingNode: false,
  });
  const align = load("@tiptap/extension-text-align").default.configure({
    types: ["heading", "paragraph"],
  });
  const { getSchema, Editor, CommandManager } = load("@tiptap/core");
  const extensions = (line) => [kit, load(line).default, align];
  const editors = [];
  // Start each run at an identical editor state. Generate a fresh transaction
  // without timing persistence, history growth or a DOM repaint.
  function command(label, block, at, invoke, validate) {
    return {
      name: label,
      make(line) {
        const editor = new Editor({
          element: null,
          content: { type: "doc", content: [block] },
          extensions: extensions(line),
        });
        editors.push(editor);
        editor.commands.setTextSelection(at);
        const state = editor.state,
          manager = new CommandManager({ editor, state });
        return () => {
          const tr = state.tr;
          return invoke(manager.buildProps(tr).commands) && tr;
        };
      },
      validate(tr) {
        assert.ok(tr);
        tr.doc.check();
        validate(tr);
      },
    };
  }
  const suite = "../../scripts/tiptap-marks-conformance/";
  await run({
    root: source(name),
    upstream: original(name),
    vpm: pkg(name),
    cleanup() {
      for (const e of editors) e.destroy();
      close();
    },
    files: [
      "index.cjs",
      "index.mjs",
      "node.cjs",
      "package.json",
      "PROVENANCE.json",
      "bench/compare.cjs",
      suite + "text-node-bench.cjs",
      suite + "host.cjs",
      suite + "current/package-lock.json",
    ],
    cases: [
      {
        name: "Register with StarterKit and Text Align",
        make(line) {
          const ext = extensions(line);
          return () => getSchema(ext);
        },
        validate(s) {
          assert.ok(s.nodes[key === "document" ? "doc" : key]);
        },
      },
      ...cases((line) => getSchema(extensions(line)), command),
    ],
  });
};
