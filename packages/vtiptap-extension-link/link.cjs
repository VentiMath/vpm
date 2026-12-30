"use strict";
const { isAllowedUri, matches, destination } = require("./urls.cjs");
const builtin = (href, ctx) => ctx.defaultValidate(href);
const prevent = "preventAutolink";
function allowed(options, href) {
  if (typeof href !== "string" || !isAllowedUri(href, options.protocols))
    return false;
  if (options.isAllowedUri === builtin) return true;
  return Boolean(
    options.isAllowedUri(href, {
      protocols: options.protocols,
      defaultProtocol: options.defaultProtocol,
      defaultValidate: (value) => isAllowedUri(value, options.protocols),
    }),
  );
}
function automatic(options, href) {
  return (
    allowed(options, href) &&
    options.shouldAutoLink(href) &&
    options.validate(href)
  );
}
function hasCode(parent, from, to, link) {
  let excluded = false;
  parent.nodesBetween(from, to, (node) => {
    if (
      node.isInline &&
      node.marks.some(
        (mark) =>
          mark.type === link || mark.type.spec.code || mark.type.excludes(link),
      )
    )
      excluded = true;
  });
  return excluded;
}
// Only inspect the word immediately before a newly typed separator. Cursor
// motion, programmatic removal, history and unrelated paragraphs stay untouched.
function afterTyping(transactions, state, type, options) {
  const selection = state.selection;
  if (
    !selection.empty ||
    transactions.some(
      (tr) =>
        tr.getMeta(prevent) ||
        tr.getMeta("paste") ||
        tr.getMeta("uiEvent") === "paste" ||
        tr.getMeta("composition") != null,
    )
  )
    return;
  if (
    !transactions.some(
      (tr) => tr.docChanged && tr.steps.some((step) => step.slice?.size > 0),
    )
  )
    return;
  const cursor = selection.$from;
  let parent = cursor.parent,
    pos = cursor.parentOffset,
    start = cursor.start();
  if (pos === 0 && start > 1 && cursor.depth) {
    const prev = state.doc.resolve(cursor.before()).nodeBefore;
    if (!prev?.isTextblock) return;
    start = cursor.before() - prev.nodeSize + 1;
    parent = prev;
    pos = prev.content.size;
  } else if (
    !pos ||
    !/\s/u.test(parent.textBetween(pos - 1, pos, "", "\ufffc"))
  )
    return;
  if (parent.type.spec.code || !parent.type.allowsMarkType(type)) return;
  const base = Math.max(0, pos - 8194);
  const window = parent.textBetween(base, pos, "", "\ufffc").trimEnd();
  const word = window.match(/[^\s\ufffc]+$/u)?.[0];
  if (
    !word ||
    word.length > 8192 ||
    (base > 0 && word.length === window.length)
  )
    return;
  const hit = matches(word, options, (href) => automatic(options, href))[0];
  if (!hit) return;
  const left = base + window.length - word.length + hit.index,
    right = left + hit.text.length;
  if (hasCode(parent, left, right, type)) return;
  return state.tr
    .addMark(start + left, start + right, type.create(hit.data))
    .setMeta(prevent, true);
}
function behavior(extension, Plugin) {
  const { type, options, editor } = extension;
  const props = {};
  if (options.linkOnPaste) {
    props.handlePaste = (view, event, slice) => {
      if (view.state.selection.empty || slice.content.childCount !== 1)
        return false;
      const text = slice.content
        .textBetween(0, slice.content.size, "\n", "\ufffc")
        .trim();
      const href = destination(text, options);
      if (!href || !automatic(options, href)) return false;
      return editor.commands.setLink({ href });
    };
  }
  if (options.openOnClick || options.enableClickSelection) {
    props.handleClick = (view, pos, event) => {
      if (event.button !== 0 || event.defaultPrevented) return false;
      const anchor = event.target?.closest?.("a[href]");
      if (!anchor || !view.dom.contains(anchor)) return false;
      const href = anchor.getAttribute("href");
      if (!href || !allowed(options, href)) return false;
      let selected = false;
      if (options.enableClickSelection)
        selected = editor
          .chain()
          .setTextSelection(pos)
          .extendMarkRange(type)
          .run();
      if (options.openOnClick === true && view.editable) {
        anchor.ownerDocument.defaultView?.open(
          href,
          anchor.target || "_blank",
          "noopener,noreferrer",
        );
        return true;
      }
      return selected;
    };
  }
  return new Plugin({
    props,
    ...(options.autolink
      ? {
          appendTransaction: (trs, prev, next) =>
            afterTyping(trs, next, type, options),
        }
      : {}),
  });
}
function bind({ Mark, mergeAttributes, markPasteRule }, Plugin) {
  return Mark.create({
    name: "link",
    priority: 1000,
    keepOnSplit: false,
    exitable: true,
    inclusive() {
      return this.options.autolink;
    },
    addOptions() {
      return {
        autolink: true,
        linkOnPaste: true,
        openOnClick: true,
        enableClickSelection: false,
        defaultProtocol: "http",
        protocols: [],
        HTMLAttributes: {
          target: "_blank",
          rel: "noopener noreferrer nofollow",
          class: null,
        },
        isAllowedUri: builtin,
        shouldAutoLink: (href) => !!href,
        validate: () => true,
      };
    },
    addAttributes() {
      const defaults = this.options.HTMLAttributes;
      const result = {
        href: {
          default: null,
          parseHTML: (node) => {
            const href = node.getAttribute("href");
            return href && allowed(this.options, href) ? href : null;
          },
        },
      };
      for (const key of ["target", "rel", "class"])
        result[key] = { default: defaults[key] ?? null };
      // Core 3 moved options onto the extension prototype and added the title
      // attribute. Keep the original four-key JSON shape on the app's 2.x editor.
      if ("options" in Mark.prototype) result.title = { default: null };
      return result;
    },
    parseHTML() {
      return [
        {
          tag: "a[href]",
          getAttrs: (node) => {
            const href = node.getAttribute("href");
            return href && allowed(this.options, href) ? null : false;
          },
        },
      ];
    },
    renderHTML({ HTMLAttributes }) {
      const attrs = mergeAttributes(
        this.options.HTMLAttributes,
        HTMLAttributes,
      );
      if (attrs.href != null && !allowed(this.options, attrs.href))
        attrs.href = "";
      return ["a", attrs, 0];
    },
    addCommands() {
      const { name, options } = this;
      function modify(action, attrs) {
        return ({ chain }) => {
          if (
            (action === "set" || attrs !== undefined) &&
            !allowed(options, attrs?.href)
          )
            return false;
          const c = chain();
          const range = { extendEmptyMarkRange: true };
          if (action === "set") c.setMark(name, attrs);
          else if (action === "toggle") c.toggleMark(name, attrs, range);
          else c.unsetMark(name, range);
          return c.setMeta(prevent, true).run();
        };
      }
      return {
        setLink: (attrs) => modify("set", attrs),
        toggleLink: (attrs) => modify("toggle", attrs),
        unsetLink: () => modify("unset"),
      };
    },
    addPasteRules() {
      const { options, type } = this;
      return [
        markPasteRule({
          type,
          find: (text) =>
            matches(text, options, (href) => automatic(options, href)),
          getAttributes: (match) => match.data,
        }),
      ];
    },
    addProseMirrorPlugins() {
      return [behavior(this, Plugin)];
    },
  });
}
module.exports = {
  bind,
  isAllowedUri,
  pasteRegex: /\bhttps?:\/\/[^\s<>"']+/gi,
};
