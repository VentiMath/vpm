"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const { Editor, getSchema } = require("@tiptap/core");
const { StarterKit } = require("../index.cjs");
function collect(options) {
  const kit = StarterKit.configure(options);
  return kit.config.addExtensions.call(kit);
}
const names = collect({}).map((x) => x.name);
test("independent switches include nonmatching option and schema names", () => {
  assert.equal(new Set(names).size, 22);
  const key = {
    doc: "document",
    dropCursor: "dropcursor",
    gapCursor: "gapcursor",
  };
  for (const name of names) {
    assert.deepEqual(
      collect({ [key[name] ?? name]: false }).map((x) => x.name),
      names.filter((n) => n !== name),
    );
  }
});
test("fresh options and extension instances isolate editors", () => {
  const one = collect({
    heading: { levels: [2, 4] },
    undoRedo: { depth: 15 },
    listKeymap: false,
  });
  const two = collect({});
  for (const e of one)
    assert.notEqual(
      e,
      two.find((x) => x.name === e.name),
    );
  assert.deepEqual(
    one.find((e) => e.name === "heading").options.levels,
    [2, 4],
  );
  assert.equal(one.find((e) => e.name === "undoRedo").options.depth, 15);
  assert.deepEqual(
    two.find((e) => e.name === "heading").options.levels,
    [1, 2, 3, 4, 5, 6],
  );
  assert.ok(two.find((e) => e.name === "listKeymap"));
});
test("one registration of custom marks, blocks and trailing nodes", () => {
  const custom = [
    "bold",
    "blockquote",
    "code",
    "codeBlock",
    "italic",
    "link",
    "strike",
    "underline",
    "trailingNode",
  ];
  const settings = Object.fromEntries(custom.map((n) => [n, false]));
  const extra = collect({})
    .filter((x) => custom.includes(x.name))
    .map((x) => x.extend({}));
  const editor = new Editor({
    element: null,
    content: { type: "doc", content: [{ type: "paragraph" }] },
    extensions: [StarterKit.configure(settings), ...extra],
  });
  try {
    for (const n of names)
      assert.equal(
        editor.extensionManager.extensions.filter((e) => e.name === n).length,
        1,
        n,
      );
    assert.ok(editor.commands.toggleHeading({ level: 2 }));
    assert.ok(editor.commands.setHorizontalRule());
    editor.state.doc.check();
    assert.match(editor.state.doc.toString(), /horizontalRule/);
  } finally {
    editor.destroy();
  }
});
test("nested list and inline marks round trip with the default schema", () => {
  const schema = getSchema([StarterKit]);
  const p = {
    type: "paragraph",
    content: [
      { type: "text", marks: [{ type: "italic" }], text: "Body" },
      { type: "hardBreak" },
    ],
  };
  const list = (...nodes) => ({
    type: "bulletList",
    content: [{ type: "listItem", content: nodes }],
  });
  const doc = {
    type: "doc",
    content: [list(p, list(p)), { type: "horizontalRule" }],
  };
  const n = schema.nodeFromJSON(doc);
  n.check();
  assert.deepEqual(n.toJSON(), doc);
});
