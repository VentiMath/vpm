import type { Plugin } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";
import type {} from "@tiptap/pm/model";
export interface DropCursorOptions {
  class?: string;
  color?: string | false;
  width?: number;
}
export declare function dropCursor(options?: DropCursorOptions): Plugin;
declare module "@tiptap/pm/model" {
  interface NodeSpec {
    disableDropCursor?:
      | boolean
      | ((
          view: EditorView,
          pos: { pos: number; inside: number },
          event: DragEvent,
        ) => boolean);
  }
}
