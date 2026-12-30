"use strict";

// The compatibility expressions include one context character. The actual
// editing rules below give the host only the delimited span, including both ticks.
const inputRegex = /([^`]|^)`([^`]+)`$/;
const pasteRegex = /([^`]|^)`([^`]+)`(?!`)/g;

function span(text, start, end) {
  return {
    index: start,
    text: text.slice(start, end + 1),
    replaceWith: text.slice(start + 1, end),
  };
}

function inputRegexMatch(text) {
  const end = text.length - 1;
  if (end < 2 || text[end] !== "`") return null;
  const start = text.lastIndexOf("`", end - 1);
  if (start < 0 || start === end - 1 || text[start - 1] === "`") return null;
  return span(text, start, end);
}

function pasteRegexMatch(text) {
  const found = [];
  // Skip empty spans. Runs of ticks belong to other syntax, so a pair
  // touching another tick cannot open or close inline code.
  let cursor = 0;
  while (cursor < text.length) {
    let start = text.indexOf("`", cursor);
    if (start < 0) break;
    while (text[start + 1] === "`") start++;
    const end = text.indexOf("`", start + 1);
    if (end < 0) break;
    if (text[start - 1] !== "`" && text[end + 1] !== "`")
      found.push(span(text, start, end));
    cursor = end + 1;
  }
  return found;
}

function bind({ Mark, mergeAttributes, markInputRule, markPasteRule }) {
  return Mark.create({
    name: "code",
    code: true,
    excludes: "_",
    exitable: true,
    addOptions: () => ({ HTMLAttributes: {} }),
    parseHTML: () => [{ tag: "code" }],
    renderHTML({ HTMLAttributes }) {
      return [
        "code",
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
        setCode: action("setMark"),
        toggleCode: action("toggleMark"),
        unsetCode: action("unsetMark"),
      };
    },
    addKeyboardShortcuts() {
      return { "Mod-e": () => this.editor.commands.toggleCode() };
    },
    addInputRules() {
      return [markInputRule({ type: this.type, find: inputRegexMatch })];
    },
    addPasteRules() {
      return [markPasteRule({ type: this.type, find: pasteRegexMatch })];
    },
  });
}
module.exports = Object.assign(bind, {
  inputRegex,
  pasteRegex,
  inputRegexMatch,
  pasteRegexMatch,
});
