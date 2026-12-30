"use strict";
const { contract, fail } = require("./editor-host.cjs");
const assert = require("node:assert/strict");
function inspect(load, subject) {
  const { Editor, CommandManager } = load("@tiptap/core");
  const { TextSelection } = load("@tiptap/pm/state");
  const kit = load("@tiptap/starter-kit").default.configure({
    hardBreak: false,
    trailingNode: false,
  });
  const rows = [
    subject.options,
    Object.keys(subject.config.addKeyboardShortcuts.call({})).sort(),
  ];
  for (const keepMarks of [true, false]) {
    const editor = new Editor({
      element: null,
      extensions: [
        kit,
        subject.configure({ keepMarks, HTMLAttributes: { class: "wrap" } }),
      ],
      content: { type: "doc", content: [{ type: "paragraph" }] },
    });
    try {
      const s = editor.schema,
        t = s.nodes.hardBreak,
        n = t.create();
      const { group, inline, selectable, linebreakReplacement, parseDOM } =
        t.spec;
      rows.push([
        group,
        inline,
        selectable,
        linebreakReplacement,
        parseDOM.map((r) => r.tag),
        t.spec.toDOM(n),
        t.spec.toText({ node: n }),
      ]);
      const runs = [
        [],
        [s.mark("bold")],
        [s.mark("bold"), s.mark("italic")],
        [s.mark("code")],
        [s.mark("link", { href: "https://example.org" })],
      ];
      for (const marks of runs) {
        const content = [s.text("abc", marks), s.text("d")];
        for (const tag of ["paragraph", "heading"]) {
          const doc = s.node("doc", null, [
            s.node(tag, null, content),
            s.node("paragraph", null, s.text("π")),
          ]);
          const positions = [1, 2, 3, 4, 5, 7, 8];
          for (const from of positions)
            for (const to of positions) {
              const state = editor.state.constructor.create({
                doc,
                selection: TextSelection.create(doc, from, to),
              });
              const tr = state.tr,
                manager = new CommandManager({ editor, state });
              assert.ok(manager.buildProps(tr).commands.setHardBreak());
              tr.doc.check();
              const saved = [
                tr.doc.toJSON(),
                tr.selection.toJSON(),
                tr.storedMarks?.map((mark) => mark.type.name),
                tr.scrolledIntoView,
              ];
              tr.insertText("Z");
              rows.push([...saved, tr.doc.toJSON()]);
            }
        }
      }
      for (const type of ["paragraph", "codeBlock"]) {
        editor.commands.setContent({
          type: "doc",
          content: [{ type, content: [{ type: "text", text: "let" }] }],
        });
        editor.commands.setTextSelection(2);
        rows.push(
          editor.can().setHardBreak(),
          editor.commands.setHardBreak(),
          editor.getJSON(),
          editor.getText(),
          editor.state.selection.toJSON(),
        );
      }
    } finally {
      editor.destroy();
    }
  }
  return rows;
}
contract("hard-break", "HardBreak", inspect, ["current"]).catch(fail);
