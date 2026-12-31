import { Editor } from "@tiptap/core";
import { StarterKit } from "@tiptap/starter-kit";
import { Selection, TextSelection, Plugin } from "@tiptap/pm/state";
import { DecorationSet, EditorView } from "@tiptap/pm/view";
import { GapCursor } from "@tiptap/pm/gapcursor";
import { Node } from "@tiptap/pm/model";
const edits = [];
const editor = new Editor({
  element: document.querySelector("main"),
  extensions: [StarterKit.configure({ trailingNode: false })],
  onUpdate: ({ editor }) => edits.push(editor.getHTML()),
});
const load = (html) =>
  editor
    .chain()
    .setContent(html, { emitUpdate: false })
    .setMeta("addToHistory", false)
    .run();
load("<hr><hr><p>Test</p>");
const { doc } = editor.state;
const pos = doc.child(0).nodeSize;
const gap = new GapCursor(doc.resolve(pos));
editor.view.dispatch(editor.state.tr.setSelection(gap));
const json = Selection.fromJSON(doc, gap.toJSON());
const initial = {
  state: editor.state.plugins.every((p) => p instanceof Plugin),
  view: editor.view instanceof EditorView,
  doc: doc instanceof Node,
  selection: json instanceof GapCursor && json.eq(gap),
  decoration:
    !!document.querySelector(".ProseMirror-gapcursor") &&
    editor.state.plugins.some(
      (p) => p.props.decorations?.(editor.state) instanceof DecorationSet,
    ),
  silent: edits.length === 0,
};
load("<ul><li><p>abc</p><ul><li><p>nested</p></li></ul></li></ul>");
editor.commands.setTextSelection({ from: 3, to: 6 });
window.editor = editor;
window.initial = {
  ...initial,
  text: editor.state.selection instanceof TextSelection,
};
window.edits = edits;
