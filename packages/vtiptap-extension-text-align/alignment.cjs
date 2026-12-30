"use strict";

// Keep command input and serialized data on the same CSS vocabulary. A saved
// JSON document bypasses the HTML parser and may contain arbitrary strings.
const keywords = new Set([
  "start",
  "end",
  "left",
  "right",
  "center",
  "justify",
  "match-parent",
]);
const shortcuts = { left: "l", center: "e", right: "r", justify: "j" };
function permits(options, value) {
  return keywords.has(value) && options.alignments.includes(value);
}
function columns(options) {
  const fallback = permits(options, options.defaultAlignment)
    ? options.defaultAlignment
    : null;
  return {
    default: fallback,
    parseHTML(element) {
      const value = element.style?.textAlign;
      return permits(options, value) ? value : fallback;
    },
    renderHTML({ textAlign }) {
      return permits(options, textAlign)
        ? { style: "text-align: " + textAlign }
        : {};
    },
  };
}
module.exports = function bind({ Extension, isActive }) {
  return Extension.create({
    name: "textAlign",
    addOptions() {
      return {
        types: [],
        alignments: Object.keys(shortcuts),
        defaultAlignment: null,
      };
    },
    addGlobalAttributes() {
      return [
        {
          types: this.options.types,
          attributes: { textAlign: columns(this.options) },
        },
      ];
    },
    addCommands() {
      const options = this.options;
      // Ask the host to perform each edit on one shared chain transaction.
      // A selection can span both a heading and a paragraph.
      const apply = (commands, value) => {
        let changed = false;
        for (const type of options.types) {
          const accepted =
            value === null
              ? commands.resetAttributes(type, "textAlign")
              : commands.updateAttributes(type, { textAlign: value });
          if (accepted) changed = true;
        }
        return changed;
      };
      return {
        setTextAlign:
          (value) =>
          ({ commands }) =>
            permits(options, value) && apply(commands, value),
        unsetTextAlign:
          () =>
          ({ commands }) =>
            apply(commands, null),
        toggleTextAlign:
          (value) =>
          ({ commands, state }) => {
            if (!permits(options, value)) return false;
            return apply(
              commands,
              isActive(state, null, { textAlign: value }) ? null : value,
            );
          },
      };
    },
    addKeyboardShortcuts() {
      const bindings = {};
      for (const [value, key] of Object.entries(shortcuts)) {
        if (permits(this.options, value))
          bindings["Mod-Shift-" + key] = () =>
            this.editor.commands.setTextAlign(value);
      }
      return bindings;
    },
  });
};
