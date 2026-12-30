"use strict";
const opener = /^\s*>\s$/;

// Resolve the direct container. A quote can contain another quote or a list,
// whose own first paragraph must keep its normal deletion behavior.
function liftLaterBlock(editor, type) {
  const { empty, $from } = editor.state.selection;
  if (!empty || $from.parentOffset !== 0 || $from.depth < 2) return false;
  const container = $from.depth - 1;
  if ($from.node(container).type !== type || $from.index(container) === 0)
    return false;
  return editor.commands.lift(type.name);
}

function create({ Node, wrappingInputRule, mergeAttributes }) {
  return Node.create({
    name: "blockquote",
    group: "block",
    content: "block+",
    defining: true,
    addOptions: () => ({ HTMLAttributes: {} }),
    parseHTML: () => [{ tag: "blockquote" }],
    renderHTML({ HTMLAttributes }) {
      const attrs = mergeAttributes(
        this.options.HTMLAttributes,
        HTMLAttributes,
      );
      return ["blockquote", attrs, 0];
    },
    addCommands() {
      const name = this.name;
      return {
        setBlockquote:
          () =>
          ({ commands }) =>
            commands.wrapIn(name),
        toggleBlockquote:
          () =>
          ({ commands }) =>
            commands.toggleWrap(name),
        unsetBlockquote:
          () =>
          ({ commands }) =>
            commands.lift(name),
      };
    },
    addInputRules() {
      return [wrappingInputRule({ type: this.type, find: opener })];
    },
    addKeyboardShortcuts() {
      const { editor, type } = this;
      return {
        "Mod-Shift-b": () => editor.commands.toggleBlockquote(),
        Backspace: () => liftLaterBlock(editor, type),
      };
    },
  });
}
module.exports = create;
create.inputRegex = opener;
