"use strict";
const { contract, fail } = require("./editor-host.cjs");
function probe(load, subject) {
  const { getSchema } = load("@tiptap/core"),
    kit = load("@tiptap/starter-kit").default;
  const out = [];
  for (const defaultAlignment of [null, "left", "right"]) {
    const mark = subject.configure({
      types: ["heading", "paragraph"],
      defaultAlignment,
    });
    const attr =
      mark.config.addGlobalAttributes.call(mark)[0].attributes.textAlign;
    const schema = getSchema([kit, mark]);
    out.push(
      mark.name,
      mark.options,
      Object.keys(mark.config.addKeyboardShortcuts.call(mark)).sort(),
    );
    for (const css of [
      "",
      "unset",
      "inherit",
      "center",
      "right",
      "left",
      "justify",
      "end",
      "RIGHT",
      "left; color: red",
    ]) {
      const textAlign = attr.parseHTML({ style: { textAlign: css } });
      out.push(textAlign);
      for (const type of ["heading", "paragraph", "codeBlock"]) {
        const n = schema.node(
          type,
          { level: 2, textAlign },
          schema.text("selection"),
        );
        const json = n.toJSON();
        out.push(
          json,
          schema.nodes[type].spec.toDOM(schema.nodeFromJSON(json)),
        );
      }
    }
  }
  return out;
}
contract("text-align", "TextAlign", probe).catch(fail);
