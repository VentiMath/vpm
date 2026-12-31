import { Editor } from "@tiptap/core";
import { StarterKit } from "@tiptap/starter-kit";
import { closeHistory, undoDepth, redoDepth } from "@tiptap/pm/history";
import {
  Selection,
  TextSelection,
  Plugin,
  EditorState,
  Transaction,
} from "@tiptap/pm/state";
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
  state:
    editor.state instanceof EditorState &&
    editor.state.tr instanceof Transaction &&
    editor.state.plugins.every((p) => p instanceof Plugin),
  noLoadHistory: undoDepth(editor.state) === 0,
  view: editor.view instanceof EditorView,
  doc: doc instanceof Node,
  selection:
    json instanceof GapCursor && json instanceof Selection && json.eq(gap),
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

// Use a history command from StarterKit on a transaction created by the
// shared state. A second plugin instance would report the wrong depths.
window.roundTrip = (move) => {
  const before = editor.getHTML();
  const tr = closeHistory(editor.state.tr.insertText("new ", 3));
  tr.setSelection(TextSelection.create(tr.doc, 7, 3));
  editor.view.dispatch(tr);
  const after = editor.getHTML();
  if (move) editor.commands.setTextSelection(9);
  const depth = undoDepth(editor.state);
  const undo = editor.commands.undo() && editor.getHTML() === before;
  const queued = redoDepth(editor.state);
  const redo = editor.commands.redo() && editor.getHTML() === after;
  const { anchor, head } = editor.state.selection;
  return { depth, undo, queued, redo, anchor, head };
};
