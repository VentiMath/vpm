import { Editor } from "@tiptap/core";
import { Selection, TextSelection, Plugin, PluginKey } from "vtiptap-pm/state";
import type { Node, NodeType } from "vtiptap-pm/model";
import { Decoration, DecorationSet, type EditorView } from "vtiptap-pm/view";
import { GapCursor, gapCursor } from "vtiptap-pm/gapcursor";
import { dropCursor } from "vtiptap-pm/dropcursor";
import { undo } from "vtiptap-pm/history";
import { splitListItem } from "vtiptap-pm/schema-list";
export function attach(editor: Editor, kind: NodeType) {
  const view: EditorView = editor.view;
  const doc: Node = view.state.doc;
  const select: Selection = TextSelection.atStart(doc);
  const plugins: Plugin[] = [
    dropCursor(),
    gapCursor(),
    new Plugin({
      key: new PluginKey("selection"),
      props: {
        decorations: () =>
          DecorationSet.create(doc, [
            Decoration.inline(1, 2, { class: "test" }),
          ]),
      },
    }),
  ];
  return {
    plugins,
    select,
    undo,
    split: splitListItem(kind),
    valid: GapCursor.valid(doc.resolve(0)),
  };
}
