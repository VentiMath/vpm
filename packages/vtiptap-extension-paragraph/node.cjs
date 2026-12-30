"use strict";

module.exports = function paragraph({ Node, mergeAttributes }) {
  return Node.create({
    name: "paragraph",
    // The first eligible block becomes the default for an empty document.
    priority: 1000,
    content: "inline*",
    group: "block",
    addOptions: () => ({ HTMLAttributes: {} }),
    parseHTML: () => [{ tag: "p" }],
    renderHTML({ HTMLAttributes }) {
      return [
        "p",
        mergeAttributes(this.options.HTMLAttributes, HTMLAttributes),
        0,
      ];
    },
    addCommands() {
      const name = this.name;
      return {
        setParagraph:
          () =>
          ({ commands }) =>
            commands.setNode(name),
      };
    },
    addKeyboardShortcuts() {
      return { "Mod-Alt-0": () => this.editor.commands.setParagraph() };
    },
  });
};
