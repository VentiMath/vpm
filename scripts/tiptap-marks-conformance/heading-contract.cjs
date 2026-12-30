"use strict";
const { contract, fail } = require("./editor-host.cjs");
function probe(load, subject) {
  const { getSchema } = load("@tiptap/core"),
    kit = load("@tiptap/starter-kit").default.configure({ heading: false });
  const align = load("@tiptap/extension-text-align").default.configure({
    types: ["heading", "paragraph"],
  });
  const rows = [subject.options];
  for (const levels of [
    [1, 2, 3, 4, 5, 6],
    [1, 2, 3, 4],
    [2, 4],
    [4, 1, 2],
  ]) {
    const ext = subject.configure({
      levels,
      HTMLAttributes: { class: "topic", style: "color: blue" },
    });
    const s = getSchema([kit, ext, align]);
    const type = s.nodes.heading;
    const context = {
      name: type.name,
      type,
      options: ext.options,
      editor: { commands: { toggleHeading: (a) => a } },
    };
    const { group, content, defining, parseDOM } = type.spec;
    rows.push(
      group,
      content,
      defining,
      parseDOM.map((r) => [r.tag, r.attrs]),
    );
    const api = ext.config.addCommands.call(context);
    const keys = ext.config.addKeyboardShortcuts.call(context);
    rows.push(Object.entries(keys).map(([key, handler]) => [key, handler()]));
    const commands = {
      setNode: (...args) => args,
      toggleNode: (...args) => args,
    };
    for (const level of [0, 1, 2, 3, 4, 5, 6, 7, "2", null]) {
      for (const textAlign of [null, "left", "right", "center", "justify"]) {
        const attrs = { level, textAlign };
        const n = type.createChecked(
          attrs,
          s.text("π + x", [s.mark("italic")]),
        );
        const back = s.nodeFromJSON(n.toJSON());
        back.check();
        rows.push(
          back.toJSON(),
          type.spec.toDOM(back),
          api.setHeading(attrs)({ commands }),
          api.toggleHeading(attrs)({ commands }),
        );
      }
    }
  }
  return rows;
}
contract("heading", "Heading", probe, ["current"]).catch(fail);
