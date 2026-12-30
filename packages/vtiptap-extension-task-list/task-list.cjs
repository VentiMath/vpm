"use strict";

function bind({ Node, mergeAttributes }) {
  return Node.create({
    name: "taskList",
    group: "block list",
    addOptions() {
      return { itemTypeName: "taskItem", HTMLAttributes: {} };
    },
    content() {
      return this.options.itemTypeName + "+";
    },
    parseHTML() {
      // Give marked checklists precedence over the generic bullet list.
      return [{ tag: 'ul[data-type="' + this.name + '"]', priority: 51 }];
    },
    renderHTML({ HTMLAttributes }) {
      const attrs = mergeAttributes(
        this.options.HTMLAttributes,
        HTMLAttributes,
        { "data-type": this.name },
      );
      return ["ul", attrs, 0];
    },
    addCommands() {
      // Let the host handle wrapping, lifting, and switching from another
      // list. This is also the path used by the toolbar's can() checks.
      const { name, options } = this;
      function toggleTaskList() {
        return ({ commands }) =>
          commands.toggleList(name, options.itemTypeName);
      }
      return { toggleTaskList };
    },
    addKeyboardShortcuts() {
      return { "Mod-Shift-9": () => this.editor.commands.toggleTaskList() };
    },
  });
}
module.exports = { bind };
