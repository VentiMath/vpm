"use strict";
// Shared by the standalone emphasis packages. Copy this file into each
// package after editing. The contract checks the shipped copy byte for byte.
function delimiter(symbol, count) {
  // Tiptap needs two captures, the entire span and the text to keep.
  // Require at least one non-space before the next delimiter character.
  const fence = (symbol === "*" ? "\\*" : "_").repeat(count);
  // Consume leading whitespace once. The required character cannot be
  // whitespace, so there is no ambiguity about where that run ends.
  const body = "\\s*[^\\s" + symbol + "][^" + symbol + "]*";
  const pattern = "(?:^|\\s)(" + fence + "(" + body + ")" + fence + ")";
  return {
    input: new RegExp(pattern + "$"),
    // When another opening fence immediately follows whitespace, leave
    // the earlier span literal, as in the editor's clipboard format.
    paste: new RegExp(pattern + "(?!\\s+" + fence + ")", "g"),
  };
}

module.exports = function emphasis(label, tag, width, parseHTML) {
  const star = delimiter("*", width);
  const under = delimiter("_", width);
  const toggle = "toggle" + label;
  function bind({ Mark, mergeAttributes, markInputRule, markPasteRule }) {
    return Mark.create({
      name: label.toLowerCase(),
      addOptions: () => ({ HTMLAttributes: {} }),
      parseHTML,
      renderHTML({ HTMLAttributes }) {
        return [
          tag,
          mergeAttributes(this.options.HTMLAttributes, HTMLAttributes),
          0,
        ];
      },
      addCommands() {
        const action =
          (method) =>
          () =>
          ({ commands }) =>
            commands[method](this.name);
        return {
          ["set" + label]: action("setMark"),
          [toggle]: action("toggleMark"),
          ["unset" + label]: action("unsetMark"),
        };
      },
      addKeyboardShortcuts() {
        const press = () => this.editor.commands[toggle]();
        const key = label[0];
        return { ["Mod-" + key.toLowerCase()]: press, ["Mod-" + key]: press };
      },
      addInputRules() {
        return [star, under].map(({ input }) =>
          markInputRule({ type: this.type, find: input }),
        );
      },
      addPasteRules() {
        return [star, under].map(({ paste }) =>
          markPasteRule({ type: this.type, find: paste }),
        );
      },
    });
  }
  return Object.assign(bind, {
    starInputRegex: star.input,
    starPasteRegex: star.paste,
    underscoreInputRegex: under.input,
    underscorePasteRegex: under.paste,
  });
};
