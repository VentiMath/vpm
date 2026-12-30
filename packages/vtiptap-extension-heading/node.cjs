"use strict";

function configured(levels) {
  const allowed = [...new Set(levels)];
  if (
    !allowed.length ||
    allowed.some((n) => !Number.isInteger(n) || n < 1 || n > 6)
  ) {
    throw new RangeError(
      "Provide at least one heading level, from 1 through 6",
    );
  }
  return allowed;
}

// A single match identifies the requested level. Reordering the toolbar
// must not give a larger level priority over a smaller one.
function headingPattern(levels) {
  if (levels.length === 6) return /^(#{1,6})\s$/;
  const alternatives = levels.map((level) => "#".repeat(level));
  return new RegExp("^(" + alternatives.join("|") + ")\\s$");
}

module.exports = function create({
  Node,
  mergeAttributes,
  textblockTypeInputRule,
}) {
  return Node.create({
    name: "heading",
    group: "block",
    content: "inline*",
    defining: true,
    addOptions: () => ({ levels: [1, 2, 3, 4, 5, 6], HTMLAttributes: {} }),
    addAttributes() {
      const levels = configured(this.options.levels);
      return {
        level: { default: levels.includes(1) ? 1 : levels[0], rendered: false },
      };
    },
    parseHTML() {
      return configured(this.options.levels).map((level) => ({
        tag: "h" + level,
        attrs: { level },
      }));
    },
    renderHTML({ node, HTMLAttributes }) {
      const { levels, HTMLAttributes: defaults } = this.options;
      const value = node.attrs.level;
      const level = levels.includes(value) ? value : levels[0];
      return ["h" + level, mergeAttributes(defaults, HTMLAttributes), 0];
    },
    addCommands() {
      const name = this.name,
        levels = configured(this.options.levels);
      return {
        setHeading:
          (attrs) =>
          ({ commands }) =>
            levels.includes(attrs?.level) && commands.setNode(name, attrs),
        toggleHeading:
          (attrs) =>
          ({ commands }) =>
            levels.includes(attrs?.level) &&
            commands.toggleNode(name, "paragraph", attrs),
      };
    },
    addKeyboardShortcuts() {
      const keys = {};
      for (const level of configured(this.options.levels)) {
        keys["Mod-Alt-" + level] = () =>
          this.editor.commands.toggleHeading({ level });
      }
      return keys;
    },
    addInputRules() {
      const find = headingPattern(configured(this.options.levels));
      return [
        textblockTypeInputRule({
          type: this.type,
          find,
          getAttributes: (match) => ({ level: match[1].length }),
        }),
      ];
    },
  });
};
