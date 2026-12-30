"use strict";

// Capture the token separately from its boundary so the editor can
// preserve leading space. Keep the typed shortcut to one line.
const inputRegex =
  /(?:^|\s)(!\[([^\[\]\r\n]*)\]\(([^\s]+)(?:[ \t]+(?:"(?=[^\s"]+")|'(?=[^\s']+'))([^\s"']+)["'])?\))$/;
function importSource(element) {
  const source = element.getAttribute("src");
  if (source == null) return false;
  // URL parsing ignores leading control characters and removes tabs
  // and line breaks before interpreting the scheme.
  return /^[\x00-\x20]*d[\t\n\r]*a[\t\n\r]*t[\t\n\r]*a[\t\n\r]*:/i.test(source)
    ? false
    : null;
}
function fromShortcut(match) {
  const [, , alt, src, title] = match;
  return { src, alt, title };
}

function bind(core) {
  // The 2.x editor persists three attributes. The 3.x host supplies the
  // resizable node view and adds width and height to its saved schema.
  const dimensions = typeof core.ResizableNodeView === "function";
  const { Node, mergeAttributes, nodeInputRule } = core;
  return Node.create({
    name: "image",
    draggable: true,
    addOptions() {
      return {
        inline: false,
        allowBase64: false,
        HTMLAttributes: {},
        ...(dimensions ? { resize: false } : {}),
      };
    },
    group() {
      return this.options.inline ? "inline" : "block";
    },
    inline() {
      return this.options.inline;
    },
    addAttributes() {
      const fields = {
        src: { default: null },
        alt: { default: null },
        title: { default: null },
      };
      if (dimensions) {
        fields.width = { default: null };
        fields.height = { default: null };
      }
      return fields;
    },
    parseHTML() {
      const rule = { tag: "img[src]" };
      if (!this.options.allowBase64) rule.getAttrs = importSource;
      return [rule];
    },
    renderHTML({ HTMLAttributes }) {
      const attributes = mergeAttributes(
        this.options.HTMLAttributes,
        HTMLAttributes,
      );
      return ["img", attributes];
    },
    addCommands() {
      const type = this.name;
      return {
        setImage:
          (attrs) =>
          ({ commands }) =>
            commands.insertContent({ type, attrs }),
      };
    },
    addInputRules() {
      const rule = {
        type: this.type,
        find: inputRegex,
        getAttributes: fromShortcut,
      };
      return [nodeInputRule(rule)];
    },
  });
}
module.exports = { bind, inputRegex };
