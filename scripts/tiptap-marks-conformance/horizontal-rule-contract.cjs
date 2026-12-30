"use strict";
const { contract, fail } = require("./editor-host.cjs");
const assert = require("node:assert/strict");
function probe(load, extension) {
  const { Editor, getSchema } = load("@tiptap/core"),
    kit = load("@tiptap/starter-kit").default.configure({
      horizontalRule: false,
      trailingNode: false,
    });
  const align = load("@tiptap/extension-text-align").default.configure({
    types: ["paragraph", "heading"],
  });
  const p = (text, level) => ({
    type: level ? "heading" : "paragraph",
    ...(level ? { attrs: { textAlign: "left", level } } : {}),
    ...(text ? { content: [{ type: "text", text }] } : {}),
  });
  const hr = { type: "horizontalRule" },
    rows = [extension.options];
  const active = extension.configure({
    HTMLAttributes: { class: "line", title: "Section" },
  });
  const t = getSchema([kit, active]).nodes.horizontalRule;
  rows.push(
    t.spec.group,
    t.spec.parseDOM[0].tag,
    t.spec.toDOM(t.create()),
    t.isLeaf,
  );
  const [rule] = extension.config.addInputRules.call({
    type: t,
    options: extension.options,
  });
  for (const a of ["-", "—", "_", "*", "x"])
    for (const b of ["-", "—", "_", "*", "x"])
      for (const c of ["-", "—", "_", "*", ""])
        for (const d of ["", " ", "\t", "\n", "x"])
          rows.push(rule.find.test(a + b + c + d));
  function insert(blocks, selection, nextNodeType = "paragraph", node = false) {
    const editor = new Editor({
      element: null,
      extensions: [kit, extension.configure({ nextNodeType }), align],
      content: { type: "doc", content: blocks },
    });
    try {
      if (node) editor.commands.setNodeSelection(selection);
      else editor.commands.setTextSelection(selection);
      const before = editor.state;
      const can = editor.can().setHorizontalRule();
      assert.equal(editor.state, before);
      const result = editor.commands.setHorizontalRule();
      editor.state.doc.check();
      const { from, to, $from } = editor.state.selection;
      rows.push(
        can,
        result,
        editor.getJSON(),
        from,
        to,
        $from.parent.type.name,
      );
    } finally {
      editor.destroy();
    }
  }
  for (const start of [p("abc"), p("abc", 2)]) {
    for (const after of [
      [],
      [p("next")],
      [p("Next", 2)],
      [hr, p("Last")],
      [{ type: "blockquote", content: [p("word")] }],
    ]) {
      for (let from = 1; from <= 4; from++)
        for (let to = from; to <= 4; to++)
          insert([start, ...after], { from, to });
    }
  }
  for (const next of ["paragraph", "heading", "missing"]) {
    insert([p()], 1, next);
    insert([hr], 0, next, true);
    insert([hr, p("after", 1)], 0, next, true);
  }
  insert([p("abc"), p("xyz")], { from: 2, to: 8 });
  insert([p("a"), p(), p("heading", 2)], 4);
  for (const pos of [2, 3, 5])
    insert([{ type: "blockquote", content: [p("abc")] }], pos);
  for (const pos of [3, 4, 6])
    insert(
      [
        {
          type: "bulletList",
          content: [{ type: "listItem", content: [p("abc")] }],
        },
      ],
      pos,
    );
  return rows;
}
contract("horizontal-rule", "HorizontalRule", probe, ["current"]).catch(fail);
