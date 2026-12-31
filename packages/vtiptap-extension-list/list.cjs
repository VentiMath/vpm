"use strict";
const { parsePlainTextOrderedListPaste } = require("./markers.cjs");
const { bindKeys } = require("./keys.cjs");
const bulletListInputRegex = /^\s*([*+-])\s$/;
const orderedListInputRegex = /^([0-9]+)\.\s$/;
const markers = {
  __proto__: null,
  "lower-roman": "i",
  "upper-roman": "I",
  "lower-alpha": "a",
  "upper-alpha": "A",
  "lower-latin": "a",
  "upper-latin": "A",
};
function numbering() {
  return {
    start: {
      default: 1,
      parseHTML: (el) => Number.parseInt(el.getAttribute("start") ?? "1", 10),
      renderHTML: ({ start }) => (start === 1 ? {} : { start }),
    },
    type: {
      default: null,
      parseHTML(el) {
        const explicit =
          el.getAttribute("type") || markers[el.style.listStyleType];
        if (explicit) return explicit;
        // A nested list has its own markers. Only the first direct item can
        // supply the outer list's numbering, even if a later item is styled.
        for (const child of el.children) {
          if (child.localName === "li")
            return markers[child.style.listStyleType] || null;
        }
        return null;
      },
      renderHTML: ({ type }) => (type && type !== "1" ? { type } : {}),
    },
  };
}

function paste(editor, Plugin) {
  return new Plugin({
    props: {
      handlePaste(view, event) {
        const data = event.clipboardData;
        if (!data || data.getData("text/html") || editor.isActive("codeBlock"))
          return false;
        const list = parsePlainTextOrderedListPaste(data.getData("text/plain"));
        if (!list) return false;
        return editor.commands.insertContent(list);
      },
    },
  });
}

module.exports = function bind(
  { Node, Extension, mergeAttributes, wrappingInputRule },
  Plugin,
) {
  function wrapper(ordered) {
    const tag = ordered ? "ol" : "ul";
    const toggle = ordered ? "toggleOrderedList" : "toggleBulletList";
    return Node.create({
      name: ordered ? "orderedList" : "bulletList",
      group: "block list",
      addOptions: () => ({
        itemTypeName: "listItem",
        HTMLAttributes: {},
        keepMarks: false,
        keepAttributes: false,
      }),
      content() {
        return this.options.itemTypeName + "+";
      },
      parseHTML: () => [{ tag }],
      renderHTML({ HTMLAttributes }) {
        return [
          tag,
          mergeAttributes(this.options.HTMLAttributes, HTMLAttributes),
          0,
        ];
      },
      ...(ordered
        ? {
            addAttributes: numbering,
            addProseMirrorPlugins() {
              return [paste(this.editor, Plugin)];
            },
          }
        : {}),
      addCommands() {
        const { options, name } = this;
        return {
          [toggle]:
            () =>
            ({ commands, chain, editor }) => {
              const args = [name, options.itemTypeName, options.keepMarks];
              if (!options.keepAttributes) return commands.toggleList(...args);
              return chain()
                .toggleList(...args)
                .updateAttributes(
                  options.itemTypeName,
                  editor.getAttributes("textStyle"),
                )
                .run();
            },
        };
      },
      addKeyboardShortcuts() {
        return {
          [ordered ? "Mod-Shift-7" : "Mod-Shift-8"]: () =>
            this.editor.commands[toggle](),
        };
      },
      addInputRules() {
        const { type, editor, options } = this;
        return [
          wrappingInputRule({
            type,
            editor,
            find: ordered ? orderedListInputRegex : bulletListInputRegex,
            keepMarks: options.keepMarks,
            keepAttributes: options.keepAttributes,
            getAttributes: (match) => ({
              ...(options.keepAttributes
                ? editor.getAttributes("textStyle")
                : {}),
              ...(ordered ? { start: Number(match[1]) } : {}),
            }),
            joinPredicate: ordered
              ? (match, list) =>
                  list.attrs.start + list.childCount === Number(match[1])
              : undefined,
          }),
        ];
      },
    });
  }
  const ListItem = Node.create({
    name: "listItem",
    content: "paragraph block*",
    defining: true,
    addOptions: () => ({
      HTMLAttributes: {},
      bulletListTypeName: "bulletList",
      orderedListTypeName: "orderedList",
    }),
    parseHTML: () => [{ tag: "li" }],
    renderHTML({ HTMLAttributes }) {
      return [
        "li",
        mergeAttributes(this.options.HTMLAttributes, HTMLAttributes),
        0,
      ];
    },
    addKeyboardShortcuts() {
      const { editor, name } = this;
      return {
        Enter: () => editor.commands.splitListItem(name),
        Tab: () => editor.commands.sinkListItem(name),
        "Shift-Tab": () => editor.commands.liftListItem(name),
      };
    },
  });
  const ListKeymap = Extension.create({
    name: "listKeymap",
    addOptions: () => ({
      listTypes: [
        { itemName: "listItem", wrapperNames: ["bulletList", "orderedList"] },
        { itemName: "taskItem", wrapperNames: ["taskList"] },
      ],
    }),
    addKeyboardShortcuts() {
      return bindKeys(this.editor, this.options.listTypes);
    },
  });
  return {
    BulletList: wrapper(false),
    OrderedList: wrapper(true),
    ListItem,
    ListKeymap,
    bulletListInputRegex,
    orderedListInputRegex,
    parsePlainTextOrderedListPaste,
  };
};
