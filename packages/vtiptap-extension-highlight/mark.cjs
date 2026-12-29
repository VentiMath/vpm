"use strict";

// Host rules consume the entire match, first capture the delimited span
// and use the last capture for the text that receives the mark.
const token = /(?:^|\s)(==((?!\s*==)[^=]+)==)/;
const inputRegex = new RegExp(token.source + "$");
const pasteRegex = new RegExp(token.source + "(?!\\s+==)", "g");

// The toolbar stores theme variables as written. Resolving them to RGB
// here would freeze the old theme when a document is reopened.
function colorValue(raw) {
  if (typeof raw !== "string") return "";
  if (/^var\(--[\w-]+\)$/.test(raw)) return raw;
  const value = raw.trim();
  if (/^(?:[a-z]+|#(?:[\da-f]{3,4}|[\da-f]{6}|[\da-f]{8}))$/i.test(value))
    return raw;
  // Allow CSS colors and variable fallbacks without letting imported
  // data-color append a declaration or swallow the inherited foreground.
  if (
    !/^(?:var|rgba?|hsla?|hwb|(?:ok)?l(?:ab|ch)|color|color-mix|light-dark)\(/i.test(
      value,
    ) ||
    !/^[\w#,.%+*/() -]+$/.test(value) ||
    /\/\*|url\(/i.test(value)
  )
    return "";
  let depth = 0;
  for (let i = 0; i < value.length; i++) {
    if (value[i] === "(") depth++;
    if (value[i] === ")") {
      depth--;
      if (depth === 0 && i !== value.length - 1) return "";
    }
  }
  return depth === 0 ? raw : "";
}

function readColor(element) {
  return (
    colorValue(element.getAttribute("data-color")) ||
    colorValue(element.style.backgroundColor)
  );
}

function colorAttributes(attrs) {
  const color = colorValue(attrs.color);
  if (!color) return {};
  return {
    "data-color": color,
    style: "background-color: " + color + "; color: inherit",
  };
}

function bind({ Mark, mergeAttributes, markInputRule, markPasteRule }) {
  return Mark.create({
    name: "highlight",
    addOptions: () => ({ HTMLAttributes: {}, multicolor: false }),
    addAttributes() {
      if (!this.options.multicolor) return {};
      return {
        color: {
          default: null,
          parseHTML: readColor,
          renderHTML: colorAttributes,
        },
      };
    },
    parseHTML: () => [{ tag: "mark" }],
    renderHTML({ HTMLAttributes }) {
      return [
        "mark",
        mergeAttributes(this.options.HTMLAttributes, HTMLAttributes),
        0,
      ];
    },
    addCommands() {
      const mark = this.name;
      const change =
        (op) =>
        (attrs) =>
        ({ commands }) =>
          commands[op](mark, attrs);
      return {
        setHighlight: change("setMark"),
        toggleHighlight: change("toggleMark"),
        unsetHighlight:
          () =>
          ({ commands }) =>
            commands.unsetMark(mark),
      };
    },
    addKeyboardShortcuts() {
      return { "Mod-Shift-h": () => this.editor.commands.toggleHighlight() };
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
