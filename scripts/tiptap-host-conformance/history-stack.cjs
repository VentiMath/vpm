"use strict";

// Exercise the live UndoRedo extension at its default depth and delay.
// Use the real view and transactions, with explicit timestamps for grouping.
module.exports = function historyStack() {
  const { editor } = window;
  editor.chain().setContent("<p>Start</p>", { emitUpdate: false })
    .setMeta("addToHistory", false).setTextSelection(6).run();
  const rows = [];
  const record = () => {
    const { doc, selection } = editor.state;
    doc.check();
    rows.push([doc.textContent, selection.anchor, selection.head]);
  };
  let time = Date.now() + 1000;
  const type = (text, delay = 1000) => {
    editor.view.dispatch(editor.state.tr.insertText(text).setTime(time += delay));
    record();
  };
  const command = (name) => {
    if (!editor.commands[name]()) throw Error("Expected " + name);
    record();
  };
  type("a");
  type("b", 20);
  type("c", 20);
  command("undo");
  if (editor.getText() !== "Start") throw Error("Typing group was split");
  command("redo");
  for (let i = 0; i < 145; i++) type(String(i % 10));
  const saved = editor.getHTML();
  for (let i = 0; i < 100; i++) command("undo");
  for (let i = 0; i < 100; i++) command("redo");
  if (editor.getHTML() !== saved) throw Error("Redo changed the document");
  command("undo");
  type("x");
  if (editor.can().redo()) throw Error("Abandoned redo branch survived");
  return rows;
};
