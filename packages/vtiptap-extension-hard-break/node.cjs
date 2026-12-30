"use strict";

// Explicit typing choices (including an empty mark set) take precedence.
// An untouched cursor at the start of a block has no preceding text.
function continuation(tr, allowed) {
  const { $from, $to } = tr.selection;
  const current = tr.storedMarks ?? ($to.parentOffset ? $from.marks() : null);
  return current?.filter((mark) => allowed.includes(mark.type.name));
}

module.exports = function hardBreak({ Node, mergeAttributes }) {
  return Node.create({
    name: "hardBreak",
    inline: true,
    group: "inline",
    selectable: false,
    linebreakReplacement: true,
    addOptions: () => ({ HTMLAttributes: {}, keepMarks: true }),
    parseHTML: () => [{ tag: "br" }],
    renderHTML({ HTMLAttributes }) {
      return [
        "br",
        mergeAttributes(this.options.HTMLAttributes, HTMLAttributes),
      ];
    },
    renderText: () => "\n",
    addCommands() {
      const { options, type } = this;
      return {
        setHardBreak:
          () =>
          ({ editor, commands, tr, dispatch }) => {
            if (commands.exitCode()) return true;
            const { $from } = tr.selection;
            if ($from.parent.type.spec.isolating) return false;
            if (!dispatch) return true;
            const marks =
              options.keepMarks &&
              continuation(tr, editor.extensionManager.splittableMarks);
            // The break itself must not inherit the active mark. Otherwise a
            // non-splitting link could continue through it in the serialized HTML.
            tr.replaceSelectionWith(type.create(), false).scrollIntoView();
            if (marks?.length) tr.ensureMarks(marks);
            return true;
          },
      };
    },
    addKeyboardShortcuts() {
      const insert = () => this.editor.commands.setHardBreak();
      return { "Shift-Enter": insert, "Mod-Enter": insert };
    },
  });
};
