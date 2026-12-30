"use strict";
const { contract, fail } = require("./editor-host.cjs");
function inspect(load, subject) {
  const { Editor, getSchema } = load("@tiptap/core");
  const kit = load("@tiptap/starter-kit").default.configure({
    paragraph: false,
    trailingNode: false,
  });
  const align = load("@tiptap/extension-text-align").default.configure({
    types: ["paragraph", "heading"],
  });
  const rows = [
    subject.options,
    subject.config.priority,
    Object.keys(subject.config.addKeyboardShortcuts.call({})),
  ];
  for (const HTMLAttributes of [
    {},
    { class: "copy", style: "padding: 1px", "data-x": "one" },
  ]) {
    const ext = [kit, subject.configure({ HTMLAttributes }), align];
    const schema = getSchema(ext),
      type = schema.nodes.paragraph;
    rows.push(
      schema.topNodeType.createAndFill().toJSON(),
      schema.nodes.listItem.createAndFill().toJSON(),
      type.spec.parseDOM.map((r) => r.tag),
    );
    for (const textAlign of [null, "left", "center", "right", "justify"]) {
      for (const content of [
        null,
        schema.text("π"),
        schema.text("x", [schema.mark("bold"), schema.mark("italic")]),
        [schema.text("A"), schema.node("hardBreak"), schema.text("B")],
      ]) {
        const p = type.createChecked({ textAlign }, content);
        const clone = schema.nodeFromJSON(p.toJSON());
        rows.push(clone.toJSON(), type.spec.toDOM(clone));
      }
      for (const level of [1, 2, 3, 4]) {
        const editor = new Editor({
          element: null,
          extensions: ext,
          content: {
            type: "doc",
            content: [
              {
                type: "heading",
                attrs: { textAlign, level },
                content: [
                  { type: "text", text: "Example", marks: [{ type: "bold" }] },
                ],
              },
            ],
          },
        });
        try {
          editor.commands.setTextSelection({ from: 2, to: 5 });
          rows.push(
            editor.can().setParagraph(),
            editor.commands.setParagraph(),
            editor.getJSON(),
            editor.state.selection.toJSON(),
            editor.getText(),
          );
        } finally {
          editor.destroy();
        }
      }
    }
  }
  return rows;
}
contract("paragraph", "Paragraph", inspect, ["current"]).catch(fail);
