"use strict";

// Preserve the leading whitespace as context. The two captures are the
// complete span and its contents, including any spaces around the text.
const span = /(?:^|\s)(~~(\s*[^\s~][^~]*)~~)/;
const inputRegex = new RegExp(span.source + "$");
const pasteRegex = new RegExp(span.source + "(?!\\s+~~)", "g");

// Check a CSS keyword, not a substring of another declaration or variable.
function decoration(value) {
  if (value === "line-through") return {};
  if (value.length < "line-through".length) return false;
  return /(?:^|[\t\n\f\r ])line-through(?:$|[\t\n\f\r ])/i.test(value)
    ? {}
    : false;
}

function bind({ Mark, mergeAttributes, markInputRule, markPasteRule }) {
  return Mark.create({
    name: "strike",
    addOptions: () => ({ HTMLAttributes: {} }),
    parseHTML() {
      return [
        { tag: "s" },
        { tag: "del" },
        { tag: "strike" },
        // One CSS shorthand can carry both strike and underline.
        { style: "text-decoration", consuming: false, getAttrs: decoration },
      ];
    },
    renderHTML({ HTMLAttributes }) {
      return [
        "s",
        mergeAttributes(this.options.HTMLAttributes, HTMLAttributes),
        0,
      ];
    },
    addCommands() {
      const action =
        (op) =>
        () =>
        ({ commands }) =>
          commands[op](this.name);
      return {
        setStrike: action("setMark"),
        toggleStrike: action("toggleMark"),
        unsetStrike: action("unsetMark"),
      };
    },
    addKeyboardShortcuts() {
      return { "Mod-Shift-s": () => this.editor.commands.toggleStrike() };
    },
    addInputRules() {
      return [markInputRule({ type: this.type, find: inputRegex })];
    },
    addPasteRules() {
      return [markPasteRule({ type: this.type, find: pasteRegex })];
    },
  });
}
module.exports = Object.assign(bind, { inputRegex, pasteRegex });
