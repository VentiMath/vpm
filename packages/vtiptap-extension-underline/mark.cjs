"use strict";

// A decoration may carry several lines. Leave the same declaration available
// to the editor's strike parser, and match only complete CSS keywords.
function decoration(value) {
  return /(?:^|[\t\n\f\r ])underline(?:$|[\t\n\f\r ])/i.test(value)
    ? {}
    : false;
}

module.exports = function bind({ Mark, mergeAttributes }) {
  return Mark.create({
    name: "underline",
    addOptions: () => ({ HTMLAttributes: {} }),
    parseHTML() {
      return [
        { tag: "u" },
        { style: "text-decoration", consuming: false, getAttrs: decoration },
      ];
    },
    renderHTML({ HTMLAttributes }) {
      const attrs = mergeAttributes(
        this.options.HTMLAttributes,
        HTMLAttributes,
      );
      return ["u", attrs, 0];
    },
    addCommands() {
      const apply =
        (operation) =>
        () =>
        ({ commands }) =>
          commands[operation](this.name);
      return {
        setUnderline: apply("setMark"),
        toggleUnderline: apply("toggleMark"),
        unsetUnderline: apply("unsetMark"),
      };
    },
    addKeyboardShortcuts() {
      const toggle = () => this.editor.commands.toggleUnderline();
      return { "Mod-u": toggle, "Mod-U": toggle };
    },
  });
};
