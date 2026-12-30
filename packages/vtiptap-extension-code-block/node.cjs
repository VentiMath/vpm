"use strict";

// The extension is bound to the editor's module graph by each entry point.
const tick = /^```([a-z]+)?\s$/;
const wave = /^~~~([a-z]+)?\s$/;
function languageOf(pre, prefix) {
  if (!prefix) return null;
  const words = pre.firstElementChild?.classList;
  if (words)
    for (const word of words) {
      if (word.startsWith(prefix)) return word.slice(prefix.length) || null;
    }
  return null;
}

// Indent only selected text or the cursor's line. In particular a range
// containing nothing but indentation can disappear altogether.
function changeIndent(editor, type, options, reduce, TextSelection) {
  if (!options.enableTabIndentation) return false;
  const { selection, tr } = editor.state;
  const { from, to, $from, $to, empty } = selection;
  if ($from.parent.type !== type || !$from.sameParent($to)) return false;
  const width = options.tabSize ?? 4;
  if (!Number.isSafeInteger(width) || width < 1 || width > 256) return false;
  const pad = " ".repeat(width);
  if (empty && reduce) {
    const line =
      $from.parent.textContent.slice(0, $from.parentOffset).lastIndexOf("\n") +
      1;
    const start = $from.start() + line;
    let count = 0;
    const text = $from.parent.textContent;
    while (count < width && text[line + count] === " ") count++;
    if (!count) return true;
    tr.delete(start, start + count);
  } else {
    const slice = $from.parent.textBetween(
      $from.parentOffset,
      $to.parentOffset,
    );
    const edited = slice
      .split("\n")
      .map((line) => {
        if (!reduce) return pad + line;
        let n = 0;
        while (n < width && line[n] === " ") n++;
        return line.slice(n);
      })
      .join("\n");
    if (edited === slice) return true;
    tr.insertText(edited, from, to);
    const end = from + edited.length;
    tr.setSelection(TextSelection.create(tr.doc, empty ? end : from, end));
  }
  editor.view.dispatch(tr.scrollIntoView());
  return true;
}

function keymap({ type, editor, options }, { Selection, TextSelection }) {
  function point() {
    const { empty, $from } = editor.state.selection;
    return empty && $from.parent.type === type ? $from : null;
  }
  function atEnd() {
    const p = point();
    return p && p.parentOffset === p.parent.content.size ? p : null;
  }
  return {
    "Mod-Alt-c": () => editor.commands.toggleCodeBlock(),
    Backspace() {
      const p = point();
      if (!p || (p.pos !== 1 && p.parent.content.size !== 0)) return false;
      return editor.commands.clearNodes();
    },
    Tab: () => changeIndent(editor, type, options, false, TextSelection),
    "Shift-Tab": () => changeIndent(editor, type, options, true, TextSelection),
    Enter() {
      if (!options.exitOnTripleEnter) return false;
      const p = atEnd();
      if (!p || !p.parent.textContent.endsWith("\n\n")) return false;
      if (!editor.can().exitCode()) return false;
      return editor
        .chain()
        .deleteRange({ from: p.pos - 2, to: p.pos })
        .exitCode()
        .run();
    },
    ArrowUp() {
      if (!options.exitOnArrowUp || point()?.pos !== 1) return false;
      const { doc, schema, tr } = editor.state;
      const para = schema.nodes.paragraph;
      if (!para || !doc.canReplaceWith(0, 0, para)) return false;
      tr.insert(0, para.create());
      editor.view.dispatch(
        tr.setSelection(TextSelection.create(tr.doc, 1)).scrollIntoView(),
      );
      return true;
    },
    ArrowDown() {
      if (!options.exitOnArrowDown) return false;
      const p = atEnd();
      if (!p) return false;
      const boundary = p.doc.resolve(p.after());
      if (!boundary.nodeAfter) return editor.commands.exitCode();
      const tr = editor.state.tr.setSelection(Selection.near(boundary, 1));
      editor.view.dispatch(tr.scrollIntoView());
      return true;
    },
  };
}

function pasteCode(type, Selection) {
  return (view, event) => {
    const data = event.clipboardData;
    const { selection } = view.state;
    if (!data || selection.$from.parent.type === type) return false;
    const info = data.getData("vscode-editor-data");
    if (!info) return false;
    let mode;
    try {
      mode = JSON.parse(info)?.mode;
    } catch {
      return false;
    }
    if (typeof mode !== "string" || !mode || /\s/.test(mode)) return false;
    const text = data.getData("text/plain");
    if (!text) return false;
    const body = type.schema.text(text.replace(/\r\n?/g, "\n"));
    const block = type.create({ language: mode }, body);
    const tr = view.state.tr.replaceSelectionWith(block, false);
    if (!tr.docChanged) return false;
    // The fitted slice may split the paragraph. Place the cursor inside the
    // inserted block, never after the suffix of the original paragraph.
    const start = tr.mapping.map(selection.from, -1);
    const end = tr.mapping.map(selection.to, 1);
    let pos;
    tr.doc.nodesBetween(start, end, (node, i) => {
      if (node === block) pos = i + 1 + node.content.size;
    });
    if (pos !== undefined) tr.setSelection(Selection.near(tr.doc.resolve(pos)));
    view.dispatch(
      tr.setMeta("paste", true).setMeta("uiEvent", "paste").scrollIntoView(),
    );
    return true;
  };
}

function create({ Node, mergeAttributes, textblockTypeInputRule }, state) {
  return Node.create({
    name: "codeBlock",
    group: "block",
    content: "text*",
    marks: "",
    defining: true,
    code: true,
    addOptions() {
      return {
        HTMLAttributes: {},
        languageClassPrefix: "language-",
        defaultLanguage: null,
        exitOnArrowUp: true,
        exitOnArrowDown: true,
        exitOnTripleEnter: true,
        tabSize: 4,
        enableTabIndentation: false,
      };
    },
    addAttributes() {
      const { defaultLanguage, languageClassPrefix } = this.options;
      return {
        language: {
          default: defaultLanguage,
          rendered: false,
          parseHTML: (pre) => languageOf(pre, languageClassPrefix),
        },
      };
    },
    parseHTML: () => [{ tag: "pre", preserveWhitespace: "full" }],
    renderHTML({ node, HTMLAttributes }) {
      const { language } = node.attrs;
      const prefix = this.options.languageClassPrefix;
      const token = language && prefix != null ? prefix + language : null;
      return [
        "pre",
        mergeAttributes(this.options.HTMLAttributes, HTMLAttributes),
        ["code", { class: token }, 0],
      ];
    },
    addCommands() {
      const target = this.name;
      return {
        setCodeBlock:
          (attrs) =>
          ({ commands }) =>
            commands.setNode(target, attrs),
        toggleCodeBlock:
          (attrs) =>
          ({ commands }) =>
            commands.toggleNode(target, "paragraph", attrs),
      };
    },
    addKeyboardShortcuts() {
      return keymap(this, state);
    },
    addInputRules() {
      const type = this.type;
      return [tick, wave].map((find) =>
        textblockTypeInputRule({
          type,
          find,
          getAttributes: (match) => ({ language: match[1] }),
        }),
      );
    },
    addProseMirrorPlugins() {
      return [
        new state.Plugin({
          props: { handlePaste: pasteCode(this.type, state.Selection) },
        }),
      ];
    },
  });
}
module.exports = create;
create.backtickInputRegex = tick;
create.tildeInputRegex = wave;
