import type { Extension, ParentConfig } from "@tiptap/core";
export interface UndoRedoOptions {
  depth: number;
  newGroupDelay: number;
}
export interface DropcursorOptions {
  color?: string | false;
  width: number | undefined;
  class: string | undefined;
}
export interface TrailingNodeOptions {
  node?: string;
  notAfter?: string | string[];
}
export declare const skipTrailingNodeMeta: "skipTrailingNode";
export declare const UndoRedo: Extension<UndoRedoOptions>,
  Dropcursor: Extension<DropcursorOptions>,
  Gapcursor: Extension,
  TrailingNode: Extension<TrailingNodeOptions>;
declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    undoRedo: { undo: () => ReturnType; redo: () => ReturnType };
  }
  interface NodeConfig<Options, Storage> {
    allowGapCursor?:
      | boolean
      | null
      | ((this: {
          name: string;
          options: Options;
          storage: Storage;
          parent: ParentConfig<NodeConfig<Options>>["allowGapCursor"];
        }) => boolean | null);
  }
}
