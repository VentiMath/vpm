import { dropCursor, type DropCursorOptions } from "vprosemirror-dropcursor";
import type { NodeSpec } from "@tiptap/pm/model";
import type { Plugin } from "@tiptap/pm/state";
const options: DropCursorOptions = { class: "line", color: false, width: 2 };
const plugin: Plugin = dropCursor(options);
const spec: NodeSpec = {
  content: "inline*",
  disableDropCursor: (view, hit, event) =>
    !view.editable || hit.pos < 0 || event.shiftKey,
};
