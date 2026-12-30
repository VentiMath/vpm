import { Extension, callOrReturn, getExtensionField } from "@tiptap/core";
import { history, undo, redo } from "@tiptap/pm/history";
import { Plugin, PluginKey } from "@tiptap/pm/state";
import { dropCursor } from "@tiptap/pm/dropcursor";
import { gapCursor } from "@tiptap/pm/gapcursor";
import services from "./services.cjs";
export const {
  UndoRedo,
  Dropcursor,
  Gapcursor,
  TrailingNode,
  skipTrailingNodeMeta,
} = services(
  { Extension, callOrReturn, getExtensionField },
  { history, undo, redo, Plugin, PluginKey, dropCursor, gapCursor },
);
