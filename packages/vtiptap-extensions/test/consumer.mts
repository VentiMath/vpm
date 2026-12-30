import { Node, type Editor, type Extensions } from "@tiptap/core";
import {
  UndoRedo,
  Gapcursor,
  Dropcursor,
  TrailingNode,
  skipTrailingNodeMeta,
} from "vtiptap-extensions";
const unit = Node.create({
  name: "unit",
  allowGapCursor() {
    return this.name === "unit";
  },
});
const extensions: Extensions = [
  unit,
  UndoRedo.configure({ depth: 42 }),
  Gapcursor,
  Dropcursor.configure({ color: false, class: "insert" }),
  TrailingNode.configure({ notAfter: ["heading"] }),
];
declare const editor: Editor;
const ready: boolean = editor.can().undo();
const result: boolean = editor
  .chain()
  .setMeta(skipTrailingNodeMeta, true)
  .redo()
  .run();
// @ts-expect-error the history depth must be numeric
UndoRedo.configure({ depth: "five" });
