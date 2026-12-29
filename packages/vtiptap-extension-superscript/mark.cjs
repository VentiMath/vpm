// Generated from scripts/tiptap-marks-conformance/generate.cjs
"use strict";
function create({ Mark, mergeAttributes }, name, label, tag, alignment, key) {
  const toggle = "toggle" + label;
  const actions = [
    ["set" + label, "setMark"],
    [toggle, "toggleMark"],
    ["unset" + label, "unsetMark"],
  ];
  return Mark.create({
    name,
    addOptions: () => ({ HTMLAttributes: {} }),
    parseHTML() {
      return [
        { tag },
        {
          style: "vertical-align",
          getAttrs: (value) => (value === alignment ? null : false),
        },
      ];
    },
    renderHTML({ HTMLAttributes }) {
      const attrs = mergeAttributes(
        this.options.HTMLAttributes,
        HTMLAttributes,
      );
      return [tag, attrs, 0];
    },
    addCommands() {
      // A mark can be renamed with extend(). Dispatch to that schema name.
      const mark = this.name;
      const handlers = {};
      for (const [publicName, command] of actions) {
        handlers[publicName] =
          () =>
          ({ commands }) =>
            commands[command](mark);
      }
      return handlers;
    },
    addKeyboardShortcuts() {
      return { [key]: () => this.editor.commands[toggle]() };
    },
  });
}

module.exports = core => create(core, "superscript", "Superscript", "sup", "super", "Mod-.");
